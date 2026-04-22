'use client';

import { useState } from 'react';
import Image from 'next/image';
import { useQuery } from '@tanstack/react-query';
import { useTranslations, useLocale } from 'next-intl';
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
} from 'lucide-react';

import { Link } from '@/i18n/navigation';
import api from '@/lib/axios';
import Container from '@/components/shared/Container';
import AccountSidebar from '@/components/shared/AccountSidebar';
import { cn } from '@/lib/utils';
import type { ApiResponse, Pagination } from '@/types/api';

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

export default function OrdersPage() {
  const t = useTranslations();
  const locale = useLocale();
  const [page, setPage] = useState(1);
  const [copiedId, setCopiedId] = useState<number | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['orders', page],
    queryFn: async () => {
      const { data } = await api.get<OrdersResponse>(`/orders?page=${page}`);
      return data;
    },
  });

  const orders = data?.data ?? [];
  const pagination = data?.meta?.pagination;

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

          {isLoading ? (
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
