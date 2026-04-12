'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations, useLocale } from 'next-intl';
import { toast } from 'sonner';
import { Link } from '@/i18n/navigation';
import { Plus, Edit, Trash2, Clock, RefreshCw } from 'lucide-react';
import api from '@/lib/axios';
import { Button, buttonVariants } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { ApiResponse } from '@/types/api';
import type { ArtistService } from '@/types/models';
import type { ApiError } from '@/types/api';

export default function ArtistServicesPage() {
  const t = useTranslations();
  const locale = useLocale();
  const queryClient = useQueryClient();

  const { data: services, isLoading } = useQuery({
    queryKey: ['artist-services'],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<ArtistService[]>>('/artist/services');
      return data.data;
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.delete(`/services/${id}`),
    onSuccess: () => {
      toast.success(t('services.serviceDeleted'));
      queryClient.invalidateQueries({ queryKey: ['artist-services'] });
    },
    onError: (e: ApiError) => toast.error(e.response?.data?.message ?? t('errors.serverError')),
  });

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">{t('services.myServices')}</h1>
        <Link href="/artist/services/new" className={cn(buttonVariants())}>
          <Plus size={16} className="me-2" />{t('services.addService')}
        </Link>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-20 bg-muted rounded-xl animate-pulse" />
          ))}
        </div>
      ) : (services ?? []).length === 0 ? (
        <p className="text-center text-muted-foreground py-20">{t('services.noServices')}</p>
      ) : (
        <div className="space-y-3">
          {(services ?? []).map((s) => {
            const img = s.images?.[0];
            const priceLabel = s.price_max
              ? `${s.price_min.toLocaleString(locale === 'ar' ? 'ar-EG' : 'en-US')} – ${s.price_max.toLocaleString(locale === 'ar' ? 'ar-EG' : 'en-US')} ${t('common.currency')}`
              : `${t('services.priceFrom', { price: s.price_min.toLocaleString(locale === 'ar' ? 'ar-EG' : 'en-US') })}`;
            return (
              <div key={s.id} className="flex items-center gap-4 rounded-xl border p-4">
                <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-muted flex items-center justify-center text-muted-foreground text-xs">
                  {img ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={img.url} alt={s.title} className="h-full w-full object-cover rounded-lg" />
                  ) : (
                    '—'
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate">{s.title}</p>
                  <p className="text-sm text-muted-foreground">{priceLabel}</p>
                  <div className="flex items-center gap-3 text-xs text-muted-foreground mt-1">
                    <span className="flex items-center gap-1">
                      <Clock size={11} />
                      {t('services.deliveryDays', { days: s.delivery_days })}
                    </span>
                    <span className="flex items-center gap-1">
                      <RefreshCw size={11} />
                      {t('services.revisions', { count: s.revision_limit })}
                    </span>
                  </div>
                </div>
                <Badge variant={s.status === 'active' ? 'default' : 'secondary'}>
                  {t(`services.${s.status}`)}
                </Badge>
                <div className="flex gap-2">
                  <Link
                    href={`/artist/services/${s.id}/edit`}
                    className={cn(buttonVariants({ variant: 'ghost', size: 'icon' }))}
                  >
                    <Edit size={16} />
                  </Link>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-destructive"
                    onClick={() => deleteMutation.mutate(s.id)}
                  >
                    <Trash2 size={16} />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
