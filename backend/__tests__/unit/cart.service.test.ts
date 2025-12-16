/**
 * Unit Tests for Cart Service
 * Tests all cart operations with mocked Redis
 */

import {
  addToCart,
  getCart,
  updateCartItemQuantity,
  removeFromCart,
  clearCart
} from '../../src/services/cart.service';
import { getRedisClient } from '../../src/redis/client';
import { trackEvent } from '../../src/services/analytics.service';
import { CART_LIMITS, CACHE_TTL } from '@/shared/constants/limits';

// Mock Redis client
jest.mock('../../src/redis/client', () => ({
  getRedisClient: jest.fn(),
}));

// Mock analytics service
jest.mock('../../src/services/analytics.service', () => ({
  trackEvent: jest.fn(),
}));

describe('Cart Service', () => {
  let mockRedis: {
    hgetall: jest.Mock;
    hset: jest.Mock;
    expire: jest.Mock;
    del: jest.Mock;
  };

  beforeEach(() => {
    jest.clearAllMocks();

    // Setup mock Redis client
    mockRedis = {
      hgetall: jest.fn(),
      hset: jest.fn(),
      expire: jest.fn(),
      del: jest.fn(),
    };

    (getRedisClient as jest.Mock).mockReturnValue(mockRedis);
    (trackEvent as jest.Mock).mockResolvedValue(undefined);
  });

  describe('addToCart', () => {
    const userId = 'user-123';
    const mockItem = {
      productId: 'product-1',
      name: 'Test Product',
      quantity: 2,
      price: 1999,
      image: 'https://example.com/image.jpg',
    };

    it('should create a new cart with item when cart does not exist', async () => {
      mockRedis.hgetall.mockResolvedValue({});

      const result = await addToCart(userId, mockItem);

      expect(result.userId).toBe(userId);
      expect(result.items).toHaveLength(1);
      expect(result.items[0].productId).toBe(mockItem.productId);
      expect(result.items[0].name).toBe(mockItem.name);
      expect(result.items[0].quantity).toBe(mockItem.quantity);
      expect(result.items[0].price).toBe(mockItem.price);
      expect(result.total).toBe(mockItem.price * mockItem.quantity);
      expect(result.itemCount).toBe(mockItem.quantity);
      expect(result.items[0].addedAt).toBeDefined();

      expect(mockRedis.hset).toHaveBeenCalledWith(
        `cart:${userId}`,
        expect.objectContaining({
          items: expect.any(String),
          total: expect.any(String),
          itemCount: expect.any(String),
        })
      );
      expect(mockRedis.expire).toHaveBeenCalledWith(
        `cart:${userId}`,
        CACHE_TTL.CART_ACTIVE
      );
      expect(trackEvent).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'add',
          userId,
          productId: mockItem.productId,
          quantity: mockItem.quantity,
        })
      );
    });

    it('should add new item to existing cart', async () => {
      const existingItem = {
        productId: 'existing-product',
        name: 'Existing Product',
        quantity: 1,
        price: 999,
        addedAt: new Date().toISOString(),
      };

      mockRedis.hgetall.mockResolvedValue({
        items: JSON.stringify([existingItem]),
        total: '999',
        itemCount: '1',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });

      const result = await addToCart(userId, mockItem);

      expect(result.items).toHaveLength(2);
      expect(result.items.find(i => i.productId === mockItem.productId)).toBeDefined();
      expect(result.items.find(i => i.productId === existingItem.productId)).toBeDefined();
      expect(result.total).toBe(existingItem.price * existingItem.quantity + mockItem.price * mockItem.quantity);
    });

    it('should increase quantity when adding existing item', async () => {
      const existingItem = {
        productId: mockItem.productId,
        name: mockItem.name,
        quantity: 3,
        price: mockItem.price,
        addedAt: new Date().toISOString(),
      };

      mockRedis.hgetall.mockResolvedValue({
        items: JSON.stringify([existingItem]),
        total: String(existingItem.price * existingItem.quantity),
        itemCount: String(existingItem.quantity),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });

      const result = await addToCart(userId, mockItem);

      expect(result.items).toHaveLength(1);
      expect(result.items[0].quantity).toBe(existingItem.quantity + mockItem.quantity);
      expect(result.total).toBe(mockItem.price * (existingItem.quantity + mockItem.quantity));
    });

    it('should throw error when cart limit is exceeded', async () => {
      // Create 50 existing items (max limit)
      const existingItems = Array.from({ length: CART_LIMITS.MAX_ITEMS }, (_, i) => ({
        productId: `product-${i}`,
        name: `Product ${i}`,
        quantity: 1,
        price: 100,
        addedAt: new Date().toISOString(),
      }));

      mockRedis.hgetall.mockResolvedValue({
        items: JSON.stringify(existingItems),
        total: String(existingItems.length * 100),
        itemCount: String(existingItems.length),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });

      // Try to add a new (different) item
      const newItem = {
        productId: 'new-product-51',
        name: 'New Product',
        quantity: 1,
        price: 100,
      };

      await expect(addToCart(userId, newItem)).rejects.toThrow('CART_LIMIT_EXCEEDED');
    });

    it('should allow adding to existing item even when at max items', async () => {
      const existingItems = Array.from({ length: CART_LIMITS.MAX_ITEMS }, (_, i) => ({
        productId: `product-${i}`,
        name: `Product ${i}`,
        quantity: 1,
        price: 100,
        addedAt: new Date().toISOString(),
      }));

      mockRedis.hgetall.mockResolvedValue({
        items: JSON.stringify(existingItems),
        total: String(existingItems.length * 100),
        itemCount: String(existingItems.length),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });

      // Add to existing item (should work)
      const existingItemUpdate = {
        productId: 'product-0',
        name: 'Product 0',
        quantity: 5,
        price: 100,
      };

      const result = await addToCart(userId, existingItemUpdate);
      expect(result.items).toHaveLength(CART_LIMITS.MAX_ITEMS);
      expect(result.items[0].quantity).toBe(6); // 1 + 5
    });
  });

  describe('getCart', () => {
    const userId = 'user-123';

    it('should return null when cart does not exist', async () => {
      mockRedis.hgetall.mockResolvedValue({});

      const result = await getCart(userId);

      expect(result).toBeNull();
      expect(trackEvent).not.toHaveBeenCalled();
    });

    it('should return cart when it exists', async () => {
      const cartData = {
        items: JSON.stringify([
          {
            productId: 'product-1',
            name: 'Test Product',
            quantity: 2,
            price: 1999,
            addedAt: new Date().toISOString(),
          },
        ]),
        total: '3998',
        itemCount: '2',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      mockRedis.hgetall.mockResolvedValue(cartData);

      const result = await getCart(userId);

      expect(result).not.toBeNull();
      expect(result?.userId).toBe(userId);
      expect(result?.items).toHaveLength(1);
      expect(result?.total).toBe(3998);
      expect(result?.itemCount).toBe(2);
      expect(trackEvent).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'view',
          userId,
        })
      );
    });
  });

  describe('updateCartItemQuantity', () => {
    const userId = 'user-123';
    const productId = 'product-1';

    it('should update item quantity', async () => {
      const existingItem = {
        productId,
        name: 'Test Product',
        quantity: 2,
        price: 1999,
        addedAt: new Date().toISOString(),
      };

      mockRedis.hgetall.mockResolvedValue({
        items: JSON.stringify([existingItem]),
        total: String(existingItem.price * existingItem.quantity),
        itemCount: String(existingItem.quantity),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });

      const result = await updateCartItemQuantity(userId, productId, 5);

      expect(result.items[0].quantity).toBe(5);
      expect(result.total).toBe(existingItem.price * 5);
      expect(result.itemCount).toBe(5);
      expect(trackEvent).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'update',
          userId,
          productId,
          quantity: 5,
        })
      );
    });

    it('should remove item when quantity is 0', async () => {
      const existingItem = {
        productId,
        name: 'Test Product',
        quantity: 2,
        price: 1999,
        addedAt: new Date().toISOString(),
      };

      mockRedis.hgetall.mockResolvedValue({
        items: JSON.stringify([existingItem]),
        total: String(existingItem.price * existingItem.quantity),
        itemCount: String(existingItem.quantity),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });

      const result = await updateCartItemQuantity(userId, productId, 0);

      expect(result.items).toHaveLength(0);
      expect(result.total).toBe(0);
      expect(result.itemCount).toBe(0);
      expect(mockRedis.del).toHaveBeenCalledWith(`cart:${userId}`);
      expect(trackEvent).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'remove',
          userId,
          productId,
        })
      );
    });

    it('should throw error when cart does not exist', async () => {
      mockRedis.hgetall.mockResolvedValue({});

      await expect(updateCartItemQuantity(userId, productId, 5)).rejects.toThrow('CART_NOT_FOUND');
    });

    it('should throw error when item does not exist in cart', async () => {
      mockRedis.hgetall.mockResolvedValue({
        items: JSON.stringify([
          {
            productId: 'other-product',
            name: 'Other Product',
            quantity: 1,
            price: 100,
            addedAt: new Date().toISOString(),
          },
        ]),
        total: '100',
        itemCount: '1',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });

      await expect(updateCartItemQuantity(userId, productId, 5)).rejects.toThrow('ITEM_NOT_FOUND');
    });

    it('should handle multiple items and update only specific one', async () => {
      const items = [
        { productId: 'product-1', name: 'Product 1', quantity: 2, price: 1000, addedAt: new Date().toISOString() },
        { productId: 'product-2', name: 'Product 2', quantity: 3, price: 2000, addedAt: new Date().toISOString() },
      ];

      mockRedis.hgetall.mockResolvedValue({
        items: JSON.stringify(items),
        total: String(2 * 1000 + 3 * 2000),
        itemCount: '5',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });

      const result = await updateCartItemQuantity(userId, 'product-1', 10);

      expect(result.items).toHaveLength(2);
      expect(result.items.find(i => i.productId === 'product-1')?.quantity).toBe(10);
      expect(result.items.find(i => i.productId === 'product-2')?.quantity).toBe(3);
      expect(result.total).toBe(10 * 1000 + 3 * 2000);
    });
  });

  describe('removeFromCart', () => {
    const userId = 'user-123';
    const productId = 'product-1';

    it('should remove item from cart', async () => {
      const items = [
        { productId: 'product-1', name: 'Product 1', quantity: 2, price: 1000, addedAt: new Date().toISOString() },
        { productId: 'product-2', name: 'Product 2', quantity: 3, price: 2000, addedAt: new Date().toISOString() },
      ];

      mockRedis.hgetall.mockResolvedValue({
        items: JSON.stringify(items),
        total: String(2 * 1000 + 3 * 2000),
        itemCount: '5',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });

      const result = await removeFromCart(userId, productId);

      expect(result.items).toHaveLength(1);
      expect(result.items[0].productId).toBe('product-2');
      expect(result.total).toBe(3 * 2000);
    });
  });

  describe('clearCart', () => {
    const userId = 'user-123';

    it('should delete cart from Redis', async () => {
      await clearCart(userId);

      expect(mockRedis.del).toHaveBeenCalledWith(`cart:${userId}`);
      expect(trackEvent).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'clear',
          userId,
        })
      );
    });
  });
});
