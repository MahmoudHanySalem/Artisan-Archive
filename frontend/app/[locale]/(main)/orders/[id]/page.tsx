'use client';

import { use } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { Link } from '@/i18n/navigation';
import api from '@/lib/axios';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import type { ApiResponse } from '@/types/api';
import type { ApiError } from '@/types/api';

interface OrderDetail {
  id: number;
  order_number: string;
  status: string;
  payment_method: string;
  payment_status: string;
  total_egp: number | string;
  shipping_address?: { name?: string; phone?: string; governorate?: string; city?: string; address?: string };
  notes?: string;
  delivered_at?: string;
  created_at: string;
  items: {
    id: number;
    quantity: number;
    unit_price_egp: number | string;
    subtotal_egp: number | string;
    product?: { id: number; title: string; image?: string };
  }[];
  can_request_refund: boolean;
  refund_request?: { id: number; status: string } | null;
}

const statusColor: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
  placed: 'default', confirmed: 'secondary', shipped: 'outline',
  delivered: 'default', cancelled: 'destructive', refunded: 'secondary',
};

const TIMELINE = ['placed', 'confirmed', 'shipped', 'delivered'];

export default function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const t = useTranslations();
  const queryClient = useQueryClient();

  const { data: order, isLoading } = useQuery({
    queryKey: ['orders', id],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<OrderDetail>>(`/orders/${id}`);
      return data.data;
    },
  });

  const confirmMutation = useMutation({
    mutationFn: () => api.post(`/orders/${id}/confirm-delivery`),
    onSuccess: () => {
      toast.success(t('orders.confirmDeliverySuccess'));
      queryClient.invalidateQueries({ queryKey: ['orders', id] });
    },
    onError: (e: ApiError) => toast.error(e.response?.data?.message ?? t('errors.serverError')),
  });

  const cancelMutation = useMutation({
    mutationFn: () => api.post(`/orders/${id}/cancel`),
    onSuccess: () => {
      toast.success(t('orders.cancelSuccess'));
      queryClient.invalidateQueries({ queryKey: ['orders', id] });
    },
    onError: (e: ApiError) => toast.error(e.response?.data?.message ?? t('errors.serverError')),
  });

  if (isLoading) {
    return <div className="flex justify-center p-20"><p className="text-muted-foreground">{t('common.loading')}</p></div>;
  }

  if (!order) {
    return <div className="flex justify-center p-20"><p className="text-muted-foreground">{t('common.noResults')}</p></div>;
  }

  const currentStep = TIMELINE.indexOf(order.status);
  const totalNum = Number(order.total_egp);

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">{t('orders.details')}</h1>
          <p className="text-muted-foreground text-sm mt-1">
            {t('orders.orderNumber')}{order.order_number}
          </p>
        </div>
        <Badge variant={statusColor[order.status] ?? 'default'}>
          {t(`orders.${order.status}` as Parameters<typeof t>[0])}
        </Badge>
      </div>

      {/* Status timeline */}
      {!['cancelled', 'refunded'].includes(order.status) && (
        <div className="flex items-center gap-0">
          {TIMELINE.map((step, i) => (
            <div key={step} className="flex items-center flex-1 last:flex-none">
              <div className={`h-8 w-8 rounded-full flex items-center justify-center text-xs font-medium shrink-0 ${i <= currentStep ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>
                {i + 1}
              </div>
              <p className={`hidden md:block ms-1 text-xs ${i <= currentStep ? 'text-foreground font-medium' : 'text-muted-foreground'}`}>
                {t(`orders.${step}` as Parameters<typeof t>[0])}
              </p>
              {i < TIMELINE.length - 1 && (
                <div className={`flex-1 h-0.5 mx-2 ${i < currentStep ? 'bg-primary' : 'bg-muted'}`} />
              )}
            </div>
          ))}
        </div>
      )}

      <Separator />

      {/* Items */}
      <div className="space-y-3">
        <h2 className="font-semibold">{t('orders.items')}</h2>
        {order.items.map((item) => (
          <div key={item.id} className="flex items-center justify-between rounded-lg border p-3">
            <div>
              <p className="font-medium">{item.product?.title ?? `#${item.id}`}</p>
              <p className="text-sm text-muted-foreground">{t('cart.quantity')}: {item.quantity}</p>
            </div>
            <p className="font-semibold">
              {Number(item.subtotal_egp).toLocaleString('en-EG', { minimumFractionDigits: 2 })} {t('common.currency')}
            </p>
          </div>
        ))}
      </div>

      <Separator />

      {/* Totals + address */}
      <div className="grid md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <h2 className="font-semibold">{t('checkout.shippingAddress')}</h2>
          {order.shipping_address && (
            <div className="text-sm text-muted-foreground space-y-1">
              <p>{order.shipping_address.name}</p>
              <p>{order.shipping_address.address}</p>
              <p>{order.shipping_address.city}, {order.shipping_address.governorate}</p>
              <p>{order.shipping_address.phone}</p>
            </div>
          )}
        </div>
        <div className="space-y-2">
          <h2 className="font-semibold">{t('orders.paymentSummary')}</h2>
          <div className="text-sm space-y-1">
            <div className="flex justify-between">
              <span className="text-muted-foreground">{t('checkout.paymentMethod')}:</span>
              <span>{order.payment_method}</span>
            </div>
            <div className="flex justify-between font-semibold text-base pt-2 border-t">
              <span>{t('orders.total')}:</span>
              <span>{totalNum.toLocaleString('en-EG', { minimumFractionDigits: 2 })} {t('common.currency')}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-3 pt-2">
        <Link href="/orders" className={cn(buttonVariants({ variant: 'outline' }))}>
          {t('orders.back')}
        </Link>

        {['placed', 'confirmed'].includes(order.status) && (
          <Button
            variant="destructive"
            onClick={() => cancelMutation.mutate()}
            disabled={cancelMutation.isPending}
          >
            {cancelMutation.isPending ? t('common.loading') : t('orders.cancelOrder')}
          </Button>
        )}

        {order.status === 'shipped' && (
          <Button onClick={() => confirmMutation.mutate()} disabled={confirmMutation.isPending}>
            {confirmMutation.isPending ? t('common.loading') : t('orders.confirmDelivery')}
          </Button>
        )}

        {order.can_request_refund && !order.refund_request && (
          <Link
            href={`/refunds/new?order=${order.id}`}
            className={cn(buttonVariants({ variant: 'outline' }))}
          >
            {t('orders.requestRefund')}
          </Link>
        )}
      </div>
    </div>
  );
}
