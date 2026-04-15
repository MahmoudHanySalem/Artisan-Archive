'use client';

import { useForm } from 'react-hook-form';
import { useTranslations, useLocale } from 'next-intl';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useRef } from 'react';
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

export default function NewProductPage() {
  const t = useTranslations();
  const locale = useLocale();
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);

  const { data: categories } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<Category[]>>('/categories');
      // Flatten parent + child categories into a single list
      const flat: Category[] = [];
      for (const cat of data.data) {
        flat.push(cat);
        if (cat.children) {
          flat.push(...cat.children);
        }
      }
      return flat;
    },
    staleTime: 10 * 60 * 1000,
  });

  const { register, handleSubmit, setValue, watch, formState: { errors } } = useForm<FormData>({
    defaultValues: { status: 'active' },
  });
  const categoryValue = watch('category_id') ?? '';
  const selectedCategoryName = (() => {
    const cat = (categories ?? []).find(c => String(c.id) === categoryValue);
    if (!cat) return '';
    return typeof cat.name === 'string' ? cat.name : (cat.name[locale as keyof typeof cat.name] ?? cat.name.en);
  })();

  const productMutation = useMutation({
    mutationFn: async (values: FormData) => {
      const payload = {
        ...values,
        price: Number(values.price),
        shipping_cost: values.shipping_cost ? Number(values.shipping_cost) : 0,
        delivery_days: values.delivery_days ? Number(values.delivery_days) : undefined,
        stock: Number(values.stock),
        category_id: Number(values.category_id),
      };
      const { data } = await api.post<ApiResponse<Product>>('/products', payload);
      const productId = data.data.id;

      // Upload images if any
      const files = fileRef.current?.files;
      if (files && files.length > 0) {
        const formData = new FormData();
        Array.from(files).forEach((f) => formData.append('images[]', f));
        await api.post(`/products/${productId}/images`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      }

      return productId;
    },
    onSuccess: () => {
      toast.success(t('artist.productAdded'));
      router.push(`/${locale}/artist/products`);
    },
    onError: (e: ApiError) => toast.error(e.response?.data?.message ?? t('errors.serverError')),
  });

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <h1 className="text-2xl font-bold mb-6">{t('artist.addProduct')}</h1>

      <form onSubmit={handleSubmit((v) => productMutation.mutate(v))} className="space-y-6">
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
                <Input type="number" step="0.01" min="0" placeholder="0" {...register('shipping_cost')} />
              </div>
              <div className="space-y-1">
                <Label>{t('products.deliveryDaysLabel')}</Label>
                <Input type="number" min="1" max="60" placeholder="e.g. 7" {...register('delivery_days')} />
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
                {errors.category_id && <p className="text-sm text-destructive">{t('common.required')}</p>}
              </div>
              <div className="space-y-1">
                <Label>{t('commissions.status')}</Label>
                <Select defaultValue="active" onValueChange={(v: unknown) => { if (v === 'draft' || v === 'active') setValue('status', v); }}>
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

        <Card>
          <CardHeader><CardTitle>{t('artist.productImages')}</CardTitle></CardHeader>
          <CardContent>
            <input ref={fileRef} type="file" multiple accept="image/jpeg,image/png,image/webp" className="block w-full text-sm text-muted-foreground file:me-3 file:rounded-lg file:border-0 file:bg-primary file:px-3 file:py-2 file:text-sm file:font-medium file:text-primary-foreground" />
            <p className="text-xs text-muted-foreground mt-2">{t('artist.fileUploadHint')}</p>
          </CardContent>
        </Card>

        <Button type="submit" className="w-full" disabled={productMutation.isPending}>
          {productMutation.isPending ? t('common.loading') : t('artist.addProduct')}
        </Button>
      </form>
    </div>
  );
}
