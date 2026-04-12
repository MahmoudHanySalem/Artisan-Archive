'use client';

import { useEffect, useRef, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Send, Paperclip, Palette } from 'lucide-react';
import { toast } from 'sonner';
import api from '@/lib/axios';
import { getEcho } from '@/lib/echo';
import { useAuthStore } from '@/stores/authStore';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/utils';
import type { ApiResponse } from '@/types/api';
import type { Conversation, Message } from '@/types/models';
import type { ApiError } from '@/types/api';

export default function ChatPage() {
  const t = useTranslations();
  const { user } = useAuthStore();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const [activeId, setActiveId] = useState<number | null>(null);
  const [text, setText] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { data: conversations } = useQuery({
    queryKey: ['conversations'],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<Conversation[]>>('/conversations');
      return data.data;
    },
    enabled: !!user,
  });

  const { data: messages } = useQuery({
    queryKey: ['messages', activeId],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<Message[]>>(`/conversations/${activeId}/messages`);
      return data.data;
    },
    enabled: !!activeId,
    refetchInterval: false,
  });

  // Open conversation from query param ?artist=xxx
  useEffect(() => {
    const artistId = searchParams.get('artist');
    if (!artistId || !user) return;
    api.post<ApiResponse<Conversation>>('/conversations', { artist_id: Number(artistId) })
      .then(({ data }) => setActiveId(data.data.id))
      .catch(() => {});
  }, [searchParams, user]);

  // Real-time messages
  useEffect(() => {
    if (!activeId) return;
    const echo = getEcho();
    const channel = echo.private(`conversation.${activeId}`);
    channel.listen('.MessageSent', () => {
      queryClient.invalidateQueries({ queryKey: ['messages', activeId] });
    });
    return () => echo.leave(`conversation.${activeId}`);
  }, [activeId, queryClient]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMutation = useMutation({
    mutationFn: async () => {
      const files = fileRef.current?.files;
      if (files && files.length > 0) {
        const formData = new FormData();
        if (text) formData.append('body', text);
        Array.from(files).forEach((f) => formData.append('attachments[]', f));
        return api.post(`/conversations/${activeId}/messages`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      }
      return api.post(`/conversations/${activeId}/messages`, { body: text });
    },
    onSuccess: () => {
      setText('');
      if (fileRef.current) fileRef.current.value = '';
      queryClient.invalidateQueries({ queryKey: ['messages', activeId] });
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
    },
    onError: (e: ApiError) => toast.error(e.response?.data?.message ?? t('errors.serverError')),
  });

  const activeConv = conversations?.find((c) => c.id === activeId);
  const other = activeConv
    ? user?.id === activeConv.buyer_id ? activeConv.artist : activeConv.buyer
    : null;

  return (
    <div className="mx-auto max-w-5xl h-[calc(100vh-4rem)] flex overflow-hidden">
      {/* Sidebar */}
      <div className="w-72 flex-shrink-0 border-e overflow-y-auto">
        <div className="p-4 border-b">
          <h2 className="font-semibold">{t('chat.title')}</h2>
        </div>
        {(conversations ?? []).length === 0 ? (
          <p className="p-4 text-sm text-muted-foreground">{t('chat.noConversations')}</p>
        ) : (
          (conversations ?? []).map((conv) => {
            const other2 = user?.id === conv.buyer_id ? conv.artist : conv.buyer;
            return (
              <button
                key={conv.id}
                onClick={() => setActiveId(conv.id)}
                className={cn('w-full flex items-center gap-3 p-4 text-start hover:bg-muted transition-colors', activeId === conv.id && 'bg-muted')}
              >
                <Avatar className="h-10 w-10 flex-shrink-0">
                  <AvatarFallback>{other2?.name?.[0] ?? '?'}</AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <p className="font-medium truncate text-sm">{other2?.name}</p>
                  <p className="text-xs text-muted-foreground truncate">{conv.last_message?.body ?? ''}</p>
                </div>
              </button>
            );
          })
        )}
      </div>

      {/* Chat area */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {activeId ? (
          <>
            <div className="border-b p-4 flex items-center gap-3">
              <Avatar className="h-8 w-8">
                <AvatarFallback>{other?.name?.[0] ?? '?'}</AvatarFallback>
              </Avatar>
              <span className="font-medium">{other?.name}</span>
              {/* Show commission button only for buyer side */}
              {activeConv && user?.id === activeConv.buyer_id && other && (
                <Link
                  href={`/commissions/new?artist=${other.id}`}
                  className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'ms-auto gap-1')}
                >
                  <Palette size={14} />
                  {t('chat.requestCommission')}
                </Link>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {(messages ?? []).map((msg) => {
                const isMe = msg.sender_id === user?.id;
                return (
                  <div key={msg.id} className={cn('flex', isMe ? 'justify-end' : 'justify-start')}>
                    <div className={cn('max-w-xs rounded-2xl px-4 py-2 text-sm', isMe ? 'bg-primary text-primary-foreground rounded-ee-sm' : 'bg-muted rounded-es-sm')}>
                      {msg.body}
                      {msg.attachments?.map((a) => {
                        const url = a.url ?? `${process.env.NEXT_PUBLIC_STORAGE_URL}/${a.file_path}`;
                        const isImage = a.type === 'image';
                        return isImage ? (
                          <a key={a.id} href={url} target="_blank" rel="noopener noreferrer" className="block mt-2">
                            <img src={url} alt={a.original_name ?? 'image'} className="max-w-full max-h-48 rounded-lg object-cover" />
                          </a>
                        ) : (
                          <a key={a.id} href={url} target="_blank" rel="noopener noreferrer" className="block mt-1 underline text-xs">
                            {a.original_name}
                          </a>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            <div className="border-t p-3 flex gap-2">
              <input ref={fileRef} type="file" className="sr-only" id="attach" />
              <label htmlFor="attach" className="cursor-pointer flex items-center justify-center rounded-lg border w-10 h-10 hover:bg-muted">
                <Paperclip size={16} />
              </label>
              <Input
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={t('chat.typeMessage')}
                onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); if (text.trim()) sendMutation.mutate(); } }}
                className="flex-1"
              />
              <Button size="icon" onClick={() => { if (text.trim()) sendMutation.mutate(); }} disabled={sendMutation.isPending}>
                <Send size={16} />
              </Button>
            </div>
          </>
        ) : (
          <div className="flex flex-1 items-center justify-center text-muted-foreground">
            {t('chat.selectConversation')}
          </div>
        )}
      </div>
    </div>
  );
}
