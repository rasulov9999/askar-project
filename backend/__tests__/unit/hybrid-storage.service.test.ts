/**
 * Unit Tests for Hybrid Storage Service
 * Tests cart archiving, retrieval, and migration
 */

import {
  archiveCart,
  retrieveArchivedCart,
  deleteArchivedCart,
  migrateInactiveCarts,
  getStorageStats,
  getCartFromHybridStorage,
} from '../../src/services/hybrid-storage.service';
import { getRedisClient } from '../../src/redis/client';
import { promises as fs } from 'fs';
import { Cart } from '@/shared/types/cart.types';

// Mock Redis client
jest.mock('../../src/redis/client', () => ({
  getRedisClient: jest.fn(),
}));

// Mock fs module
jest.mock('fs', () => ({
  promises: {
    mkdir: jest.fn(),
    writeFile: jest.fn(),
    readFile: jest.fn(),
    unlink: jest.fn(),
    readdir: jest.fn(),
    stat: jest.fn(),
  },
}));

describe('Hybrid Storage Service', () => {
  let mockRedis: {
    keys: jest.Mock;
    hgetall: jest.Mock;
    del: jest.Mock;
    set: jest.Mock;
    get: jest.Mock;
    incrby: jest.Mock;
    hset: jest.Mock;
    expire: jest.Mock;
    memory: jest.Mock;
  };

  const mockCart: Cart = {
    userId: 'user-123',
    items: [
      {
        productId: 'product-1',
        name: 'Test Product',
        quantity: 2,
        price: 1999,
        addedAt: '2024-01-01T00:00:00Z',
      },
    ],
    total: 3998,
    itemCount: 2,
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
  };

  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(console, 'log').mockImplementation(() => {});
    jest.spyOn(console, 'error').mockImplementation(() => {});

    mockRedis = {
      keys: jest.fn().mockResolvedValue([]),
      hgetall: jest.fn().mockResolvedValue({}),
      del: jest.fn().mockResolvedValue(1),
      set: jest.fn().mockResolvedValue('OK'),
      get: jest.fn().mockResolvedValue(null),
      incrby: jest.fn().mockResolvedValue(1),
      hset: jest.fn().mockResolvedValue(1),
      expire: jest.fn().mockResolvedValue(1),
      memory: jest.fn().mockResolvedValue(100),
    };

    (getRedisClient as jest.Mock).mockResolvedValue(mockRedis);
    (fs.mkdir as jest.Mock).mockResolvedValue(undefined);
    (fs.writeFile as jest.Mock).mockResolvedValue(undefined);
    (fs.readFile as jest.Mock).mockResolvedValue(JSON.stringify(mockCart));
    (fs.unlink as jest.Mock).mockResolvedValue(undefined);
    (fs.readdir as jest.Mock).mockResolvedValue([]);
    (fs.stat as jest.Mock).mockResolvedValue({ size: 1024 });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('archiveCart', () => {
    it('should create storage directory and write cart to file', async () => {
      await archiveCart(mockCart);

      expect(fs.mkdir).toHaveBeenCalled();
      expect(fs.writeFile).toHaveBeenCalled();
      const writeCall = (fs.writeFile as jest.Mock).mock.calls[0];
      expect(writeCall[0]).toContain('user-123.json');
      expect(writeCall[2]).toBe('utf-8');
    });

    it('should add archivedAt timestamp to saved data', async () => {
      await archiveCart(mockCart);

      const writeCall = (fs.writeFile as jest.Mock).mock.calls[0];
      const savedData = JSON.parse(writeCall[1]);
      expect(savedData.archivedAt).toBeDefined();
    });

    it('should throw error when write fails', async () => {
      (fs.writeFile as jest.Mock).mockRejectedValue(new Error('Write failed'));

      await expect(archiveCart(mockCart)).rejects.toThrow('Write failed');
    });
  });

  describe('retrieveArchivedCart', () => {
    it('should return cart from file', async () => {
      const archivedCart = {
        ...mockCart,
        archivedAt: '2024-01-02T00:00:00Z',
      };
      (fs.readFile as jest.Mock).mockResolvedValue(JSON.stringify(archivedCart));

      const result = await retrieveArchivedCart('user-123');

      expect(result).not.toBeNull();
      expect(result?.userId).toBe('user-123');
      expect((result as any).archivedAt).toBeUndefined(); // Should be removed
    });

    it('should return null when file does not exist', async () => {
      const error: NodeJS.ErrnoException = new Error('File not found');
      error.code = 'ENOENT';
      (fs.readFile as jest.Mock).mockRejectedValue(error);

      const result = await retrieveArchivedCart('nonexistent-user');

      expect(result).toBeNull();
    });

    it('should return null on other read errors', async () => {
      (fs.readFile as jest.Mock).mockRejectedValue(new Error('Permission denied'));

      const result = await retrieveArchivedCart('user-123');

      expect(result).toBeNull();
    });
  });

  describe('deleteArchivedCart', () => {
    it('should delete cart file', async () => {
      await deleteArchivedCart('user-123');

      expect(fs.unlink).toHaveBeenCalledWith(
        expect.stringContaining('user-123.json')
      );
    });

    it('should not throw when file does not exist', async () => {
      const error: NodeJS.ErrnoException = new Error('File not found');
      error.code = 'ENOENT';
      (fs.unlink as jest.Mock).mockRejectedValue(error);

      await expect(deleteArchivedCart('user-123')).resolves.toBeUndefined();
    });

    it('should log error for other unlink errors', async () => {
      (fs.unlink as jest.Mock).mockRejectedValue(new Error('Permission denied'));

      await deleteArchivedCart('user-123');

      expect(console.error).toHaveBeenCalled();
    });
  });

  describe('migrateInactiveCarts', () => {
    it('should migrate carts older than 24 hours', async () => {
      const oldDate = new Date(Date.now() - 25 * 60 * 60 * 1000).toISOString(); // 25 hours ago

      mockRedis.keys.mockResolvedValue(['cart:old-user']);
      mockRedis.hgetall.mockResolvedValue({
        items: JSON.stringify(mockCart.items),
        total: '3998',
        itemCount: '2',
        createdAt: oldDate,
        updatedAt: oldDate,
      });

      const migratedCount = await migrateInactiveCarts();

      expect(migratedCount).toBe(1);
      expect(fs.writeFile).toHaveBeenCalled();
      expect(mockRedis.del).toHaveBeenCalledWith('cart:old-user');
      expect(mockRedis.set).toHaveBeenCalledWith(
        'storage:last_migration',
        expect.any(String)
      );
    });

    it('should not migrate active carts (< 24 hours)', async () => {
      const recentDate = new Date().toISOString();

      mockRedis.keys.mockResolvedValue(['cart:active-user']);
      mockRedis.hgetall.mockResolvedValue({
        items: JSON.stringify(mockCart.items),
        total: '3998',
        itemCount: '2',
        createdAt: recentDate,
        updatedAt: recentDate,
      });

      const migratedCount = await migrateInactiveCarts();

      expect(migratedCount).toBe(0);
      expect(fs.writeFile).not.toHaveBeenCalled();
      expect(mockRedis.del).not.toHaveBeenCalled();
    });

    it('should skip keys without items', async () => {
      mockRedis.keys.mockResolvedValue(['cart:empty-user']);
      mockRedis.hgetall.mockResolvedValue({});

      const migratedCount = await migrateInactiveCarts();

      expect(migratedCount).toBe(0);
    });

    it('should update migration metadata after completion', async () => {
      mockRedis.keys.mockResolvedValue([]);

      await migrateInactiveCarts();

      expect(mockRedis.set).toHaveBeenCalledWith(
        'storage:last_migration',
        expect.any(String)
      );
      expect(mockRedis.incrby).toHaveBeenCalledWith('storage:total_migrated', 0);
    });
  });

  describe('getStorageStats', () => {
    it('should return combined Redis and archive stats', async () => {
      mockRedis.keys.mockResolvedValue(['cart:user-1', 'cart:user-2']);
      mockRedis.memory.mockResolvedValue(500);
      mockRedis.get.mockImplementation((key: string) => {
        if (key === 'storage:last_migration') return '2024-01-01T00:00:00Z';
        if (key === 'storage:total_migrated') return '10';
        return null;
      });

      (fs.readdir as jest.Mock).mockResolvedValue(['user-3.json', 'user-4.json']);
      (fs.stat as jest.Mock).mockResolvedValue({ size: 1024 });
      (fs.readFile as jest.Mock).mockResolvedValue(JSON.stringify({
        ...mockCart,
        updatedAt: '2024-01-01T00:00:00Z',
      }));

      const stats = await getStorageStats();

      expect(stats.redis.activeCount).toBe(2);
      expect(stats.redis.totalSize).toBe(1000); // 500 * 2
      expect(stats.archive.archivedCount).toBe(2);
      expect(stats.archive.totalSize).toBe(2048); // 1024 * 2
      expect(stats.migration.lastRun).toBe('2024-01-01T00:00:00Z');
      expect(stats.migration.totalMigrated).toBe(10);
    });

    it('should return empty stats on error', async () => {
      mockRedis.keys.mockRejectedValue(new Error('Redis error'));

      const stats = await getStorageStats();

      expect(stats.redis.activeCount).toBe(0);
      expect(stats.archive.archivedCount).toBe(0);
      expect(stats.migration.lastRun).toBeNull();
    });

    it('should find oldest cart in archive', async () => {
      (fs.readdir as jest.Mock).mockResolvedValue(['user-1.json', 'user-2.json']);

      const dates = [
        '2024-01-15T00:00:00Z',
        '2024-01-01T00:00:00Z', // older
      ];
      let callIndex = 0;

      (fs.readFile as jest.Mock).mockImplementation(() => {
        const cart = { ...mockCart, updatedAt: dates[callIndex++] };
        return JSON.stringify(cart);
      });

      const stats = await getStorageStats();

      // Date format may include milliseconds
      expect(stats.archive.oldestCart).toContain('2024-01-01T00:00:00');
    });
  });

  describe('getCartFromHybridStorage', () => {
    it('should return cart from Redis if exists', async () => {
      mockRedis.hgetall.mockResolvedValue({
        items: JSON.stringify(mockCart.items),
        total: '3998',
        itemCount: '2',
        createdAt: mockCart.createdAt,
        updatedAt: mockCart.updatedAt,
      });

      const result = await getCartFromHybridStorage('user-123');

      expect(result).not.toBeNull();
      expect(result?.userId).toBe('user-123');
      expect(fs.readFile).not.toHaveBeenCalled();
    });

    it('should fallback to archive if not in Redis', async () => {
      mockRedis.hgetall.mockResolvedValue({});
      (fs.readFile as jest.Mock).mockResolvedValue(JSON.stringify(mockCart));

      const result = await getCartFromHybridStorage('user-123');

      expect(result).not.toBeNull();
      expect(result?.userId).toBe('user-123');
      expect(fs.readFile).toHaveBeenCalled();
    });

    it('should restore archived cart to Redis', async () => {
      mockRedis.hgetall.mockResolvedValue({});
      (fs.readFile as jest.Mock).mockResolvedValue(JSON.stringify(mockCart));

      await getCartFromHybridStorage('user-123');

      expect(mockRedis.hset).toHaveBeenCalledWith(
        'cart:user-123',
        expect.objectContaining({
          items: expect.any(String),
          total: expect.any(String),
        })
      );
      expect(mockRedis.expire).toHaveBeenCalledWith('cart:user-123', 3600);
    });

    it('should return null if cart not found anywhere', async () => {
      mockRedis.hgetall.mockResolvedValue({});

      const error: NodeJS.ErrnoException = new Error('File not found');
      error.code = 'ENOENT';
      (fs.readFile as jest.Mock).mockRejectedValue(error);

      const result = await getCartFromHybridStorage('nonexistent');

      expect(result).toBeNull();
    });
  });
});
