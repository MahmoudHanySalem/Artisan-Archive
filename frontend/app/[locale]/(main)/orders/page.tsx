'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations, useLocale } from 'next-intl';
import { toast } from 'sonner';
import { Link } from '@/i18n/navigation';
import api from '@/lib/axios';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { ApiResponse } from '@/types/api';
import type { Order } from '@/types/models';
import type { ApiError } from '@/types/api';

const statusColor: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
  placed: 'default', confirmed: 'secondary', shipped: 'outline',
  delivered: 'default', cancelled: 'destructive', refunded: 'secondary',
};

export default function OrdersPage() {
  const t = useTranslations();
  const locale = useLocale();
  const queryClient = useQueryClient();

  const { data: orders, isLoading } = useQuery({
    queryKey: ['orders'],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<Order[]>>('/orders');
      return data.data;
    },
  });

  const confirmMutation = useMutation({
    mutationFn: (orderId: number) => api.post(`/orders/${orderId}/confirm-delivery`),
    onSuccess: () => {
      toast.success(t('orders.confirmDeliverySuccess'));
      queryClient.invalidateQueries({ queryKey: ['orders'] });
    },
    onError: (e: ApiError) => toast.error(e.response?.data?.message ?? t('errors.serverError')),
  });

  if (isLoading) {
    return <div className="flex justify-center p-20"><p className="text-muted-foreground">{t('common.loading')}</p></div>;
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="text-2xl font-bold mb-6">{t('orders.title')}</h1>

      {(orders ?? []).length === 0 ? (
        <p className="text-center text-muted-foreground py-20">{t('common.noResults')}</p>
      ) : (
        <div className="space-y-4">
          {(orders ?? []).map((order) => (
            <div key={order.id} className="rounded-xl border p-4 space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-medium">{t('orders.orderNumber')}{order.order_number}</p>
                  <p className="text-sm text-muted-foreground">
                    {new Date(order.created_at).toLocaleDateString(locale === 'ar' ? 'ar-EG' : 'en-US')}
                  </p>
                </div>
                <Badge variant={statusColor[order.status] ?? 'default'}>
                  {t(`orders.${order.status}`)}
                </Badge>
              </div>

              <div className="flex items-center justify-between">
                <p className="font-semibold">{order.total_egp.toLocaleString(locale === 'ar' ? 'ar-EG' : 'en-US')} {t('common.currency')}</p>
                <div className="flex gap-2">
                  <Link
                    href={`/orders/${order.id}`}
                    className={cn(buttonVariants({ variant: 'outline', size: 'sm' }))}
                  >
                    {t('orders.details')}
                  </Link>
                  {order.status === 'shipped' && (
                    <Button
                      size="sm"
                      onClick={() => confirmMutation.mutate(order.id)}
                      disabled={confirmMutation.isPending}
                    >
                      {t('orders.confirmDelivery')}
                    </Button>
                  )}
                  {order.status === 'delivered' && (
                    <Link
                      href={`/refunds/new?order=${order.id}`}
                      className={cn(buttonVariants({ variant: 'outline', size: 'sm' }))}
                    >
                      {t('orders.requestRefund')}
                    </Link>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
