/**
 * Unit Tests for Cart Validation Schemas
 * Tests Zod schemas for request validation
 */

import {
  addToCartSchema,
  updateCartItemSchema,
  userIdSchema,
  productIdSchema,
} from '../../src/validation/cart.schemas';

describe('Cart Validation Schemas', () => {
  describe('addToCartSchema', () => {
    const validItem = {
      userId: 'user-123',
      productId: 'product-1',
      name: 'Test Product',
      quantity: 2,
      price: 1999,
    };

    it('should validate correct input', () => {
      const result = addToCartSchema.safeParse(validItem);
      expect(result.success).toBe(true);
    });

    it('should accept optional image', () => {
      const itemWithImage = {
        ...validItem,
        image: 'https://example.com/image.jpg',
      };
      const result = addToCartSchema.safeParse(itemWithImage);
      expect(result.success).toBe(true);
    });

    it('should accept optional attributes', () => {
      const itemWithAttributes = {
        ...validItem,
        attributes: { size: 'L', color: 'Blue' },
      };
      const result = addToCartSchema.safeParse(itemWithAttributes);
      expect(result.success).toBe(true);
    });

    it('should reject missing userId', () => {
      const { userId, ...itemWithoutUserId } = validItem;
      const result = addToCartSchema.safeParse(itemWithoutUserId);
      expect(result.success).toBe(false);
    });

    it('should reject missing productId', () => {
      const { productId, ...itemWithoutProductId } = validItem;
      const result = addToCartSchema.safeParse(itemWithoutProductId);
      expect(result.success).toBe(false);
    });

    it('should reject missing name', () => {
      const { name, ...itemWithoutName } = validItem;
      const result = addToCartSchema.safeParse(itemWithoutName);
      expect(result.success).toBe(false);
    });

    it('should reject quantity less than 1', () => {
      const invalidItem = { ...validItem, quantity: 0 };
      const result = addToCartSchema.safeParse(invalidItem);
      expect(result.success).toBe(false);
    });

    it('should reject quantity greater than 999', () => {
      const invalidItem = { ...validItem, quantity: 1000 };
      const result = addToCartSchema.safeParse(invalidItem);
      expect(result.success).toBe(false);
    });

    it('should reject negative price', () => {
      const invalidItem = { ...validItem, price: -100 };
      const result = addToCartSchema.safeParse(invalidItem);
      expect(result.success).toBe(false);
    });

    it('should accept zero price', () => {
      const freeItem = { ...validItem, price: 0 };
      const result = addToCartSchema.safeParse(freeItem);
      expect(result.success).toBe(true);
    });

    it('should reject empty userId', () => {
      const invalidItem = { ...validItem, userId: '' };
      const result = addToCartSchema.safeParse(invalidItem);
      expect(result.success).toBe(false);
    });

    it('should reject empty productId', () => {
      const invalidItem = { ...validItem, productId: '' };
      const result = addToCartSchema.safeParse(invalidItem);
      expect(result.success).toBe(false);
    });
  });

  describe('updateCartItemSchema', () => {
    const validUpdate = {
      userId: 'user-123',
      productId: 'product-1',
      quantity: 5,
    };

    it('should validate correct input', () => {
      const result = updateCartItemSchema.safeParse(validUpdate);
      expect(result.success).toBe(true);
    });

    it('should accept quantity of 0 (remove item)', () => {
      const removeItem = { ...validUpdate, quantity: 0 };
      const result = updateCartItemSchema.safeParse(removeItem);
      expect(result.success).toBe(true);
    });

    it('should reject negative quantity', () => {
      const invalidUpdate = { ...validUpdate, quantity: -1 };
      const result = updateCartItemSchema.safeParse(invalidUpdate);
      expect(result.success).toBe(false);
    });

    it('should reject quantity greater than 999', () => {
      const invalidUpdate = { ...validUpdate, quantity: 1000 };
      const result = updateCartItemSchema.safeParse(invalidUpdate);
      expect(result.success).toBe(false);
    });

    it('should reject missing userId', () => {
      const { userId, ...updateWithoutUserId } = validUpdate;
      const result = updateCartItemSchema.safeParse(updateWithoutUserId);
      expect(result.success).toBe(false);
    });

    it('should reject missing productId', () => {
      const { productId, ...updateWithoutProductId } = validUpdate;
      const result = updateCartItemSchema.safeParse(updateWithoutProductId);
      expect(result.success).toBe(false);
    });
  });

  describe('userIdSchema', () => {
    it('should validate non-empty string', () => {
      const result = userIdSchema.safeParse('user-123');
      expect(result.success).toBe(true);
    });

    it('should reject empty string', () => {
      const result = userIdSchema.safeParse('');
      expect(result.success).toBe(false);
    });
  });

  describe('productIdSchema', () => {
    it('should validate non-empty string', () => {
      const result = productIdSchema.safeParse('product-123');
      expect(result.success).toBe(true);
    });

    it('should reject empty string', () => {
      const result = productIdSchema.safeParse('');
      expect(result.success).toBe(false);
    });
  });
});
