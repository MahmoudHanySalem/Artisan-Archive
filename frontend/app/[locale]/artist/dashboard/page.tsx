'use client';

import * as React from 'react';
import Image from 'next/image';
import { useQuery } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';
import {
  ArrowRight,
  Bell,
  CheckCircle2,
  Circle,
  Clock,
  CreditCard,
  Heart,
  MessageCircle,
  Package,
  Plus,
  ScrollText,
  Star,
  Store,
  Truck,
  Wrench,
} from 'lucide-react';

import { Link } from '@/i18n/navigation';
import api from '@/lib/axios';
import { useAuthStore } from '@/stores/authStore';
import { cn } from '@/lib/utils';
import type { ApiResponse } from '@/types/api';
import type { AppNotification } from '@/types/models';

interface DashboardResponse {
  wallet: {
    available_balance: number;
    pending_balance: number;
    total_earned: number;
    last_payout_at: string | null;
  };
  stats: {
    total_orders: number;
    pending_orders: number;
    pending_commissions: number;
    total_products: number;
    total_services: number;
    average_rating: number;
    total_reviews: number;
  };
  profile_health: {
    email_verified: boolean;
    bank_linked: boolean;
    portfolio_ready: boolean;
    completion: number;
  };
}

export default function ArtistDashboardPage() {
  const t = useTranslations();
  const locale = useLocale();
  const nf = locale === 'ar' ? 'ar-EG' : 'en-US';
  const { user } = useAuthStore();

  const { data: dashboard } = useQuery({
    queryKey: ['artist-dashboard'],
    queryFn: async () => {
      const { data } =
        await api.get<ApiResponse<DashboardResponse>>('/artist/dashboard');
      return data.data;
    },
  });

  const { data: notifications } = useQuery({
    queryKey: ['notifications'],
    queryFn: async () => {
      const { data } = await api.get<
        ApiResponse<{ notifications: AppNotification[] }>
      >('/notifications');
      return data.data?.notifications ?? [];
    },
  });

  const firstName = (user?.name ?? '').split(' ')[0] ?? '';
  const formatCurrency = (n: number) =>
    n.toLocaleString(nf, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString(nf, {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });

  const available = dashboard?.wallet.available_balance ?? 0;
  const pending = dashboard?.wallet.pending_balance ?? 0;
  const lastPayoutAt = dashboard?.wallet.last_payout_at ?? null;
  const health = dashboard?.profile_health;
  const stats = dashboard?.stats;

  return (
    <div className="mx-auto w-full max-w-[1280px] px-4 py-10 sm:px-6 lg:px-10">
      {/* Header */}
      <div className="mb-10 flex flex-wrap items-start justify-between gap-6">
        <div className="flex flex-col gap-2">
          <h1 className="font-(family-name:--font-display) text-[40px] font-extrabold leading-[1.1] tracking-[-0.02em] text-ink sm:text-[44px]">
            {t('artist.dashboard')}
          </h1>
          <p className="max-w-[520px] text-[14.5px] text-ink-muted">
            {t('artist.welcomeSubtitle', { name: firstName })}
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <GradientButton href="/artist/products/new" label={t('artist.addProduct')} />
          <GradientButton href="/artist/services/new" label={t('artist.addService')} />
        </div>
      </div>

      {/* Row 1: Balances + Profile Health */}
      <div className="mb-6 grid grid-cols-1 gap-5 lg:grid-cols-3">
        <BalanceCard
          variant="available"
          label={t('artist.availableBalance').toUpperCase()}
          amount={formatCurrency(available)}
          currency={t('common.currency')}
          lastPayout={
            lastPayoutAt
              ? t('artist.lastPayout', { date: formatDate(lastPayoutAt) })
              : t('artist.noPayoutYet')
          }
          actionLabel={t('artist.withdraw')}
          actionHref="/artist/wallet"
        />
        <BalanceCard
          variant="pending"
          label={t('artist.pendingBalance').toUpperCase()}
          amount={formatCurrency(pending)}
          currency={t('common.currency')}
          description={t('artist.pendingBalanceDescription')}
        />
        <ProfileHealthCard
          completion={health?.completion ?? 0}
          emailVerified={health?.email_verified ?? false}
          bankLinked={health?.bank_linked ?? false}
          portfolioReady={health?.portfolio_ready ?? false}
          title={t('artist.profileHealth')}
          completionLabel={t('artist.completion').toUpperCase()}
          idVerifiedLabel={t('artist.idVerified')}
          bankLabel={t('artist.bankAccountLinked')}
          portfolioLabel={t('artist.portfolioCaseStudy')}
        />
      </div>

      {/* Row 2: Stat cards */}
      <div className="mb-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          icon={Package}
          tone="terracotta"
          badge={t('artist.statActive')}
          badgeTone="amber"
          value={stats?.total_products ?? 0}
          label={t('artist.myProducts').toUpperCase()}
          href="/artist/products"
        />
        <StatCard
          icon={Wrench}
          tone="teal"
          badge={t('artist.statCustom')}
          badgeTone="teal"
          value={stats?.total_services ?? 0}
          label={t('artist.myServices').toUpperCase()}
          href="/artist/services"
        />
        <StatCard
          icon={MessageCircle}
          tone="neutral"
          value={stats?.pending_commissions ?? 0}
          label={t('artist.commissionRequestsShort').toUpperCase()}
          href="/commissions"
        />
      </div>

      {/* Row 3: Activity + Spotlight */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <RecentActivityCard
          activities={notifications ?? []}
          locale={locale}
          titleLabel={t('artist.recentActivity')}
          viewAllLabel={t('artist.viewAll')}
          emptyLabel={t('artist.noActivity')}
        />
        <SpotlightCard
          eyebrow={t('artist.monthlySpotlight').toUpperCase()}
          title={t('artist.spotlightTitle')}
          body={t('artist.spotlightBody')}
          ctaLabel={t('artist.joinSession')}
        />
      </div>
    </div>
  );
}

/* ---------------- Gradient button ---------------- */

function GradientButton({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-2 rounded-md bg-gradient-to-br from-[#9b3f25] to-[#bb563b] px-5 py-3 text-[12px] font-bold uppercase tracking-[0.14em] text-white shadow-[0_1px_2px_rgba(0,0,0,0.05)] transition-[filter] hover:brightness-95"
    >
      <Plus className="size-4" strokeWidth={2.25} />
      {label}
    </Link>
  );
}

/* ---------------- Balance card ---------------- */

interface BalanceCardProps {
  variant: 'available' | 'pending';
  label: string;
  amount: string;
  currency: string;
  lastPayout?: string;
  description?: string;
  actionLabel?: string;
  actionHref?: string;
}

function BalanceCard({
  variant,
  label,
  amount,
  currency,
  lastPayout,
  description,
  actionLabel,
  actionHref,
}: BalanceCardProps) {
  const isAvailable = variant === 'available';
  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-xl border p-6 shadow-[0_1px_2px_rgba(30,27,25,0.04)]',
        isAvailable
          ? 'border-[rgba(221,192,185,0.3)] bg-white'
          : 'border-[rgba(48,102,111,0.18)] bg-[#edf4f5]',
      )}
    >
      <span
        aria-hidden
        className={cn(
          'absolute inset-y-0 start-0 w-[3px]',
          isAvailable ? 'bg-primary' : 'bg-[#30666f]',
        )}
      />
      <div className="flex items-center gap-2 pb-4">
        <span
          className={cn(
            'flex size-7 items-center justify-center rounded-[6px]',
            isAvailable ? 'bg-[#f3dcd2]' : 'bg-[#d5e6e8]',
          )}
        >
          {isAvailable ? (
            <CreditCard
              className="size-3.5 text-[#9b3f25]"
              strokeWidth={1.75}
            />
          ) : (
            <Store className="size-3.5 text-[#30666f]" strokeWidth={1.75} />
          )}
        </span>
        <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-muted">
          {label}
        </span>
      </div>

      <div className="flex items-center justify-between gap-3">
        <p className="font-(family-name:--font-display) text-[30px] font-extrabold leading-none tracking-[-0.01em] text-ink">
          {amount}{' '}
          <span className="text-[13px] font-bold uppercase text-ink-muted">
            {currency}
          </span>
        </p>
        {actionLabel && actionHref ? (
          <Link
            href={actionHref}
            className="shrink-0 text-[13px] font-semibold text-[#30666f] underline-offset-4 transition-colors hover:text-[#1e4a50] hover:underline"
          >
            {actionLabel}
          </Link>
        ) : null}
      </div>

      {lastPayout ? (
        <p className="mt-3 text-[12px] text-ink-muted">{lastPayout}</p>
      ) : null}
      {description ? (
        <p className="mt-3 text-[12.5px] leading-relaxed text-ink-muted">
          {description}
        </p>
      ) : null}
    </div>
  );
}

