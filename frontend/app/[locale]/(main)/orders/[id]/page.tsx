'use client';

import { use, useState } from 'react';
import Image from 'next/image';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations, useLocale } from 'next-intl';
import { toast } from 'sonner';
import {
  ArrowLeft,
  Check,
  Truck,
  Download,
  RotateCcw,
  Copy,
  Package,
  Sparkles,
  CircleDot,
  MapPin,
} from 'lucide-react';

import { Link } from '@/i18n/navigation';
import api from '@/lib/axios';
import Container from '@/components/shared/Container';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { ApiResponse, ApiError } from '@/types/api';

type Status =
  | 'placed'
  | 'confirmed'
  | 'shipped'
  | 'delivered'
  | 'cancelled'
  | 'refunded';

interface OrderDetail {
  id: number;
  order_number: string;
  status: Status;
  payment_method: 'stripe' | 'paypal' | 'cod' | string;
  payment_status: string;
  total_egp: number | string;
  shipping_cost_egp: number | string;
  shipping_address?: {
    name?: string;
    phone?: string;
    governorate?: string;
    city?: string;
    address?: string;
  };
  notes?: string;
  delivered_at?: string | null;
  created_at: string;
  items: {
    id: number;
    quantity: number;
    unit_price_egp: number | string;
    subtotal_egp: number | string;
    product?: { id: number; title: string; image?: string | null } | null;
  }[];
  can_request_refund: boolean;
  refund_request?: { id: number; status: string } | null;
}

const statusStyles: Record<Status, string> = {
  placed:     'bg-[#e6f2f4] text-[#1e3a3d]',
  confirmed:  'bg-[#e6f2f4] text-[#1e3a3d]',
  shipped:    'bg-[#fff3d9] text-[#8b5a1e]',
  delivered:  'bg-[#dff0d4] text-[#2d5a1e]',
  cancelled:  'bg-[#fde3e1] text-[#8b2a1e]',
  refunded:   'bg-[#ece5e0] text-[#56423d]',
};

const TIMELINE: Status[] = ['placed', 'confirmed', 'shipped', 'delivered'];

