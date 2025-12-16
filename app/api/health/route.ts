/**
 * GET /api/health - Health check endpoint
 */

import { NextResponse } from 'next/server';
import { isRedisHealthy } from '@/backend/src/redis/client';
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

interface HealthStatus {
  status: 'healthy' | 'degraded' | 'unhealthy';
  services: {
    api: 'up' | 'down';
    redis: 'up' | 'down';
  };
  uptime: number;
  timestamp: string;
}

/**
 * GET handler for health check
 */
export async function GET() {
  const meta = generateMeta();

  try {
    // Check Redis health
    const redisHealthy = await isRedisHealthy();

    const healthStatus: HealthStatus = {
      status: redisHealthy ? 'healthy' : 'degraded',
      services: {
        api: 'up',
        redis: redisHealthy ? 'up' : 'down',
      },
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
    };

    if (!redisHealthy) {
      const errorResponse: ApiErrorResponse = {
        success: false,
        error: 'SERVICE_DEGRADED',
        message: 'Redis is unavailable',
        details: healthStatus,
        meta,
      };

      return NextResponse.json(errorResponse, { status: 503 });
    }

    const successResponse: ApiSuccessResponse<HealthStatus> = {
      success: true,
      data: healthStatus,
      meta,
    };

    return NextResponse.json(successResponse, { status: 200 });
  } catch (error: unknown) {
    const err = error as Error;

    console.error('[GET /api/health] Health check failed:', err);

    const errorResponse: ApiErrorResponse = {
      success: false,
      error: 'HEALTH_CHECK_FAILED',
      message: 'Health check failed',
      details: {
        status: 'unhealthy',
        services: {
          api: 'up',
          redis: 'unknown',
        },
        error: err.message,
      },
      meta,
    };

    return NextResponse.json(errorResponse, { status: 503 });
  }
}