/* ---------------- Profile health card ---------------- */

interface ProfileHealthCardProps {
  completion: number;
  emailVerified: boolean;
  bankLinked: boolean;
  portfolioReady: boolean;
  title: string;
  completionLabel: string;
  idVerifiedLabel: string;
  bankLabel: string;
  portfolioLabel: string;
}

function ProfileHealthCard({
  completion,
  emailVerified,
  bankLinked,
  portfolioReady,
  title,
  completionLabel,
  idVerifiedLabel,
  bankLabel,
  portfolioLabel,
}: ProfileHealthCardProps) {
  return (
    <div className="rounded-xl border border-[rgba(221,192,185,0.3)] bg-white p-6 shadow-[0_1px_2px_rgba(30,27,25,0.04)]">
      <h3 className="font-(family-name:--font-display) text-[18px] font-bold text-ink">
        {title}
      </h3>

      <div className="mt-4 flex items-center justify-between text-[11px] font-bold uppercase tracking-[0.14em]">
        <span className="text-ink-muted">{completionLabel}</span>
        <span className="text-ink">{completion}%</span>
      </div>
      <div className="mt-2 h-[5px] w-full overflow-hidden rounded-full bg-[#f2e6e1]">
        <div
          className="h-full rounded-full bg-primary transition-all"
          style={{ width: `${completion}%` }}
        />
      </div>

      <ul className="mt-5 flex flex-col gap-2.5 text-[13.5px]">
        <HealthItem done={emailVerified} label={idVerifiedLabel} />
        <HealthItem done={bankLinked} label={bankLabel} />
        <HealthItem done={portfolioReady} label={portfolioLabel} />
      </ul>
    </div>
  );
}

