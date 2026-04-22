'use client';

import * as React from 'react';
import Image from 'next/image';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations, useLocale } from 'next-intl';
import { toast } from 'sonner';
import {
  ChevronLeft,
  ChevronRight,
  Edit,
  Filter,
  Package,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';

import { Link } from '@/i18n/navigation';
import api from '@/lib/axios';
import { cn } from '@/lib/utils';
import type { ApiResponse, ApiError } from '@/types/api';
import type { Product } from '@/types/models';

interface ProductStats {
  total: number;
  active: number;
  low_stock: number;
}

const PAGE_SIZE = 9;
const LOW_STOCK_AT = 5;

export default function ArtistProductsPage() {
  const t = useTranslations();
  const locale = useLocale();
  const queryClient = useQueryClient();
  const nf = locale === 'ar' ? 'ar-EG' : 'en-US';

  const [search, setSearch] = React.useState('');
  const [page, setPage] = React.useState(1);

  const { data: products } = useQuery({
    queryKey: ['artist-products'],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<Product[]>>('/artist/products');
      return data.data;
    },
  });

  const { data: stats } = useQuery({
    queryKey: ['artist-products-stats'],
    queryFn: async () => {
      const { data } =
        await api.get<ApiResponse<ProductStats>>('/artist/products/stats');
      return data.data;
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.delete(`/products/${id}`),
    onSuccess: () => {
      toast.success(t('artist.productDeleted'));
      queryClient.invalidateQueries({ queryKey: ['artist-products'] });
      queryClient.invalidateQueries({ queryKey: ['artist-products-stats'] });
    },
    onError: (e: ApiError) =>
      toast.error(e.response?.data?.message ?? t('errors.serverError')),
  });

  const items = products ?? [];
  const filtered = items.filter((p) => {
    if (!search.trim()) return true;
    return p.title.toLowerCase().includes(search.toLowerCase());
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, totalPages);
  const paged = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  return (
    <div className="mx-auto w-full max-w-[1080px] px-4 py-10 sm:px-6 lg:px-10">
      {/* Header */}
      <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="font-(family-name:--font-display) text-[34px] font-extrabold leading-[1.1] tracking-[-0.01em] text-ink sm:text-[36px]">
            {t('artist.myProducts')}
          </h1>
          <p className="text-[14px] text-ink-muted">
            {t('artistStudio.myProductsSubtitle')}
          </p>
        </div>
        <Link
          href="/artist/products/new"
          className="inline-flex items-center gap-2 rounded-md bg-[linear-gradient(170deg,#9b3f25_0%,#bb563b_100%)] px-5 py-3 text-[12px] font-bold uppercase tracking-[0.14em] text-white shadow-[0_1px_2px_rgba(0,0,0,0.06)] transition-[filter] hover:brightness-95"
        >
          <Plus className="size-4" strokeWidth={2.25} />
          {t('artist.addProduct')}
        </Link>
      </div>

      {/* Stats strip + search/filter */}
      <div className="mb-8 flex flex-wrap items-center gap-6 rounded-xl border border-[rgba(221,192,185,0.3)] bg-[#fbf2ee]/70 px-6 py-5">
        <Stat
          label={t('artistStudio.totalProducts')}
          value={stats?.total ?? items.length}
          tone="teal"
          locale={nf}
        />
        <Stat
          label={t('artistStudio.activeProducts')}
          value={stats?.active ?? items.filter((p) => p.status === 'active').length}
          tone="teal"
          locale={nf}
        />
        <Stat
          label={t('artistStudio.lowStock')}
          value={
            stats?.low_stock ??
            items.filter(
              (p) => p.status === 'active' && p.stock > 0 && p.stock <= LOW_STOCK_AT,
            ).length
          }
          tone="terracotta"
          locale={nf}
        />

        <div className="ms-auto flex items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-ink-muted" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder={t('artistStudio.searchProducts')}
              className="h-11 w-[260px] rounded-full border border-[rgba(221,192,185,0.5)] bg-white ps-10 pe-4 text-[13px] text-ink outline-none placeholder:text-ink-muted focus:border-primary/40 focus:ring-3 focus:ring-ring/40"
            />
          </div>
          <button
            type="button"
            className="inline-flex h-11 items-center gap-1.5 rounded-full border border-[rgba(221,192,185,0.5)] bg-white px-4 text-[13px] font-semibold text-ink transition-colors hover:bg-[#fbf2ee]"
          >
            <Filter className="size-4" strokeWidth={1.75} />
            {t('artistStudio.filter')}
          </button>
        </div>
      </div>

      {/* Grid */}
      {paged.length === 0 ? (
        <EmptyProducts
          title={t('common.noResults')}
          ctaLabel={t('artist.addProduct')}
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {paged.map((p) => (
            <ProductCard
              key={p.id}
              product={p}
              currency={t('common.currency')}
              stockLabel={t('artistStudio.stockColon', { count: p.stock })}
              lowStockLabel={t('artistStudio.lowStock')}
              activeLabel={t('artist.active')}
              nf={nf}
              onDelete={() => deleteMutation.mutate(p.id)}
            />
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 ? (
        <Pagination
          page={current}
          totalPages={totalPages}
          onPage={setPage}
        />
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------ */

function Stat({
  label,
  value,
  tone,
  locale,
}: {
  label: string;
  value: number;
  tone: 'teal' | 'terracotta';
  locale: string;
}) {
  const color = tone === 'teal' ? 'text-[#30666f]' : 'text-primary';
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-muted">
        {label}
      </span>
      <span
        className={cn(
          'font-(family-name:--font-display) text-[26px] font-extrabold leading-none tracking-[-0.01em]',
          color,
        )}
      >
        {value.toLocaleString(locale)}
      </span>
    </div>
  );
}

/* ------------------------------------------------------------------ */

interface ProductCardProps {
  product: Product;
  currency: string;
  stockLabel: string;
  lowStockLabel: string;
  activeLabel: string;
  nf: string;
  onDelete: () => void;
}

function ProductCard({
  product,
  currency,
  stockLabel,
  lowStockLabel,
  activeLabel,
  nf,
  onDelete,
}: ProductCardProps) {
  const img = product.images?.find((i) => i.is_primary) ?? product.images?.[0];
  const isLowStock =
    product.status === 'active' &&
    product.stock > 0 &&
    product.stock <= LOW_STOCK_AT;
  const pillLabel = isLowStock ? lowStockLabel : activeLabel;

  const categoryName = (() => {
    const raw = product.category?.name;
    if (!raw) return null;
    if (typeof raw === 'string') return raw;
    return raw[nf.startsWith('ar') ? 'ar' : 'en'] ?? raw.en;
  })();

  return (
    <article className="flex flex-col overflow-hidden rounded-xl border border-[rgba(221,192,185,0.35)] bg-white shadow-[0_1px_2px_rgba(30,27,25,0.04)] transition-shadow hover:shadow-[0_6px_16px_rgba(30,27,25,0.06)]">
      {/* Image */}
      <div className="relative aspect-[4/3] w-full bg-[#fbf2ee]">
        {img ? (
          <Image
            src={img.url}
            alt={product.title}
            fill
            className="object-cover"
            sizes="(max-width: 768px) 100vw, 33vw"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-[32px] text-ink-muted/40">
            <Package strokeWidth={1.25} className="size-12" />
          </div>
        )}
        <span
          className={cn(
            'absolute start-3 top-3 rounded-full bg-white px-3 py-1 text-[11px] font-bold shadow-[0_1px_2px_rgba(0,0,0,0.06)]',
            isLowStock ? 'text-primary' : 'text-ink',
          )}
        >
          {pillLabel}
        </span>
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col gap-2 p-5">
        <p className="font-(family-name:--font-display) text-[17px] font-bold leading-tight text-ink">
          {product.title}
        </p>
        {categoryName ? (
          <p className="text-[12.5px] text-ink-muted">{categoryName}</p>
        ) : null}

        <div className="mt-3 flex items-end justify-between gap-3">
          <div className="flex flex-col gap-0.5">
            <span className="text-[11px] text-ink-muted">{stockLabel}</span>
            <span className="font-(family-name:--font-display) text-[18px] font-extrabold tracking-[-0.01em] text-primary">
              {product.price.toLocaleString(nf, { minimumFractionDigits: 2 })}{' '}
              <span className="text-[12px] text-ink-muted">{currency}</span>
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <Link
              href={`/artist/products/${product.id}/edit`}
              className="flex size-9 items-center justify-center rounded-full border border-[rgba(221,192,185,0.5)] bg-[#fbf2ee] text-ink-muted transition-colors hover:text-primary"
              aria-label="edit"
            >
              <Edit className="size-4" strokeWidth={1.75} />
            </Link>
            <button
              type="button"
              onClick={onDelete}
              className="flex size-9 items-center justify-center rounded-full border border-[rgba(221,192,185,0.5)] bg-[#fbf2ee] text-destructive transition-colors hover:bg-destructive/10"
              aria-label="delete"
            >
              <Trash2 className="size-4" strokeWidth={1.75} />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

/* ------------------------------------------------------------------ */

function Pagination({
  page,
  totalPages,
  onPage,
}: {
  page: number;
  totalPages: number;
  onPage: (p: number) => void;
}) {
  const pages: (number | 'ellipsis')[] = (() => {
    if (totalPages <= 5) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    const out: (number | 'ellipsis')[] = [1, 2, 3];
    if (page > 4) out.push('ellipsis');
    if (page !== 1 && page !== 2 && page !== 3 && page !== totalPages) out.push(page);
    out.push('ellipsis');
    out.push(totalPages);
    return out;
  })();

  return (
    <nav className="mt-10 flex items-center justify-center gap-1.5">
      <button
        type="button"
        disabled={page === 1}
        onClick={() => onPage(page - 1)}
        className="flex size-9 items-center justify-center rounded-full border border-[rgba(221,192,185,0.5)] bg-white text-ink-muted transition-colors hover:text-ink disabled:opacity-40"
        aria-label="previous"
      >
        <ChevronLeft className="size-4 rtl:rotate-180" />
      </button>
      {pages.map((p, i) =>
        p === 'ellipsis' ? (
          <span
            key={`el-${i}`}
            className="px-2 text-[13px] text-ink-muted"
            aria-hidden
          >
            …
          </span>
        ) : (
          <button
            key={p}
            type="button"
            onClick={() => onPage(p)}
            className={cn(
              'flex size-9 items-center justify-center rounded-full text-[13px] font-semibold transition-colors',
              p === page
                ? 'bg-[linear-gradient(170deg,#9b3f25_0%,#bb563b_100%)] text-white shadow-[0_1px_2px_rgba(0,0,0,0.06)]'
                : 'border border-[rgba(221,192,185,0.5)] bg-white text-ink-muted hover:text-ink',
            )}
          >
            {p}
          </button>
        ),
      )}
      <button
        type="button"
        disabled={page === totalPages}
        onClick={() => onPage(page + 1)}
        className="flex size-9 items-center justify-center rounded-full border border-[rgba(221,192,185,0.5)] bg-white text-ink-muted transition-colors hover:text-ink disabled:opacity-40"
        aria-label="next"
      >
        <ChevronRight className="size-4 rtl:rotate-180" />
      </button>
    </nav>
  );
}

/* ------------------------------------------------------------------ */

function EmptyProducts({
  title,
  ctaLabel,
}: {
  title: string;
  ctaLabel: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 rounded-xl border border-dashed border-[rgba(221,192,185,0.6)] bg-white px-6 py-16 text-center">
      <span className="flex size-14 items-center justify-center rounded-full bg-[#fbf2ee]">
        <Package className="size-6 text-primary" strokeWidth={1.5} />
      </span>
      <p className="font-(family-name:--font-display) text-[18px] font-bold text-ink">
        {title}
      </p>
      <Link
        href="/artist/products/new"
        className="inline-flex items-center gap-1.5 rounded-md bg-[linear-gradient(170deg,#9b3f25_0%,#bb563b_100%)] px-5 py-2.5 text-[11.5px] font-bold uppercase tracking-[0.14em] text-white"
      >
        <Plus className="size-4" strokeWidth={2.25} />
        {ctaLabel}
      </Link>
    </div>
  );
}
