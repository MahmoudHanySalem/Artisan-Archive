'use client';

import { useQuery } from '@tanstack/react-query';
import { useTranslations, useLocale } from 'next-intl';
import { Receipt } from 'lucide-react';

import { Link } from '@/i18n/navigation';
import api from '@/lib/axios';
import Container from '@/components/shared/Container';
import PageHeader from '@/components/shared/PageHeader';
import EmptyState from '@/components/shared/EmptyState';
import StatusPill, { type StatusTone } from '@/components/shared/StatusPill';
import { buttonVariants } from '@/components/ui/button';
import { useAuthStore } from '@/stores/authStore';
import { cn } from '@/lib/utils';
import type { ApiResponse } from '@/types/api';
import type { RefundRequest } from '@/types/models';

const STATUS_TONE: Record<RefundRequest['status'], StatusTone> = {
  open: 'pending',
  admin_review: 'info',
  approved: 'success',
  rejected: 'danger',
};

export default function RefundsListPage() {
  const t = useTranslations();
  const locale = useLocale();
  const token = useAuthStore((s) => s.token);

  const { data, isLoading } = useQuery({
    queryKey: ['refunds'],
    queryFn: async () => {
      const { data } =
        await api.get<ApiResponse<RefundRequest[]>>('/refunds');
      return data.data;
    },
    enabled: !!token,
  });

  const refunds = data ?? [];
  const dateFmt = new Intl.DateTimeFormat(
    locale === 'ar' ? 'ar-EG' : 'en-US',
    { year: 'numeric', month: 'short', day: 'numeric' }
  );

  return (
    <Container>
      <div className="flex flex-col gap-8 py-10">
        <PageHeader
          eyebrow={t('nav.account')}
          title={t('refunds.listTitle')}
        />

        {isLoading ? (
          <div className="flex flex-col gap-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div
                key={i}
                className="h-24 animate-pulse rounded-lg bg-muted/60"
              />
            ))}
          </div>
        ) : refunds.length === 0 ? (
          <EmptyState
            icon={<Receipt size={24} strokeWidth={1.75} />}
            title={t('refunds.noRefunds')}
            action={
              <Link href="/orders" className={cn(buttonVariants())}>
                {t('nav.orders')}
              </Link>
            }
          />
        ) : (
          <div className="flex flex-col gap-3">
            {refunds.map((refund) => (
              <article
                key={refund.id}
                className="flex flex-col gap-3 rounded-lg border border-border/60 bg-card p-5 shadow-card sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="flex flex-col gap-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="heading-display text-base text-ink">
                      {refund.order
                        ? `${t('refunds.orderLabel')} #${refund.order.order_number ?? refund.order.id}`
                        : `${t('refunds.commissionLabel')} #${refund.commission?.id ?? ''}`}
                    </h3>
                    <StatusPill tone={STATUS_TONE[refund.status]}>
                      {t(`refunds.${refund.status}`)}
                    </StatusPill>
                  </div>
                  <p className="text-xs text-ink-muted">
                    {t(`refunds.${refund.reason_category}`)} ·{' '}
                    {dateFmt.format(new Date(refund.created_at))}
                  </p>
                  {refund.admin_note ? (
                    <p className="mt-1 rounded-md bg-[#fbf2ee]/70 px-3 py-2 text-xs italic text-ink">
                      {refund.admin_note}
                    </p>
                  ) : null}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </Container>
  );
}
