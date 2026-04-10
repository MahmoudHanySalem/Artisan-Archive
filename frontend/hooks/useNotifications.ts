'use client';

import { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/axios';
import { useAuthStore } from '@/stores/authStore';
import { getEcho } from '@/lib/echo';
import type { ApiResponse } from '@/types/api';
import type { AppNotification } from '@/types/models';

export function useNotifications() {
  const { user, token } = useAuthStore();
  const queryClient = useQueryClient();
  const [unreadCount, setUnreadCount] = useState(0);

  const { data: notifications } = useQuery({
    queryKey: ['notifications'],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<AppNotification[]>>('/notifications');
      const items = data.data ?? [];
      setUnreadCount(items.filter((n) => !n.read_at).length);
      return items;
    },
    enabled: !!token,
    refetchInterval: 30_000,
  });

  // Real-time via Reverb
  useEffect(() => {
    if (!user || !token) return;
    const echo = getEcho();
    const channel = echo.private(`user.${user.id}`);
    channel.listen('.NotificationSent', () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    });
    return () => echo.leave(`user.${user.id}`);
  }, [user, token, queryClient]);

  const markReadMutation = useMutation({
    mutationFn: (id: number) => api.put(`/notifications/${id}/read`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  const markAllReadMutation = useMutation({
    mutationFn: () => api.put('/notifications/read-all'),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  return {
    notifications: notifications ?? [],
    unreadCount,
    markRead: markReadMutation.mutate,
    markAllRead: markAllReadMutation.mutate,
  };
}
