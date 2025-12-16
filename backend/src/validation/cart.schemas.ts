/**
 * Zod Validation Schemas for Cart API
 */

import { z } from 'zod';
import { CART_LIMITS } from '@/shared/constants/limits';

/**
 * Schema for adding item to cart (POST /api/cart)
 */
export const addToCartSchema = z.object({
  userId: z.string().min(1, 'User ID is required'),
  productId: z.string().min(1, 'Product ID is required'),
  name: z.string().min(1, 'Product name is required'),
  quantity: z
    .number()
    .int('Quantity must be an integer')
    .min(CART_LIMITS.MIN_QUANTITY, `Quantity must be at least ${CART_LIMITS.MIN_QUANTITY}`)
    .max(CART_LIMITS.MAX_QUANTITY, `Quantity cannot exceed ${CART_LIMITS.MAX_QUANTITY}`),
  price: z
    .number()
    .int('Price must be an integer (in cents)')
    .min(CART_LIMITS.MIN_PRICE, 'Price cannot be negative'),
  image: z.string().url().optional(),
  attributes: z.record(z.string(), z.unknown()).optional(),
});

/**
 * Schema for updating item quantity (PUT /api/cart/update)
 */
export const updateCartItemSchema = z.object({
  userId: z.string().min(1, 'User ID is required'),
  productId: z.string().min(1, 'Product ID is required'),
  quantity: z
    .number()
    .int('Quantity must be an integer')
    .min(0, 'Quantity cannot be negative')
    .max(CART_LIMITS.MAX_QUANTITY, `Quantity cannot exceed ${CART_LIMITS.MAX_QUANTITY}`),
});

/**
 * Schema for userId parameter
 */
export const userIdSchema = z.string().min(1, 'User ID is required');

/**
 * Schema for productId parameter
 */
export const productIdSchema = z.string().min(1, 'Product ID is required');

export type AddToCartInput = z.infer<typeof addToCartSchema>;
export type UpdateCartItemInput = z.infer<typeof updateCartItemSchema>;
