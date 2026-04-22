'use client';

import { useForm } from 'react-hook-form';
import { useTranslations, useLocale } from 'next-intl';
import { useRouter, useParams } from 'next/navigation';
import { toast } from 'sonner';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useRef, useEffect } from 'react';
import Image from 'next/image';
import { ArrowLeft } from 'lucide-react';

import { Link } from '@/i18n/navigation';
import api from '@/lib/axios';
import PageHeader from '@/components/shared/PageHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import type { ApiResponse, ApiError } from '@/types/api';
import type { Category, ArtistService } from '@/types/models';

interface FormData {
  title: string;
  description: string;
  price_min: string;
  price_max?: string;
  delivery_days: string;
  revision_limit?: string;
  category_id?: string;
  status: 'active' | 'paused';
}

export default function EditServicePage() {
  const t = useTranslations();
  const locale = useLocale();
  const router = useRouter();
  const params = useParams();
  const serviceId = params.id as string;
  const fileRef = useRef<HTMLInputElement>(null);

  const { data: service, isLoading } = useQuery({
    queryKey: ['service', serviceId],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<ArtistService>>(
        `/services/${serviceId}`
      );
      return data.data;
    },
  });

  const { data: categories } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<Category[]>>('/categories');
      const flat: Category[] = [];
      for (const cat of data.data) {
        flat.push(cat);
        if (cat.children) flat.push(...cat.children);
      }
      return flat;
    },
    staleTime: 10 * 60 * 1000,
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormData>();

  useEffect(() => {
    if (service) {
      reset({
        title: service.title,
        description: service.description ?? '',
        price_min: String(service.price_min),
        price_max: service.price_max ? String(service.price_max) : '',
        delivery_days: String(service.delivery_days),
        revision_limit: String(service.revision_limit),
        category_id: service.category_id ? String(service.category_id) : '',
        status: service.status,
      });
    }
  }, [service, reset]);

  const mutation = useMutation({
    mutationFn: async (values: FormData) => {
      const payload = {
        title: values.title,
        description: values.description,
        price_min: Number(values.price_min),
        price_max: values.price_max ? Number(values.price_max) : undefined,
        delivery_days: Number(values.delivery_days),
        revision_limit: values.revision_limit
          ? Number(values.revision_limit)
          : 1,
        category_id: values.category_id
          ? Number(values.category_id)
          : undefined,
        status: values.status,
      };
      await api.put(`/services/${serviceId}`, payload);

      const files = fileRef.current?.files;
      if (files && files.length > 0) {
        const formData = new FormData();
        Array.from(files).forEach((f) => formData.append('images[]', f));
        await api.post(`/services/${serviceId}/images`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      }
    },
    onSuccess: () => {
      toast.success(t('services.serviceUpdated'));
      router.push(`/${locale}/artist/services`);
    },
    onError: (e: ApiError) =>
      toast.error(e.response?.data?.message ?? t('errors.serverError')),
  });

  const selectBaseClass =
    'h-12 w-full rounded-sm border border-transparent bg-input-fill px-4 text-sm text-ink outline-none transition-colors focus-visible:border-primary/40 focus-visible:ring-3 focus-visible:ring-ring/40';

  if (isLoading) {
    return (
      <div className="flex flex-col gap-4">
        <div className="h-96 animate-pulse rounded-lg bg-muted/60" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      <Link
        href="/artist/services"
        className="inline-flex items-center gap-1.5 text-sm text-ink-muted transition-colors hover:text-primary"
      >
        <ArrowLeft className="size-4 rtl:rotate-180" />
        {t('services.myServices')}
      </Link>

      <PageHeader
        eyebrow={t('artist.dashboard')}
        title={t('services.editService')}
      />

      <form
        onSubmit={handleSubmit((v) => mutation.mutate(v))}
        className="flex flex-col gap-5 rounded-lg border border-border/60 bg-card p-6 shadow-card sm:p-8"
      >
        <div className="flex flex-col gap-2">
          <Label variant="caps">{t('artist.productTitle')} *</Label>
          <Input {...register('title', { required: true, minLength: 3 })} />
          {errors.title ? (
            <p className="text-xs text-destructive">{t('common.required')}</p>
          ) : null}
        </div>

        <div className="flex flex-col gap-2">
          <Label variant="caps">{t('commissions.description')} *</Label>
          <Textarea
            {...register('description', { required: true })}
            rows={5}
            className="rounded-sm border-transparent bg-input-fill px-4 py-3 text-sm text-ink placeholder:text-[#6b7280] focus-visible:border-primary/40 focus-visible:ring-3 focus-visible:ring-ring/40"
          />
          {errors.description ? (
            <p className="text-xs text-destructive">{t('common.required')}</p>
          ) : null}
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div className="flex flex-col gap-2">
            <Label variant="caps">{t('services.priceMin')} *</Label>
            <Input
              type="number"
              step="0.01"
              min="1"
              {...register('price_min', { required: true })}
            />
            {errors.price_min ? (
              <p className="text-xs text-destructive">{t('common.required')}</p>
            ) : null}
          </div>
          <div className="flex flex-col gap-2">
            <Label variant="caps">{t('services.priceMax')}</Label>
            <Input
              type="number"
              step="0.01"
              min="1"
              {...register('price_max')}
            />
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div className="flex flex-col gap-2">
            <Label variant="caps">{t('services.deliveryTime')} *</Label>
            <Input
              type="number"
              min="1"
              max="365"
              {...register('delivery_days', { required: true })}
            />
            {errors.delivery_days ? (
              <p className="text-xs text-destructive">{t('common.required')}</p>
            ) : null}
          </div>
          <div className="flex flex-col gap-2">
            <Label variant="caps">{t('services.revisionLimit')}</Label>
            <Input
              type="number"
              min="0"
              max="10"
              {...register('revision_limit')}
            />
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div className="flex flex-col gap-2">
            <Label variant="caps">{t('products.category')}</Label>
            <select
              {...register('category_id')}
              className={selectBaseClass}
            >
              <option value="">{t('products.selectCategory')}</option>
              {(categories ?? []).map((c) => {
                const label =
                  typeof c.name === 'string'
                    ? c.name
                    : (c.name[locale as keyof typeof c.name] ?? c.name.en);
                return (
                  <option key={c.id} value={String(c.id)}>
                    {label}
                  </option>
                );
              })}
            </select>
          </div>
          <div className="flex flex-col gap-2">
            <Label variant="caps">{t('commissions.status')}</Label>
            <select {...register('status')} className={selectBaseClass}>
              <option value="active">{t('services.active')}</option>
              <option value="paused">{t('services.paused')}</option>
            </select>
          </div>
        </div>

        {service && (service.images ?? []).length > 0 ? (
          <div className="flex flex-col gap-2">
            <Label variant="caps">{t('artist.currentImages')}</Label>
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">
              {(service.images ?? []).map((img, i) => (
                <div
                  key={i}
                  className="relative aspect-square overflow-hidden rounded-md border border-border/60 bg-muted"
                >
                  <Image
                    src={img.url}
                    alt=""
                    fill
                    sizes="120px"
                    className="object-cover"
                  />
                </div>
              ))}
            </div>
          </div>
        ) : null}

        <div className="flex flex-col gap-2">
          <Label variant="caps">{t('artist.addMoreImages')}</Label>
          <input
            ref={fileRef}
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp"
            className="block w-full rounded-sm border border-transparent bg-input-fill px-4 py-3 text-sm text-ink-muted file:me-3 file:rounded-sm file:border-0 file:bg-primary file:px-3 file:py-1.5 file:text-xs file:font-semibold file:uppercase file:tracking-wider file:text-white hover:file:bg-primary/90"
          />
          <p className="text-xs text-ink-muted">{t('artist.fileUploadHint')}</p>
        </div>

        <Button
          type="submit"
          size="lg"
          disabled={mutation.isPending}
          className="mt-2 w-full sm:w-auto sm:self-end"
        >
          {mutation.isPending ? t('common.loading') : t('artist.saveChanges')}
        </Button>
      </form>
    </div>
  );
}
