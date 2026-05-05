'use client';

import { useForm } from 'react-hook-form';
import { useTranslations, useLocale } from 'next-intl';
import { useRouter, useParams } from 'next/navigation';
import { toast } from 'sonner';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRef, useEffect, useState } from 'react';
import Image from 'next/image';
import { ArrowLeft, Trash2, X } from 'lucide-react';

import { Link } from '@/i18n/navigation';
import api from '@/lib/axios';
import PageHeader from '@/components/shared/PageHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import type { ApiResponse, ApiError } from '@/types/api';
import type { Category, Product } from '@/types/models';

interface FormData {
  title: string;
  description?: string;
  price: string;
  stock: string;
  category_id: string;
  status: 'draft' | 'active';
}

const MAX_PRODUCT_IMAGES = 4;

export default function EditProductPage() {
  const t = useTranslations();
  const locale = useLocale();
  const router = useRouter();
  const params = useParams();
  const productId = params.id as string;
  const fileRef = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);

  const { data: product, isLoading: productLoading } = useQuery({
    queryKey: ['product', productId],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<Product>>(
        `/products/${productId}`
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
    if (product) {
      reset({
        title: product.title,
        description: product.description ?? '',
        price: String(product.price),
        stock: String(product.stock),
        category_id: String(product.category?.id ?? ''),
        status: product.status as 'draft' | 'active',
      });
    }
  }, [product, reset]);

  const updateMutation = useMutation({
    mutationFn: async (values: FormData) => {
      const payload = {
        ...values,
        price: Number(values.price),
        stock: Number(values.stock),
        category_id: Number(values.category_id),
      };
      await api.put(`/products/${productId}`, payload);

      if (pendingFiles.length > 0) {
        const formData = new FormData();
        pendingFiles.forEach((f) => formData.append('images[]', f));
        await api.post(`/products/${productId}/images`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      }
    },
    onSuccess: () => {
      toast.success(t('artist.productUpdated'));
      setPendingFiles([]);
      queryClient.invalidateQueries({ queryKey: ['artist-products'] });
      queryClient.invalidateQueries({ queryKey: ['product', productId] });
      router.push(`/${locale}/artist/products`);
    },
    onError: (e: ApiError) =>
      toast.error(e.response?.data?.message ?? t('errors.serverError')),
  });

  const deleteImageMutation = useMutation({
    mutationFn: (imageId: number) =>
      api.delete(`/products/${productId}/images/${imageId}`),
    onSuccess: () => {
      toast.success(t('artist.imageDeleted'));
      queryClient.invalidateQueries({ queryKey: ['product', productId] });
    },
    onError: (e: ApiError) =>
      toast.error(e.response?.data?.message ?? t('errors.serverError')),
  });

  const existingCount = product?.images?.length ?? 0;
  const totalAfterUpload = existingCount + pendingFiles.length;
  const remainingSlots = Math.max(0, MAX_PRODUCT_IMAGES - existingCount - pendingFiles.length);

  const handleAddFiles = (picked: FileList | null) => {
    if (!picked) return;
    const next = Array.from(picked).filter((f) => /image\/(jpeg|png|webp)/.test(f.type));
    if (next.length === 0) return;
    const accepted = next.slice(0, remainingSlots);
    const dropped = next.length - accepted.length;
    if (dropped > 0) {
      toast.error(t('artist.tooManyImages', { max: MAX_PRODUCT_IMAGES }));
    }
    if (accepted.length > 0) setPendingFiles((prev) => [...prev, ...accepted]);
    if (fileRef.current) fileRef.current.value = '';
  };

  const handleDeleteExisting = (imageId: number) => {
    // The product must keep at least one image — deletion is blocked when
    // it's the last one and no replacements are queued.
    if (existingCount + pendingFiles.length <= 1) {
      toast.error(t('artist.minOneImage'));
      return;
    }
    deleteImageMutation.mutate(imageId);
  };

  const selectBaseClass =
    'h-12 w-full rounded-sm border border-transparent bg-input-fill px-4 text-sm text-ink outline-none transition-colors focus-visible:border-primary/40 focus-visible:ring-3 focus-visible:ring-ring/40';

  if (productLoading) {
    return (
      <div className="flex flex-col gap-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            className="h-24 animate-pulse rounded-lg bg-muted/60"
          />
        ))}
      </div>
    );
  }

  if (!product) {
    return (
      <p className="py-20 text-center text-ink-muted">
        {t('errors.notFound')}
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      <Link
        href="/artist/products"
        className="inline-flex items-center gap-1.5 text-sm text-ink-muted transition-colors hover:text-primary"
      >
        <ArrowLeft className="size-4 rtl:rotate-180" />
        {t('artist.myProducts')}
      </Link>

      <PageHeader
        eyebrow={t('artist.dashboard')}
        title={t('artist.editProduct')}
      />

      <form
        onSubmit={handleSubmit((v) => updateMutation.mutate(v))}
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
          <Label variant="caps">{t('commissions.description')}</Label>
          <Textarea
            {...register('description')}
            rows={5}
            className="rounded-sm border-transparent bg-input-fill px-4 py-3 text-sm text-ink placeholder:text-[#6b7280] focus-visible:border-primary/40 focus-visible:ring-3 focus-visible:ring-ring/40"
          />
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div className="flex flex-col gap-2">
            <Label variant="caps">
              {t('products.price')} ({t('common.currency')}) *
            </Label>
            <Input
              type="number"
              step="0.01"
              {...register('price', { required: true })}
            />
            {errors.price ? (
              <p className="text-xs text-destructive">{t('common.required')}</p>
            ) : null}
          </div>
          <div className="flex flex-col gap-2">
            <Label variant="caps">{t('artist.stockQuantity')} *</Label>
            <Input type="number" {...register('stock', { required: true })} />
            {errors.stock ? (
              <p className="text-xs text-destructive">{t('common.required')}</p>
            ) : null}
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div className="flex flex-col gap-2">
            <Label variant="caps">{t('products.category')} *</Label>
            <select
              {...register('category_id', { required: true })}
              className={selectBaseClass}
            >
              <option value="" disabled>
                {t('products.selectCategory')}
              </option>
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
              <option value="active">{t('artist.active')}</option>
              <option value="draft">{t('artist.draft')}</option>
            </select>
          </div>
        </div>

        {product.images && product.images.length > 0 ? (
          <div className="flex flex-col gap-2">
            <Label variant="caps">
              {t('artist.currentImages')} ({totalAfterUpload}/{MAX_PRODUCT_IMAGES})
            </Label>
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">
              {product.images.map((img) => (
                <div
                  key={img.id}
                  className="group relative aspect-square overflow-hidden rounded-md border border-border/60 bg-muted"
                >
                  <Image
                    src={img.url}
                    alt=""
                    fill
                    sizes="120px"
                    className="object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => handleDeleteExisting(img.id)}
                    className="absolute inset-e-1.5 top-1.5 inline-flex size-7 items-center justify-center rounded-sm bg-destructive/90 text-white opacity-0 shadow-sm transition-opacity group-hover:opacity-100 hover:bg-destructive"
                    aria-label={t('common.delete')}
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {remainingSlots > 0 ? (
          <div className="flex flex-col gap-2">
            <Label variant="caps">
              {t('artist.addMoreImages')} ({t('artist.remainingSlots', { count: remainingSlots })})
            </Label>
            <input
              ref={fileRef}
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => handleAddFiles(e.target.files)}
              className="block w-full rounded-sm border border-transparent bg-input-fill px-4 py-3 text-sm text-ink-muted file:me-3 file:rounded-sm file:border-0 file:bg-primary file:px-3 file:py-1.5 file:text-xs file:font-semibold file:uppercase file:tracking-wider file:text-white hover:file:bg-primary/90"
            />
            <p className="text-xs text-ink-muted">{t('artist.fileUploadHint')}</p>
          </div>
        ) : null}

        {pendingFiles.length > 0 ? (
          <div className="flex flex-col gap-2">
            <Label variant="caps">{t('artist.pendingUploads')}</Label>
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">
              {pendingFiles.map((file, i) => (
                <div
                  key={`${file.name}-${i}`}
                  className="group relative aspect-square overflow-hidden rounded-md border border-border/60 bg-muted"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={URL.createObjectURL(file)}
                    alt={file.name}
                    className="size-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => setPendingFiles((prev) => prev.filter((_, idx) => idx !== i))}
                    className="absolute inset-e-1.5 top-1.5 inline-flex size-7 items-center justify-center rounded-sm bg-ink/80 text-white shadow-sm transition-colors hover:bg-ink"
                    aria-label={t('common.delete')}
                  >
                    <X className="size-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        <Button
          type="submit"
          size="lg"
          disabled={updateMutation.isPending}
          className="mt-2 w-full sm:w-auto sm:self-end"
        >
          {updateMutation.isPending
            ? t('common.loading')
            : t('artist.saveChanges')}
        </Button>
      </form>
    </div>
  );
}
