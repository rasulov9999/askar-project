/**
 * GET /api/orders/[userId] - Get user's purchase history
 */

import { NextRequest, NextResponse } from 'next/server';
import { getPurchaseHistory, addDemoOrders } from '@/backend/src/services/purchase-history.service';
import { ApiSuccessResponse, ApiErrorResponse } from '@/shared/types/api.types';
import { PurchaseHistory } from '@/shared/types/cart.types';
import { randomUUID } from 'crypto';

function generateMeta() {
  return {
    timestamp: new Date().toISOString(),
    requestId: randomUUID(),
  };
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  const meta = generateMeta();
  const { userId } = await params;

  if (!userId) {
    const errorResponse: ApiErrorResponse = {
      success: false,
      error: 'VALIDATION_ERROR',
      message: 'User ID is required',
      meta,
    };
    return NextResponse.json(errorResponse, { status: 400 });
  }

  try {
    // Add demo orders if this is first time (for testing)
    const history = await getPurchaseHistory(userId);

    if (history.orders.length === 0) {
      // Add demo orders for demonstration
      await addDemoOrders(userId);
      const updatedHistory = await getPurchaseHistory(userId);

      const successResponse: ApiSuccessResponse<PurchaseHistory> = {
        success: true,
        data: updatedHistory,
        message: 'Purchase history retrieved successfully',
        meta,
      };

      return NextResponse.json(successResponse, { status: 200 });
    }

    const successResponse: ApiSuccessResponse<PurchaseHistory> = {
      success: true,
      data: history,
      message: 'Purchase history retrieved successfully',
      meta,
    };

    return NextResponse.json(successResponse, { status: 200 });
  } catch (error: unknown) {
    const err = error as Error;
    console.error('[GET /api/orders] Error:', err);

    const errorResponse: ApiErrorResponse = {
      success: false,
      error: 'INTERNAL_ERROR',
      message: 'Failed to retrieve purchase history',
      details: process.env.NODE_ENV === 'development' ? err.message : undefined,
      meta,
    };

    return NextResponse.json(errorResponse, { status: 500 });
  }
}
