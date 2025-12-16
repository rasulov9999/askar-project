/**
 * GET /api/analytics/stats - Get real-time analytics statistics
 */

import { NextResponse } from 'next/server';
import { getAnalyticsStats } from '@/backend/src/services/analytics.service';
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
 * GET handler for analytics statistics
 */
export async function GET() {
  const meta = generateMeta();

  try {
    const stats = await getAnalyticsStats();

    const successResponse: ApiSuccessResponse<typeof stats> = {
      success: true,
      data: stats,
      message: 'Analytics statistics retrieved successfully',
      meta,
    };

    return NextResponse.json(successResponse, { status: 200 });
  } catch (error: unknown) {
    const err = error as Error;

    console.error('[GET /api/analytics/stats] Error:', err);

    const errorResponse: ApiErrorResponse = {
      success: false,
      error: 'ANALYTICS_ERROR',
      message: 'Failed to retrieve analytics statistics',
      details: process.env.NODE_ENV === 'development' ? err.message : undefined,
      meta,
    };

    return NextResponse.json(errorResponse, { status: 500 });
  }
}
