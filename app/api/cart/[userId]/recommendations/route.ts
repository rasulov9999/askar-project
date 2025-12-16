/**
 * GET /api/cart/:userId/recommendations - Get AI-powered product recommendations
 */

import { NextRequest, NextResponse } from 'next/server';
import { getCart } from '@/backend/src/services/cart.service';
import { generateRecommendations } from '@/backend/src/services/ai-recommendations.service';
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
 * GET handler for AI recommendations
 */
export async function GET(
  request: NextRequest,
  context: { params: Promise<{ userId: string }> }
) {
  const meta = generateMeta();

  try {
    const { userId } = await context.params;

    // Get user's cart
    const cart = await getCart(userId);

    if (!cart || cart.items.length === 0) {
      const errorResponse: ApiErrorResponse = {
        success: false,
        error: 'CART_EMPTY',
        message: 'Cannot generate recommendations for empty cart',
        meta,
      };
      return NextResponse.json(errorResponse, { status: 400 });
    }

    // Check if API key is configured
    if (!process.env.ANTHROPIC_API_KEY) {
      const errorResponse: ApiErrorResponse = {
        success: false,
        error: 'AI_NOT_CONFIGURED',
        message: 'AI recommendations are not configured',
        meta,
      };
      return NextResponse.json(errorResponse, { status: 503 });
    }

    // Generate recommendations using AI
    const recommendations = await generateRecommendations(cart);

    const successResponse: ApiSuccessResponse<typeof recommendations> = {
      success: true,
      data: recommendations,
      message: 'Recommendations generated successfully',
      meta,
    };

    return NextResponse.json(successResponse, { status: 200 });
  } catch (error: unknown) {
    const err = error as Error;

    console.error('[GET /api/cart/:userId/recommendations] Error:', err);

    const errorResponse: ApiErrorResponse = {
      success: false,
      error: 'AI_ERROR',
      message: 'Failed to generate recommendations',
      details: process.env.NODE_ENV === 'development' ? err.message : undefined,
      meta,
    };

    return NextResponse.json(errorResponse, { status: 500 });
  }
}
