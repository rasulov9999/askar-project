/**
 * Cart Service - Business Logic Layer
 * Handles all cart operations with Redis storage
 */

import { getRedisClient } from '../redis/client';
import { Cart, CartItem } from '@/shared/types/cart.types';
import { CART_LIMITS, CACHE_TTL } from '@/shared/constants/limits';
import { trackEvent } from './analytics.service';

/**
 * Generate Redis key for user's cart
 */
function getCartKey(userId: string): string {
  return `cart:${userId}`;
}

/**
 * Add item to cart or update quantity if already exists
 */
export async function addToCart(
  userId: string,
  item: Omit<CartItem, 'addedAt'>
): Promise<Cart> {
  const redis = getRedisClient();
  const cartKey = getCartKey(userId);

  // Get existing cart
  const existingCartData = await redis.hgetall(cartKey);

  let cart: Cart;
  const now = new Date().toISOString();

  if (existingCartData.items) {
    // Cart exists - parse and update
    const items: CartItem[] = JSON.parse(existingCartData.items);

    // Check if item already exists
    const existingItemIndex = items.findIndex(
      (i) => i.productId === item.productId
    );

    if (existingItemIndex >= 0) {
      // Update quantity of existing item
      items[existingItemIndex].quantity += item.quantity;
    } else {
      // Check cart limit before adding new item
      if (items.length >= CART_LIMITS.MAX_ITEMS) {
        throw new Error(`CART_LIMIT_EXCEEDED:Cannot add more than ${CART_LIMITS.MAX_ITEMS} different items to cart`);
      }

      // Add new item
      items.push({
        ...item,
        addedAt: now,
      });
    }

    // Calculate totals
    const total = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
    const itemCount = items.reduce((sum, i) => sum + i.quantity, 0);

    cart = {
      userId,
      items,
      total,
      itemCount,
      createdAt: existingCartData.createdAt,
      updatedAt: now,
    };
  } else {
    // New cart
    const newItem: CartItem = {
      ...item,
      addedAt: now,
    };

    cart = {
      userId,
      items: [newItem],
      total: item.price * item.quantity,
      itemCount: item.quantity,
      createdAt: now,
      updatedAt: now,
    };
  }

  // Save to Redis
  await redis.hset(cartKey, {
    items: JSON.stringify(cart.items),
    total: cart.total.toString(),
    itemCount: cart.itemCount.toString(),
    createdAt: cart.createdAt,
    updatedAt: cart.updatedAt,
  });

  // Set TTL
  await redis.expire(cartKey, CACHE_TTL.CART_ACTIVE);

  // Track analytics event
  await trackEvent({
    type: 'add',
    userId,
    productId: item.productId,
    quantity: item.quantity,
    value: item.price * item.quantity,
    timestamp: now,
  });

  return cart;
}

/**
 * Get user's cart
 */
export async function getCart(userId: string): Promise<Cart | null> {
  const redis = getRedisClient();
  const cartKey = getCartKey(userId);

  const cartData = await redis.hgetall(cartKey);

  if (!cartData.items) {
    return null;
  }

  const cart = {
    userId,
    items: JSON.parse(cartData.items),
    total: parseInt(cartData.total, 10),
    itemCount: parseInt(cartData.itemCount, 10),
    createdAt: cartData.createdAt,
    updatedAt: cartData.updatedAt,
  };

  // Track analytics event
  await trackEvent({
    type: 'view',
    userId,
    value: cart.total,
    timestamp: new Date().toISOString(),
  });

  return cart;
}

/**
 * Update item quantity in cart
 */
export async function updateCartItemQuantity(
  userId: string,
  productId: string,
  quantity: number
): Promise<Cart> {
  const redis = getRedisClient();
  const cartKey = getCartKey(userId);

  const existingCartData = await redis.hgetall(cartKey);

  if (!existingCartData.items) {
    throw new Error('CART_NOT_FOUND:Cart not found');
  }

  const items: CartItem[] = JSON.parse(existingCartData.items);
  const itemIndex = items.findIndex((i) => i.productId === productId);

  if (itemIndex === -1) {
    throw new Error('ITEM_NOT_FOUND:Item not found in cart');
  }

  if (quantity === 0) {
    // Remove item
    items.splice(itemIndex, 1);
  } else {
    // Update quantity
    items[itemIndex].quantity = quantity;
  }

  const now = new Date().toISOString();
  const total = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const itemCount = items.reduce((sum, i) => sum + i.quantity, 0);

  const cart: Cart = {
    userId,
    items,
    total,
    itemCount,
    createdAt: existingCartData.createdAt,
    updatedAt: now,
  };

  if (items.length === 0) {
    // Cart is empty - set shorter TTL
    await redis.del(cartKey);
  } else {
    // Save updated cart
    await redis.hset(cartKey, {
      items: JSON.stringify(cart.items),
      total: cart.total.toString(),
      itemCount: cart.itemCount.toString(),
      createdAt: cart.createdAt,
      updatedAt: cart.updatedAt,
    });
    await redis.expire(cartKey, CACHE_TTL.CART_ACTIVE);
  }

  // Track analytics event
  const eventType = quantity === 0 ? 'remove' : 'update';
  await trackEvent({
    type: eventType,
    userId,
    productId,
    quantity,
    value: cart.total,
    timestamp: now,
  });

  return cart;
}

/**
 * Remove item from cart
 */
export async function removeFromCart(
  userId: string,
  productId: string
): Promise<Cart> {
  return updateCartItemQuantity(userId, productId, 0);
}

/**
 * Clear entire cart
 */
export async function clearCart(userId: string): Promise<void> {
  const redis = getRedisClient();
  const cartKey = getCartKey(userId);
  await redis.del(cartKey);

  // Track analytics event
  await trackEvent({
    type: 'clear',
    userId,
    timestamp: new Date().toISOString(),
  });
}
