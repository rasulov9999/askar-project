/**
 * Application Constants and Limits
 */

export const CART_LIMITS = {
  MAX_ITEMS: 50,           // Maximum unique items in cart
  MAX_QUANTITY: 999,       // Maximum quantity per item
  MAX_CART_VALUE: 1000000, // Maximum cart value in cents ($10,000)
  MIN_QUANTITY: 1,
  MIN_PRICE: 0,
} as const;

export const CACHE_TTL = {
  CART_ACTIVE: 24 * 60 * 60,     // 24 hours in seconds
  CART_EMPTY: 1 * 60 * 60,       // 1 hour in seconds
  CART_ABANDONED: 30 * 24 * 60 * 60, // 30 days in seconds
} as const;

export const RATE_LIMITS = {
  REQUESTS_PER_MINUTE: 100,
  REQUESTS_PER_HOUR: 1000,
} as const;
