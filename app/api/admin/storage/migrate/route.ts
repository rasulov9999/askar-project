/**
 * POST /api/admin/storage/migrate - Manually trigger cart migration
 */

import { NextResponse } from 'next/server';
import { migrateInactiveCarts } from '@/backend/src/services/hybrid-storage.service';
import { ApiSuccessResponse, ApiErrorResponse } from '@/shared/types/api.types';
import { randomUUID } from 'crypto';

/**
 * Generate metadata for API responses
 */
function generateMeta() {
  return {
    timestamp: new Date().toISOString(),
    requestId: randomUUID(),
  };
}

/**
 * POST handler to trigger migration
 */
export async function POST() {
  const meta = generateMeta();

  try {
    console.log('[Migration] Starting manual migration...');
    const migratedCount = await migrateInactiveCarts();

    const data = {
      migratedCount,
      timestamp: new Date().toISOString(),
    };

    const successResponse: ApiSuccessResponse<typeof data> = {
      success: true,
      data,
      message: `Successfully migrated ${migratedCount} inactive cart(s) to archive storage`,
      meta,
    };

    return NextResponse.json(successResponse, { status: 200 });
  } catch (error: unknown) {
    const err = error as Error;

    console.error('[POST /api/admin/storage/migrate] Error:', err);

    const errorResponse: ApiErrorResponse = {
      success: false,
      error: 'MIGRATION_ERROR',
      message: 'Failed to migrate carts',
      details: process.env.NODE_ENV === 'development' ? err.message : undefined,
      meta,
    };

    return NextResponse.json(errorResponse, { status: 500 });
  }
}
