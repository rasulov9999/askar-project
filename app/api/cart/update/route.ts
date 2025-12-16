/**
 * PUT /api/cart/update - Update item quantity in cart
 */

import { NextRequest, NextResponse } from 'next/server';
import { updateCartItemQuantity } from '@/backend/src/services/cart.service';
import { updateCartItemSchema } from '@/backend/src/validation/cart.schemas';
import { ApiSuccessResponse, ApiErrorResponse } from '@/shared/types/api.types';
import { Cart } from '@/shared/types/cart.types';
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
 * PUT handler for updating cart item quantity
 */
export async function PUT(request: NextRequest) {
  const meta = generateMeta();

  try {
    // Parse request body
    const body = await request.json();

    // Validate with Zod
    const validationResult = updateCartItemSchema.safeParse(body);

    if (!validationResult.success) {
      const errorMessage = validationResult.error.issues
        .map((err) => `${err.path.join('.')}: ${err.message}`)
        .join(', ');

      const errorResponse: ApiErrorResponse = {
        success: false,
        error: 'VALIDATION_ERROR',
        message: errorMessage,
        details: validationResult.error.issues,
        meta,
      };

      return NextResponse.json(errorResponse, { status: 400 });
    }

    const { userId, productId, quantity } = validationResult.data;

    // Update quantity via service
    const cart = await updateCartItemQuantity(userId, productId, quantity);

    const successResponse: ApiSuccessResponse<Cart> = {
      success: true,
      data: cart,
      message:
        quantity === 0
          ? 'Item removed from cart'
          : 'Cart updated successfully',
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
    console.error('[PUT /api/cart/update] Unexpected error:', err);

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
