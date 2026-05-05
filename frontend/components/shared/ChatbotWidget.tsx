'use client';

import { useState, useRef, useEffect } from 'react';
import { Sparkles, X, Send } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useMutation } from '@tanstack/react-query';

import api from '@/lib/axios';
import { usePathname } from '@/i18n/navigation';
import { cn } from '@/lib/utils';
import type { ApiResponse } from '@/types/api';
import type { ChatMessage } from '@/types/models';

export default function ChatbotWidget() {
  const t = useTranslations();
  const pathname = usePathname();
  const onChatPage = pathname.startsWith('/chat');
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: 'model', text: t('chatbot.greeting') },
  ]);
  const [input, setInput] = useState('');
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 120);
  }, [open]);

  const mutation = useMutation({
    mutationFn: (history: ChatMessage[]) =>
      api.post<ApiResponse<{ reply: string }>>('/chatbot', { history }),
    onSuccess: ({ data }) => {
      setMessages((prev) => [...prev, { role: 'model', text: data.data.reply }]);
    },
    onError: () => {
      setMessages((prev) => [
        ...prev,
        { role: 'model', text: t('errors.serverError') },
      ]);
    },
  });

  const sendMessage = () => {
    const text = input.trim();
    if (!text) return;
    const next: ChatMessage[] = [...messages, { role: 'user', text }];
    setMessages(next);
    setInput('');
    mutation.mutate(next);
  };

  return (
    <div
      className={cn(
        'fixed inset-e-6 z-40 flex flex-col items-end gap-3',
        onChatPage ? 'bottom-24' : 'bottom-6',
      )}
    >
      {open ? (
        <div
          className="flex w-[360px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-lg border border-border/60 bg-background shadow-[0_20px_60px_rgba(30,27,25,0.18)]"
          style={{ height: '480px' }}
        >
          <div className="flex items-center justify-between bg-gradient-to-l from-[#bb563b] to-[#9b3f25] px-4 py-3 text-white">
            <div className="flex items-center gap-2">
              <span className="inline-flex size-8 items-center justify-center rounded-full bg-white/15">
                <Sparkles className="size-4" strokeWidth={1.75} />
              </span>
              <span className="font-(family-name:--font-display) text-sm font-bold">
                {t('chatbot.title')}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close"
              className="rounded-full p-1 text-white/80 transition hover:bg-white/10 hover:text-white"
            >
              <X className="size-4" strokeWidth={1.75} />
            </button>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto bg-[#fff8f5] px-4 py-4">
            {messages.map((msg, i) => (
              <div
                key={i}
                className={cn(
                  'flex',
                  msg.role === 'user' ? 'justify-end' : 'justify-start'
                )}
              >
                <div
                  className={cn(
                    'max-w-[78%] rounded-lg px-3 py-2 text-sm leading-relaxed shadow-button',
                    msg.role === 'user'
                      ? 'rounded-ee-sm bg-gradient-to-l from-[#bb563b] to-[#9b3f25] text-white'
                      : 'rounded-es-sm bg-white text-ink'
                  )}
                >
                  {msg.text}
                </div>
              </div>
            ))}
            {mutation.isPending ? (
              <div className="flex justify-start">
                <div className="animate-pulse rounded-lg rounded-es-sm bg-white px-3 py-2 text-sm text-ink-muted shadow-button">
                  …
                </div>
              </div>
            ) : null}
            <div ref={endRef} />
          </div>

          <div className="flex items-center gap-2 border-t border-border/50 bg-background p-3">
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') sendMessage();
              }}
              placeholder={t('chatbot.placeholder')}
              className="h-10 flex-1 rounded-md bg-input-fill px-3 text-sm text-ink outline-none placeholder:text-ink-muted/70 focus-visible:ring-2 focus-visible:ring-primary/30"
            />
            <button
              type="button"
              onClick={sendMessage}
              disabled={mutation.isPending || !input.trim()}
              aria-label={t('common.send')}
              className="inline-flex size-10 shrink-0 items-center justify-center rounded-md bg-gradient-to-l from-[#bb563b] to-[#9b3f25] text-white shadow-button transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Send className="size-4 rtl:-scale-x-100" strokeWidth={1.75} />
            </button>
          </div>
        </div>
      ) : null}

      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={t('chatbot.title')}
        className="inline-flex size-14 items-center cursor-pointer justify-center rounded-full bg-gradient-to-b from-[#9b3f25] to-[#bb563b] text-white shadow-[0_12px_32px_rgba(155,63,37,0.35)] transition hover:scale-[1.03] hover:shadow-[0_16px_40px_rgba(155,63,37,0.4)]"
      >
        {open ? (
          <X className="size-5" strokeWidth={1.75} />
        ) : (
          <Sparkles className="size-5" strokeWidth={1.75} />
        )}
      </button>
    </div>
  );
}
