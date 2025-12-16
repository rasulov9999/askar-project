/**
 * Unit Tests for Analytics Service
 * Tests cart event tracking with mocked Redis Streams
 */

import {
  trackEvent,
  getAnalyticsStats,
  CartEvent,
} from '../../src/services/analytics.service';
import { getRedisClient } from '../../src/redis/client';

// Mock Redis client
jest.mock('../../src/redis/client', () => ({
  getRedisClient: jest.fn(),
}));

describe('Analytics Service', () => {
  let mockRedis: {
    xadd: jest.Mock;
    setex: jest.Mock;
    zincrby: jest.Mock;
    xtrim: jest.Mock;
    xlen: jest.Mock;
    keys: jest.Mock;
    zrevrange: jest.Mock;
    xrevrange: jest.Mock;
    xread: jest.Mock;
  };

  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(console, 'error').mockImplementation(() => {});

    mockRedis = {
      xadd: jest.fn().mockResolvedValue('1234567890-0'),
      setex: jest.fn().mockResolvedValue('OK'),
      zincrby: jest.fn().mockResolvedValue('1'),
      xtrim: jest.fn().mockResolvedValue(0),
      xlen: jest.fn().mockResolvedValue(100),
      keys: jest.fn().mockResolvedValue([]),
      zrevrange: jest.fn().mockResolvedValue([]),
      xrevrange: jest.fn().mockResolvedValue([]),
      xread: jest.fn().mockResolvedValue(null),
    };

    (getRedisClient as jest.Mock).mockResolvedValue(mockRedis);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('trackEvent', () => {
    const baseEvent: CartEvent = {
      type: 'add',
      userId: 'user-123',
      productId: 'product-1',
      quantity: 2,
      value: 3998,
      timestamp: new Date().toISOString(),
    };

    it('should add event to Redis Stream', async () => {
      await trackEvent(baseEvent);

      expect(mockRedis.xadd).toHaveBeenCalledWith(
        'cart:events',
        '*',
        'type', baseEvent.type,
        'userId', baseEvent.userId,
        'productId', baseEvent.productId,
        'quantity', String(baseEvent.quantity),
        'value', String(baseEvent.value),
        'timestamp', baseEvent.timestamp
      );
    });

    it('should track active users with 5-minute TTL', async () => {
      await trackEvent(baseEvent);

      expect(mockRedis.setex).toHaveBeenCalledWith(
        `cart:active_users:${baseEvent.userId}`,
        300,
        '1'
      );
    });

    it('should increment product counter on add event', async () => {
      await trackEvent(baseEvent);

      expect(mockRedis.zincrby).toHaveBeenCalledWith(
        'cart:top_products',
        1,
        baseEvent.productId
      );
    });

    it('should NOT increment product counter on non-add events', async () => {
      const updateEvent: CartEvent = {
        ...baseEvent,
        type: 'update',
      };

      await trackEvent(updateEvent);

      expect(mockRedis.zincrby).not.toHaveBeenCalled();
    });

    it('should trim stream to max 1000 events', async () => {
      await trackEvent(baseEvent);

      expect(mockRedis.xtrim).toHaveBeenCalledWith(
        'cart:events',
        'MAXLEN',
        '~',
        1000
      );
    });

    it('should handle events without productId', async () => {
      const clearEvent: CartEvent = {
        type: 'clear',
        userId: 'user-123',
        timestamp: new Date().toISOString(),
      };

      await trackEvent(clearEvent);

      expect(mockRedis.xadd).toHaveBeenCalledWith(
        'cart:events',
        '*',
        'type', 'clear',
        'userId', 'user-123',
        'productId', '',
        'quantity', '0',
        'value', '0',
        'timestamp', clearEvent.timestamp
      );
    });

    it('should handle Redis errors gracefully', async () => {
      mockRedis.xadd.mockRejectedValue(new Error('Redis connection failed'));

      // Should not throw
      await expect(trackEvent(baseEvent)).resolves.toBeUndefined();
      expect(console.error).toHaveBeenCalled();
    });

    it('should track all event types', async () => {
      const eventTypes: CartEvent['type'][] = ['add', 'update', 'remove', 'clear', 'view'];

      for (const type of eventTypes) {
        mockRedis.xadd.mockClear();
        await trackEvent({ ...baseEvent, type });

        expect(mockRedis.xadd).toHaveBeenCalled();
        const call = mockRedis.xadd.mock.calls[0];
        expect(call[0]).toBe('cart:events');
        expect(call[2]).toBe('type');
        expect(call[3]).toBe(type);
      }
    });
  });

  describe('getAnalyticsStats', () => {
    it('should return stats from Redis', async () => {
      mockRedis.xlen.mockResolvedValue(250);
      mockRedis.keys.mockResolvedValue([
        'cart:active_users:user-1',
        'cart:active_users:user-2',
        'cart:active_users:user-3',
      ]);
      mockRedis.zrevrange.mockResolvedValue([
        'product-1', '10',
        'product-2', '8',
        'product-3', '5',
      ]);
      mockRedis.xrevrange.mockResolvedValue([
        ['1234567890-0', ['type', 'add', 'userId', 'user-1', 'productId', 'product-1', 'quantity', '2', 'value', '3998', 'timestamp', '2024-01-01T00:00:00Z']],
        ['1234567890-1', ['type', 'view', 'userId', 'user-2', 'productId', '', 'quantity', '0', 'value', '1000', 'timestamp', '2024-01-01T00:01:00Z']],
      ]);

      const stats = await getAnalyticsStats();

      expect(stats.totalEvents).toBe(250);
      expect(stats.activeUsers).toBe(3);
      expect(stats.topProducts).toHaveLength(3);
      expect(stats.topProducts[0]).toEqual({ productId: 'product-1', count: 10 });
      expect(stats.topProducts[1]).toEqual({ productId: 'product-2', count: 8 });
      expect(stats.recentEvents).toHaveLength(2);
    });

    it('should return empty stats when no data', async () => {
      mockRedis.xlen.mockResolvedValue(0);
      mockRedis.keys.mockResolvedValue([]);
      mockRedis.zrevrange.mockResolvedValue([]);
      mockRedis.xrevrange.mockResolvedValue([]);

      const stats = await getAnalyticsStats();

      expect(stats.totalEvents).toBe(0);
      expect(stats.activeUsers).toBe(0);
      expect(stats.topProducts).toHaveLength(0);
      expect(stats.recentEvents).toHaveLength(0);
      expect(stats.cartValue).toBe(0);
    });

    it('should return default stats on Redis error', async () => {
      mockRedis.xlen.mockRejectedValue(new Error('Redis error'));

      const stats = await getAnalyticsStats();

      expect(stats).toEqual({
        totalEvents: 0,
        activeUsers: 0,
        cartValue: 0,
        topProducts: [],
        recentEvents: [],
      });
    });

    it('should calculate cart value based on top products', async () => {
      mockRedis.xlen.mockResolvedValue(100);
      mockRedis.keys.mockResolvedValue([]);
      mockRedis.zrevrange.mockResolvedValue([
        'product-1', '10',
        'product-2', '5',
      ]);
      mockRedis.xrevrange.mockResolvedValue([]);

      const stats = await getAnalyticsStats();

      // cartValue = sum(count * 2999) = (10 * 2999) + (5 * 2999)
      expect(stats.cartValue).toBe(15 * 2999);
    });

    it('should limit top products to 5', async () => {
      // Only first 5 products should be returned (0-4 indexes)
      mockRedis.zrevrange.mockResolvedValue([
        'product-1', '10',
        'product-2', '9',
        'product-3', '8',
        'product-4', '7',
        'product-5', '6',
      ]);
      mockRedis.xlen.mockResolvedValue(0);
      mockRedis.keys.mockResolvedValue([]);
      mockRedis.xrevrange.mockResolvedValue([]);

      const stats = await getAnalyticsStats();

      expect(stats.topProducts).toHaveLength(5);
    });

    it('should parse recent events correctly', async () => {
      mockRedis.xlen.mockResolvedValue(10);
      mockRedis.keys.mockResolvedValue([]);
      mockRedis.zrevrange.mockResolvedValue([]);
      mockRedis.xrevrange.mockResolvedValue([
        ['1-0', ['type', 'add', 'userId', 'user-1', 'productId', 'prod-1', 'quantity', '3', 'value', '5997', 'timestamp', '2024-01-01T12:00:00Z']],
      ]);

      const stats = await getAnalyticsStats();

      expect(stats.recentEvents[0]).toEqual({
        type: 'add',
        userId: 'user-1',
        productId: 'prod-1',
        quantity: 3,
        value: 5997,
        timestamp: '2024-01-01T12:00:00Z',
      });
    });
  });
});
