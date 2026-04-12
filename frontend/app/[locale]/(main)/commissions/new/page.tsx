'use client';

import { useForm } from 'react-hook-form';
import { useTranslations, useLocale } from 'next-intl';
import { useRouter, useSearchParams } from 'next/navigation';
import { toast } from 'sonner';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import api from '@/lib/axios';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent } from '@/components/ui/card';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/utils';
import type { ApiResponse } from '@/types/api';
import type { CommissionRequest, ArtistService } from '@/types/models';
import type { ApiError } from '@/types/api';

interface FormData {
  title: string;
  description: string;
  budget_min: string;
  budget_max: string;
  deadline?: string;
}

export default function NewCommissionPage() {
  const t = useTranslations();
  const locale = useLocale();
  const router = useRouter();
  const searchParams = useSearchParams();
  const artistId = searchParams.get('artist');
  const serviceId = searchParams.get('service');

  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormData>();

  // Fetch service details when service param is present
  const { data: service } = useQuery({
    queryKey: ['service', serviceId],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<ArtistService>>(`/services/${serviceId}`);
      return data.data;
    },
    enabled: !!serviceId,
  });

  // Pre-fill form from service when loaded
  useEffect(() => {
    if (service) {
      reset({
        title:      service.title,
        description: service.description ?? '',
        budget_min: String(service.price_min),
        budget_max: service.price_max ? String(service.price_max) : String(service.price_min),
      });
    }
  }, [service, reset]);

  const effectiveArtistId = artistId ?? (service ? String(service.artist_id) : null);

  const mutation = useMutation({
    mutationFn: (values: FormData) =>
      api.post<ApiResponse<CommissionRequest>>('/commissions', {
        ...values,
        artist_id:  effectiveArtistId ? Number(effectiveArtistId) : undefined,
        service_id: serviceId ? Number(serviceId) : undefined,
        budget_min: Number(values.budget_min),
        budget_max: Number(values.budget_max),
      }),
    onSuccess: ({ data }) => {
      toast.success(t('commissions.replySent'));
      router.push(`/${locale}/commissions/${data.data.id}`);
    },
    onError: (e: ApiError) => toast.error(e.response?.data?.message ?? t('errors.serverError')),
  });

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <h1 className="text-2xl font-bold mb-6">{t('commissions.new')}</h1>

      {/* Service pre-fill banner */}
      {service && (
        <div className="mb-4 rounded-lg border border-primary/30 bg-primary/5 px-4 py-3 text-sm flex items-center justify-between gap-3">
          <span>
            {t('services.basedOnService', { title: service.title })}
          </span>
          <Link href={`/services/${service.id}`} className={cn('text-xs underline shrink-0')}>
            {t('common.viewAll')}
          </Link>
        </div>
      )}

      <form onSubmit={handleSubmit((v) => mutation.mutate(v))}>
        <Card>
          <CardContent className="space-y-4 pt-6">
            <div className="space-y-1">
              <Label>{t('commissions.requestTitle')} *</Label>
              <Input {...register('title', { required: true, minLength: 3 })} />
              {errors.title && <p className="text-sm text-destructive">{t('errors.minLength', { min: 3 })}</p>}
            </div>
            <div className="space-y-1">
              <Label>{t('commissions.description')} *</Label>
              <Textarea {...register('description', { required: true, minLength: 10 })} rows={5} />
              {errors.description && <p className="text-sm text-destructive">{t('errors.minLength', { min: 10 })}</p>}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>{t('commissions.budgetMin')} ({t('common.currency')})</Label>
                <Input type="number" {...register('budget_min', { required: true })} />
                {errors.budget_min && <p className="text-sm text-destructive">{t('common.required')}</p>}
              </div>
              <div className="space-y-1">
                <Label>{t('commissions.budgetMax')} ({t('common.currency')})</Label>
                <Input type="number" {...register('budget_max', { required: true })} />
                {errors.budget_max && <p className="text-sm text-destructive">{t('common.required')}</p>}
              </div>
            </div>
            <div className="space-y-1">
              <Label>{t('commissions.deadline')}</Label>
              <Input type="date" {...register('deadline')} />
            </div>
            <Button type="submit" className="w-full" disabled={mutation.isPending}>
              {mutation.isPending ? t('common.loading') : t('common.submit')}
            </Button>
          </CardContent>
        </Card>
      </form>
    </div>
  );
}
