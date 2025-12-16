/**
 * GET /api/cart/:userId - Get user's cart
 */

import { NextRequest, NextResponse } from 'next/server';
import { getCart } from '@/backend/src/services/cart.service';
import { ApiSuccessResponse, ApiErrorResponse } from '@/shared/types/api.types';
import { Cart } from '@/shared/types/cart.types';
import { randomUUID } from 'crypto';
import { userIdSchema } from '@/backend/src/validation/cart.schemas';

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
 * GET handler for retrieving cart
 */
export async function GET(
  request: NextRequest,
  context: { params: Promise<{ userId: string }> }
) {
  const meta = generateMeta();

  try {
    const { userId } = await context.params;

    // Validate userId parameter
    const validationResult = userIdSchema.safeParse(userId);

    if (!validationResult.success) {
      const errorResponse: ApiErrorResponse = {
        success: false,
        error: 'VALIDATION_ERROR',
        message: 'Invalid user ID',
        details: validationResult.error.issues,
        meta,
      };

      return NextResponse.json(errorResponse, { status: 400 });
    }

    // Get cart from service
    const cart = await getCart(userId);

    if (!cart) {
      // Return null data when cart doesn't exist (not an error)
      const successResponse: ApiSuccessResponse<null> = {
        success: true,
        data: null,
        message: 'Cart not found',
        meta,
      };

      return NextResponse.json(successResponse, { status: 200 });
    }

    const successResponse: ApiSuccessResponse<Cart> = {
      success: true,
      data: cart,
      meta,
    };

    return NextResponse.json(successResponse, { status: 200 });
  } catch (error: unknown) {
    const err = error as Error;

    // Handle Redis connection errors
    if (err.message?.includes('Redis') || (err as NodeJS.ErrnoException).code === 'ECONNREFUSED') {
      const errorResponse: ApiErrorResponse = {
        success: false,
        error: 'STORAGE_ERROR',
        message: 'Failed to connect to storage service',
        meta,
      };
      return NextResponse.json(errorResponse, { status: 500 });
    }

    // Generic error
    console.error('[GET /api/cart/:userId] Unexpected error:', err);

    const errorResponse: ApiErrorResponse = {
      success: false,
      error: 'INTERNAL_ERROR',
      message: 'An unexpected error occurred',
      details: process.env.NODE_ENV === 'development' ? err.message : undefined,
      meta,
    };

    return NextResponse.json(errorResponse, { status: 500 });
  }
}
