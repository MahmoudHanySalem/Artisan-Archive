'use client';

import * as React from 'react';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import {
  Bell,
  CheckCheck,
  Clock,
  MessageCircle,
  ScrollText,
  ShoppingCart,
  Star,
  Store,
  Wallet,
} from 'lucide-react';

import { useNotifications } from '@/hooks/useNotifications';
import { cn } from '@/lib/utils';
import type { AppNotification } from '@/types/models';

type IconVariant = 'terracotta' | 'teal' | 'amber' | 'mint' | 'neutral';

interface NotificationMeta {
  Icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  variant: IconVariant;
  actionKey?: string;
  href?: string;
}

const VARIANT_STYLES: Record<IconVariant, { tile: string; icon: string }> = {
  terracotta: { tile: 'bg-[#f3dcd2]', icon: 'text-[#9b3f25]' },
  teal: { tile: 'bg-[#d5e6e8]', icon: 'text-[#30666f]' },
  amber: { tile: 'bg-[#f3dfb5]', icon: 'text-[#8a5a1e]' },
  mint: { tile: 'bg-[#d6ebdd]', icon: 'text-[#2a7a50]' },
  neutral: { tile: 'bg-[#e7e1dc]', icon: 'text-[#6b5f57]' },
};

function getMeta(n: AppNotification): NotificationMeta {
  const data = (n.data ?? {}) as Record<string, unknown>;
  const orderId = data.order_id ?? null;
  const commissionId = data.commission_id ?? null;
  const conversationId = data.conversation_id ?? null;

  switch (n.type) {
    case 'new_order':
      return {
        Icon: Store,
        variant: 'terracotta',
        actionKey: 'viewDetails',
        href: orderId ? `/orders/${orderId}` : '/orders',
      };
    case 'order_status_updated':
    case 'order_placed':
      return {
        Icon: ShoppingCart,
        variant: 'teal',
        actionKey: 'trackShipment',
        href: orderId ? `/orders/${orderId}` : '/orders',
      };
    case 'order_shipped':
      return {
        Icon: ShoppingCart,
        variant: 'teal',
        actionKey: 'trackShipment',
        href: orderId ? `/orders/${orderId}` : '/orders',
      };
    case 'order_delivered':
      return {
        Icon: ShoppingCart,
        variant: 'mint',
        actionKey: 'viewDetails',
        href: orderId ? `/orders/${orderId}` : '/orders',
      };
    case 'new_commission':
      return {
        Icon: ScrollText,
        variant: 'amber',
        actionKey: 'viewDetails',
        href: commissionId ? `/commissions/${commissionId}` : '/commissions',
      };
    case 'commission_response':
    case 'commission_delivered':
    case 'commission_completed':
    case 'dispute_resolved':
      return {
        Icon: ScrollText,
        variant: 'amber',
        actionKey: 'startDialogue',
        href: commissionId ? `/commissions/${commissionId}` : '/commissions',
      };
    case 'new_message':
      return {
        Icon: MessageCircle,
        variant: 'teal',
        actionKey: 'openChat',
        href: conversationId ? `/chat?c=${conversationId}` : '/chat',
      };
    case 'payment_received':
      return {
        Icon: Wallet,
        variant: 'mint',
        actionKey: 'openWallet',
        href: '/artist/wallet',
      };
    case 'weekly_impact':
    case 'analytics':
      return {
        Icon: Star,
        variant: 'neutral',
        actionKey: 'analytics',
        href: '/artist/dashboard',
      };
    default:
      return { Icon: Bell, variant: 'neutral' };
  }
}

