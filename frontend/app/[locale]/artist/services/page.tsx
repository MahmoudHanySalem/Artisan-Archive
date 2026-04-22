'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations, useLocale } from 'next-intl';
import { toast } from 'sonner';
import Image from 'next/image';
import { Briefcase, Clock, Edit, Plus, RefreshCw, Trash2 } from 'lucide-react';

import { Link } from '@/i18n/navigation';
import api from '@/lib/axios';
import PageHeader from '@/components/shared/PageHeader';
import EmptyState from '@/components/shared/EmptyState';
import StatusPill, { type StatusTone } from '@/components/shared/StatusPill';
import { Button, buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { ApiResponse, ApiError } from '@/types/api';
import type { ArtistService } from '@/types/models';

const STATUS_TONE: Record<ArtistService['status'], StatusTone> = {
  active: 'success',
  paused: 'pending',
};

export default function ArtistServicesPage() {
  const t = useTranslations();
  const locale = useLocale();
  const queryClient = useQueryClient();
  const nf = locale === 'ar' ? 'ar-EG' : 'en-US';

  const { data: services, isLoading } = useQuery({
    queryKey: ['artist-services'],
    queryFn: async () => {
      const { data } =
        await api.get<ApiResponse<ArtistService[]>>('/artist/services');
      return data.data;
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.delete(`/services/${id}`),
    onSuccess: () => {
      toast.success(t('services.serviceDeleted'));
      queryClient.invalidateQueries({ queryKey: ['artist-services'] });
    },
    onError: (e: ApiError) =>
      toast.error(e.response?.data?.message ?? t('errors.serverError')),
  });

  const items = services ?? [];

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        eyebrow={t('artist.dashboard')}
        title={t('services.myServices')}
        actions={
          <Link
            href="/artist/services/new"
            className={cn(buttonVariants({ size: 'sm' }))}
          >
            <Plus className="size-4" />
            {t('services.addService')}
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
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Briefcase size={24} strokeWidth={1.75} />}
          title={t('services.noServices')}
          action={
            <Link href="/artist/services/new" className={cn(buttonVariants())}>
              {t('services.addService')}
            </Link>
          }
        />
      ) : (
        <div className="flex flex-col gap-3">
          {items.map((s) => {
            const img = s.images?.[0];
            const priceLabel = s.price_max
              ? `${s.price_min.toLocaleString(nf)} – ${s.price_max.toLocaleString(nf)} ${t('common.currency')}`
              : t('services.priceFrom', {
                  price: s.price_min.toLocaleString(nf),
                });
            return (
              <article
                key={s.id}
                className="flex items-center gap-4 rounded-lg border border-border/60 bg-card p-4 shadow-card sm:p-5"
              >
                <div className="relative size-16 shrink-0 overflow-hidden rounded-md bg-muted">
                  {img ? (
                    <Image
                      src={img.url}
                      alt={s.title}
                      fill
                      className="object-cover"
                      sizes="64px"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-xs text-ink-muted">
                      —
                    </div>
                  )}
                </div>
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <p className="truncate text-sm font-semibold text-ink">
                    {s.title}
                  </p>
                  <p className="text-xs text-ink-muted">
                    <span className="font-(family-name:--font-display) font-bold text-primary">
                      {priceLabel}
                    </span>
                  </p>
                  <div className="flex items-center gap-3 text-[11px] text-ink-muted">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="size-3" />
                      {t('services.deliveryDays', { days: s.delivery_days })}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <RefreshCw className="size-3" />
                      {t('services.revisions', { count: s.revision_limit })}
                    </span>
                  </div>
                </div>
                <StatusPill tone={STATUS_TONE[s.status] ?? 'neutral'}>
                  {t(`services.${s.status}`)}
                </StatusPill>
                <div className="flex items-center gap-1.5">
                  <Link
                    href={`/artist/services/${s.id}/edit`}
                    className={cn(
                      buttonVariants({ variant: 'ghost', size: 'icon-sm' })
                    )}
                    aria-label={t('common.edit')}
                  >
                    <Edit className="size-4" />
                  </Link>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="text-destructive hover:bg-destructive/10"
                    onClick={() => deleteMutation.mutate(s.id)}
                    aria-label={t('common.delete')}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
