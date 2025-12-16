/**
 * Real-time Analytics Service
 * Tracks cart events using Redis Streams
 */

import { getRedisClient } from '../redis/client';

export interface CartEvent {
  type: 'add' | 'update' | 'remove' | 'clear' | 'view';
  userId: string;
  productId?: string;
  quantity?: number;
  value?: number;
  timestamp: string;
}

export interface AnalyticsStats {
  totalEvents: number;
  activeUsers: number;
  cartValue: number;
  topProducts: Array<{ productId: string; count: number }>;
  recentEvents: CartEvent[];
}

const STREAM_KEY = 'cart:events';
const STATS_KEY = 'cart:stats';
const ACTIVE_USERS_KEY = 'cart:active_users';

/**
 * Track a cart event
 */
export async function trackEvent(event: CartEvent): Promise<void> {
  const redis = getRedisClient();

  try {
    // Add event to Redis Stream
    await redis.xadd(
      STREAM_KEY,
      '*',
      'type',
      event.type,
      'userId',
      event.userId,
      'productId',
      event.productId || '',
      'quantity',
      String(event.quantity || 0),
      'value',
      String(event.value || 0),
      'timestamp',
      event.timestamp
    );

    // Track active users (expire after 5 minutes)
    await redis.setex(`${ACTIVE_USERS_KEY}:${event.userId}`, 300, '1');

    // Update product counters
    if (event.productId && event.type === 'add') {
      await redis.zincrby('cart:top_products', 1, event.productId);
    }

    // Trim stream to last 1000 events
    await redis.xtrim(STREAM_KEY, 'MAXLEN', '~', 1000);
  } catch (error) {
    console.error('[Analytics] Failed to track event:', error);
  }
}

/**
 * Get analytics statistics
 */
export async function getAnalyticsStats(): Promise<AnalyticsStats> {
  const redis = getRedisClient();

  try {
    // Get total events count
    const streamInfo = await redis.xlen(STREAM_KEY);

    // Get active users
    const activeUserKeys = await redis.keys(`${ACTIVE_USERS_KEY}:*`);
    const activeUsers = activeUserKeys.length;

    // Get top products
    const topProductsData = await redis.zrevrange(
      'cart:top_products',
      0,
      4,
      'WITHSCORES'
    );
    const topProducts = [];
    for (let i = 0; i < topProductsData.length; i += 2) {
      topProducts.push({
        productId: topProductsData[i],
        count: parseInt(topProductsData[i + 1], 10),
      });
    }

    // Get recent events (last 10)
    const recentEventsData = await redis.xrevrange(STREAM_KEY, '+', '-', 'COUNT', 10);
    const recentEvents: CartEvent[] = recentEventsData.map((entry: [string, string[]]) => {
      const fields = entry[1];
      return {
        type: fields[1] as CartEvent['type'],
        userId: fields[3],
        productId: fields[5] || undefined,
        quantity: fields[7] ? parseInt(fields[7], 10) : undefined,
        value: fields[9] ? parseInt(fields[9], 10) : undefined,
        timestamp: fields[11],
      };
    });

    // Calculate total cart value (mock for now)
    const cartValue = topProducts.reduce((sum, p) => sum + p.count * 2999, 0);

    return {
      totalEvents: streamInfo,
      activeUsers,
      cartValue,
      topProducts,
      recentEvents,
    };
  } catch (error) {
    console.error('[Analytics] Failed to get stats:', error);
    return {
      totalEvents: 0,
      activeUsers: 0,
      cartValue: 0,
      topProducts: [],
      recentEvents: [],
    };
  }
}

/**
 * Subscribe to cart events stream
 */
export async function subscribeToEvents(
  callback: (event: CartEvent) => void,
  lastId = '$'
): Promise<void> {
  const redis = getRedisClient();

  try {
    while (true) {
      const results = await redis.xread('BLOCK', 5000, 'STREAMS', STREAM_KEY, lastId);

      if (results && results.length > 0) {
        const streamData = results[0];
        const events = streamData[1];

        for (const entry of events) {
          lastId = entry[0];
          const fields = entry[1];

          const event: CartEvent = {
            type: fields[1] as CartEvent['type'],
            userId: fields[3],
            productId: fields[5] || undefined,
            quantity: fields[7] ? parseInt(fields[7], 10) : undefined,
            value: fields[9] ? parseInt(fields[9], 10) : undefined,
            timestamp: fields[11],
          };

          callback(event);
        }
      }
    }
  } catch (error) {
    console.error('[Analytics] Stream subscription error:', error);
  }
}