function useFallbackCopy() {
  const t = useTranslations('notifications.fallback');

  return React.useCallback(
    (n: AppNotification): { title: string; body: string } => {
      const data = (n.data ?? {}) as Record<string, unknown>;
      const orderNumber = (data.order_number as string | undefined) ?? '';
      const buyer = (data.buyer as string | undefined) ?? '';
      const artist = (data.artist as string | undefined) ?? '';
      const title = (data.title as string | undefined) ?? '';
      const total =
        typeof data.total === 'number'
          ? data.total.toFixed(0)
          : String(data.total ?? '');

      switch (n.type) {
        case 'new_order':
          return buyer
            ? {
                title: t('newOrder.title'),
                body: t('newOrder.body', { buyer, orderNumber, total }),
              }
            : {
                title: t('newOrderGeneric.title'),
                body: t('newOrderGeneric.body', { orderNumber }),
              };
        case 'order_placed':
          return {
            title: t('orderPlaced.title'),
            body: t('orderPlaced.body', { orderNumber }),
          };
        case 'order_shipped':
          return {
            title: t('orderShipped.title'),
            body: t('orderShipped.body', { orderNumber, artist }),
          };
        case 'order_delivered':
          return {
            title: t('orderDelivered.title'),
            body: t('orderDelivered.body', { orderNumber }),
          };
        case 'order_status_updated':
          return {
            title: t('orderStatusUpdated.title'),
            body: t('orderStatusUpdated.body', { orderNumber }),
          };
        case 'new_commission':
          return {
            title: t('newCommission.title'),
            body: t('newCommission.body', { buyer, title }),
          };
        case 'commission_response':
          return {
            title: t('commissionResponse.title'),
            body: t('commissionResponse.body'),
          };
        case 'commission_delivered':
          return {
            title: t('commissionDelivered.title'),
            body: t('commissionDelivered.body', { title }),
          };
        case 'commission_completed':
          return {
            title: t('commissionCompleted.title'),
            body: t('commissionCompleted.body', { title }),
          };
        case 'dispute_resolved':
          return {
            title: t('disputeResolved.title'),
            body: t('disputeResolved.body'),
          };
        case 'new_message':
          return {
            title: t('newMessage.title'),
            body: t('newMessage.body'),
          };
        case 'payment_received':
          return {
            title: t('paymentReceived.title'),
            body: t('paymentReceived.body'),
          };
        case 'weekly_impact':
        case 'analytics':
          return {
            title: t('weeklyImpact.title'),
            body: t('weeklyImpact.body'),
          };
        default:
          return {
            title: t('default.title'),
            body: t('default.body'),
          };
      }
    },
    [t],
  );
}

function useRelativeLabel() {
  const t = useTranslations('notifications.relative');
  const locale = useLocale();

  return React.useCallback(
    (isoDate: string): string => {
      const now = Date.now();
      const created = new Date(isoDate).getTime();
      const diffSec = Math.max(0, Math.round((now - created) / 1000));
      const diffMin = Math.round(diffSec / 60);
      const diffHour = Math.round(diffSec / 3600);
      const diffDay = Math.round(diffSec / 86400);
      const diffWeek = Math.round(diffSec / 604800);

      if (diffSec < 60) return t('justNow');
      if (diffMin < 60) return t('minutesAgo', { count: diffMin });
      if (diffHour < 24) return t('hoursAgo', { count: diffHour });
      if (diffDay === 1) return t('yesterday');
      if (diffDay < 7) return t('daysAgo', { count: diffDay });
      if (diffWeek === 1) return t('lastWeek');
      if (diffWeek < 5) return t('weeksAgo', { count: diffWeek });

      return new Date(isoDate).toLocaleDateString(
        locale === 'ar' ? 'ar-EG' : 'en-US',
        { year: 'numeric', month: 'short', day: 'numeric' },
      );
    },
    [t, locale],
  );
}

