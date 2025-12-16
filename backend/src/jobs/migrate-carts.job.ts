/**
 * Cart Migration Cron Job
 * Runs every hour to migrate inactive carts from Redis to archive storage
 *
 * Usage:
 *   - In production: Use a cron service or Next.js API route with cron trigger
 *   - In development: Can be triggered manually via API
 */

import { migrateInactiveCarts } from '../services/hybrid-storage.service';

const MIGRATION_INTERVAL = 60 * 60 * 1000; // 1 hour in milliseconds

let migrationTimer: NodeJS.Timeout | null = null;

/**
 * Run migration job
 */
async function runMigration() {
  console.log('[Migration Job] Starting scheduled migration...');

  try {
    const migratedCount = await migrateInactiveCarts();
    console.log(`[Migration Job] Completed: ${migratedCount} carts migrated`);
  } catch (error) {
    console.error('[Migration Job] Failed:', error);
  }
}

/**
 * Start migration cron job
 */
export function startMigrationJob() {
  if (migrationTimer) {
    console.log('[Migration Job] Already running');
    return;
  }

  console.log(`[Migration Job] Starting (runs every ${MIGRATION_INTERVAL / 60000} minutes)`);

  // Run immediately on start
  runMigration();

  // Then run every hour
  migrationTimer = setInterval(runMigration, MIGRATION_INTERVAL);
}

/**
 * Stop migration cron job
 */
export function stopMigrationJob() {
  if (migrationTimer) {
    clearInterval(migrationTimer);
    migrationTimer = null;
    console.log('[Migration Job] Stopped');
  }
}

/**
 * Check if job is running
 */
export function isMigrationJobRunning(): boolean {
  return migrationTimer !== null;
}
