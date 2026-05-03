'use client';

import { useQuery } from '@tanstack/react-query';
import { useTranslations, useLocale } from 'next-intl';
import { Palette, Plus } from 'lucide-react';

import { Link } from '@/i18n/navigation';
import api from '@/lib/axios';
import Container from '@/components/shared/Container';
import PageHeader from '@/components/shared/PageHeader';
import EmptyState from '@/components/shared/EmptyState';
import StatusPill, { type StatusTone } from '@/components/shared/StatusPill';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { ApiResponse } from '@/types/api';
import type { CommissionRequest, CommissionStatus } from '@/types/models';

const STATUS_TONE: Record<CommissionStatus, StatusTone> = {
  pending: 'pending',
  negotiating: 'info',
  accepted: 'active',
  declined: 'danger',
  delivered: 'active',
  completed: 'success',
  disputed: 'danger',
};

export default function CommissionsPage() {
  const t = useTranslations();
  const locale = useLocale();

  const { data, isLoading } = useQuery({
    queryKey: ['commissions', 'list'],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<CommissionRequest[]>>(
        '/commissions'
      );
      return data.data;
    },
  });

  const commissions = data ?? [];
  const dateFmt = new Intl.DateTimeFormat(
    locale === 'ar' ? 'ar-EG' : 'en-US',
    { year: 'numeric', month: 'short', day: 'numeric' }
  );
  const nf = locale === 'ar' ? 'ar-EG' : 'en-US';

  return (
    <Container>
      <div className="flex flex-col gap-8 py-10">
        <PageHeader
          eyebrow={t('nav.account')}
          title={t('nav.myCommissions')}
          actions={
            <Link
              href="/commissions/new"
              className={cn(buttonVariants({ size: 'sm' }))}
            >
              <Plus className="size-4" />
              {t('commissions.new')}
            </Link>
          }
        />

        {isLoading ? (
          <div className="flex flex-col gap-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-24 animate-pulse rounded-lg bg-muted/60"
              />
            ))}
          </div>
        ) : commissions.length === 0 ? (
          <EmptyState
            icon={<Palette size={24} strokeWidth={1.75} />}
            title={t('commissions.title')}
            description={t('commissions.noMessages')}
            action={
              <Link href="/services" className={cn(buttonVariants())}>
                {t('nav.services')}
              </Link>
            }
          />
        ) : (
          <div className="flex flex-col gap-3">
            {commissions.map((c) => (
              <Link
                key={c.id}
                href={`/commissions/${c.id}`}
                className="group flex flex-col gap-3 rounded-lg border border-border/60 bg-card p-5 shadow-card transition-all hover:-translate-y-0.5 hover:shadow-lg sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex flex-col gap-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="heading-display text-lg text-ink group-hover:text-primary">
                      {c.title}
                    </h3>
                    <StatusPill tone={STATUS_TONE[c.status] ?? 'neutral'}>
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
                      {c.agreed_price.toLocaleString(nf)}{' '}
                      <span className="text-xs text-ink-muted">
                        {t('common.currency')}
                      </span>
                    </p>
                  ) : c.budget_min || c.budget_max ? (
                    <p className="text-sm text-ink-muted">
                      {(c.budget_min ?? 0).toLocaleString(nf)} –{' '}
                      {(c.budget_max ?? 0).toLocaleString(nf)}{' '}
                      {t('common.currency')}
                    </p>
                  ) : null}
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </Container>
  );
}
