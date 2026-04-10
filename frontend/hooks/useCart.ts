'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/axios';
import { useCartStore } from '@/stores/cartStore';
import { useAuthStore } from '@/stores/authStore';
import type { ApiResponse } from '@/types/api';
import type { Cart } from '@/types/models';

export function useCart() {
  const token = useAuthStore((s) => s.token);
  const { setItems, itemCount } = useCartStore();
  const queryClient = useQueryClient();

  const { data: cart, isLoading } = useQuery({
    queryKey: ['cart'],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<Cart>>('/cart');
      setItems(data.data.items ?? []);
      return data.data;
    },
    enabled: !!token,
  });

  const addMutation = useMutation({
    mutationFn: (payload: { product_id: number; quantity: number }) =>
      api.post<ApiResponse<Cart>>('/cart/items', payload),
    onSuccess: ({ data }) => {
      setItems(data.data.items ?? []);
      queryClient.setQueryData(['cart'], data.data);
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ itemId, quantity }: { itemId: number; quantity: number }) =>
      api.put<ApiResponse<Cart>>(`/cart/items/${itemId}`, { quantity }),
    // Optimistic update: reflect the new quantity instantly in the UI
    onMutate: async ({ itemId, quantity }) => {
      await queryClient.cancelQueries({ queryKey: ['cart'] });
      const previous = queryClient.getQueryData<Cart>(['cart']);

      if (previous) {
        const optimistic: Cart = {
          ...previous,
          items: previous.items.map((item) =>
            item.id === itemId ? { ...item, quantity } : item,
          ),
          total: previous.items.reduce((sum, item) => {
            const q = item.id === itemId ? quantity : item.quantity;
            return sum + (item.product?.price ?? 0) * q;
          }, 0),
        };
        queryClient.setQueryData(['cart'], optimistic);
        setItems(optimistic.items);
      }

      return { previous };
    },
    onError: (_err, _vars, context) => {
      // Roll back on failure
      if (context?.previous) {
        queryClient.setQueryData(['cart'], context.previous);
        setItems(context.previous.items);
      }
    },
    onSuccess: ({ data }) => {
      // Replace with server truth
      setItems(data.data.items ?? []);
      queryClient.setQueryData(['cart'], data.data);
    },
  });

  const removeMutation = useMutation({
    mutationFn: (itemId: number) => api.delete<ApiResponse<Cart>>(`/cart/items/${itemId}`),
    onMutate: async (itemId) => {
      await queryClient.cancelQueries({ queryKey: ['cart'] });
      const previous = queryClient.getQueryData<Cart>(['cart']);

      if (previous) {
        const optimistic: Cart = {
          ...previous,
          items: previous.items.filter((item) => item.id !== itemId),
          total: previous.items
            .filter((item) => item.id !== itemId)
            .reduce((sum, item) => sum + (item.product?.price ?? 0) * item.quantity, 0),
        };
        queryClient.setQueryData(['cart'], optimistic);
        setItems(optimistic.items);
      }

      return { previous };
    },
    onError: (_err, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(['cart'], context.previous);
        setItems(context.previous.items);
      }
    },
    onSuccess: ({ data }) => {
      setItems(data.data.items ?? []);
      queryClient.setQueryData(['cart'], data.data);
    },
  });

  const clearMutation = useMutation({
    mutationFn: () => api.delete('/cart'),
    onSuccess: () => {
      setItems([]);
      queryClient.setQueryData(['cart'], { id: cart?.id, items: [], total: 0 });
    },
  });

  return {
    cart,
    isLoading,
    itemCount,
    addItem: addMutation.mutateAsync,
    updateItem: updateMutation.mutate,      // fire-and-forget (optimistic)
    removeItem: removeMutation.mutateAsync,
    clearCart: clearMutation.mutateAsync,
    isAdding: addMutation.isPending,
    isUpdating: updateMutation.isPending,
  };
}
