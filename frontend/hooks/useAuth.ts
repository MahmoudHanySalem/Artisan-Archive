'use client';

import { useCallback } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useLocale } from 'next-intl';
import api from '@/lib/axios';
import { useAuthStore } from '@/stores/authStore';
import { useCartStore } from '@/stores/cartStore';
import type { ApiResponse } from '@/types/api';
import type { User } from '@/types/models';

interface LoginPayload {
  email: string;
  password: string;
}

interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  password_confirmation: string;
  role: 'buyer' | 'artist';
}

interface AuthData {
  user: User;
  token: string;
}

export function useAuth() {
  const { user, token, setAuth, setUser, clearAuth } = useAuthStore();
  const clearCart = useCartStore((s) => s.clear);
  const router = useRouter();
  const locale = useLocale();
  const queryClient = useQueryClient();

  // Fetch current user profile (refreshes on mount when token exists)
  useQuery({
    queryKey: ['me'],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<User>>('/auth/user');
      setUser(data.data);
      return data.data;
    },
    enabled: !!token,
    staleTime: 5 * 60 * 1000,
  });

  const loginMutation = useMutation({
    mutationFn: (payload: LoginPayload) =>
      api.post<ApiResponse<AuthData>>('/auth/login', payload),
    onSuccess: ({ data }) => {
      setAuth(data.data.user, data.data.token);
      queryClient.invalidateQueries({ queryKey: ['me'] });
    },
  });

  const registerMutation = useMutation({
    mutationFn: (payload: RegisterPayload) =>
      api.post<ApiResponse<AuthData>>('/auth/register', payload),
    onSuccess: ({ data }) => {
      setAuth(data.data.user, data.data.token);
    },
  });

  const logoutMutation = useMutation({
    mutationFn: () => api.post('/auth/logout'),
    onSettled: () => {
      clearAuth();
      clearCart();
      queryClient.clear();
      router.push(`/${locale}/login`);
    },
  });

  const logout = useCallback(() => logoutMutation.mutate(), [logoutMutation]);

  return {
    user,
    token,
    isAuthenticated: !!user && !!token,
    isArtist: user?.role === 'artist',
    isBuyer: user?.role === 'buyer',
    login: loginMutation.mutateAsync,
    register: registerMutation.mutateAsync,
    logout,
    loginLoading: loginMutation.isPending,
    registerLoading: registerMutation.isPending,
    loginError: loginMutation.error,
    registerError: registerMutation.error,
  };
}
