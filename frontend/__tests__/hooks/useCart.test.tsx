/**
 * Unit Tests for useCart Hook
 * Tests React Query integration and optimistic updates
 */

import { renderHook, waitFor, act } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useCart } from '../../hooks/useCart';
import * as api from '../../lib/api-client';
import { Cart } from '@/shared/types/cart.types';
import React from 'react';

// Mock the API client
jest.mock('../../lib/api-client');

const mockedApi = api as jest.Mocked<typeof api>;

describe('useCart Hook', () => {
  let queryClient: QueryClient;

  const mockCart: Cart = {
    userId: 'user-123',
    items: [
      {
        productId: 'product-1',
        name: 'Test Product',
        quantity: 2,
        price: 1999,
        addedAt: '2024-01-01T00:00:00Z',
      },
    ],
    total: 3998,
    itemCount: 2,
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
  };

  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: {
        queries: {
          retry: false,
          gcTime: 0,
        },
        mutations: {
          retry: false,
        },
      },
    });
    jest.clearAllMocks();
  });

  afterEach(() => {
    queryClient.clear();
  });

  describe('getCart', () => {
    it('should fetch cart data on mount', async () => {
      mockedApi.getCart.mockResolvedValue(mockCart);

      const { result } = renderHook(() => useCart('user-123'), { wrapper });

      expect(result.current.isLoading).toBe(true);

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.cart).toEqual(mockCart);
      expect(mockedApi.getCart).toHaveBeenCalledWith('user-123');
    });

    it('should return null cart when not found', async () => {
      mockedApi.getCart.mockResolvedValue(null);

      const { result } = renderHook(() => useCart('user-123'), { wrapper });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.cart).toBeNull();
    });

    it('should handle fetch error', async () => {
      mockedApi.getCart.mockRejectedValue(new Error('Network error'));

      const { result } = renderHook(() => useCart('user-123'), { wrapper });

      await waitFor(() => {
        expect(result.current.error).toBeDefined();
      });
    });
  });

  describe('addToCart', () => {
    it('should add item to cart with optimistic update', async () => {
      mockedApi.getCart.mockResolvedValue(mockCart);
      mockedApi.addToCart.mockResolvedValue({
        ...mockCart,
        items: [
          ...mockCart.items,
          {
            productId: 'product-2',
            name: 'New Product',
            quantity: 1,
            price: 2999,
            addedAt: expect.any(String),
          },
        ],
        total: 6997,
        itemCount: 3,
      });

      const { result } = renderHook(() => useCart('user-123'), { wrapper });

      await waitFor(() => {
        expect(result.current.cart).toEqual(mockCart);
      });

      act(() => {
        result.current.addToCart({
          productId: 'product-2',
          name: 'New Product',
          quantity: 1,
          price: 2999,
        });
      });

      // Optimistic update should happen immediately
      await waitFor(() => {
        expect(result.current.cart?.items).toHaveLength(2);
      });
    });

    it('should increase quantity when adding existing item', async () => {
      mockedApi.getCart.mockResolvedValue(mockCart);
      mockedApi.addToCart.mockResolvedValue({
        ...mockCart,
        items: [
          {
            ...mockCart.items[0],
            quantity: 5,
          },
        ],
        total: 9995,
        itemCount: 5,
      });

      const { result } = renderHook(() => useCart('user-123'), { wrapper });

      await waitFor(() => {
        expect(result.current.cart).toEqual(mockCart);
      });

      act(() => {
        result.current.addToCart({
          productId: 'product-1',
          name: 'Test Product',
          quantity: 3,
          price: 1999,
        });
      });

      await waitFor(() => {
        expect(result.current.cart?.items[0].quantity).toBe(5);
      });
    });

    it('should rollback on API error', async () => {
      mockedApi.getCart.mockResolvedValue(mockCart);
      mockedApi.addToCart.mockRejectedValue(new Error('Server error'));

      const { result } = renderHook(() => useCart('user-123'), { wrapper });

      await waitFor(() => {
        expect(result.current.cart).toEqual(mockCart);
      });

      act(() => {
        result.current.addToCart({
          productId: 'product-2',
          name: 'New Product',
          quantity: 1,
          price: 2999,
        });
      });

      // Should rollback to original cart
      await waitFor(() => {
        expect(result.current.cart).toEqual(mockCart);
      });
    });
  });

  describe('updateQuantity', () => {
    it('should update item quantity', async () => {
      mockedApi.getCart.mockResolvedValue(mockCart);
      mockedApi.updateCartItem.mockResolvedValue({
        ...mockCart,
        items: [
          {
            ...mockCart.items[0],
            quantity: 5,
          },
        ],
        total: 9995,
        itemCount: 5,
      });

      const { result } = renderHook(() => useCart('user-123'), { wrapper });

      await waitFor(() => {
        expect(result.current.cart).toEqual(mockCart);
      });

      act(() => {
        result.current.updateQuantity({
          productId: 'product-1',
          quantity: 5,
        });
      });

      await waitFor(() => {
        expect(result.current.cart?.items[0].quantity).toBe(5);
      });
    });

    it('should remove item when quantity is 0', async () => {
      mockedApi.getCart.mockResolvedValue(mockCart);
      mockedApi.updateCartItem.mockResolvedValue({
        ...mockCart,
        items: [],
        total: 0,
        itemCount: 0,
      });

      const { result } = renderHook(() => useCart('user-123'), { wrapper });

      await waitFor(() => {
        expect(result.current.cart).toEqual(mockCart);
      });

      act(() => {
        result.current.updateQuantity({
          productId: 'product-1',
          quantity: 0,
        });
      });

      await waitFor(() => {
        expect(result.current.cart?.items).toHaveLength(0);
      });
    });
  });

  describe('removeItem', () => {
    it('should remove item from cart', async () => {
      mockedApi.getCart.mockResolvedValue(mockCart);
      mockedApi.removeFromCart.mockResolvedValue({
        ...mockCart,
        items: [],
        total: 0,
        itemCount: 0,
      });

      const { result } = renderHook(() => useCart('user-123'), { wrapper });

      await waitFor(() => {
        expect(result.current.cart).toEqual(mockCart);
      });

      act(() => {
        result.current.removeItem('product-1');
      });

      await waitFor(() => {
        expect(result.current.cart?.items).toHaveLength(0);
      });
    });

    it('should rollback on remove error', async () => {
      mockedApi.getCart.mockResolvedValue(mockCart);
      mockedApi.removeFromCart.mockRejectedValue(new Error('Server error'));

      const { result } = renderHook(() => useCart('user-123'), { wrapper });

      await waitFor(() => {
        expect(result.current.cart).toEqual(mockCart);
      });

      act(() => {
        result.current.removeItem('product-1');
      });

      // Should rollback
      await waitFor(() => {
        expect(result.current.cart?.items).toHaveLength(1);
      });
    });
  });

  describe('clearCart', () => {
    it('should clear cart', async () => {
      mockedApi.getCart.mockResolvedValue(mockCart);
      mockedApi.clearCart.mockResolvedValue(undefined);

      const { result } = renderHook(() => useCart('user-123'), { wrapper });

      await waitFor(() => {
        expect(result.current.cart).toEqual(mockCart);
      });

      act(() => {
        result.current.clearCart();
      });

      await waitFor(() => {
        expect(result.current.cart).toBeNull();
      });
    });

    it('should rollback on clear error', async () => {
      mockedApi.getCart.mockResolvedValue(mockCart);
      mockedApi.clearCart.mockRejectedValue(new Error('Server error'));

      const { result } = renderHook(() => useCart('user-123'), { wrapper });

      await waitFor(() => {
        expect(result.current.cart).toEqual(mockCart);
      });

      act(() => {
        result.current.clearCart();
      });

      // Should rollback
      await waitFor(() => {
        expect(result.current.cart).toEqual(mockCart);
      });
    });
  });

  describe('loading states', () => {
    it('should track isAdding state', async () => {
      mockedApi.getCart.mockResolvedValue(mockCart);

      let resolveAddToCart: (value: Cart) => void;
      mockedApi.addToCart.mockImplementation(
        () =>
          new Promise((resolve) => {
            resolveAddToCart = resolve;
          })
      );

      const { result } = renderHook(() => useCart('user-123'), { wrapper });

      await waitFor(() => {
        expect(result.current.cart).toEqual(mockCart);
      });

      expect(result.current.isAdding).toBe(false);

      act(() => {
        result.current.addToCart({
          productId: 'product-2',
          name: 'New Product',
          quantity: 1,
          price: 2999,
        });
      });

      // isPending updates asynchronously
      await waitFor(() => {
        expect(result.current.isAdding).toBe(true);
      });

      act(() => {
        resolveAddToCart!({
          ...mockCart,
          items: [...mockCart.items, { productId: 'product-2', name: 'New Product', quantity: 1, price: 2999, addedAt: new Date().toISOString() }],
        });
      });

      await waitFor(() => {
        expect(result.current.isAdding).toBe(false);
      });
    });
  });
});
