'use client';

import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslations, useLocale } from 'next-intl';
import { useRouter, useSearchParams } from 'next/navigation';
import { toast } from 'sonner';
import { useMutation, useQuery } from '@tanstack/react-query';
import { ArrowLeft, ExternalLink } from 'lucide-react';

import { Link } from '@/i18n/navigation';
import api from '@/lib/axios';
import Container from '@/components/shared/Container';
import PageHeader from '@/components/shared/PageHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import type { ApiResponse, ApiError } from '@/types/api';
import type { CommissionRequest, ArtistService } from '@/types/models';

interface FormData {
  title: string;
  description: string;
  budget_min: string;
  budget_max: string;
  deadline: string;
}

export default function NewCommissionPage() {
  const t = useTranslations();
  const locale = useLocale();
  const router = useRouter();
  const searchParams = useSearchParams();
  const artistId = searchParams.get('artist');
  const serviceId = searchParams.get('service');

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormData>();

  const { data: service } = useQuery({
    queryKey: ['service', serviceId],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<ArtistService>>(
        `/services/${serviceId}`
      );
      return data.data;
    },
    enabled: !!serviceId,
  });

  useEffect(() => {
    if (service) {
      reset({
        title: service.title,
        description: service.description ?? '',
        budget_min: String(service.price_min),
        budget_max: service.price_max
          ? String(service.price_max)
          : String(service.price_min),
      });
    }
  }, [service, reset]);

  const effectiveArtistId =
    artistId ?? (service ? String(service.artist_id) : null);

  const mutation = useMutation({
    mutationFn: (values: FormData) =>
      api.post<ApiResponse<CommissionRequest>>('/commissions', {
        ...values,
        artist_id: effectiveArtistId ? Number(effectiveArtistId) : undefined,
        service_id: serviceId ? Number(serviceId) : undefined,
        budget_min: Number(values.budget_min),
        budget_max: Number(values.budget_max),
      }),
    onSuccess: ({ data }) => {
      toast.success(t('commissions.replySent'));
      router.push(`/${locale}/commissions/${data.data.id}`);
    },
    onError: (e: ApiError) =>
      toast.error(e.response?.data?.message ?? t('errors.serverError')),
  });

  return (
    <Container size="narrow">
      <div className="flex flex-col gap-8 py-10">
        <Link
          href="/commissions"
          className="inline-flex items-center gap-1.5 text-sm text-ink-muted transition-colors hover:text-primary"
        >
          <ArrowLeft className="size-4 rtl:rotate-180" />
          {t('nav.myCommissions')}
        </Link>

        <PageHeader
          eyebrow={t('nav.account')}
          title={t('commissions.new')}
          description={t('commissions.description')}
        />

        {service ? (
          <div className="flex items-center justify-between gap-3 rounded-lg border border-primary/25 bg-primary/5 px-4 py-3 text-sm">
            <span className="text-ink">
              {t('services.basedOnService', { title: service.title })}
            </span>
            <Link
              href={`/services/${service.id}`}
              className="inline-flex shrink-0 items-center gap-1 text-xs text-primary hover:underline"
            >
              {t('common.viewAll')}
              <ExternalLink className="size-3" />
            </Link>
          </div>
        ) : null}

        <form
          onSubmit={handleSubmit((v) => mutation.mutate(v))}
          className="rounded-lg border border-border/60 bg-card p-6 shadow-card sm:p-8"
        >
          <div className="flex flex-col gap-5">
            <div className="flex flex-col gap-2">
              <Label variant="caps">{t('commissions.requestTitle')} *</Label>
              <Input
                {...register('title', { required: true, minLength: 3 })}
              />
              {errors.title ? (
                <p className="text-xs text-destructive">
                  {t('errors.minLength', { min: 3 })}
                </p>
              ) : null}
            </div>

            <div className="flex flex-col gap-2">
              <Label variant="caps">{t('commissions.description')} *</Label>
              <Textarea
                {...register('description', {
                  required: true,
                  minLength: 10,
                })}
                rows={6}
                className="rounded-sm border-transparent bg-input-fill px-4 py-3 text-sm text-ink placeholder:text-[#6b7280] focus-visible:border-primary/40 focus-visible:ring-3 focus-visible:ring-ring/40"
              />
              {errors.description ? (
                <p className="text-xs text-destructive">
                  {t('errors.minLength', { min: 10 })}
                </p>
              ) : null}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label variant="caps">
                  {t('commissions.budgetMin')} ({t('common.currency')})
                </Label>
                <Input
                  type="number"
                  inputMode="numeric"
                  {...register('budget_min', { required: true })}
                />
                {errors.budget_min ? (
                  <p className="text-xs text-destructive">
                    {t('common.required')}
                  </p>
                ) : null}
              </div>
              <div className="flex flex-col gap-2">
                <Label variant="caps">
                  {t('commissions.budgetMax')} ({t('common.currency')})
                </Label>
                <Input
                  type="number"
                  inputMode="numeric"
                  {...register('budget_max', { required: true })}
                />
                {errors.budget_max ? (
                  <p className="text-xs text-destructive">
                    {t('common.required')}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <Label variant="caps">{t('commissions.deadline')} *</Label>
              <Input type="date" {...register('deadline', { required: true })} />
              {errors.deadline ? (
                <p className="text-xs text-destructive">
                  {t('common.required')}
                </p>
              ) : null}
            </div>

            <Button
              type="submit"
              size="lg"
              disabled={mutation.isPending}
              className="mt-2 w-full sm:w-auto sm:self-end"
            >
              {mutation.isPending ? t('common.loading') : t('common.submit')}
            </Button>
          </div>
        </form>
      </div>
    </Container>
  );
}