function HealthItem({ done, label }: { done: boolean; label: string }) {
  return (
    <li className="flex items-center gap-2.5">
      {done ? (
        <CheckCircle2
          className="size-[18px] shrink-0 fill-primary text-white"
          strokeWidth={2}
        />
      ) : (
        <Circle
          className="size-[18px] shrink-0 text-[#c8b8b1]"
          strokeWidth={1.75}
        />
      )}
      <span className={cn(done ? 'text-ink' : 'text-ink-muted')}>{label}</span>
    </li>
  );
}

/* ---------------- Stat card ---------------- */

interface StatCardProps {
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  tone: 'terracotta' | 'teal' | 'neutral';
  badge?: string;
  badgeTone?: 'amber' | 'teal';
  value: number | string;
  label: string;
  href: string;
}

function StatCard({
  icon: Icon,
  tone,
  badge,
  badgeTone,
  value,
  label,
  href,
}: StatCardProps) {
  const toneStyles: Record<StatCardProps['tone'], { tile: string; icon: string }> =
    {
      terracotta: { tile: 'bg-[#f3dcd2]', icon: 'text-[#9b3f25]' },
      teal: { tile: 'bg-[#d5e6e8]', icon: 'text-[#30666f]' },
      neutral: { tile: 'bg-[#e7e1dc]', icon: 'text-[#6b5f57]' },
    };
  const tileStyle = toneStyles[tone];
  const badgeStyle =
    badgeTone === 'amber'
      ? 'bg-[#f3dfb5] text-[#8a5a1e]'
      : 'bg-[#d5e6e8] text-[#1e4a50]';

  return (
    <Link
      href={href}
      className="group flex flex-col gap-6 rounded-xl border border-[rgba(221,192,185,0.3)] bg-white p-6 shadow-[0_1px_2px_rgba(30,27,25,0.04)] transition-all hover:-translate-y-0.5 hover:shadow-[0_4px_16px_rgba(30,27,25,0.06)]"
    >
      <div className="flex items-center justify-between">
        <span
          className={cn(
            'flex size-10 items-center justify-center rounded-[10px]',
            tileStyle.tile,
          )}
        >
          <Icon className={cn('size-5', tileStyle.icon)} strokeWidth={1.75} />
        </span>
        {badge ? (
          <span
            className={cn(
              'inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold',
              badgeStyle,
            )}
          >
            {badge}
          </span>
        ) : null}
      </div>

      <div className="flex flex-col gap-1">
        <p className="font-(family-name:--font-display) text-[32px] font-extrabold leading-none text-ink">
          {value}
        </p>
        <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-muted">
          {label}
        </span>
      </div>
    </Link>
  );
}

