/**
 * Hybrid Storage Service
 * Manages cart storage across Redis (hot/active) and File System (cold/archived)
 *
 * Strategy:
 * - Active carts (< 24h old): Redis (fast, <10ms)
 * - Inactive carts (> 24h old): File storage (permanent)
 * - Auto-migration runs every hour
 */

import { promises as fs } from 'fs';
import path from 'path';
import { getRedisClient } from '../redis/client';
import { Cart } from '@/shared/types/cart.types';

const STORAGE_DIR = path.join(process.cwd(), '.storage', 'archived-carts');
const MIGRATION_AGE_THRESHOLD = 24 * 60 * 60 * 1000; // 24 hours in milliseconds

export interface StorageStats {
  redis: {
    activeCount: number;
    totalSize: number;
    avgResponseTime: number;
  };
  archive: {
    archivedCount: number;
    totalSize: number;
    oldestCart: string | null;
  };
  migration: {
    lastRun: string | null;
    totalMigrated: number;
  };
}

/**
 * Ensure storage directory exists
 */
async function ensureStorageDir(): Promise<void> {
  try {
    await fs.mkdir(STORAGE_DIR, { recursive: true });
  } catch (error) {
    console.error('[Hybrid Storage] Failed to create storage directory:', error);
  }
}

/**
 * Get cart file path
 */
function getCartFilePath(userId: string): string {
  return path.join(STORAGE_DIR, `${userId}.json`);
}

/**
 * Archive a cart to file storage
 */
export async function archiveCart(cart: Cart): Promise<void> {
  await ensureStorageDir();

  const filePath = getCartFilePath(cart.userId);
  const data = {
    ...cart,
    archivedAt: new Date().toISOString(),
  };

  try {
    await fs.writeFile(filePath, JSON.stringify(data, null, 2), 'utf-8');
    console.log(`[Hybrid Storage] Archived cart for user: ${cart.userId}`);
  } catch (error) {
    console.error('[Hybrid Storage] Failed to archive cart:', error);
    throw error;
  }
}

/**
 * Retrieve cart from file storage
 */
export async function retrieveArchivedCart(userId: string): Promise<Cart | null> {
  const filePath = getCartFilePath(userId);

  try {
    const data = await fs.readFile(filePath, 'utf-8');
    const cart = JSON.parse(data);
    // Remove archive metadata
    delete cart.archivedAt;
    return cart;
  } catch (error: any) {
    if (error.code === 'ENOENT') {
      return null; // File doesn't exist
    }
    console.error('[Hybrid Storage] Failed to retrieve archived cart:', error);
    return null;
  }
}

/**
 * Delete archived cart
 */
export async function deleteArchivedCart(userId: string): Promise<void> {
  const filePath = getCartFilePath(userId);

  try {
    await fs.unlink(filePath);
    console.log(`[Hybrid Storage] Deleted archived cart for user: ${userId}`);
  } catch (error: any) {
    if (error.code !== 'ENOENT') {
      console.error('[Hybrid Storage] Failed to delete archived cart:', error);
    }
  }
}

/**
 * Migrate inactive carts from Redis to archive storage
 */
export async function migrateInactiveCarts(): Promise<number> {
  const redis = await getRedisClient();
  let migratedCount = 0;

  try {
    // Get all cart keys from Redis
    const keys = await redis.keys('cart:*');
    const now = Date.now();

    for (const key of keys) {
      const cartData = await redis.hgetall(key);

      if (!cartData.items) continue;

      const updatedAt = new Date(cartData.updatedAt).getTime();
      const age = now - updatedAt;

      // If cart is older than threshold, migrate it
      if (age > MIGRATION_AGE_THRESHOLD) {
        const cart: Cart = {
          userId: key.replace('cart:', ''),
          items: JSON.parse(cartData.items),
          total: parseInt(cartData.total, 10),
          itemCount: parseInt(cartData.itemCount, 10),
          createdAt: cartData.createdAt,
          updatedAt: cartData.updatedAt,
        };

        // Archive to file storage
        await archiveCart(cart);

        // Remove from Redis
        await redis.del(key);

        migratedCount++;
        console.log(`[Hybrid Storage] Migrated cart: ${cart.userId} (age: ${Math.round(age / 3600000)}h)`);
      }
    }

    // Update migration metadata
    await redis.set('storage:last_migration', new Date().toISOString());
    await redis.incrby('storage:total_migrated', migratedCount);

    console.log(`[Hybrid Storage] Migration complete: ${migratedCount} carts migrated`);
  } catch (error) {
    console.error('[Hybrid Storage] Migration failed:', error);
  }

  return migratedCount;
}

