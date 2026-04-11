'use client';

import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import api from '@/lib/axios';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { useAuthStore } from '@/stores/authStore';
import type { ApiResponse } from '@/types/api';
import type { RefundRequest } from '@/types/models';

const statusColors: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
  open: 'secondary',
  admin_review: 'outline',
  approved: 'default',
  rejected: 'destructive',
};

export default function RefundsListPage() {
  const t = useTranslations();
  const token = useAuthStore((s) => s.token);

  const { data, isLoading } = useQuery({
    queryKey: ['refunds'],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<RefundRequest[]>>('/refunds');
      return data.data;
    },
    enabled: !!token,
  });

  const refunds = data ?? [];

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="text-2xl font-bold mb-6">{t('refunds.listTitle')}</h1>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-20 bg-muted rounded-xl animate-pulse" />
          ))}
        </div>
      ) : refunds.length === 0 ? (
        <p className="text-center text-muted-foreground py-20">{t('refunds.noRefunds')}</p>
      ) : (
        <div className="space-y-3">
          {refunds.map((refund) => (
            <Card key={refund.id}>
              <CardContent className="flex items-center justify-between py-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-medium">
                      {refund.order
                        ? `${t('refunds.orderLabel')} #${refund.order.order_number ?? refund.order.id}`
                        : `${t('refunds.commissionLabel')} #${refund.commission?.id ?? ''}`}
                    </span>
                    <Badge variant={statusColors[refund.status] ?? 'secondary'}>
                      {t(`refunds.${refund.status}`)}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {t(`refunds.${refund.reason_category}`)} — {new Date(refund.created_at).toLocaleDateString()}
                  </p>
                  {refund.admin_note && (
                    <p className="text-sm mt-1 text-muted-foreground italic">{refund.admin_note}</p>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
