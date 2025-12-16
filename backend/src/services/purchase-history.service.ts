/**
 * Purchase History Service
 * Manages order history and purchases
 */

import { getRedisClient } from '../redis/client';
import { Cart, Order, PurchaseHistory, OrderItem } from '@/shared/types/cart.types';
import { randomUUID } from 'crypto';

const ORDERS_KEY_PREFIX = 'orders:';
const ORDER_KEY_PREFIX = 'order:';

/**
 * Create order from cart (checkout)
 */
export async function createOrderFromCart(cart: Cart): Promise<Order> {
  const redis = getRedisClient();
  const orderId = `order-${randomUUID().slice(0, 8)}`;
  const now = new Date().toISOString();

  const orderItems: OrderItem[] = cart.items.map(item => ({
    productId: item.productId,
    name: item.name,
    quantity: item.quantity,
    price: item.price,
    image: item.image,
  }));

  const order: Order = {
    orderId,
    userId: cart.userId,
    items: orderItems,
    total: cart.total,
    status: 'completed',
    createdAt: now,
  };

  try {
    // Store order
    await redis.hset(`${ORDER_KEY_PREFIX}${orderId}`, {
      data: JSON.stringify(order),
    });

    // Add order ID to user's order list
    await redis.sadd(`${ORDERS_KEY_PREFIX}${cart.userId}`, orderId);

    console.log(`[PurchaseHistory] Created order ${orderId} for user ${cart.userId}`);
    return order;
  } catch (error) {
    console.error('[PurchaseHistory] Failed to create order:', error);
    throw error;
  }
}

/**
 * Get order by ID
 */
export async function getOrder(orderId: string): Promise<Order | null> {
  const redis = getRedisClient();

  try {
    const data = await redis.hget(`${ORDER_KEY_PREFIX}${orderId}`, 'data');
    if (!data) return null;
    return JSON.parse(data);
  } catch (error) {
    console.error('[PurchaseHistory] Failed to get order:', error);
    return null;
  }
}

/**
 * Get user's purchase history
 */
export async function getPurchaseHistory(userId: string): Promise<PurchaseHistory> {
  const redis = getRedisClient();

  try {
    // Get all order IDs for user
    const orderIds = await redis.smembers(`${ORDERS_KEY_PREFIX}${userId}`);

    const orders: Order[] = [];
    let totalSpent = 0;

    // Fetch each order
    for (const orderId of orderIds) {
      const order = await getOrder(orderId);
      if (order) {
        orders.push(order);
        totalSpent += order.total;
      }
    }

    // Sort by date (newest first)
    orders.sort((a, b) =>
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

    return {
      userId,
      orders,
      totalOrders: orders.length,
      totalSpent,
    };
  } catch (error) {
    console.error('[PurchaseHistory] Failed to get purchase history:', error);
    return {
      userId,
      orders: [],
      totalOrders: 0,
      totalSpent: 0,
    };
  }
}

/**
 * Add demo orders for testing
 */
export async function addDemoOrders(userId: string): Promise<void> {
  const redis = getRedisClient();

  const demoOrders: Order[] = [
    {
      orderId: 'order-demo-001',
      userId,
      items: [
        { productId: 'prod-1', name: 'Wireless Headphones', quantity: 1, price: 7999, image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=200' },
        { productId: 'prod-2', name: 'Phone Case', quantity: 2, price: 1999, image: 'https://images.unsplash.com/photo-1601784551446-20c9e07cdbdb?w=200' },
      ],
      total: 11997,
      status: 'completed',
      createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
    },
    {
      orderId: 'order-demo-002',
      userId,
      items: [
        { productId: 'prod-3', name: 'Smart Watch', quantity: 1, price: 19999, image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=200' },
      ],
      total: 19999,
      status: 'completed',
      createdAt: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString(),
    },
    {
      orderId: 'order-demo-003',
      userId,
      items: [
        { productId: 'prod-4', name: 'Bluetooth Speaker', quantity: 1, price: 4999, image: 'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=200' },
        { productId: 'prod-5', name: 'USB-C Cable', quantity: 3, price: 999, image: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=200' },
      ],
      total: 7996,
      status: 'completed',
      createdAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
    },
  ];

  try {
    for (const order of demoOrders) {
      await redis.hset(`${ORDER_KEY_PREFIX}${order.orderId}`, {
        data: JSON.stringify(order),
      });
      await redis.sadd(`${ORDERS_KEY_PREFIX}${userId}`, order.orderId);
    }
    console.log(`[PurchaseHistory] Added demo orders for user ${userId}`);
  } catch (error) {
    console.error('[PurchaseHistory] Failed to add demo orders:', error);
  }
}