/**
 * Get storage statistics
 */
export async function getStorageStats(): Promise<StorageStats> {
  const redis = await getRedisClient();

  try {
    // Redis stats
    const redisKeys = await redis.keys('cart:*');
    const activeCount = redisKeys.length;

    // Calculate Redis data size (approximate)
    let totalRedisSize = 0;
    for (const key of redisKeys) {
      const memory = await redis.memory('USAGE', key);
      totalRedisSize += memory || 0;
    }

    // Archive stats
    await ensureStorageDir();
    const files = await fs.readdir(STORAGE_DIR);
    const archivedCount = files.filter((f) => f.endsWith('.json')).length;

    let totalArchiveSize = 0;
    let oldestCartDate: Date | null = null;

    for (const file of files) {
      if (!file.endsWith('.json')) continue;

      const filePath = path.join(STORAGE_DIR, file);
      const stats = await fs.stat(filePath);
      totalArchiveSize += stats.size;

      const content = await fs.readFile(filePath, 'utf-8');
      const cart = JSON.parse(content);
      const cartDate = new Date(cart.updatedAt);

      if (!oldestCartDate || cartDate < oldestCartDate) {
        oldestCartDate = cartDate;
      }
    }

    // Migration stats
    const lastRun = await redis.get('storage:last_migration');
    const totalMigrated = await redis.get('storage:total_migrated');

    return {
      redis: {
        activeCount,
        totalSize: totalRedisSize,
        avgResponseTime: 8, // Mock: Redis is typically <10ms
      },
      archive: {
        archivedCount,
        totalSize: totalArchiveSize,
        oldestCart: oldestCartDate ? oldestCartDate.toISOString() : null,
      },
      migration: {
        lastRun,
        totalMigrated: totalMigrated ? parseInt(totalMigrated, 10) : 0,
      },
    };
  } catch (error) {
    console.error('[Hybrid Storage] Failed to get stats:', error);

    return {
      redis: {
        activeCount: 0,
        totalSize: 0,
        avgResponseTime: 0,
      },
      archive: {
        archivedCount: 0,
        totalSize: 0,
        oldestCart: null,
      },
      migration: {
        lastRun: null,
        totalMigrated: 0,
      },
    };
  }
}

/**
 * Smart cart retrieval (checks both Redis and archive)
 */
export async function getCartFromHybridStorage(userId: string): Promise<Cart | null> {
  const redis = await getRedisClient();
  const cartKey = `cart:${userId}`;

  // Try Redis first (hot storage)
  const cartData = await redis.hgetall(cartKey);

  if (cartData.items) {
    return {
      userId,
      items: JSON.parse(cartData.items),
      total: parseInt(cartData.total, 10),
      itemCount: parseInt(cartData.itemCount, 10),
      createdAt: cartData.createdAt,
      updatedAt: cartData.updatedAt,
    };
  }

  // If not in Redis, try archive (cold storage)
  const archivedCart = await retrieveArchivedCart(userId);

  if (archivedCart) {
    console.log(`[Hybrid Storage] Retrieved cart from archive: ${userId}`);

    // Optional: restore to Redis for faster future access
    await redis.hset(cartKey, {
      items: JSON.stringify(archivedCart.items),
      total: archivedCart.total.toString(),
      itemCount: archivedCart.itemCount.toString(),
      createdAt: archivedCart.createdAt,
      updatedAt: archivedCart.updatedAt,
    });

    // Set TTL to re-archive if not used
    await redis.expire(cartKey, 3600); // 1 hour

    return archivedCart;
  }

  return null;
}
