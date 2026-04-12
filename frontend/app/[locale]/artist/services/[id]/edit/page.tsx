'use client';

import { useForm } from 'react-hook-form';
import { useTranslations, useLocale } from 'next-intl';
import { useRouter, useParams } from 'next/navigation';
import { toast } from 'sonner';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useRef, useEffect } from 'react';
import api from '@/lib/axios';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { ApiResponse } from '@/types/api';
import type { Category, ArtistService } from '@/types/models';
import type { ApiError } from '@/types/api';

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
      const { data } = await api.get<ApiResponse<ArtistService>>(`/services/${serviceId}`);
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

  const { register, handleSubmit, reset, setValue, watch, formState: { errors } } = useForm<FormData>();

  useEffect(() => {
    if (service) {
      reset({
        title:          service.title,
        description:    service.description ?? '',
        price_min:      String(service.price_min),
        price_max:      service.price_max ? String(service.price_max) : '',
        delivery_days:  String(service.delivery_days),
        revision_limit: String(service.revision_limit),
        category_id:    service.category_id ? String(service.category_id) : '',
        status:         service.status,
      });
    }
  }, [service, reset]);

  const categoryValue = watch('category_id') ?? '';
  const selectedCategoryName = (() => {
    const cat = (categories ?? []).find((c) => String(c.id) === categoryValue);
    if (!cat) return '';
    return typeof cat.name === 'string' ? cat.name : (cat.name[locale as keyof typeof cat.name] ?? cat.name.en);
  })();

  const mutation = useMutation({
    mutationFn: async (values: FormData) => {
      const payload = {
        title:          values.title,
        description:    values.description,
        price_min:      Number(values.price_min),
        price_max:      values.price_max ? Number(values.price_max) : undefined,
        delivery_days:  Number(values.delivery_days),
        revision_limit: values.revision_limit ? Number(values.revision_limit) : 1,
        category_id:    values.category_id ? Number(values.category_id) : undefined,
        status:         values.status,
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
    onError: (e: ApiError) => toast.error(e.response?.data?.message ?? t('errors.serverError')),
  });

  if (isLoading) {
    return <div className="mx-auto max-w-2xl px-4 py-8"><div className="h-96 bg-muted animate-pulse rounded-xl" /></div>;
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <h1 className="text-2xl font-bold mb-6">{t('services.editService')}</h1>

      <form onSubmit={handleSubmit((v) => mutation.mutate(v))} className="space-y-6">
        <Card>
          <CardHeader><CardTitle>{t('artist.basicInfo')}</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1">
              <Label>{t('artist.productTitle')} *</Label>
              <Input {...register('title', { required: true, minLength: 3 })} />
              {errors.title && <p className="text-sm text-destructive">{t('common.required')}</p>}
            </div>
            <div className="space-y-1">
              <Label>{t('commissions.description')} *</Label>
              <Textarea {...register('description', { required: true })} rows={4} />
              {errors.description && <p className="text-sm text-destructive">{t('common.required')}</p>}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>{t('services.priceMin')} *</Label>
                <Input type="number" step="0.01" min="1" {...register('price_min', { required: true })} />
                {errors.price_min && <p className="text-sm text-destructive">{t('common.required')}</p>}
              </div>
              <div className="space-y-1">
                <Label>{t('services.priceMax')}</Label>
                <Input type="number" step="0.01" min="1" {...register('price_max')} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>{t('services.deliveryTime')} *</Label>
                <Input type="number" min="1" max="365" {...register('delivery_days', { required: true })} />
                {errors.delivery_days && <p className="text-sm text-destructive">{t('common.required')}</p>}
              </div>
              <div className="space-y-1">
                <Label>{t('services.revisionLimit')}</Label>
                <Input type="number" min="0" max="10" {...register('revision_limit')} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>{t('products.category')}</Label>
                <Select value={categoryValue} onValueChange={(v) => setValue('category_id', v)}>
                  <SelectTrigger>
                    <span className={selectedCategoryName ? '' : 'text-muted-foreground'}>
                      {selectedCategoryName || t('products.selectCategory')}
                    </span>
                  </SelectTrigger>
                  <SelectContent>
                    {(categories ?? []).map((c) => {
                      const label = typeof c.name === 'string' ? c.name : (c.name[locale as keyof typeof c.name] ?? c.name.en);
                      return (
                        <SelectItem key={c.id} value={String(c.id)} textValue={label}>
                          {label}
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>{t('commissions.status')}</Label>
                <Select
                  value={watch('status') ?? 'active'}
                  onValueChange={(v: unknown) => { if (v === 'active' || v === 'paused') setValue('status', v); }}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">{t('services.active')}</SelectItem>
                    <SelectItem value="paused">{t('services.paused')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Existing images */}
        {service && (service.images ?? []).length > 0 && (
          <Card>
            <CardHeader><CardTitle>{t('artist.currentImages')}</CardTitle></CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-3">
                {(service.images ?? []).map((img, i) => (
                  <div key={i} className="relative h-20 w-20 overflow-hidden rounded-lg border">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={img.url} alt="" className="h-full w-full object-cover" />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader><CardTitle>{t('artist.addMoreImages')}</CardTitle></CardHeader>
          <CardContent>
            <input
              ref={fileRef}
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp"
              className="block w-full text-sm text-muted-foreground file:me-3 file:rounded-lg file:border-0 file:bg-primary file:px-3 file:py-2 file:text-sm file:font-medium file:text-primary-foreground"
            />
            <p className="text-xs text-muted-foreground mt-2">{t('artist.fileUploadHint')}</p>
          </CardContent>
        </Card>

        <Button type="submit" className="w-full" disabled={mutation.isPending}>
          {mutation.isPending ? t('common.loading') : t('artist.saveChanges')}
        </Button>
      </form>
    </div>
  );
}
