/**
 * POST /api/cart - Add item to cart
 */

import { NextRequest, NextResponse } from 'next/server';
import { addToCart } from '@/backend/src/services/cart.service';
import { addToCartSchema } from '@/backend/src/validation/cart.schemas';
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
 * POST handler for adding items to cart
 */
export async function POST(request: NextRequest) {
  const meta = generateMeta();

  try {
    // Parse request body
    const body = await request.json();

    // Validate with Zod
    const validationResult = addToCartSchema.safeParse(body);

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

    const { userId, productId, name, quantity, price, image, attributes } =
      validationResult.data;

    // Add to cart via service
    const cart = await addToCart(userId, {
      productId,
      name,
      quantity,
      price,
      image,
      attributes,
    });

    const successResponse: ApiSuccessResponse<Cart> = {
      success: true,
      data: cart,
      message: 'Item added to cart successfully',
      meta,
    };

    return NextResponse.json(successResponse, { status: 201 });
  } catch (error: unknown) {
    const err = error as Error;

    // Handle business logic errors
    if (err.message?.startsWith('CART_LIMIT_EXCEEDED:')) {
      const errorResponse: ApiErrorResponse = {
        success: false,
        error: 'CART_LIMIT_EXCEEDED',
        message: err.message.split(':')[1],
        meta,
      };
      return NextResponse.json(errorResponse, { status: 409 });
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
    console.error('[POST /api/cart] Unexpected error:', err);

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
