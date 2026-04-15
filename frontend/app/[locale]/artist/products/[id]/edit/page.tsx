'use client';

import { useForm } from 'react-hook-form';
import { useTranslations, useLocale } from 'next-intl';
import { useRouter, useParams } from 'next/navigation';
import { toast } from 'sonner';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRef, useEffect } from 'react';
import Image from 'next/image';
import { Trash2 } from 'lucide-react';
import api from '@/lib/axios';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { ApiResponse } from '@/types/api';
import type { Category, Product } from '@/types/models';
import type { ApiError } from '@/types/api';

interface FormData {
  title: string;
  description?: string;
  price: string;
  shipping_cost: string;
  delivery_days: string;
  stock: string;
  category_id: string;
  status: 'draft' | 'active';
}

export default function EditProductPage() {
  const t = useTranslations();
  const locale = useLocale();
  const router = useRouter();
  const params = useParams();
  const productId = params.id as string;
  const fileRef = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();

  const { data: product, isLoading: productLoading } = useQuery({
    queryKey: ['product', productId],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<Product>>(`/products/${productId}`);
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

  const { register, handleSubmit, setValue, watch, reset, formState: { errors } } = useForm<FormData>();
  const categoryValue = watch('category_id') ?? '';
  const statusValue = watch('status') ?? 'active';

  // Populate form when product data loads
  useEffect(() => {
    if (product) {
      reset({
        title: product.title,
        description: product.description ?? '',
        price: String(product.price),
        shipping_cost: String(product.shipping_cost ?? 0),
        delivery_days: product.delivery_days ? String(product.delivery_days) : '',
        stock: String(product.stock),
        category_id: String(product.category?.id ?? ''),
        status: product.status as 'draft' | 'active',
      });
    }
  }, [product, reset]);

  const selectedCategoryName = (() => {
    const cat = (categories ?? []).find(c => String(c.id) === categoryValue);
    if (!cat) return '';
    return typeof cat.name === 'string' ? cat.name : (cat.name[locale as keyof typeof cat.name] ?? cat.name.en);
  })();

  const updateMutation = useMutation({
    mutationFn: async (values: FormData) => {
      const payload = {
        ...values,
        price: Number(values.price),
        shipping_cost: values.shipping_cost ? Number(values.shipping_cost) : 0,
        delivery_days: values.delivery_days ? Number(values.delivery_days) : undefined,
        stock: Number(values.stock),
        category_id: Number(values.category_id),
      };
      await api.put(`/products/${productId}`, payload);

      // Upload new images if any
      const files = fileRef.current?.files;
      if (files && files.length > 0) {
        const formData = new FormData();
        Array.from(files).forEach((f) => formData.append('images[]', f));
        await api.post(`/products/${productId}/images`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      }
    },
    onSuccess: () => {
      toast.success(t('artist.productUpdated'));
      queryClient.invalidateQueries({ queryKey: ['artist-products'] });
      queryClient.invalidateQueries({ queryKey: ['product', productId] });
      router.push(`/${locale}/artist/products`);
    },
    onError: (e: ApiError) => toast.error(e.response?.data?.message ?? t('errors.serverError')),
  });

  const deleteImageMutation = useMutation({
    mutationFn: (imageId: number) => api.delete(`/products/${productId}/images/${imageId}`),
    onSuccess: () => {
      toast.success(t('artist.imageDeleted'));
      queryClient.invalidateQueries({ queryKey: ['product', productId] });
    },
    onError: (e: ApiError) => toast.error(e.response?.data?.message ?? t('errors.serverError')),
  });

  if (productLoading) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-8">
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-24 bg-muted rounded-xl animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-8">
        <p className="text-center text-muted-foreground py-20">{t('errors.notFound')}</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <h1 className="text-2xl font-bold mb-6">{t('artist.editProduct')}</h1>

      <form onSubmit={handleSubmit((v) => updateMutation.mutate(v))} className="space-y-6">
        <Card>
          <CardHeader><CardTitle>{t('artist.basicInfo')}</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1">
              <Label>{t('artist.productTitle')} *</Label>
              <Input {...register('title', { required: true, minLength: 3 })} />
              {errors.title && <p className="text-sm text-destructive">{t('common.required')}</p>}
            </div>
            <div className="space-y-1">
              <Label>{t('commissions.description')}</Label>
              <Textarea {...register('description')} rows={4} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>{t('products.price')} ({t('common.currency')}) *</Label>
                <Input type="number" step="0.01" {...register('price', { required: true })} />
                {errors.price && <p className="text-sm text-destructive">{t('common.required')}</p>}
              </div>
              <div className="space-y-1">
                <Label>{t('artist.stockQuantity')} *</Label>
                <Input type="number" {...register('stock', { required: true })} />
                {errors.stock && <p className="text-sm text-destructive">{t('common.required')}</p>}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>{t('products.shippingCostLabel')}</Label>
                <Input type="number" step="0.01" min="0" {...register('shipping_cost')} />
              </div>
              <div className="space-y-1">
                <Label>{t('products.deliveryDaysLabel')}</Label>
                <Input type="number" min="1" max="60" {...register('delivery_days')} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>{t('products.category')} *</Label>
                <Select value={categoryValue} onValueChange={(v: string) => setValue('category_id', v)}>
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
                <Select value={statusValue} onValueChange={(v: string) => { if (v === 'draft' || v === 'active') setValue('status', v); }}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">{t('artist.active')}</SelectItem>
                    <SelectItem value="draft">{t('artist.draft')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Existing images */}
        {product.images && product.images.length > 0 && (
          <Card>
            <CardHeader><CardTitle>{t('artist.currentImages')}</CardTitle></CardHeader>
            <CardContent>
              <div className="grid grid-cols-4 gap-3">
                {product.images.map((img) => (
                  <div key={img.id} className="relative group">
                    <div className="relative h-24 w-full overflow-hidden rounded-lg bg-muted">
                      <Image src={img.url} alt="" fill className="object-cover" />
                    </div>
                    <Button
                      type="button"
                      variant="destructive"
                      size="icon"
                      className="absolute top-1 end-1 h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={() => deleteImageMutation.mutate(img.id)}
                    >
                      <Trash2 size={12} />
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader><CardTitle>{t('artist.addMoreImages')}</CardTitle></CardHeader>
          <CardContent>
            <input ref={fileRef} type="file" multiple accept="image/jpeg,image/png,image/webp" className="block w-full text-sm text-muted-foreground file:me-3 file:rounded-lg file:border-0 file:bg-primary file:px-3 file:py-2 file:text-sm file:font-medium file:text-primary-foreground" />
            <p className="text-xs text-muted-foreground mt-2">{t('artist.fileUploadHint')}</p>
          </CardContent>
        </Card>

        <Button type="submit" className="w-full" disabled={updateMutation.isPending}>
          {updateMutation.isPending ? t('common.loading') : t('artist.saveChanges')}
        </Button>
      </form>
    </div>
  );
}
