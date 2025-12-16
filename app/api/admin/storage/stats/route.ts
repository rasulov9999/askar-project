/**
 * GET /api/admin/storage/stats - Get hybrid storage statistics
 */

import { NextResponse } from 'next/server';
import { getStorageStats } from '@/backend/src/services/hybrid-storage.service';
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
 * GET handler for storage statistics
 */
export async function GET() {
  const meta = generateMeta();

  try {
    const stats = await getStorageStats();

    const successResponse: ApiSuccessResponse<typeof stats> = {
      success: true,
      data: stats,
      message: 'Storage statistics retrieved successfully',
      meta,
    };

    return NextResponse.json(successResponse, { status: 200 });
  } catch (error: unknown) {
    const err = error as Error;

    console.error('[GET /api/admin/storage/stats] Error:', err);

    const errorResponse: ApiErrorResponse = {
      success: false,
      error: 'STORAGE_ERROR',
      message: 'Failed to retrieve storage statistics',
      details: process.env.NODE_ENV === 'development' ? err.message : undefined,
      meta,
    };

    return NextResponse.json(errorResponse, { status: 500 });
  }
}
