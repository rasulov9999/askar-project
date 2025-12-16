/**
 * API Client for Cart Service
 * Handles all HTTP requests to backend API
 */

import { Cart, CartItem } from '@/shared/types/cart.types';
import { ApiSuccessResponse, ApiErrorResponse } from '@/shared/types/api.types';

// Use relative URLs since API routes are on the same origin
const API_BASE_URL = '';

/**
 * Custom error class for API errors
 */
export class ApiError extends Error {
  constructor(
    message: string,
    public statusCode: number,
    public errorCode: string,
    public details?: unknown
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/**
 * Handle API response and errors
 */
async function handleResponse<T>(response: Response): Promise<T> {
  const data = await response.json();

  if (!response.ok) {
    const errorData = data as ApiErrorResponse;
    throw new ApiError(
      errorData.message,
      response.status,
      errorData.error,
      errorData.details
    );
  }

  const successData = data as ApiSuccessResponse<T>;
  return successData.data;
}

/**
 * Add item to cart
 */
export async function addToCart(params: {
  userId: string;
  productId: string;
  name: string;
  quantity: number;
  price: number;
  image?: string;
  attributes?: Record<string, unknown>;
}): Promise<Cart> {
  const response = await fetch(`${API_BASE_URL}/api/cart`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(params),
  });

  return handleResponse<Cart>(response);
}

/**
 * Get user's cart
 */
export async function getCart(userId: string): Promise<Cart | null> {
  const response = await fetch(`${API_BASE_URL}/api/cart/${userId}`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
  });

  return handleResponse<Cart | null>(response);
}

/**
 * Update item quantity
 */
export async function updateCartItem(params: {
  userId: string;
  productId: string;
  quantity: number;
}): Promise<Cart> {
  const response = await fetch(`${API_BASE_URL}/api/cart/update`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(params),
  });

  return handleResponse<Cart>(response);
}

/**
 * Remove item from cart
 */
export async function removeFromCart(
  userId: string,
  productId: string
): Promise<Cart> {
  const response = await fetch(
    `${API_BASE_URL}/api/cart/${userId}/${productId}`,
    {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
      },
    }
  );

  return handleResponse<Cart>(response);
}

/**
 * Clear entire cart
 */
export async function clearCart(userId: string): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/api/cart/${userId}/clear`, {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
    },
  });

  await handleResponse<null>(response);
}

/**
 * Health check
 */
export async function healthCheck(): Promise<{
  status: string;
  services: Record<string, string>;
}> {
  const response = await fetch(`${API_BASE_URL}/api/health`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
  });

  return handleResponse(response);
}
