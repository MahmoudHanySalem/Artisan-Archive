'use client';

import { useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { useTranslations, useLocale } from 'next-intl';
import { Link } from '@/i18n/navigation';
import api from '@/lib/axios';
import ServiceCard from '@/components/shared/ServiceCard';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { ApiResponse, Pagination } from '@/types/api';
import type { ArtistService, Category } from '@/types/models';

export default function ServicesPage() {
  const t = useTranslations();
  const locale = useLocale();
  const searchParams = useSearchParams();

  const page = parseInt(searchParams.get('page') ?? '1');
  const category = searchParams.get('category') ?? '';
  const sort = searchParams.get('sort') ?? 'latest';

  const { data: categoriesData } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<Category[]>>('/categories');
      return data.data;
    },
    staleTime: 10 * 60 * 1000,
  });

  const categoryId = category
    ? categoriesData?.find((c) => c.slug === category)?.id
    : undefined;

  const { data, isLoading } = useQuery({
    queryKey: ['services', { page, category, sort }],
    queryFn: async () => {
      const params = new URLSearchParams({ page: String(page), sort, per_page: '16' });
      if (categoryId) params.set('category_id', String(categoryId));
      const { data } = await api.get<ApiResponse<ArtistService[]> & { meta: { pagination: Pagination } }>(
        `/services?${params}`,
      );
      return data;
    },
    enabled: !category || !!categoriesData,
  });

  const services = data?.data ?? [];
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
        <h1 className="text-2xl font-bold">{t('services.title')}</h1>

        <div className="flex items-center gap-3">
          {/* Category filter */}
          <Select value={category} onValueChange={(v) => updateParam('category', v)}>
            <SelectTrigger className="w-40">
              <SelectValue>
                {category
                  ? (() => {
                      const c = categoriesData?.find((c) => c.slug === category);
                      return c ? (typeof c.name === 'string' ? c.name : (c.name[locale as 'ar' | 'en'] ?? c.name.en)) : category;
                    })()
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
              latest:     t('services.newest'),
              price_asc:  t('services.priceLowHigh'),
              price_desc: t('services.priceHighLow'),
              popular:    t('services.popular'),
            };
            return (
              <Select value={sort} onValueChange={(v) => updateParam('sort', v)}>
                <SelectTrigger className="w-44">
                  <SelectValue>{sortLabels[sort] ?? sort}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="latest">{t('services.newest')}</SelectItem>
                  <SelectItem value="price_asc">{t('services.priceLowHigh')}</SelectItem>
                  <SelectItem value="price_desc">{t('services.priceHighLow')}</SelectItem>
                  <SelectItem value="popular">{t('services.popular')}</SelectItem>
                </SelectContent>
              </Select>
            );
          })()}
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {Array.from({ length: 16 }).map((_, i) => (
            <div key={i} className="aspect-video rounded-xl bg-muted animate-pulse" />
          ))}
        </div>
      ) : services.length === 0 ? (
        <p className="text-center text-muted-foreground py-20">{t('services.noServices')}</p>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {services.map((s) => <ServiceCard key={s.id} service={s} />)}
        </div>
      )}

      {pagination && pagination.last_page > 1 && (
        <div className="flex justify-center gap-2 mt-8">
          {Array.from({ length: pagination.last_page }, (_, i) => i + 1).map((p) => {
            const params = new URLSearchParams(searchParams.toString());
            params.set('page', String(p));
            return (
              <Link
                key={p}
                href={`/services?${params}`}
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
