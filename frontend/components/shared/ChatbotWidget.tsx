'use client';

import { useState, useRef, useEffect } from 'react';
import { MessageCircle, X, Send } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useMutation } from '@tanstack/react-query';
import api from '@/lib/axios';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import type { ApiResponse } from '@/types/api';
import type { ChatMessage } from '@/types/models';

export default function ChatbotWidget() {
  const t = useTranslations();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: 'model', text: t('chatbot.greeting') },
  ]);
  const [input, setInput] = useState('');
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const mutation = useMutation({
    mutationFn: (history: ChatMessage[]) =>
      api.post<ApiResponse<{ reply: string }>>('/chatbot', { history }),
    onSuccess: ({ data }) => {
      setMessages((prev) => [...prev, { role: 'model', text: data.data.reply }]);
    },
    onError: () => {
      setMessages((prev) => [...prev, { role: 'model', text: t('errors.serverError') }]);
    },
  });

  const sendMessage = () => {
    if (!input.trim()) return;
    const userMsg: ChatMessage = { role: 'user', text: input.trim() };
    const next = [...messages, userMsg];
    setMessages(next);
    setInput('');
    mutation.mutate(next);
  };

  return (
    <div className="fixed bottom-6 end-6 z-50 flex flex-col items-end gap-3">
      {open && (
        <div className="w-80 rounded-2xl border bg-background shadow-xl overflow-hidden flex flex-col" style={{ height: '420px' }}>
          {/* Header */}
          <div className="flex items-center justify-between bg-primary p-3">
            <span className="font-semibold text-primary-foreground text-sm">{t('chatbot.title')}</span>
            <button onClick={() => setOpen(false)} className="text-primary-foreground/80 hover:text-primary-foreground">
              <X size={16} />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {messages.map((msg, i) => (
              <div key={i} className={cn('flex', msg.role === 'user' ? 'justify-end' : 'justify-start')}>
                <div className={cn(
                  'max-w-[75%] rounded-2xl px-3 py-2 text-sm',
                  msg.role === 'user'
                    ? 'bg-primary text-primary-foreground rounded-ee-sm'
                    : 'bg-muted rounded-es-sm'
                )}>
                  {msg.text}
                </div>
              </div>
            ))}
            {mutation.isPending && (
              <div className="flex justify-start">
                <div className="bg-muted rounded-2xl rounded-es-sm px-3 py-2 text-sm text-muted-foreground animate-pulse">
                  ...
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>

          {/* Input */}
          <div className="border-t p-2 flex gap-2">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t('chatbot.placeholder')}
              className="text-sm h-8"
              onKeyDown={(e) => { if (e.key === 'Enter') sendMessage(); }}
            />
            <Button size="icon" className="h-8 w-8" onClick={sendMessage} disabled={mutation.isPending}>
              <Send size={14} />
            </Button>
          </div>
        </div>
      )}

      <Button
        size="icon"
        className="h-12 w-12 rounded-full shadow-lg"
        onClick={() => setOpen((o) => !o)}
      >
        {open ? <X size={20} /> : <MessageCircle size={20} />}
      </Button>
    </div>
  );
}
