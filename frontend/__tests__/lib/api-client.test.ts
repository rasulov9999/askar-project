/**
 * Unit Tests for API Client
 * Tests HTTP requests to backend API
 */

import {
  addToCart,
  getCart,
  updateCartItem,
  removeFromCart,
  clearCart,
  healthCheck,
  ApiError,
} from '../../lib/api-client';

// Mock fetch globally
global.fetch = jest.fn();

describe('API Client', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('ApiError', () => {
    it('should create error with correct properties', () => {
      const error = new ApiError('Test error', 400, 'VALIDATION_ERROR', { field: 'test' });

      expect(error.message).toBe('Test error');
      expect(error.statusCode).toBe(400);
      expect(error.errorCode).toBe('VALIDATION_ERROR');
      expect(error.details).toEqual({ field: 'test' });
      expect(error.name).toBe('ApiError');
    });
  });

  describe('addToCart', () => {
    it('should make POST request with correct parameters', async () => {
      const mockCart = {
        userId: 'user-123',
        items: [{ productId: 'product-1', name: 'Test', quantity: 1, price: 1999 }],
        total: 1999,
        itemCount: 1,
      };

      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ success: true, data: mockCart }),
      });

      const params = {
        userId: 'user-123',
        productId: 'product-1',
        name: 'Test Product',
        quantity: 1,
        price: 1999,
      };

      const result = await addToCart(params);

      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining('/api/cart'),
        expect.objectContaining({
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(params),
        })
      );
      expect(result).toEqual(mockCart);
    });

    it('should throw ApiError on failure', async () => {
      (global.fetch as jest.Mock).mockResolvedValue({
        ok: false,
        status: 400,
        json: () =>
          Promise.resolve({
            success: false,
            message: 'Validation error',
            error: 'VALIDATION_ERROR',
          }),
      });

      await expect(
        addToCart({
          userId: 'user-123',
          productId: 'product-1',
          name: 'Test',
          quantity: -1,
          price: 1999,
        })
      ).rejects.toThrow(ApiError);
    });
  });

  describe('getCart', () => {
    it('should make GET request with userId', async () => {
      const mockCart = {
        userId: 'user-123',
        items: [],
        total: 0,
        itemCount: 0,
      };

      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ success: true, data: mockCart }),
      });

      const result = await getCart('user-123');

      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining('/api/cart/user-123'),
        expect.objectContaining({ method: 'GET' })
      );
      expect(result).toEqual(mockCart);
    });

    it('should return null when cart not found', async () => {
      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ success: true, data: null }),
      });

      const result = await getCart('user-123');

      expect(result).toBeNull();
    });
  });

  describe('updateCartItem', () => {
    it('should make PUT request with correct parameters', async () => {
      const mockCart = {
        userId: 'user-123',
        items: [{ productId: 'product-1', name: 'Test', quantity: 5, price: 1999 }],
        total: 9995,
        itemCount: 5,
      };

      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ success: true, data: mockCart }),
      });

      const params = {
        userId: 'user-123',
        productId: 'product-1',
        quantity: 5,
      };

      const result = await updateCartItem(params);

      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining('/api/cart/update'),
        expect.objectContaining({
          method: 'PUT',
          body: JSON.stringify(params),
        })
      );
      expect(result).toEqual(mockCart);
    });
  });

  describe('removeFromCart', () => {
    it('should make DELETE request with correct URL', async () => {
      const mockCart = {
        userId: 'user-123',
        items: [],
        total: 0,
        itemCount: 0,
      };

      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ success: true, data: mockCart }),
      });

      const result = await removeFromCart('user-123', 'product-1');

      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining('/api/cart/user-123/product-1'),
        expect.objectContaining({ method: 'DELETE' })
      );
      expect(result).toEqual(mockCart);
    });
  });

  describe('clearCart', () => {
    it('should make DELETE request to clear endpoint', async () => {
      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ success: true, data: null }),
      });

      await clearCart('user-123');

      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining('/api/cart/user-123/clear'),
        expect.objectContaining({ method: 'DELETE' })
      );
    });
  });

  describe('healthCheck', () => {
    it('should make GET request to health endpoint', async () => {
      const mockHealth = {
        status: 'healthy',
        services: { redis: 'connected' },
      };

      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ success: true, data: mockHealth }),
      });

      const result = await healthCheck();

      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining('/api/health'),
        expect.objectContaining({ method: 'GET' })
      );
      expect(result).toEqual(mockHealth);
    });
  });
});