/* ---------------- Recent activity card ---------------- */

interface RecentActivityCardProps {
  activities: AppNotification[];
  locale: string;
  titleLabel: string;
  viewAllLabel: string;
  emptyLabel: string;
}

interface ActivityMeta {
  Icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  tone: 'terracotta' | 'teal' | 'amber' | 'mint' | 'neutral';
  title: string;
  body: string;
}

function getActivityMeta(n: AppNotification): ActivityMeta {
  const data = (n.data ?? {}) as Record<string, unknown>;
  const titleStr = (data.title as string) ?? '';
  const bodyStr = (data.body as string) ?? '';
  const orderNumber = (data.order_number as string) ?? '';
  const buyer = (data.buyer as string) ?? '';
  const artist = (data.artist as string) ?? '';

  switch (n.type) {
    case 'new_order':
      return {
        Icon: Store,
        tone: 'terracotta',
        title: bodyStr ? titleStr : `New Order #${orderNumber}`,
        body: bodyStr || (buyer ? `From ${buyer}` : ''),
      };
    case 'order_shipped':
      return {
        Icon: Truck,
        tone: 'teal',
        title: bodyStr ? titleStr : `Order #${orderNumber} Shipped`,
        body: bodyStr || (artist ? artist : ''),
      };
    case 'order_delivered':
    case 'order_status_updated':
      return {
        Icon: Truck,
        tone: 'mint',
        title: bodyStr ? titleStr : `Order #${orderNumber} Delivered`,
        body: bodyStr,
      };
    case 'new_commission':
    case 'commission_response':
    case 'commission_delivered':
    case 'commission_completed':
      return {
        Icon: ScrollText,
        tone: 'amber',
        title: bodyStr ? titleStr : 'Commission Update',
        body: bodyStr || (titleStr ? titleStr : ''),
      };
    case 'new_message':
      return {
        Icon: MessageCircle,
        tone: 'teal',
        title: titleStr || 'New Message',
        body: bodyStr,
      };
    case 'favorite_added':
      return {
        Icon: Heart,
        tone: 'terracotta',
        title: titleStr || 'New Workshop Interest',
        body: bodyStr,
      };
    case 'payment_received':
      return {
        Icon: Star,
        tone: 'amber',
        title: titleStr || 'Payment Released',
        body: bodyStr,
      };
    default:
      return {
        Icon: Bell,
        tone: 'neutral',
        title: titleStr || 'Notification',
        body: bodyStr,
      };
  }
}

function formatActivityTime(iso: string, locale: string): string {
  const now = Date.now();
  const created = new Date(iso).getTime();
  const diffSec = Math.max(0, Math.round((now - created) / 1000));
  const diffHour = Math.round(diffSec / 3600);
  const diffDay = Math.round(diffSec / 86400);

  if (diffSec < 3600) {
    const m = Math.max(1, Math.round(diffSec / 60));
    return locale === 'ar' ? `منذ ${m} دقيقة` : `${m} min ago`;
  }
  if (diffHour < 24) {
    return locale === 'ar'
      ? `منذ ${diffHour} ساعة`
      : `${diffHour} ${diffHour === 1 ? 'hour' : 'hours'} ago`;
  }
  if (diffDay === 1) return locale === 'ar' ? 'أمس' : 'Yesterday';
  if (diffDay < 7) {
    return locale === 'ar'
      ? `منذ ${diffDay} أيام`
      : `${diffDay} days ago`;
  }
  return new Date(iso).toLocaleDateString(
    locale === 'ar' ? 'ar-EG' : 'en-US',
    { month: 'short', day: 'numeric' },
  );
}

