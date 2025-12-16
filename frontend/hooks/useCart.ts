/**
 * useCart Hook - React Query integration for cart operations
 * Provides optimistic updates and automatic cache management
 */

'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Cart } from '@/shared/types/cart.types';
import * as api from '@/frontend/lib/api-client';

const CART_QUERY_KEY = 'cart';

/**
 * Hook for cart operations
 */
export function useCart(userId: string) {
  const queryClient = useQueryClient();

  // Get cart query
  const {
    data: cart,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: [CART_QUERY_KEY, userId],
    queryFn: () => api.getCart(userId),
    staleTime: 30000, // 30 seconds
    gcTime: 300000, // 5 minutes
  });

  // Add to cart mutation
  const addToCartMutation = useMutation({
    mutationFn: (params: {
      productId: string;
      name: string;
      quantity: number;
      price: number;
      image?: string;
      attributes?: Record<string, unknown>;
    }) => api.addToCart({ userId, ...params }),
    onMutate: async (newItem) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey: [CART_QUERY_KEY, userId] });

      // Snapshot previous value
      const previousCart = queryClient.getQueryData<Cart | null>([
        CART_QUERY_KEY,
        userId,
      ]);

      // Optimistically update cart
      if (previousCart) {
        const existingItemIndex = previousCart.items.findIndex(
          (item) => item.productId === newItem.productId
        );

        let updatedItems;
        if (existingItemIndex >= 0) {
          // Update existing item quantity
          updatedItems = [...previousCart.items];
          updatedItems[existingItemIndex] = {
            ...updatedItems[existingItemIndex],
            quantity:
              updatedItems[existingItemIndex].quantity + newItem.quantity,
          };
        } else {
          // Add new item
          updatedItems = [
            ...previousCart.items,
            {
              ...newItem,
              addedAt: new Date().toISOString(),
            },
          ];
        }

        const optimisticCart: Cart = {
          ...previousCart,
          items: updatedItems,
          total: updatedItems.reduce(
            (sum, item) => sum + item.price * item.quantity,
            0
          ),
          itemCount: updatedItems.reduce(
            (sum, item) => sum + item.quantity,
            0
          ),
          updatedAt: new Date().toISOString(),
        };

        queryClient.setQueryData([CART_QUERY_KEY, userId], optimisticCart);
      }

      return { previousCart };
    },
    onError: (err, newItem, context) => {
      // Rollback on error
      if (context?.previousCart) {
        queryClient.setQueryData(
          [CART_QUERY_KEY, userId],
          context.previousCart
        );
      }
    },
    onSuccess: (data) => {
      // Update with server data
      queryClient.setQueryData([CART_QUERY_KEY, userId], data);
    },
  });

  // Update quantity mutation
  const updateQuantityMutation = useMutation({
    mutationFn: (params: { productId: string; quantity: number }) =>
      api.updateCartItem({ userId, ...params }),
    onMutate: async ({ productId, quantity }) => {
      await queryClient.cancelQueries({ queryKey: [CART_QUERY_KEY, userId] });

      const previousCart = queryClient.getQueryData<Cart | null>([
        CART_QUERY_KEY,
        userId,
      ]);

      if (previousCart) {
        const updatedItems = previousCart.items
          .map((item) =>
            item.productId === productId ? { ...item, quantity } : item
          )
          .filter((item) => item.quantity > 0);

        const optimisticCart: Cart = {
          ...previousCart,
          items: updatedItems,
          total: updatedItems.reduce(
            (sum, item) => sum + item.price * item.quantity,
            0
          ),
          itemCount: updatedItems.reduce(
            (sum, item) => sum + item.quantity,
            0
          ),
          updatedAt: new Date().toISOString(),
        };

        queryClient.setQueryData([CART_QUERY_KEY, userId], optimisticCart);
      }

      return { previousCart };
    },
    onError: (err, variables, context) => {
      if (context?.previousCart) {
        queryClient.setQueryData(
          [CART_QUERY_KEY, userId],
          context.previousCart
        );
      }
    },
    onSuccess: (data) => {
      queryClient.setQueryData([CART_QUERY_KEY, userId], data);
    },
  });

  // Remove item mutation
  const removeItemMutation = useMutation({
    mutationFn: (productId: string) => api.removeFromCart(userId, productId),
    onMutate: async (productId) => {
      await queryClient.cancelQueries({ queryKey: [CART_QUERY_KEY, userId] });

      const previousCart = queryClient.getQueryData<Cart | null>([
        CART_QUERY_KEY,
        userId,
      ]);

      if (previousCart) {
        const updatedItems = previousCart.items.filter(
          (item) => item.productId !== productId
        );

        const optimisticCart: Cart = {
          ...previousCart,
          items: updatedItems,
          total: updatedItems.reduce(
            (sum, item) => sum + item.price * item.quantity,
            0
          ),
          itemCount: updatedItems.reduce(
            (sum, item) => sum + item.quantity,
            0
          ),
          updatedAt: new Date().toISOString(),
        };

        queryClient.setQueryData([CART_QUERY_KEY, userId], optimisticCart);
      }

      return { previousCart };
    },
    onError: (err, variables, context) => {
      if (context?.previousCart) {
        queryClient.setQueryData(
          [CART_QUERY_KEY, userId],
          context.previousCart
        );
      }
    },
    onSuccess: (data) => {
      queryClient.setQueryData([CART_QUERY_KEY, userId], data);
    },
  });

  // Clear cart mutation
  const clearCartMutation = useMutation({
    mutationFn: () => api.clearCart(userId),
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: [CART_QUERY_KEY, userId] });

      const previousCart = queryClient.getQueryData<Cart | null>([
        CART_QUERY_KEY,
        userId,
      ]);

      // Set cart to null
      queryClient.setQueryData([CART_QUERY_KEY, userId], null);

      return { previousCart };
    },
    onError: (err, variables, context) => {
      if (context?.previousCart) {
        queryClient.setQueryData(
          [CART_QUERY_KEY, userId],
          context.previousCart
        );
      }
    },
    onSuccess: () => {
      queryClient.setQueryData([CART_QUERY_KEY, userId], null);
    },
  });

  return {
    cart,
    isLoading,
    error,
    refetch,
    addToCart: addToCartMutation.mutate,
    updateQuantity: updateQuantityMutation.mutate,
    removeItem: removeItemMutation.mutate,
    clearCart: clearCartMutation.mutate,
    isAdding: addToCartMutation.isPending,
    isUpdating: updateQuantityMutation.isPending,
    isRemoving: removeItemMutation.isPending,
    isClearing: clearCartMutation.isPending,
  };
}