function formatCreated(isoDate: string, locale: string): string {
  const d = new Date(isoDate);
  const datePart = d.toLocaleDateString(locale === 'ar' ? 'ar-EG' : 'en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  const timePart = d.toLocaleTimeString(locale === 'ar' ? 'ar-EG' : 'en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  return `${datePart} \u00b7 ${timePart}`;
}

export default function NotificationsPage() {
  const t = useTranslations();
  const locale = useLocale();
  const relativeLabel = useRelativeLabel();
  const fallbackCopy = useFallbackCopy();
  const { notifications, isLoading, markRead, markAllRead } = useNotifications();

  const hasUnread = notifications.some((n) => !n.read_at);

  return (
    <div className="min-h-screen bg-[#fff8f5]">
      <div className="mx-auto w-full max-w-[880px] px-4 py-14 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-3">
            <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-primary">
              {t('notifications.eyebrow')}
            </span>
            <h1 className="font-(family-name:--font-display) text-[44px] font-extrabold leading-[1.05] tracking-[-0.02em] text-ink sm:text-[48px]">
              {t('notifications.title')}
            </h1>
          </div>

          {hasUnread ? (
            <button
              type="button"
              onClick={() => markAllRead()}
              className="group inline-flex items-center gap-2 pb-1 text-[14px] font-semibold text-[#30666f] transition-colors hover:text-[#1e4a50]"
            >
              <CheckCheck className="size-4" strokeWidth={2} />
              <span className="border-b border-[#30666f] pb-0.5 group-hover:border-[#1e4a50]">
                {t('notifications.markAllRead')}
              </span>
            </button>
          ) : null}
        </div>

        {/* Body */}
        {isLoading ? (
          <div className="flex flex-col gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-28 animate-pulse rounded-xl border border-[rgba(221,192,185,0.2)] bg-white"
              />
            ))}
          </div>
        ) : notifications.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-xl border border-[rgba(221,192,185,0.3)] bg-white px-6 py-16 text-center shadow-[0_1px_2px_rgba(30,27,25,0.04)]">
            <div className="flex size-14 items-center justify-center rounded-full bg-[#fbf2ee]">
              <Bell className="size-6 text-[#9b3f25]" strokeWidth={1.75} />
            </div>
            <h2 className="font-(family-name:--font-display) text-[20px] font-bold text-ink">
              {t('notifications.noNotifications')}
            </h2>
            <p className="max-w-xs text-[13.5px] text-ink-muted">
              {t('notifications.noNotificationsBody')}
            </p>
          </div>
        ) : (
          <ul className="flex flex-col gap-4">
            {notifications.map((n) => (
              <NotificationRow
                key={n.id}
                notification={n}
                locale={locale}
                onMarkRead={() => markRead(n.id)}
                relativeLabel={relativeLabel}
                fallbackCopy={fallbackCopy}
                t={t}
              />
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

interface RowProps {
  notification: AppNotification;
  locale: string;
  onMarkRead: () => void;
  relativeLabel: (iso: string) => string;
  fallbackCopy: (n: AppNotification) => { title: string; body: string };
  t: ReturnType<typeof useTranslations>;
}

function NotificationRow({
  notification,
  locale,
  onMarkRead,
  relativeLabel,
  fallbackCopy,
  t,
}: RowProps) {
  const unread = !notification.read_at;
  const meta = getMeta(notification);
  const variant = VARIANT_STYLES[meta.variant];
  const rawTitle = (notification.data?.title as string | undefined) ?? '';
  const rawBody = (notification.data?.body as string | undefined) ?? '';
  // Runtime notifications store a `body` key alongside a headline `title`.
  // Seeded/legacy rows lack `body` — fall back to a type-derived headline + body so the card is never empty.
  const hasRuntimeCopy = rawBody.length > 0;
  const fallback = hasRuntimeCopy ? null : fallbackCopy(notification);
  const title = hasRuntimeCopy ? rawTitle : (fallback?.title ?? rawTitle);
  const body = hasRuntimeCopy ? rawBody : (fallback?.body ?? '');

  // unread = relative label; read = absolute label
  const topRightLabel = unread
    ? relativeLabel(notification.created_at)
    : relativeLabel(notification.created_at);
  const bottomLabel = unread
    ? relativeLabel(notification.created_at)
    : formatCreated(notification.created_at, locale);

  return (
    <li
      className={cn(
        'relative overflow-hidden rounded-xl border bg-white shadow-[0_1px_2px_rgba(30,27,25,0.04)] transition-colors',
        unread
          ? 'border-[rgba(221,192,185,0.35)]'
          : 'border-[rgba(221,192,185,0.25)]',
      )}
      onClick={unread ? onMarkRead : undefined}
    >
      {unread ? (
        <span
          aria-hidden
          className="absolute inset-y-0 start-0 w-[3px] bg-primary"
        />
      ) : null}

      <div className="flex items-start gap-4 p-6">
        {/* Icon tile */}
        <div
          className={cn(
            'flex size-10 shrink-0 items-center justify-center rounded-[10px]',
            variant.tile,
          )}
        >
          <meta.Icon
            className={cn('size-5', variant.icon)}
            strokeWidth={1.75}
          />
        </div>

        {/* Main content */}
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <div className="flex items-start justify-between gap-3">
            <h3
              className={cn(
                'text-[15.5px] font-bold leading-snug text-ink',
                !unread && 'text-ink',
              )}
            >
              {title}
            </h3>
            <div className="shrink-0 pt-0.5">
              {unread ? (
                <span className="inline-flex items-center rounded-full bg-[#f5dfb2] px-2.5 py-0.5 text-[11px] font-semibold text-[#8a5a1e]">
                  {t('notifications.newBadge')}
                </span>
              ) : (
                <span className="text-[12px] text-ink-muted/80">
                  {topRightLabel}
                </span>
              )}
            </div>
          </div>

          {body ? (
            <p className="text-[13.5px] leading-[1.55] text-ink-muted">
              {body}
            </p>
          ) : null}

          <div className="mt-1.5 flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 text-[12px] text-ink-muted">
              <Clock className="size-3.5" strokeWidth={1.75} />
              {bottomLabel}
            </span>

            {meta.actionKey && meta.href ? (
              <Link
                href={meta.href}
                onClick={(e) => e.stopPropagation()}
                className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#30666f] transition-colors hover:text-[#1e4a50]"
              >
                {t(`notifications.${meta.actionKey}`)}
              </Link>
            ) : null}
          </div>
        </div>
      </div>
    </li>
  );
}
