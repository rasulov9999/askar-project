/**
 * API Response Types
 */

export interface ApiSuccessResponse<T = any> {
  success: true;
  data: T;
  message?: string;
  meta: {
    timestamp: string;
    requestId: string;
  };
}

export interface ApiErrorResponse {
  success: false;
  error: string;           // Error code
  message: string;         // Human-readable message
  details?: any;           // Additional error details
  meta: {
    timestamp: string;
    requestId: string;
  };
}

export type ApiResponse<T = any> = ApiSuccessResponse<T> | ApiErrorResponse;

/**
 * Error Codes
 */
export enum CartErrorCode {
  VALIDATION_ERROR = 'VALIDATION_ERROR',
  CART_NOT_FOUND = 'CART_NOT_FOUND',
  ITEM_NOT_FOUND = 'ITEM_NOT_FOUND',
  CART_LIMIT_EXCEEDED = 'CART_LIMIT_EXCEEDED',
  QUANTITY_EXCEEDED = 'QUANTITY_EXCEEDED',
  REDIS_ERROR = 'REDIS_ERROR',
  INTERNAL_ERROR = 'INTERNAL_ERROR',
  RATE_LIMIT_EXCEEDED = 'RATE_LIMIT_EXCEEDED',
}