const ACTIVITY_TILE: Record<ActivityMeta['tone'], { tile: string; icon: string }> = {
  terracotta: { tile: 'bg-[#f3dcd2]', icon: 'text-[#9b3f25]' },
  teal: { tile: 'bg-[#d5e6e8]', icon: 'text-[#30666f]' },
  amber: { tile: 'bg-[#f3dfb5]', icon: 'text-[#8a5a1e]' },
  mint: { tile: 'bg-[#d6ebdd]', icon: 'text-[#2a7a50]' },
  neutral: { tile: 'bg-[#e7e1dc]', icon: 'text-[#6b5f57]' },
};

function RecentActivityCard({
  activities,
  locale,
  titleLabel,
  viewAllLabel,
  emptyLabel,
}: RecentActivityCardProps) {
  const top3 = activities.slice(0, 3);

  return (
    <div className="rounded-xl border border-[rgba(221,192,185,0.3)] bg-white p-6 shadow-[0_1px_2px_rgba(30,27,25,0.04)]">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="font-(family-name:--font-display) text-[18px] font-bold text-ink">
          {titleLabel}
        </h3>
        <Link
          href="/notifications"
          className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#30666f] transition-colors hover:text-[#1e4a50]"
        >
          {viewAllLabel}
          <ArrowRight className="size-3.5 rtl:rotate-180" strokeWidth={2} />
        </Link>
      </div>

      {top3.length === 0 ? (
        <div className="flex items-center gap-2 rounded-lg bg-[#fbf2ee] px-4 py-6 text-[13.5px] text-ink-muted">
          <Clock className="size-4" strokeWidth={1.75} />
          {emptyLabel}
        </div>
      ) : (
        <ul className="flex flex-col gap-4">
          {top3.map((n) => {
            const meta = getActivityMeta(n);
            const tile = ACTIVITY_TILE[meta.tone];
            return (
              <li
                key={n.id}
                className="flex items-start gap-3 border-b border-[rgba(221,192,185,0.2)] pb-4 last:border-b-0 last:pb-0"
              >
                <span
                  className={cn(
                    'flex size-9 shrink-0 items-center justify-center rounded-[8px]',
                    tile.tile,
                  )}
                >
                  <meta.Icon
                    className={cn('size-[18px]', tile.icon)}
                    strokeWidth={1.75}
                  />
                </span>
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <p className="text-[14px] font-bold leading-tight text-ink">
                    {meta.title}
                  </p>
                  {meta.body ? (
                    <p className="truncate text-[12.5px] text-ink-muted">
                      {meta.body}
                    </p>
                  ) : null}
                </div>
                <span className="shrink-0 pt-1 text-[12px] text-ink-muted">
                  {formatActivityTime(n.created_at, locale)}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/* ---------------- Monthly spotlight card ---------------- */

function SpotlightCard({
  eyebrow,
  title,
  body,
  ctaLabel,
}: {
  eyebrow: string;
  title: string;
  body: string;
  ctaLabel: string;
}) {
  return (
    <div className="relative isolate overflow-hidden rounded-xl border border-[rgba(221,192,185,0.3)] shadow-[0_1px_2px_rgba(30,27,25,0.04)]">
      <Image
        src="/images/Artist-dashboard/elvaute-skills-box-bg.png"
        alt=""
        fill
        sizes="(max-width: 1024px) 100vw, 50vw"
        className="-z-10 object-cover"
      />
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/75 via-black/40 to-black/20" />

      <div className="flex h-full min-h-[260px] flex-col items-start justify-between gap-4 p-6">
        <span className="inline-flex items-center rounded-full bg-[#c79a34] px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-white">
          {eyebrow}
        </span>
        <div className="flex flex-col gap-3">
          <h3 className="font-(family-name:--font-display) text-[28px] font-extrabold leading-tight tracking-[-0.01em] text-white">
            {title}
          </h3>
          <p className="max-w-[380px] text-[13.5px] leading-relaxed text-white/85">
            {body}
          </p>
          <button
            type="button"
            className="mt-2 self-start text-[13px] font-semibold text-white underline-offset-4 transition-opacity hover:underline hover:opacity-90"
          >
            {ctaLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
