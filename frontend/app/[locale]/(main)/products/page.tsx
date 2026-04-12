'use client';

import { useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { useTranslations, useLocale } from 'next-intl';
import { Link } from '@/i18n/navigation';
import api from '@/lib/axios';
import ProductCard from '@/components/shared/ProductCard';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { ApiResponse, Pagination } from '@/types/api';
import type { Product, Category } from '@/types/models';

export default function ProductsPage() {
  const t = useTranslations();
  const locale = useLocale();
  const searchParams = useSearchParams();

  const page = parseInt(searchParams.get('page') ?? '1');
  const category = searchParams.get('category') ?? '';
  const sort = searchParams.get('sort') ?? 'newest';
  const search = searchParams.get('search') ?? '';

  const { data: categoriesData } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<Category[]>>('/categories');
      return data.data;
    },
    staleTime: 10 * 60 * 1000,
  });

  // Resolve category slug → id for the backend
  const categoryId = category
    ? categoriesData?.find((c) => c.slug === category)?.id
    : undefined;

  const { data, isLoading } = useQuery({
    queryKey: ['products', { page, category, sort, search }],
    queryFn: async () => {
      const params = new URLSearchParams({ page: String(page), sort, per_page: '16' });
      if (categoryId) params.set('category_id', String(categoryId));
      if (search) params.set('q', search);
      const { data } = await api.get<ApiResponse<Product[]> & { meta: { pagination: Pagination } }>(
        `/products?${params}`,
      );
      return data;
    },
    enabled: !category || !!categoriesData, // wait for categories to resolve slug
  });

  const products = data?.data ?? [];
  const pagination = data?.meta?.pagination;

  const updateParam = (key: string, value: string) => {
    const p = new URLSearchParams(searchParams.toString());
    value ? p.set(key, value) : p.delete(key);
    p.set('page', '1');
    window.location.search = p.toString();
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <h1 className="text-2xl font-bold">{t('products.title')}</h1>

        <div className="flex items-center gap-3">
          {/* Category filter */}
          <Select value={category} onValueChange={(v) => updateParam('category', v as string)}>
            <SelectTrigger className="w-40">
              <SelectValue>
                {category
                  ? (() => { const c = categoriesData?.find((c) => c.slug === category); return c ? (typeof c.name === 'string' ? c.name : (c.name[locale as 'ar' | 'en'] ?? c.name.en)) : category; })()
                  : t('products.allCategories')}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">{t('products.allCategories')}</SelectItem>
              {(categoriesData ?? []).map((c) => (
                <SelectItem key={c.slug} value={c.slug}>
                  {typeof c.name === 'string' ? c.name : (c.name[locale as 'ar' | 'en'] ?? c.name.en)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Sort */}
          {(() => {
            const sortLabels: Record<string, string> = {
              newest: t('products.newest'),
              price_asc: t('products.priceLowHigh'),
              price_desc: t('products.priceHighLow'),
              rating: t('products.topRated'),
            };
            return (
              <Select value={sort} onValueChange={(v) => updateParam('sort', v as string)}>
                <SelectTrigger className="w-44">
                  <SelectValue>{sortLabels[sort] ?? sort}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="newest">{t('products.newest')}</SelectItem>
                  <SelectItem value="price_asc">{t('products.priceLowHigh')}</SelectItem>
                  <SelectItem value="price_desc">{t('products.priceHighLow')}</SelectItem>
                  <SelectItem value="rating">{t('products.topRated')}</SelectItem>
                </SelectContent>
              </Select>
            );
          })()}
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {Array.from({ length: 16 }).map((_, i) => (
            <div key={i} className="aspect-square rounded-xl bg-muted animate-pulse" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <p className="text-center text-muted-foreground py-20">{t('common.noResults')}</p>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {products.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      )}

      {/* Pagination */}
      {pagination && pagination.last_page > 1 && (
        <div className="flex justify-center gap-2 mt-8">
          {Array.from({ length: pagination.last_page }, (_, i) => i + 1).map((p) => {
            const params = new URLSearchParams(searchParams.toString());
            params.set('page', String(p));
            return (
              <Link
                key={p}
                href={`/products?${params}`}
                className={cn(buttonVariants({ variant: p === page ? 'default' : 'outline', size: 'sm' }))}
              >
                {p}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
