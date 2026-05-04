'use client';

import { useState } from 'react';
import Image from 'next/image';
import { useQuery } from '@tanstack/react-query';
import { useTranslations, useLocale } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { toast } from 'sonner';
import {
  Copy,
  Check,
  Package,
  FileText,
  RotateCcw,
  Truck,
  ChevronLeft,
  ChevronRight,
  Download,
  Receipt,
  Palette,
  Plus,
} from 'lucide-react';

import { Link } from '@/i18n/navigation';
import api from '@/lib/axios';
import Container from '@/components/shared/Container';
import AccountSidebar from '@/components/shared/AccountSidebar';
import { cn } from '@/lib/utils';
import type { ApiResponse, Pagination } from '@/types/api';
import type { RefundRequest, CommissionRequest, CommissionStatus } from '@/types/models';
import StatusPill, { type StatusTone } from '@/components/shared/StatusPill';
import { useAuthStore } from '@/stores/authStore';
import { buttonVariants } from '@/components/ui/button';

interface OrderListItem {
  id: number;
  order_number: string;
  status: 'placed' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled' | 'refunded';
  payment_method: string;
  payment_status: string;
  total_egp: number | string;
  shipping_cost_egp: number | string;
  delivered_at?: string | null;
  created_at: string;
  items: {
    id: number;
    quantity: number;
    unit_price_egp: number | string;
    subtotal_egp: number | string;
    product?: { id: number; title: string; image?: string | null } | null;
  }[];
}

interface OrdersResponse extends ApiResponse<OrderListItem[]> {
  meta?: { pagination?: Pagination };
}

type StatusKey = OrderListItem['status'];

const statusStyles: Record<StatusKey, string> = {
  placed:     'bg-[#e6f2f4] text-[#1e3a3d]',
  confirmed:  'bg-[#e6f2f4] text-[#1e3a3d]',
  shipped:    'bg-[#fff3d9] text-[#8b5a1e]',
  delivered:  'bg-[#dff0d4] text-[#2d5a1e]',
  cancelled:  'bg-[#fde3e1] text-[#8b2a1e]',
  refunded:   'bg-[#ece5e0] text-[#56423d]',
};

const REFUND_STATUS_TONE: Record<RefundRequest['status'], StatusTone> = {
  open: 'pending',
  admin_review: 'info',
  approved: 'success',
  rejected: 'danger',
};

const COMMISSION_STATUS_TONE: Record<string, StatusTone> = {
  pending: 'pending',
  negotiating: 'info',
  in_progress: 'pending',
  accepted: 'active',
  declined: 'danger',
  delivered: 'active',
  completed: 'success',
  disputed: 'danger',
};

type Tab = 'orders' | 'commissions' | 'refunds';

