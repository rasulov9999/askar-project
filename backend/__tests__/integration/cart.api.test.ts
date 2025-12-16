/**
 * Integration Tests for Cart API
 * Following TDD RED Phase - These tests MUST fail initially!
 *
 * @jest-environment node
 */

import { describe, it, expect, beforeEach } from '@jest/globals';

describe('POST /api/cart', () => {
  const validCartItem = {
    userId: 'test-user-123',
    productId: 'prod-001',
    name: 'Test Product',
    quantity: 2,
    price: 1999, // in cents ($19.99)
  };

  beforeEach(() => {
    // Clear any existing cart data before each test
    // TODO: Implement when Redis is ready
  });

  describe('Success Cases', () => {
    it('should add new item to cart and return 201', async () => {
      // Arrange
      const requestBody = validCartItem;

      // Act
      const response = await fetch('http://localhost:3000/api/cart', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody),
      });

      const data = await response.json();

      // Assert
      expect(response.status).toBe(201);
      expect(data.success).toBe(true);
      expect(data.data).toHaveProperty('userId', validCartItem.userId);
      expect(data.data).toHaveProperty('items');
      expect(data.data.items).toHaveLength(1);
      expect(data.data.items[0]).toMatchObject({
        productId: validCartItem.productId,
        name: validCartItem.name,
        quantity: validCartItem.quantity,
        price: validCartItem.price,
      });
      expect(data.data).toHaveProperty('total', 3998); // 1999 * 2
      expect(data.data).toHaveProperty('itemCount', 2);
      expect(data.message).toBe('Item added to cart successfully');
      expect(data.meta).toHaveProperty('timestamp');
      expect(data.meta).toHaveProperty('requestId');
    });

    it('should increase quantity when adding duplicate item', async () => {
      // Arrange - Add item first time
      await fetch('http://localhost:3000/api/cart', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(validCartItem),
      });

      // Act - Add same item again
      const response = await fetch('http://localhost:3000/api/cart', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...validCartItem, quantity: 3 }),
      });

      const data = await response.json();

      // Assert
      expect(response.status).toBe(201);
      expect(data.data.items).toHaveLength(1);
      expect(data.data.items[0].quantity).toBe(5); // 2 + 3
      expect(data.data.total).toBe(9995); // 1999 * 5
      expect(data.data.itemCount).toBe(5);
    });
  });

  describe('Validation Errors', () => {
    it('should return 400 when userId is missing', async () => {
      // Arrange
      const invalidData = { ...validCartItem };
      delete (invalidData as any).userId;

      // Act
      const response = await fetch('http://localhost:3000/api/cart', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(invalidData),
      });

      const data = await response.json();

      // Assert
      expect(response.status).toBe(400);
      expect(data.success).toBe(false);
      expect(data.error).toBe('VALIDATION_ERROR');
      expect(data.message).toContain('User ID');
    });

    it('should return 400 when quantity is negative', async () => {
      // Arrange
      const invalidData = { ...validCartItem, quantity: -1 };

      // Act
      const response = await fetch('http://localhost:3000/api/cart', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(invalidData),
      });

      const data = await response.json();

      // Assert
      expect(response.status).toBe(400);
      expect(data.success).toBe(false);
      expect(data.error).toBe('VALIDATION_ERROR');
      expect(data.message).toContain('quantity');
    });

    it('should return 400 when quantity exceeds 999', async () => {
      // Arrange
      const invalidData = { ...validCartItem, quantity: 1000 };

      // Act
      const response = await fetch('http://localhost:3000/api/cart', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(invalidData),
      });

      const data = await response.json();

      // Assert
      expect(response.status).toBe(400);
      expect(data.success).toBe(false);
      expect(data.error).toBe('VALIDATION_ERROR');
    });

    it('should return 400 when price is negative', async () => {
      // Arrange
      const invalidData = { ...validCartItem, price: -100 };

      // Act
      const response = await fetch('http://localhost:3000/api/cart', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(invalidData),
      });

      const data = await response.json();

      // Assert
      expect(response.status).toBe(400);
      expect(data.success).toBe(false);
      expect(data.error).toBe('VALIDATION_ERROR');
    });
  });

  describe('Business Logic Errors', () => {
    it('should return 409 when cart limit of 50 items is exceeded', async () => {
      // Arrange - Add 50 different items first
      for (let i = 0; i < 50; i++) {
        await fetch('http://localhost:3000/api/cart', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...validCartItem,
            productId: `prod-${i.toString().padStart(3, '0')}`,
          }),
        });
      }

      // Act - Try to add 51st item
      const response = await fetch('http://localhost:3000/api/cart', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...validCartItem,
          productId: 'prod-051',
        }),
      });

      const data = await response.json();

      // Assert
      expect(response.status).toBe(409);
      expect(data.success).toBe(false);
      expect(data.error).toBe('CART_LIMIT_EXCEEDED');
      expect(data.message).toContain('50');
    });
  });
});
