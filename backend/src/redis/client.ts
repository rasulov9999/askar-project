/**
 * Redis Client Configuration
 * Using ioredis for connection pooling and better TypeScript support
 * Falls back to in-memory storage if Redis is unavailable
 */

import Redis from 'ioredis';
import { getMemoryStorage } from './memory-storage';

// Use globalThis to ensure singleton across all modules and hot reloads
declare global {
  // eslint-disable-next-line no-var, @typescript-eslint/no-explicit-any
  var __redisClient: Redis | any;
  // eslint-disable-next-line no-var
  var __useMemoryFallback: boolean;
  // eslint-disable-next-line no-var
  var __connectionAttempted: boolean;
}

// Initialize global state
if (typeof globalThis.__useMemoryFallback === 'undefined') {
  globalThis.__useMemoryFallback = false;
}
if (typeof globalThis.__connectionAttempted === 'undefined') {
  globalThis.__connectionAttempted = false;
}

/**
 * Get or create Redis client instance (singleton pattern)
 * Falls back to in-memory storage if Redis is unavailable
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function getRedisClient(): Redis | any {
  // If already using memory fallback, return it
  if (globalThis.__useMemoryFallback) {
    return getMemoryStorage();
  }

  if (!globalThis.__redisClient && !globalThis.__connectionAttempted) {
    globalThis.__connectionAttempted = true;
    const redisUrl = process.env.REDIS_URL;

    // Check if Redis should be skipped entirely
    if (process.env.USE_MEMORY_STORAGE === 'true') {
      console.log('[Storage] Using in-memory storage (USE_MEMORY_STORAGE=true)');
      globalThis.__useMemoryFallback = true;
      return getMemoryStorage();
    }

    try {
      if (!redisUrl) {
        // Fallback to individual environment variables
        const config = {
          host: process.env.REDIS_HOST || 'localhost',
          port: parseInt(process.env.REDIS_PORT || '6379', 10),
          password: process.env.REDIS_PASSWORD || undefined,
          db: parseInt(process.env.REDIS_DB || '0', 10),
          retryStrategy: (times: number) => {
            // Only retry 2 times, then switch to memory fallback
            if (times > 2) {
              console.warn('[Redis] Max retries reached, switching to in-memory fallback');
              globalThis.__useMemoryFallback = true;
              return null; // Stop retrying
            }
            return Math.min(times * 100, 500); // Faster retry (100ms, 200ms)
          },
          maxRetriesPerRequest: 1,
          enableReadyCheck: true,
          lazyConnect: false,
          connectTimeout: 2000, // 2 second timeout
          commandTimeout: 2000,
        };

        globalThis.__redisClient = new Redis(config);
      } else {
        // Use connection URL
        globalThis.__redisClient = new Redis(redisUrl, {
          retryStrategy: (times: number) => {
            if (times > 2) {
              console.warn('[Redis] Max retries reached, switching to in-memory fallback');
              globalThis.__useMemoryFallback = true;
              return null;
            }
            return Math.min(times * 100, 500);
          },
          maxRetriesPerRequest: 1,
          connectTimeout: 2000,
          commandTimeout: 2000,
        });
      }

      // Error handling - switch to memory fallback on connection errors
      globalThis.__redisClient.on('error', (err: Error) => {
        console.error('[Redis] Connection error:', err.message);
        if (!globalThis.__useMemoryFallback && (
          err.message.includes('ECONNREFUSED') ||
          err.message.includes('ETIMEDOUT') ||
          err.message.includes('ENOTFOUND')
        )) {
          console.warn('[Redis] Switching to in-memory fallback due to connection error');
          globalThis.__useMemoryFallback = true;
        }
      });

      globalThis.__redisClient.on('connect', () => {
        console.log('[Redis] Connected successfully');
        globalThis.__useMemoryFallback = false;
      });

      globalThis.__redisClient.on('ready', () => {
        console.log('[Redis] Ready to accept commands');
      });

    } catch (error) {
      console.error('[Redis] Failed to initialize, using in-memory fallback:', error);
      globalThis.__useMemoryFallback = true;
      return getMemoryStorage();
    }
  }

  // Return memory storage if fallback is active
  if (globalThis.__useMemoryFallback) {
    return getMemoryStorage();
  }

  return globalThis.__redisClient;
}

/**
 * Force use of memory storage (useful for testing or when Redis is known to be unavailable)
 */
export function forceMemoryStorage(): void {
  globalThis.__useMemoryFallback = true;
  console.log('[Storage] Forced to use in-memory storage');
}

/**
 * Check if currently using memory fallback
 */
export function isUsingMemoryFallback(): boolean {
  return globalThis.__useMemoryFallback;
}

/**
 * Check if Redis is connected and healthy
 */
export async function isRedisHealthy(): Promise<boolean> {
  try {
    const client = getRedisClient();
    const pong = await client.ping();
    return pong === 'PONG';
  } catch (error) {
    console.error('[Redis] Health check failed:', error);
    return false;
  }
}

/**
 * Close Redis connection (for graceful shutdown)
 */
export async function closeRedisConnection(): Promise<void> {
  if (globalThis.__redisClient && !globalThis.__useMemoryFallback) {
    await globalThis.__redisClient.quit();
    globalThis.__redisClient = undefined;
  }
  globalThis.__connectionAttempted = false;
}

/**
 * Reset connection state (useful for testing)
 */
export function resetConnectionState(): void {
  globalThis.__redisClient = undefined;
  globalThis.__connectionAttempted = false;
  globalThis.__useMemoryFallback = false;
}
