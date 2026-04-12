'use client';

import { useTranslations, useLocale } from 'next-intl';
import { Bell } from 'lucide-react';
import { useNotifications } from '@/hooks/useNotifications';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export default function NotificationsPage() {
  const t = useTranslations();
  const locale = useLocale();
  const { notifications, isLoading, markRead, markAllRead } = useNotifications();

  if (isLoading) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-8">
        <div className="h-8 w-48 bg-muted rounded animate-pulse mb-6" />
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-20 bg-muted rounded-xl animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">{t('notifications.title')}</h1>
        {notifications.some((n) => !n.read_at) && (
          <Button variant="outline" size="sm" onClick={() => markAllRead()}>
            {t('notifications.markAllRead')}
          </Button>
        )}
      </div>

      {notifications.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 gap-3 text-muted-foreground">
          <Bell size={40} />
          <p>{t('notifications.noNotifications')}</p>
        </div>
      ) : (
        <div className="space-y-2">
          {notifications.map((n) => (
            <button
              key={n.id}
              onClick={() => !n.read_at && markRead(n.id)}
              className={cn(
                'w-full text-start rounded-xl border p-4 transition-colors hover:bg-muted',
                !n.read_at && 'border-primary/30 bg-primary/5',
              )}
            >
              <div className="flex items-start gap-3">
                <div className={cn('mt-1 h-2 w-2 flex-shrink-0 rounded-full', !n.read_at ? 'bg-primary' : 'bg-transparent')} />
                <div>
                  <p className="font-medium text-sm">{n.data?.title}</p>
                  <p className="text-sm text-muted-foreground">{n.data?.body as string}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {new Date(n.created_at).toLocaleString(locale === 'ar' ? 'ar-EG' : 'en-US')}
                  </p>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