export default function OrdersPage() {
  const t = useTranslations();
  const locale = useLocale();
  const searchParams = useSearchParams();
  const initialTab = (['orders', 'commissions', 'refunds'] as Tab[]).includes(
    searchParams.get('tab') as Tab
  )
    ? (searchParams.get('tab') as Tab)
    : 'orders';
  const [page, setPage] = useState(1);
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [tab, setTab] = useState<Tab>(initialTab);
  const token = useAuthStore((s) => s.token);

  const { data: ordersData, isLoading: ordersLoading } = useQuery({
    queryKey: ['orders', page],
    queryFn: async () => {
      const { data } = await api.get<OrdersResponse>(`/orders?page=${page}`);
      return data;
    },
  });

  const { data: commissionsData, isLoading: commissionsLoading } = useQuery({
    queryKey: ['commissions', 'list'],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<CommissionRequest[]>>('/commissions');
      return data.data;
    },
    enabled: !!token && tab === 'commissions',
  });

  const { data: refundsData, isLoading: refundsLoading } = useQuery({
    queryKey: ['refunds'],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<RefundRequest[]>>('/refunds');
      return data.data;
    },
    enabled: !!token && tab === 'refunds',
  });

  const orders = ordersData?.data ?? [];
  const pagination = ordersData?.meta?.pagination;
  const commissions = commissionsData ?? [];
  const refunds = refundsData ?? [];

  const dateFmtShort = new Intl.DateTimeFormat(
    locale === 'ar' ? 'ar-EG' : 'en-US',
    { year: 'numeric', month: 'short', day: 'numeric' }
  );
  const nf = locale === 'ar' ? 'ar-EG' : 'en-US';

  const tabs: { key: Tab; label: string }[] = [
    { key: 'orders', label: t('nav.orders') },
    { key: 'commissions', label: t('nav.myCommissions') },
    { key: 'refunds', label: t('nav.refunds') },
  ];

  const fmt = (n: number | string) =>
    Number(n).toLocaleString(locale === 'ar' ? 'ar-EG' : 'en-US');

  const handleCopy = async (order: OrderListItem) => {
    try {
      await navigator.clipboard.writeText(order.order_number);
      setCopiedId(order.id);
      toast.success(t('orders.copied'));
      setTimeout(() => setCopiedId((id) => (id === order.id ? null : id)), 1500);
    } catch {
      /* noop */
    }
  };

  return (
    <Container className="py-10">
      <div className="flex flex-col gap-10 lg:flex-row lg:items-start lg:gap-12">
        <AccountSidebar active="orders" />

        <main className="flex-1 min-w-0">
          <header className="mb-8 flex flex-col gap-1">
            <h1 className="font-(family-name:--font-display) text-[28px] font-bold leading-tight text-ink">
              {t('orders.title')}
            </h1>
            <p className="text-[13px] text-ink-muted">
              {t('orders.subtitle')}
            </p>
          </header>

            {/* Tabs */}
            <div
              role="tablist"
              className="mb-8 flex items-center gap-8 border-b border-[rgba(221,192,185,0.4)]"
            >
              {tabs.map(({ key, label }) => {
                const isActive = tab === key;
                return (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setTab(key)}
                    className={cn(
                      'relative shrink-0 pb-3 text-[13px] font-bold uppercase tracking-[0.14em] transition-colors',
                      isActive ? 'text-primary' : 'text-ink-muted hover:text-ink',
                    )}
                  >
                    {label}
                    {isActive ? (
                      <span
                        aria-hidden
                        className="absolute inset-x-0 -bottom-px h-0.5 rounded-full bg-primary"
                      />
                    ) : null}
                  </button>
                );
              })}
            </div>

            {tab === 'orders' ? (
              ordersLoading ? (
                <div className="flex flex-col gap-4">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <div
                      key={i}
                      className="h-44 animate-pulse rounded-lg bg-[#fbf2ee]/60"
                    />
                  ))}
                </div>
              ) : orders.length === 0 ? (
                <EmptyOrders t={t} />
              ) : (
                <div className="flex flex-col gap-5">
                  {orders.map((order) => (
                    <OrderCard
                      key={order.id}
                      order={order}
                      locale={locale}
                      fmt={fmt}
                      t={t}
                      copied={copiedId === order.id}
                      onCopy={() => handleCopy(order)}
                    />
                  ))}

                  {pagination && pagination.last_page > 1 ? (
                    <Pagination
                      current={pagination.current_page}
                      total={pagination.last_page}
                      onChange={setPage}
                    />
                  ) : null}
                </div>
              )
            ) : tab === 'commissions' ? (
              commissionsLoading ? (
                <div className="flex flex-col gap-3">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <div
                      key={i}
                      className="h-24 animate-pulse rounded-lg bg-[#fbf2ee]/60"
                    />
                  ))}
                </div>
              ) : commissions.length === 0 ? (
                <EmptyCommissions t={t} />
              ) : (
                <div className="flex flex-col gap-3">
                  {commissions.map((c) => (
                    <CommissionCard
                      key={c.id}
                      commission={c}
                      dateFmt={dateFmtShort}
                      nf={nf}
                      t={t}
                    />
                  ))}
                </div>
              )
            ) : refundsLoading ? (
              <div className="flex flex-col gap-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-24 animate-pulse rounded-lg bg-[#fbf2ee]/60"
                  />
                ))}
              </div>
            ) : refunds.length === 0 ? (
              <EmptyRefunds t={t} />
            ) : (
              <div className="flex flex-col gap-3">
                {refunds.map((refund) => (
                  <RefundCard key={refund.id} refund={refund} locale={locale} t={t} />
                ))}
              </div>
            )}
          </main>
      </div>
    </Container>
  );
}

