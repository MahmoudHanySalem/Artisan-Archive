'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import api from '@/lib/axios';
import { useAuthStore } from '@/stores/authStore';
import type { ApiResponse, ApiError } from '@/types/api';
import type { Product, ArtistService } from '@/types/models';

export type FavoritableType = 'product' | 'service';

interface FavoritesPayload {
  products: Product[];
  services: ArtistService[];
}

interface FavoriteIds {
  product_ids: number[];
  service_ids: number[];
}

export function useFavoriteIds() {
  const { token } = useAuthStore();
  return useQuery({
    queryKey: ['favorites', 'ids'],
    queryFn: async () => {
      const { data } =
        await api.get<ApiResponse<FavoriteIds>>('/favorites/ids');
      return data.data;
    },
    enabled: !!token,
    staleTime: 60_000,
  });
}

export function useFavorites() {
  const { token } = useAuthStore();
  return useQuery({
    queryKey: ['favorites'],
    queryFn: async () => {
      const { data } =
        await api.get<ApiResponse<FavoritesPayload>>('/favorites');
      return data.data;
    },
    enabled: !!token,
  });
}

export function useToggleFavorite() {
  const queryClient = useQueryClient();
  const { token } = useAuthStore();

  return useMutation({
    mutationFn: async ({
      type,
      id,
    }: {
      type: FavoritableType;
      id: number;
    }) => {
      if (!token) throw new Error('UNAUTHENTICATED');
      const { data } = await api.post<
        ApiResponse<{ favorited: boolean }>
      >(`/favorites/${type}/${id}`);
      return { type, id, favorited: data.data.favorited };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['favorites'] });
      queryClient.invalidateQueries({ queryKey: ['favorites', 'ids'] });
    },
    onError: (e: ApiError | Error) => {
      const msg =
        (e as ApiError).response?.data?.message ?? (e as Error).message;
      if (msg !== 'UNAUTHENTICATED') toast.error(msg);
    },
  });
}
