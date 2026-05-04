'use client';

import { useState } from 'react';
import Image from 'next/image';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { useTranslations, useLocale } from 'next-intl';
import { ChevronLeft, ChevronRight, Search, Sparkles } from 'lucide-react';

import { Link } from '@/i18n/navigation';
import api from '@/lib/axios';
import Container from '@/components/shared/Container';
import EmptyState from '@/components/shared/EmptyState';
import MarketplaceServiceCard from '@/components/shared/MarketplaceServiceCard';
import { cn } from '@/lib/utils';
import type { ApiResponse, Pagination } from '@/types/api';
import type { ArtistService, Category } from '@/types/models';

const PER_PAGE = 6;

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

export default function ServicesPage() {
  const t = useTranslations();
  const locale = useLocale();
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const nf = locale === 'ar' ? 'ar-EG' : 'en-US';

  const page = parseInt(searchParams.get('page') ?? '1');
  const category = searchParams.get('category') ?? '';
  const sort = searchParams.get('sort') ?? 'latest';
  const search = searchParams.get('q') ?? '';
  const availabilityFilter = searchParams.get('availability') === '1';

  const [searchInput, setSearchInput] = useState(search);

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
    queryKey: ['services', { page, category, sort, search, availabilityFilter }],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: String(page),
        sort: availabilityFilter ? 'latest' : sort,
        per_page: String(PER_PAGE),
      });
      if (categoryId) params.set('category_id', String(categoryId));
      if (search) params.set('q', search);
      const { data } = await api.get<
        ApiResponse<ArtistService[]> & { meta: { pagination: Pagination } }
      >(`/services?${params}`);
      return data;
    },
    enabled: !category || !!categoriesData,
  });

  const services = data?.data ?? [];
  const pagination = data?.meta?.pagination;
  const total = pagination?.total ?? services.length;
  const totalFmt = total.toLocaleString(nf);

  const updateParam = (key: string, value: string) => {
    const p = new URLSearchParams(searchParams.toString());
    if (value) p.set(key, value);
    else p.delete(key);
    p.set('page', '1');
    // Soft navigation — keeps the cached categories query and only refetches
    // the services list. scroll:false avoids snapping the user back to the top.
    router.replace(`${pathname}?${p.toString()}`, { scroll: false });
  };

  const topCategories = (categoriesData ?? []).slice(0, 4);

  return (
    <Container>
      <div className="flex flex-col gap-10 py-10 sm:py-14">
        {/* Hero */}
        <div className="flex flex-col items-start gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex max-w-2xl flex-col gap-4">
            <h1 className="heading-display text-4xl leading-[1.04] text-ink sm:text-5xl lg:text-6xl">
              {t('services.pageTitle1')}
              <br />
              <span className="text-primary">{t('services.pageTitle2')}</span>
            </h1>
            <p className="text-sm leading-relaxed text-ink-muted sm:text-[15px]">
              {t('services.pageSubtitle')}
            </p>
          </div>
          <div className="flex flex-col items-start sm:items-end">
            <span className="font-(family-name:--font-display) text-4xl font-bold text-primary sm:text-5xl">
              {totalFmt}
            </span>
            <span className="label-caps">
              {t('services.availableMasterpieces')}
            </span>
          </div>
        </div>

        {/* Filters bar */}
        <div className="flex flex-col gap-3 rounded-lg bg-[#fbf2ee] p-3 lg:flex-row lg:items-center lg:gap-4">
          {/* Search */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              updateParam('q', searchInput.trim());
            }}
            className="flex h-11 flex-1 items-center gap-2 rounded-md bg-white px-3 shadow-button"
          >
            <Search className="size-4 text-ink-muted" strokeWidth={1.75} />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={t('services.searchPlaceholder')}
              className="w-full bg-transparent text-sm outline-none placeholder:text-ink-muted/80"
            />
          </form>

          {/* Pills */}
          <div className="flex flex-wrap items-center gap-2">
            <FilterPill
              active={!category}
              onClick={() => updateParam('category', '')}
            >
              {t('services.allCrafts')}
            </FilterPill>
            {topCategories.map((c) => {
              const label =
                typeof c.name === 'string'
                  ? c.name
                  : c.name[locale as 'ar' | 'en'] ?? c.name.en;
              return (
                <FilterPill
                  key={c.slug}
                  active={category === c.slug}
                  onClick={() => updateParam('category', c.slug)}
                >
                  {label}
                </FilterPill>
              );
            })}
            <FilterPill
              active={availabilityFilter}
              icon={<Sparkles className="size-3" strokeWidth={2} />}
              onClick={() =>
                updateParam('availability', availabilityFilter ? '' : '1')
              }
            >
              {t('services.nextAvailability')}
            </FilterPill>
          </div>
        </div>

        {/* Grid (3 cols × 2 rows = 6 services, CTA replaces the 6th slot on the last row) */}
        {isLoading ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: PER_PAGE }).map((_, i) => (
              <div
                key={i}
                className="flex flex-col gap-3 rounded-lg bg-card p-5 shadow-card"
              >
                <div className="aspect-4/3 animate-pulse rounded-md bg-[#f1e6df]" />
                <div className="h-4 w-3/4 animate-pulse rounded bg-[#f1e6df]" />
                <div className="h-3 w-1/2 animate-pulse rounded bg-[#f1e6df]" />
              </div>
            ))}
          </div>
        ) : services.length === 0 ? (
          <EmptyState title={t('services.noServices')} />
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {services.slice(0, 5).map((s, i) => (
              <MarketplaceServiceCard
                key={s.id}
                service={s}
                badge={i === 0 ? 'verified' : i === 1 ? 'popular' : null}
              />
            ))}
            <CustomCraftCta />
            {services.slice(5).map((s) => (
              <MarketplaceServiceCard key={s.id} service={s} />
            ))}
          </div>
        )}

        {/* Pagination */}
        {pagination && pagination.last_page > 1 ? (
          <ServicesPagination
            currentPage={page}
            lastPage={pagination.last_page}
            searchParams={searchParams.toString()}
          />
        ) : null}
      </div>
    </Container>
  );
}

function FilterPill({
  active,
  onClick,
  children,
  icon,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
  icon?: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'inline-flex h-9 items-center gap-1.5 rounded-md px-3.5 text-xs font-bold transition-colors',
        active
          ? 'bg-primary text-white shadow-button'
          : 'bg-white text-ink hover:bg-white hover:text-primary'
      )}
    >
      {icon}
      {children}
    </button>
  );
}

function CustomCraftCta() {
  const t = useTranslations();
  return (
    <div className="relative flex min-h-[280px] flex-col justify-between overflow-hidden rounded-lg bg-[#a8d5db] p-6">
      <div className="flex flex-col gap-3">
        <h3 className="font-(family-name:--font-display) text-2xl font-bold leading-tight text-ink">
          {t('services.ctaTitle')}
        </h3>
        <p className="max-w-xs text-sm leading-relaxed text-ink/80">
          {t('services.ctaBody')}
        </p>
      </div>
      <Link
        href="/commissions/new"
        className="btn-brand inline-flex h-11 w-fit items-center justify-center rounded-md px-6 text-xs font-bold tracking-wide"
      >
        {t('services.ctaButton')}
      </Link>
      <Image
        src="/images/home/hero.png"
        alt=""
        width={120}
        height={120}
        aria-hidden
        className="pointer-events-none absolute bottom-0 inset-e-0 size-28 translate-x-4 translate-y-4 rounded-full object-cover opacity-20 rtl:-translate-x-4"
      />
    </div>
  );
}

function ServicesPagination({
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
    return `/services?${params}`;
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
