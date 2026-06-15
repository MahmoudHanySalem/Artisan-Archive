'use client';

import { useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { useTranslations, useLocale } from 'next-intl';
import { ChevronLeft, ChevronRight } from 'lucide-react';

import { Link, useRouter } from '@/i18n/navigation';
import api from '@/lib/axios';
import Container from '@/components/shared/Container';
import EmptyState from '@/components/shared/EmptyState';
import MarketplaceProductCard from '@/components/shared/MarketplaceProductCard';
import { cn } from '@/lib/utils';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { ApiResponse, Pagination } from '@/types/api';
import type { Product, Category } from '@/types/models';

const PER_PAGE = 8;

function buildPageList(current: number, last: number): (number | 'ellipsis')[] {
  if (last <= 5) return Array.from({ length: last }, (_, i) => i + 1);

  const pages = new Set<number>([1, 2, last]);
  if (current > 2) pages.add(current);
  if (current + 1 < last) pages.add(current + 1);

  const sorted = Array.from(pages).sort((a, b) => a - b);
  const result: (number | 'ellipsis')[] = [];
  for (let i = 0; i < sorted.length; i++) {
    result.push(sorted[i]);
    if (i < sorted.length - 1 && sorted[i + 1] - sorted[i] > 1) {
      result.push('ellipsis');
    }
  }
  return result;
}

export default function ProductsPage() {
  const t = useTranslations();
  const locale = useLocale();
  const searchParams = useSearchParams();
  const router = useRouter();

  const page = parseInt(searchParams.get('page') ?? '1');
  const category = searchParams.get('category') ?? '';
  const sort = searchParams.get('sort') ?? 'newest';
  const search = searchParams.get('search') ?? searchParams.get('q') ?? '';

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

  const { data, isPending } = useQuery({
    queryKey: ['products', { page, category, sort, search }],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: String(page),
        sort,
        per_page: String(PER_PAGE),
      });
      if (categoryId) params.set('category_id', String(categoryId));
      if (search) params.set('q', search);
      const { data } = await api.get<
        ApiResponse<Product[]> & { meta: { pagination: Pagination } }
      >(`/products?${params}`);
      return data;
    },
    enabled: !category || !!categoriesData,
  });

  const products = data?.data ?? [];
  const pagination = data?.meta?.pagination;

  const updateParam = (key: string, value: string) => {
    const p = new URLSearchParams(searchParams.toString());
    if (value) p.set(key, value);
    else p.delete(key);
    p.set('page', '1');
    router.push(`/products?${p.toString()}`);
  };

  const sortLabels: Record<string, string> = {
    newest: t('products.newest'),
    price_asc: t('products.priceLowHigh'),
    price_desc: t('products.priceHighLow'),
    rating: t('products.topRated'),
  };

  const categoryLabel = category
    ? (() => {
        const c = categoriesData?.find((c) => c.slug === category);
        return c
          ? typeof c.name === 'string'
            ? c.name
            : c.name[locale as 'ar' | 'en'] ?? c.name.en
          : category;
      })()
    : t('products.allArchives');

  return (
    <Container>
      <div className="flex flex-col gap-10 py-12 sm:py-16">
        {/* Title row */}
        <div className="flex flex-col items-start gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex max-w-2xl flex-col gap-4">
            <h1 className="heading-display text-4xl leading-[1.04] text-ink sm:text-5xl lg:text-6xl">
              {t('products.pageTitle1')}
              <br />
              <span className="text-primary">{t('products.pageTitle2')}</span>
            </h1>
            <p className="text-sm leading-relaxed text-ink-muted sm:text-[15px]">
              {t('products.pageSubtitle')}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-5 self-start sm:self-end">
            <Select
              value={category}
              onValueChange={(v) => updateParam('category', (v as string) ?? '')}
            >
              <SelectTrigger className="h-auto border-0 bg-transparent p-0 text-sm font-semibold text-ink shadow-none hover:text-primary focus-visible:ring-0">
                <SelectValue>{categoryLabel}</SelectValue>
              </SelectTrigger>
              <SelectContent className="w-auto min-w-[var(--anchor-width)]">
                <SelectItem value="">{t('products.allArchives')}</SelectItem>
                {(categoriesData ?? []).map((c) => (
                  <SelectItem key={c.slug} value={c.slug}>
                    {typeof c.name === 'string'
                      ? c.name
                      : c.name[locale as 'ar' | 'en'] ?? c.name.en}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={sort}
              onValueChange={(v) => updateParam('sort', v as string)}
            >
              <SelectTrigger className="h-auto border-0 bg-transparent p-0 text-sm font-semibold text-ink shadow-none hover:text-primary focus-visible:ring-0">
                <SelectValue>
                  {t('products.sortBy')}: {sortLabels[sort] ?? sort}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="newest">{t('products.newest')}</SelectItem>
                <SelectItem value="price_asc">
                  {t('products.priceLowHigh')}
                </SelectItem>
                <SelectItem value="price_desc">
                  {t('products.priceHighLow')}
                </SelectItem>
                <SelectItem value="rating">{t('products.topRated')}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Grid */}
        {isPending ? (
          <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: PER_PAGE }).map((_, i) => (
              <div key={i} className="flex flex-col gap-3">
                <div className="aspect-4/5 animate-pulse rounded-lg bg-[#f1e6df]" />
                <div className="h-4 w-3/4 animate-pulse rounded bg-[#f1e6df]" />
                <div className="h-3 w-1/2 animate-pulse rounded bg-[#f1e6df]" />
              </div>
            ))}
          </div>
        ) : products.length === 0 ? (
          <EmptyState
            title={t('common.noResults')}
            description={t('products.noResultsDesc')}
          />
        ) : (
          <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {products.map((p, i) => (
              <MarketplaceProductCard
                key={p.id}
                product={p}
                showHeritageLabel={i === 0}
              />
            ))}
          </div>
        )}

        {/* Pagination */}
        {pagination && pagination.last_page > 1 ? (
          <Pagination
            currentPage={page}
            lastPage={pagination.last_page}
            searchParams={searchParams.toString()}
          />
        ) : null}
      </div>
    </Container>
  );
}

