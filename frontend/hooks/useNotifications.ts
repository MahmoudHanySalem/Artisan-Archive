'use client';

import { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import api from '@/lib/axios';
import { useAuthStore } from '@/stores/authStore';
import { getEcho } from '@/lib/echo';
import type { ApiResponse } from '@/types/api';
import type { AppNotification } from '@/types/models';

export function useNotifications() {
  const { user, token } = useAuthStore();
  const queryClient = useQueryClient();
  const [unreadCount, setUnreadCount] = useState(0);

  const { data: notificationsData, isLoading } = useQuery({
    queryKey: ['notifications'],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<{ notifications: AppNotification[]; unread_count: number }>>('/notifications');
      const payload = data.data ?? { notifications: [], unread_count: 0 };
      setUnreadCount(payload.unread_count ?? 0);
      return payload.notifications ?? [];
    },
    enabled: !!token,
    refetchInterval: 30_000,
  });

  // Real-time via Reverb
  useEffect(() => {
    if (!user || !token) return;
    const echo = getEcho();
    const channel = echo.private(`user.${user.id}`);
    channel.listen('.NotificationReceived', (data: { title?: string; body?: string }) => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      if (data.title) {
        toast.info(data.title, { description: data.body });
      }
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
    notifications: notificationsData ?? [],
    unreadCount,
    isLoading,
    markRead: markReadMutation.mutate,
    markAllRead: markAllReadMutation.mutate,
  };
}
