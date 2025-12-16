/**
 * DELETE /api/cart/:userId/:productId - Remove item from cart
 */

import { NextRequest, NextResponse } from 'next/server';
import { removeFromCart } from '@/backend/src/services/cart.service';
import { ApiSuccessResponse, ApiErrorResponse } from '@/shared/types/api.types';
import { Cart } from '@/shared/types/cart.types';
import { randomUUID } from 'crypto';
import { userIdSchema, productIdSchema } from '@/backend/src/validation/cart.schemas';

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
 * DELETE handler for removing item from cart
 */
export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ userId: string; productId: string }> }
) {
  const meta = generateMeta();

  try {
    const { userId, productId } = await context.params;

    // Validate parameters
    const userIdValidation = userIdSchema.safeParse(userId);
    const productIdValidation = productIdSchema.safeParse(productId);

    if (!userIdValidation.success || !productIdValidation.success) {
      const errorResponse: ApiErrorResponse = {
        success: false,
        error: 'VALIDATION_ERROR',
        message: 'Invalid user ID or product ID',
        meta,
      };

      return NextResponse.json(errorResponse, { status: 400 });
    }

    // Remove item via service
    const cart = await removeFromCart(userId, productId);

    const successResponse: ApiSuccessResponse<Cart> = {
      success: true,
      data: cart,
      message: 'Item removed from cart successfully',
      meta,
    };

    return NextResponse.json(successResponse, { status: 200 });
  } catch (error: unknown) {
    const err = error as Error;

    // Handle cart not found
    if (err.message?.startsWith('CART_NOT_FOUND:')) {
      const errorResponse: ApiErrorResponse = {
        success: false,
        error: 'CART_NOT_FOUND',
        message: err.message.split(':')[1],
        meta,
      };
      return NextResponse.json(errorResponse, { status: 404 });
    }

    // Handle item not found
    if (err.message?.startsWith('ITEM_NOT_FOUND:')) {
      const errorResponse: ApiErrorResponse = {
        success: false,
        error: 'ITEM_NOT_FOUND',
        message: err.message.split(':')[1],
        meta,
      };
      return NextResponse.json(errorResponse, { status: 404 });
    }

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
    console.error('[DELETE /api/cart/:userId/:productId] Unexpected error:', err);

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