function OrderCard({
  order,
  locale,
  fmt,
  t,
  copied,
  onCopy,
}: {
  order: OrderListItem;
  locale: string;
  fmt: (n: number | string) => string;
  t: ReturnType<typeof useTranslations>;
  copied: boolean;
  onCopy: () => void;
}) {
  const status = order.status;
  const date = new Date(order.created_at);
  const dateStr = date.toLocaleDateString(locale === 'ar' ? 'ar-EG' : 'en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  const timeStr = date.toLocaleTimeString(locale === 'ar' ? 'ar-EG' : 'en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });

  const visibleItems = order.items.slice(0, 3);
  const extra = order.items.length - visibleItems.length;

  return (
    <article className="rounded-lg border border-[rgba(221,192,185,0.3)] bg-white p-6 shadow-card transition-shadow hover:shadow-card-hover">
      {/* Top row: order number + date + status */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-muted">
              {t('orders.orderNumber')}
            </span>
            <span className="font-(family-name:--font-display) text-[15px] font-bold text-ink">
              {order.order_number}
            </span>
            <button
              type="button"
              onClick={onCopy}
              className="inline-flex size-6 items-center justify-center rounded text-ink-muted transition-colors hover:bg-[#fbf2ee] hover:text-primary"
              aria-label={t('orders.copyOrderId')}
            >
              {copied ? (
                <Check className="size-3.5" strokeWidth={2.25} />
              ) : (
                <Copy className="size-3.5" strokeWidth={1.75} />
              )}
            </button>
          </div>
          <p className="text-[12px] text-ink-muted">
            {dateStr} · {timeStr}
          </p>
        </div>

        <span
          className={cn(
            'inline-flex h-7 items-center rounded-full px-3 text-[11px] font-bold uppercase tracking-[0.12em]',
            statusStyles[status],
          )}
        >
          {t(`orders.${status}`)}
        </span>
      </div>

      {/* Thumbnails + total */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          {visibleItems.map((item) => (
            <div
              key={item.id}
              className="relative size-14 overflow-hidden rounded-md bg-[#fbf2ee]"
            >
              {item.product?.image ? (
                <Image
                  src={item.product.image}
                  alt={item.product.title}
                  fill
                  className="object-cover"
                  sizes="56px"
                />
              ) : (
                <div className="flex size-full items-center justify-center text-ink-muted">
                  <Package className="size-5" strokeWidth={1.5} />
                </div>
              )}
            </div>
          ))}
          {extra > 0 ? (
            <span className="inline-flex h-14 items-center justify-center rounded-md border border-dashed border-[rgba(221,192,185,0.8)] bg-[#fbf2ee]/50 px-3 text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-muted">
              {t('orders.moreItems', { count: extra })}
            </span>
          ) : null}
        </div>

        <div className="flex flex-col items-end">
          <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink-muted">
            {t('orders.totalValue')}
          </span>
          <span className="font-(family-name:--font-display) text-[22px] font-bold text-primary">
            {fmt(order.total_egp)}{' '}
            <span className="text-[11px] font-semibold text-ink-muted">
              {t('common.currency')}
            </span>
          </span>
        </div>
      </div>

      {/* Divider */}
      <div className="my-5 h-px bg-[rgba(221,192,185,0.3)]" />

      {/* Actions */}
      <div className="flex flex-wrap items-center gap-2">
        {status === 'shipped' ? (
          <>
            <ActionPrimary href={`/orders/${order.id}`} icon={Truck}>
              {t('orders.trackOrder')}
            </ActionPrimary>
            <ActionOutline href={`/orders/${order.id}`}>
              {t('orders.details')}
            </ActionOutline>
          </>
        ) : status === 'delivered' ? (
          <>
            <ActionPrimary href={`/orders/${order.id}`}>
              {t('orders.details')}
            </ActionPrimary>
            <InvoiceButton order={order} label={t('orders.invoice')} loadingLabel={t('common.loading')} />
            <ActionOutline
              href={`/refunds/new?order=${order.id}`}
              icon={RotateCcw}
            >
              {t('orders.requestRefund')}
            </ActionOutline>
          </>
        ) : (
          <ActionPrimary href={`/orders/${order.id}`}>
            {t('orders.details')}
          </ActionPrimary>
        )}
      </div>
    </article>
  );
}

function ActionPrimary({
  href,
  icon: Icon,
  children,
}: {
  href: string;
  icon?: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className="btn-brand inline-flex h-10 items-center justify-center gap-2 rounded-md px-5 text-[11px] font-bold uppercase tracking-[0.12em]"
    >
      {Icon ? <Icon className="size-3.5" strokeWidth={2} /> : null}
      {children}
    </Link>
  );
}

function ActionOutline({
  href,
  icon: Icon,
  children,
}: {
  href: string;
  icon?: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-[rgba(221,192,185,0.6)] bg-white px-5 text-[11px] font-bold uppercase tracking-[0.12em] text-ink transition-colors hover:border-primary hover:text-primary"
    >
      {Icon ? <Icon className="size-3.5" strokeWidth={2} /> : null}
      {children}
    </Link>
  );
}

function InvoiceButton({
  order,
  label,
  loadingLabel,
}: {
  order: OrderListItem;
  label: string;
  loadingLabel: string;
}) {
  const [busy, setBusy] = useState(false);
  const handle = async () => {
    setBusy(true);
    try {
      const res = await api.get(`/orders/${order.id}/invoice`, {
        responseType: 'blob',
      });
      const blob = new Blob([res.data as BlobPart], {
        type: 'application/pdf',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `invoice-${order.order_number}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      toast.error('Failed to download invoice');
    } finally {
      setBusy(false);
    }
  };
  return (
    <button
      type="button"
      onClick={handle}
      disabled={busy}
      className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-[rgba(221,192,185,0.6)] bg-white px-5 text-[11px] font-bold uppercase tracking-[0.12em] text-ink transition-colors hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-60"
    >
      {busy ? (
        <Download className="size-3.5 animate-pulse" strokeWidth={2} />
      ) : (
        <FileText className="size-3.5" strokeWidth={2} />
      )}
      {busy ? loadingLabel : label}
    </button>
  );
}

function EmptyOrders({ t }: { t: ReturnType<typeof useTranslations> }) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-lg border border-[rgba(221,192,185,0.3)] bg-white px-6 py-16 text-center shadow-card">
      <div className="flex size-14 items-center justify-center rounded-full bg-[#fbf2ee] text-primary">
        <Package className="size-6" strokeWidth={1.5} />
      </div>
      <h3 className="font-(family-name:--font-display) text-xl font-bold text-ink">
        {t('common.noResults')}
      </h3>
      <p className="max-w-sm text-sm text-ink-muted">
        {t('orders.emptyDescription')}
      </p>
      <Link
        href="/products"
        className="btn-brand mt-2 inline-flex h-11 items-center justify-center rounded-md px-6 text-[11px] font-bold uppercase tracking-[0.12em]"
      >
        {t('cart.continueShopping')}
      </Link>
    </div>
  );
}

function Pagination({
  current,
  total,
  onChange,
}: {
  current: number;
  total: number;
  onChange: (page: number) => void;
}) {
  const pages = Array.from({ length: total }, (_, i) => i + 1);
  return (
    <nav className="mt-6 flex items-center justify-center gap-2">
      <button
        type="button"
        disabled={current === 1}
        onClick={() => onChange(current - 1)}
        className="inline-flex size-9 items-center justify-center rounded-md border border-[rgba(221,192,185,0.6)] bg-white text-ink-muted transition-colors hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-[rgba(221,192,185,0.6)] disabled:hover:text-ink-muted"
        aria-label="previous"
      >
        <ChevronLeft className="size-4 rtl:rotate-180" strokeWidth={1.75} />
      </button>
      {pages.map((p) => (
        <button
          key={p}
          type="button"
          onClick={() => onChange(p)}
          className={cn(
            'inline-flex size-9 items-center justify-center rounded-md text-[12px] font-semibold transition-colors',
            p === current
              ? 'bg-primary text-white'
              : 'border border-[rgba(221,192,185,0.6)] bg-white text-ink-muted hover:border-primary hover:text-primary',
          )}
        >
          {p}
        </button>
      ))}
      <button
        type="button"
        disabled={current === total}
        onClick={() => onChange(current + 1)}
        className="inline-flex size-9 items-center justify-center rounded-md border border-[rgba(221,192,185,0.6)] bg-white text-ink-muted transition-colors hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-[rgba(221,192,185,0.6)] disabled:hover:text-ink-muted"
        aria-label="next"
      >
        <ChevronRight className="size-4 rtl:rotate-180" strokeWidth={1.75} />
      </button>
    </nav>
  );
}

function RefundCard({
  refund,
  locale,
  t,
}: {
  refund: RefundRequest;
  locale: string;
  t: ReturnType<typeof useTranslations>;
}) {
  const dateFmt = new Intl.DateTimeFormat(locale === 'ar' ? 'ar-EG' : 'en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  return (
    <article className="flex flex-col gap-3 rounded-lg border border-[rgba(221,192,185,0.3)] bg-white p-5 shadow-card sm:flex-row sm:items-start sm:justify-between transition-shadow hover:shadow-card-hover">
      <div className="flex flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-(family-name:--font-display) text-base font-bold text-ink">
            {refund.order
              ? `${t('refunds.orderLabel')} #${refund.order.order_number ?? refund.order.id}`
              : `${t('refunds.commissionLabel')} #${refund.commission?.id ?? ''}`}
          </h3>
          <StatusPill tone={REFUND_STATUS_TONE[refund.status]}>
            {t(`refunds.${refund.status}`)}
          </StatusPill>
        </div>
        <p className="text-[12.5px] text-ink-muted">
          {t(`refunds.${refund.reason_category}`)} ·{' '}
          {dateFmt.format(new Date(refund.created_at))}
        </p>
        {refund.admin_note ? (
          <p className="mt-2 rounded-md bg-[#fbf2ee] px-3 py-2 text-[12px] italic text-ink border border-[rgba(221,192,185,0.4)]">
            {refund.admin_note}
          </p>
        ) : null}
      </div>
    </article>
  );
}

function EmptyRefunds({ t }: { t: ReturnType<typeof useTranslations> }) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-lg border border-[rgba(221,192,185,0.3)] bg-white px-6 py-16 text-center shadow-card">
      <div className="flex size-14 items-center justify-center rounded-full bg-[#fbf2ee] text-primary">
        <Receipt className="size-6" strokeWidth={1.5} />
      </div>
      <h3 className="font-(family-name:--font-display) text-xl font-bold text-ink">
        {t('refunds.noRefunds')}
      </h3>
    </div>
  );
}

function CommissionCard({
  commission: c,
  dateFmt,
  nf,
  t,
}: {
  commission: CommissionRequest;
  dateFmt: Intl.DateTimeFormat;
  nf: string;
  t: ReturnType<typeof useTranslations>;
}) {
  return (
    <Link
      href={`/commissions/${c.id}`}
      className="group flex flex-col gap-3 rounded-lg border border-[rgba(221,192,185,0.3)] bg-white p-5 shadow-card transition-all hover:-translate-y-0.5 hover:shadow-card-hover sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-(family-name:--font-display) text-base font-bold text-ink group-hover:text-primary">
            {c.title}
          </h3>
          <StatusPill tone={COMMISSION_STATUS_TONE[c.status] ?? 'neutral'}>
            {t(`commissions.${c.status}`)}
          </StatusPill>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-muted">
          {c.artist ? <span>@{c.artist.username}</span> : null}
          <span>{dateFmt.format(new Date(c.created_at))}</span>
          {c.deadline ? (
            <span>
              {t('commissions.deadline')}:{' '}
              {dateFmt.format(new Date(c.deadline))}
            </span>
          ) : null}
        </div>
      </div>
      <div className="text-end">
        {c.agreed_price ? (
          <p className="font-(family-name:--font-display) text-lg font-bold text-primary">
            {Number(c.agreed_price).toLocaleString(nf)}{' '}
            <span className="text-xs text-ink-muted">
              {t('common.currency')}
            </span>
          </p>
        ) : c.budget_min || c.budget_max ? (
          <p className="text-sm text-ink-muted">
            {Number(c.budget_min ?? 0).toLocaleString(nf)} –{' '}
            {Number(c.budget_max ?? 0).toLocaleString(nf)}{' '}
            {t('common.currency')}
          </p>
        ) : null}
      </div>
    </Link>
  );
}

function EmptyCommissions({ t }: { t: ReturnType<typeof useTranslations> }) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-lg border border-[rgba(221,192,185,0.3)] bg-white px-6 py-16 text-center shadow-card">
      <div className="flex size-14 items-center justify-center rounded-full bg-[#fbf2ee] text-primary">
        <Palette className="size-6" strokeWidth={1.5} />
      </div>
      <h3 className="font-(family-name:--font-display) text-xl font-bold text-ink">
        {t('commissions.noMessages')}
      </h3>
      <Link
        href="/services"
        className={cn(buttonVariants(), 'mt-2')}
      >
        {t('nav.services')}
      </Link>
    </div>
  );
}
