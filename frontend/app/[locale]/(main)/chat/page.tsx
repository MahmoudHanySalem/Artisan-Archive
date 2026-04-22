'use client';

import { useEffect, useRef, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from 'next/navigation';
import { useTranslations, useLocale } from 'next-intl';
import { MessageCircle, Palette, Paperclip, Send } from 'lucide-react';
import { toast } from 'sonner';

import api from '@/lib/axios';
import { getEcho } from '@/lib/echo';
import { useAuthStore } from '@/stores/authStore';
import { Link } from '@/i18n/navigation';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import EmptyState from '@/components/shared/EmptyState';
import { cn } from '@/lib/utils';
import type { ApiResponse, ApiError } from '@/types/api';
import type { Conversation, Message } from '@/types/models';

interface ChatAttachment {
  id: number;
  file_path: string;
  url?: string;
  type?: string;
  original_name?: string;
}

export default function ChatPage() {
  const t = useTranslations();
  const locale = useLocale();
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
      const { data } =
        await api.get<ApiResponse<Conversation[]>>('/conversations');
      return data.data;
    },
    enabled: !!user,
  });

  const { data: messages } = useQuery({
    queryKey: ['messages', activeId],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<Message[]>>(
        `/conversations/${activeId}/messages`
      );
      return data.data;
    },
    enabled: !!activeId,
  });

  useEffect(() => {
    const artistId = searchParams.get('artist');
    if (!artistId || !user) return;
    api
      .post<ApiResponse<Conversation>>('/conversations', {
        artist_id: Number(artistId),
      })
      .then(({ data }) => setActiveId(data.data.id))
      .catch(() => {});
  }, [searchParams, user]);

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
        Array.from(files).forEach((f) =>
          formData.append('attachments[]', f)
        );
        return api.post(
          `/conversations/${activeId}/messages`,
          formData,
          { headers: { 'Content-Type': 'multipart/form-data' } }
        );
      }
      return api.post(`/conversations/${activeId}/messages`, { body: text });
    },
    onSuccess: () => {
      setText('');
      if (fileRef.current) fileRef.current.value = '';
      queryClient.invalidateQueries({ queryKey: ['messages', activeId] });
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
    },
    onError: (e: ApiError) =>
      toast.error(e.response?.data?.message ?? t('errors.serverError')),
  });

  const activeConv = conversations?.find((c) => c.id === activeId);
  const other = activeConv
    ? user?.id === activeConv.buyer_id
      ? activeConv.artist
      : activeConv.buyer
    : null;

  const timeFmt = new Intl.DateTimeFormat(
    locale === 'ar' ? 'ar-EG' : 'en-US',
    { hour: 'numeric', minute: '2-digit' }
  );

  return (
    <div className="mx-auto flex h-[calc(100vh-80px)] w-full max-w-7xl overflow-hidden border-y border-border/60 sm:rounded-lg sm:border">
      <aside className="flex w-full max-w-[320px] shrink-0 flex-col overflow-hidden border-e border-border/60 bg-card">
        <div className="border-b border-border/60 px-5 py-4">
          <h1 className="heading-display text-lg text-ink">
            {t('chat.title')}
          </h1>
        </div>
        <div className="flex-1 overflow-y-auto">
          {(conversations ?? []).length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={<MessageCircle size={20} strokeWidth={1.75} />}
                title={t('chat.noConversations')}
              />
            </div>
          ) : (
            (conversations ?? []).map((conv) => {
              const peer =
                user?.id === conv.buyer_id ? conv.artist : conv.buyer;
              const isActive = activeId === conv.id;
              return (
                <button
                  key={conv.id}
                  onClick={() => setActiveId(conv.id)}
                  className={cn(
                    'flex w-full items-center gap-3 border-b border-border/60 px-5 py-4 text-start transition-colors',
                    isActive
                      ? 'bg-[#fbf2ee]'
                      : 'hover:bg-[#fbf2ee]/60'
                  )}
                >
                  <Avatar className="size-11 shrink-0">
                    <AvatarFallback className="bg-[#fbf2ee] text-primary">
                      {peer?.name?.[0]?.toUpperCase() ?? '?'}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <p
                      className={cn(
                        'truncate text-sm',
                        isActive
                          ? 'font-bold text-primary'
                          : 'font-semibold text-ink'
                      )}
                    >
                      {peer?.name}
                    </p>
                    <p className="truncate text-xs text-ink-muted">
                      {conv.last_message?.body ?? '—'}
                    </p>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </aside>

      <section className="flex flex-1 flex-col overflow-hidden bg-background">
        {activeId && other ? (
          <>
            <header className="flex items-center gap-3 border-b border-border/60 bg-card px-5 py-3">
              <Avatar className="size-9">
                <AvatarFallback className="bg-[#fbf2ee] text-primary">
                  {other.name?.[0]?.toUpperCase() ?? '?'}
                </AvatarFallback>
              </Avatar>
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-sm font-semibold text-ink">
                  {other.name}
                </span>
                {other.username ? (
                  <span className="text-xs text-ink-muted">
                    @{other.username}
                  </span>
                ) : null}
              </div>
              {activeConv && user?.id === activeConv.buyer_id ? (
                <Link
                  href={`/commissions/new?artist=${other.id}`}
                  className={cn(
                    buttonVariants({ variant: 'outline', size: 'sm' }),
                    'gap-1.5'
                  )}
                >
                  <Palette className="size-4" />
                  {t('chat.requestCommission')}
                </Link>
              ) : null}
            </header>

            <div className="flex-1 overflow-y-auto px-5 py-6">
              <ul className="flex flex-col gap-3">
                {(messages ?? []).map((msg) => {
                  const isMe = msg.sender_id === user?.id;
                  return (
                    <li
                      key={msg.id}
                      className={cn(
                        'flex',
                        isMe ? 'justify-end' : 'justify-start'
                      )}
                    >
                      <div
                        className={cn(
                          'flex max-w-[78%] flex-col gap-1.5 rounded-lg px-4 py-2.5 text-sm shadow-card',
                          isMe
                            ? 'bg-[linear-gradient(170deg,#9b3f25_0%,#bb563b_100%)] text-white rounded-ee-sm'
                            : 'bg-[#fbf2ee] text-ink rounded-es-sm'
                        )}
                      >
                        {msg.body ? (
                          <p className="whitespace-pre-line">{msg.body}</p>
                        ) : null}
                        {msg.attachments?.map((a) => {
                          const att = a as unknown as ChatAttachment;
                          const url =
                            att.url ??
                            `${process.env.NEXT_PUBLIC_STORAGE_URL}/${att.file_path}`;
                          const isImage = att.type === 'image';
                          return isImage ? (
                            <a
                              key={att.id}
                              href={url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="block overflow-hidden rounded-md"
                            >
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={url}
                                alt={att.original_name ?? 'image'}
                                className="max-h-56 w-full object-cover"
                              />
                            </a>
                          ) : (
                            <a
                              key={att.id}
                              href={url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={cn(
                                'inline-flex items-center gap-1 text-xs underline',
                                isMe ? 'text-white/95' : 'text-primary'
                              )}
                            >
                              <Paperclip className="size-3" />
                              {att.original_name}
                            </a>
                          );
                        })}
                        <span
                          className={cn(
                            'text-[10px]',
                            isMe ? 'text-white/70' : 'text-ink-muted'
                          )}
                        >
                          {timeFmt.format(new Date(msg.created_at))}
                        </span>
                      </div>
                    </li>
                  );
                })}
                <div ref={messagesEndRef} />
              </ul>
            </div>

            <div className="flex items-center gap-2 border-t border-border/60 bg-card p-3">
              <input
                ref={fileRef}
                type="file"
                className="sr-only"
                id="chat-attach"
              />
              <label
                htmlFor="chat-attach"
                className="inline-flex size-11 cursor-pointer items-center justify-center rounded-md border border-border/70 bg-background text-ink-muted transition-colors hover:bg-muted hover:text-ink"
                aria-label={t('chat.attachFile')}
              >
                <Paperclip className="size-4" />
              </label>
              <Input
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={t('chat.typeMessage')}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    if (text.trim()) sendMutation.mutate();
                  }
                }}
                className="flex-1"
              />
              <Button
                size="icon"
                onClick={() => {
                  if (text.trim()) sendMutation.mutate();
                }}
                disabled={sendMutation.isPending}
                aria-label={t('chat.send')}
              >
                <Send className="size-4 rtl:-scale-x-100" />
              </Button>
            </div>
          </>
        ) : (
          <div className="flex flex-1 items-center justify-center p-6">
            <EmptyState
              icon={<MessageCircle size={24} strokeWidth={1.75} />}
              title={t('chat.selectConversation')}
            />
          </div>
        )}
      </section>
    </div>
  );
}