function Pagination({
  currentPage,
  lastPage,
  searchParams,
}: {
  currentPage: number;
  lastPage: number;
  searchParams: string;
}) {
  const buildHref = (p: number) => {
    const params = new URLSearchParams(searchParams);
    params.set('page', String(p));
    return `/products?${params}`;
  };

  const pages = buildPageList(currentPage, lastPage);
  const prev = Math.max(1, currentPage - 1);
  const next = Math.min(lastPage, currentPage + 1);

  return (
    <nav
      aria-label="Pagination"
      className="flex items-center justify-center gap-1 pt-2"
    >
      <Link
        href={buildHref(prev)}
        aria-label="Previous"
        className={cn(
          'inline-flex size-9 items-center justify-center rounded-full text-ink-muted transition-colors hover:text-primary',
          currentPage === 1 && 'pointer-events-none opacity-40'
        )}
      >
        <ChevronLeft className="size-4 rtl:rotate-180" strokeWidth={1.75} />
      </Link>

      {pages.map((p, i) =>
        p === 'ellipsis' ? (
          <span
            key={`e-${i}`}
            className="inline-flex size-9 items-center justify-center text-sm text-ink-muted"
          >
            …
          </span>
        ) : (
          <Link
            key={p}
            href={buildHref(p)}
            aria-current={p === currentPage ? 'page' : undefined}
            className={cn(
              'inline-flex size-9 items-center justify-center rounded-full text-sm font-semibold transition-colors',
              p === currentPage
                ? 'bg-primary text-white shadow-button'
                : 'text-ink-muted hover:text-primary'
            )}
          >
            {p}
          </Link>
        )
      )}

      <Link
        href={buildHref(next)}
        aria-label="Next"
        className={cn(
          'inline-flex size-9 items-center justify-center rounded-full text-ink-muted transition-colors hover:text-primary',
          currentPage === lastPage && 'pointer-events-none opacity-40'
        )}
      >
        <ChevronRight className="size-4 rtl:rotate-180" strokeWidth={1.75} />
      </Link>
    </nav>
  );
}