export default function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const t = useTranslations();
  const locale = useLocale();
  const queryClient = useQueryClient();
  const [copied, setCopied] = useState(false);

  const { data: order, isLoading } = useQuery({
    queryKey: ['orders', id],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<OrderDetail>>(
        `/orders/${id}`,
      );
      return data.data;
    },
  });

  const confirmMutation = useMutation({
    mutationFn: () => api.post(`/orders/${id}/confirm-delivery`),
    onSuccess: () => {
      toast.success(t('orders.confirmDeliverySuccess'));
      queryClient.invalidateQueries({ queryKey: ['orders', id] });
    },
    onError: (e: ApiError) =>
      toast.error(e.response?.data?.message ?? t('errors.serverError')),
  });

  const cancelMutation = useMutation({
    mutationFn: () => api.post(`/orders/${id}/cancel`),
    onSuccess: () => {
      toast.success(t('orders.cancelSuccess'));
      queryClient.invalidateQueries({ queryKey: ['orders', id] });
    },
    onError: (e: ApiError) =>
      toast.error(e.response?.data?.message ?? t('errors.serverError')),
  });

  const fmt = (n: number | string) =>
    Number(n).toLocaleString(locale === 'ar' ? 'ar-EG' : 'en-US');

  const handleCopy = async () => {
    if (!order) return;
    try {
      await navigator.clipboard.writeText(order.order_number);
      setCopied(true);
      toast.success(t('orders.copied'));
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* noop */
    }
  };

  const [downloading, setDownloading] = useState(false);
  const handleDownloadInvoice = async () => {
    if (!order) return;
    setDownloading(true);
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
      toast.error(t('errors.serverError'));
    } finally {
      setDownloading(false);
    }
  };

  if (isLoading) {
    return (
      <Container className="py-10">
        <div className="flex flex-col gap-6">
          <div className="h-8 w-64 animate-pulse rounded bg-[#fbf2ee]/80" />
          <div className="h-24 animate-pulse rounded-lg bg-[#fbf2ee]/80" />
          <div className="h-96 animate-pulse rounded-lg bg-[#fbf2ee]/80" />
        </div>
      </Container>
    );
  }

  if (!order) {
    return (
      <Container className="py-10">
        <div className="flex justify-center py-20">
          <p className="text-sm text-ink-muted">{t('common.noResults')}</p>
        </div>
      </Container>
    );
  }

  const currentStep = TIMELINE.indexOf(order.status);
  const subtotal = order.items.reduce(
    (acc, it) => acc + Number(it.subtotal_egp),
    0,
  );
  const shippingFee = Number(order.shipping_cost_egp);
  const totalNum = Number(order.total_egp);
  const tax = Math.max(0, totalNum - subtotal - shippingFee);

  const paymentLabelKey =
    order.payment_method === 'stripe'
      ? 'orders.paymentCard'
      : order.payment_method === 'paypal'
        ? 'orders.paymentPaypal'
        : 'orders.paymentCod';

  const addr = order.shipping_address;
  const trackingVisible = !['cancelled', 'refunded'].includes(order.status);
  const canCancel = ['placed', 'confirmed'].includes(order.status);

  return (
    <Container className="py-10">
      <div className="flex flex-col gap-8">
        {/* Back link */}
        <Link
          href="/orders"
          className="inline-flex items-center gap-2 self-start text-[12px] font-semibold uppercase tracking-[0.12em] text-ink-muted transition-colors hover:text-primary"
        >
          <ArrowLeft className="size-3.5 rtl:rotate-180" strokeWidth={2} />
          {t('orders.backToOrders')}
        </Link>

        {/* Header row */}
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex flex-col gap-2">
            <h1 className="font-(family-name:--font-display) text-[28px] font-bold leading-tight text-ink">
              {t('orders.orderDetailsTitle')}
            </h1>
            <div className="flex flex-wrap items-center gap-2 text-[13px] text-ink-muted">
              <span className="font-semibold">{t('orders.orderIdLabel')}</span>
              <span className="font-(family-name:--font-display) text-ink">
                {order.order_number}
              </span>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex size-6 items-center justify-center rounded text-ink-muted transition-colors hover:bg-[#fbf2ee] hover:text-primary"
                aria-label={t('orders.copyOrderId')}
              >
                {copied ? (
                  <Check className="size-3.5" strokeWidth={2.25} />
                ) : (
                  <Copy className="size-3.5" strokeWidth={1.75} />
                )}
              </button>
              <span
                className={cn(
                  'ms-1 inline-flex h-7 items-center rounded-full px-3 text-[11px] font-bold uppercase tracking-[0.12em]',
                  statusStyles[order.status],
                )}
              >
                {t(`orders.${order.status}`)}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={downloading}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-[rgba(221,192,185,0.6)] bg-white px-5 text-[11px] font-bold uppercase tracking-[0.12em] text-ink transition-colors hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-60"
              onClick={handleDownloadInvoice}
            >
              <Download className="size-3.5" strokeWidth={2} />
              {downloading ? t('common.loading') : t('orders.downloadInvoice')}
            </button>
            {order.can_request_refund && !order.refund_request ? (
              <Link
                href={`/refunds/new?order=${order.id}`}
                className="btn-brand inline-flex h-10 items-center justify-center gap-2 rounded-md px-5 text-[11px] font-bold uppercase tracking-[0.12em]"
              >
                <RotateCcw className="size-3.5" strokeWidth={2} />
                {t('orders.requestRefund')}
              </Link>
            ) : null}
          </div>
        </header>

        {/* Timeline */}
        {trackingVisible ? (
          <section className="rounded-lg border border-[rgba(221,192,185,0.3)] bg-white p-8 shadow-card">
            <ol className="flex items-center justify-between gap-2">
              {TIMELINE.map((step, i) => {
                const state =
                  i < currentStep
                    ? 'complete'
                    : i === currentStep
                      ? 'active'
                      : 'upcoming';
                const isLast = i === TIMELINE.length - 1;
                return (
                  <li
                    key={step}
                    className={cn(
                      'flex items-center',
                      isLast ? 'shrink-0' : 'flex-1',
                    )}
                  >
                    <div className="flex flex-col items-center gap-2">
                      <div
                        className={cn(
                          'flex size-11 items-center justify-center rounded-full transition-colors',
                          state === 'complete' &&
                            'bg-primary text-white',
                          state === 'active' &&
                            'bg-primary text-white ring-4 ring-primary/20',
                          state === 'upcoming' &&
                            'border border-[rgba(221,192,185,0.6)] bg-white text-ink-muted',
                        )}
                      >
                        {state === 'complete' ? (
                          <Check className="size-5" strokeWidth={2.25} />
                        ) : state === 'active' ? (
                          <CircleDot className="size-5" strokeWidth={2} />
                        ) : (
                          <span className="text-[13px] font-bold">{i + 1}</span>
                        )}
                      </div>
                      <span
                        className={cn(
                          'text-[11px] font-bold uppercase tracking-[0.14em]',
                          state === 'upcoming'
                            ? 'text-ink-muted'
                            : 'text-ink',
                        )}
                      >
                        {t(`orders.${step}`)}
                      </span>
                    </div>
                    {!isLast ? (
                      <div
                        className={cn(
                          'mx-3 -mt-6 h-0.5 flex-1',
                          i < currentStep ? 'bg-primary' : 'bg-[rgba(221,192,185,0.5)]',
                        )}
                      />
                    ) : null}
                  </li>
                );
              })}
            </ol>
          </section>
        ) : null}

        {/* Items + sidebar */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_360px]">
          {/* Items section */}
          <section className="flex flex-col gap-5 rounded-lg border border-[rgba(221,192,185,0.3)] bg-white p-6 shadow-card lg:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-(family-name:--font-display) text-[20px] font-bold text-ink">
                {t('orders.itemsCount', { count: order.items.length })}
              </h2>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fbf2ee] px-3 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-primary">
                <Sparkles className="size-3.5" strokeWidth={2} />
                {t('orders.handcraftedQuality')}
              </span>
            </div>

            <div className="flex flex-col gap-4">
              {order.items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-start gap-4 rounded-md border border-[rgba(221,192,185,0.3)] bg-[#fffaf7] p-4"
                >
                  <div className="relative size-20 shrink-0 overflow-hidden rounded-md bg-[#fbf2ee]">
                    {item.product?.image ? (
                      <Image
                        src={item.product.image}
                        alt={item.product.title}
                        fill
                        className="object-cover"
                        sizes="80px"
                      />
                    ) : (
                      <div className="flex size-full items-center justify-center text-ink-muted">
                        <Package className="size-6" strokeWidth={1.5} />
                      </div>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col gap-1.5">
                    <h3 className="font-(family-name:--font-display) text-[15px] font-bold leading-snug text-ink">
                      {item.product?.title ?? `#${item.id}`}
                    </h3>
                    <p className="line-clamp-2 text-[12px] leading-relaxed text-ink-muted">
                      {fmt(Number(item.unit_price_egp))} {t('common.currency')}{' '}
                      · {t('orders.qtyShort', { count: item.quantity })}
                    </p>
                    <span className="mt-1 inline-flex w-fit items-center rounded-full bg-[#fbf2ee] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-primary">
                      {t('orders.qtyShort', { count: item.quantity })}
                    </span>
                  </div>
                  <div className="shrink-0 text-end">
                    <p className="font-(family-name:--font-display) text-[17px] font-bold text-primary">
                      {fmt(Number(item.subtotal_egp))}
                    </p>
                    <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-muted">
                      {t('common.currency')}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* Bottom actions (cancel / confirm delivery) */}
            {(canCancel || order.status === 'shipped') ? (
              <div className="flex flex-wrap items-center gap-2 border-t border-[rgba(221,192,185,0.3)] pt-5">
                {canCancel ? (
                  <Button
                    variant="destructive"
                    onClick={() => cancelMutation.mutate()}
                    disabled={cancelMutation.isPending}
                    className="h-10"
                  >
                    {cancelMutation.isPending
                      ? t('common.loading')
                      : t('orders.cancelOrder')}
                  </Button>
                ) : null}
                {order.status === 'shipped' ? (
                  <Button
                    onClick={() => confirmMutation.mutate()}
                    disabled={confirmMutation.isPending}
                    className="btn-brand h-10 px-5 text-[11px] font-bold uppercase tracking-[0.12em]"
                  >
                    {confirmMutation.isPending
                      ? t('common.loading')
                      : t('orders.confirmDelivery')}
                  </Button>
                ) : null}
              </div>
            ) : null}
          </section>

          {/* Right sidebar */}
          <aside className="flex flex-col gap-5">
            {/* Shipping Address */}
            {addr ? (
              <div className="flex flex-col gap-4 rounded-lg border border-[rgba(221,192,185,0.3)] bg-white p-6 shadow-card">
                <div className="flex items-center gap-2">
                  <div className="flex size-9 items-center justify-center rounded-md bg-[#fbf2ee] text-primary">
                    <Truck className="size-4" strokeWidth={1.75} />
                  </div>
                  <h3 className="font-(family-name:--font-display) text-[15px] font-bold uppercase tracking-[0.08em] text-ink">
                    {t('orders.shippingAddressTitle')}
                  </h3>
                </div>
                <div className="flex flex-col gap-1.5 text-[13px] leading-relaxed">
                  {addr.name ? (
                    <p className="font-semibold text-ink">{addr.name}</p>
                  ) : null}
                  {addr.address ? (
                    <p className="text-ink-muted">{addr.address}</p>
                  ) : null}
                  {addr.city || addr.governorate ? (
                    <p className="flex items-center gap-1 text-ink-muted">
                      <MapPin className="size-3.5" strokeWidth={1.75} />
                      {[addr.city, addr.governorate].filter(Boolean).join(', ')}
                    </p>
                  ) : null}
                  {addr.phone ? (
                    <p dir="ltr" className="text-start font-medium text-ink">
                      {addr.phone}
                    </p>
                  ) : null}
                </div>
              </div>
            ) : null}

            {/* Payment Summary */}
            <div className="flex flex-col gap-4 rounded-lg border border-[rgba(221,192,185,0.3)] bg-white p-6 shadow-card">
              <h3 className="font-(family-name:--font-display) text-[15px] font-bold uppercase tracking-[0.08em] text-ink">
                {t('orders.paymentSummaryTitle')}
              </h3>
              <div className="flex flex-col gap-2.5 text-[13px]">
                <SummaryRow
                  label={t('cart.subtotal')}
                  value={`${fmt(subtotal)} ${t('common.currency')}`}
                />
                <SummaryRow
                  label={t('orders.shippingFee')}
                  value={`${fmt(shippingFee)} ${t('common.currency')}`}
                />
                {tax > 0 ? (
                  <SummaryRow
                    label={t('orders.artisanalTax')}
                    value={`${fmt(tax)} ${t('common.currency')}`}
                  />
                ) : null}
                <div className="h-px bg-[rgba(221,192,185,0.4)]" />
                <div className="flex items-baseline justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink">
                    {t('orders.total')}
                  </span>
                  <span className="font-(family-name:--font-display) text-[20px] font-bold text-primary">
                    {fmt(totalNum)}{' '}
                    <span className="text-[11px] font-semibold text-ink-muted">
                      {t('common.currency')}
                    </span>
                  </span>
                </div>
                <p className="pt-1 text-[11px] font-medium text-ink-muted">
                  {t('orders.paidVia', { method: t(paymentLabelKey) })}
                </p>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </Container>
  );
}

function SummaryRow({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-ink-muted">{label}</span>
      <span className="font-semibold text-ink">{value}</span>
    </div>
  );
}
