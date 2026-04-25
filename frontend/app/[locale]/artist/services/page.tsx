'use client';

import * as React from 'react';
import Image from 'next/image';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations, useLocale } from 'next-intl';
import { toast } from 'sonner';
import {
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Edit,
  Filter,
  Plus,
  Trash2,
  Wrench,
} from 'lucide-react';

import { Link } from '@/i18n/navigation';
import api from '@/lib/axios';
import { cn } from '@/lib/utils';
import type { ApiResponse, ApiError } from '@/types/api';
import type { ArtistService, LocalizedString } from '@/types/models';

interface ServiceStats {
  total: number;
  active: number;
  booked_upcoming: number;
}

const PAGE_SIZE = 9;

export default function ArtistServicesPage() {
  const t = useTranslations();
  const locale = useLocale();
  const queryClient = useQueryClient();
  const nf = locale === 'ar' ? 'ar-EG' : 'en-US';

  const [page, setPage] = React.useState(1);

  const { data: services } = useQuery({
    queryKey: ['artist-services'],
    queryFn: async () => {
      const { data } =
        await api.get<ApiResponse<ArtistService[]>>('/artist/services');
      return data.data;
    },
  });

  const { data: stats } = useQuery({
    queryKey: ['artist-services-stats'],
    queryFn: async () => {
      const { data } =
        await api.get<ApiResponse<ServiceStats>>('/artist/services/stats');
      return data.data;
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.delete(`/services/${id}`),
    onSuccess: () => {
      toast.success(t('services.serviceDeleted'));
      queryClient.invalidateQueries({ queryKey: ['artist-services'] });
      queryClient.invalidateQueries({ queryKey: ['artist-services-stats'] });
    },
    onError: (e: ApiError) =>
      toast.error(e.response?.data?.message ?? t('errors.serverError')),
  });

  const items = services ?? [];
  const totalPages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  const current = Math.min(page, totalPages);
  const paged = items.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  const totalStat = stats?.total ?? items.length;
  const activeStat =
    stats?.active ?? items.filter((s) => s.status === 'active').length;
  const bookedStat = stats?.booked_upcoming ?? 0;

  return (
    <div className="mx-auto w-full max-w-[1080px] px-4 py-10 sm:px-6 lg:px-10">
      {/* Header */}
      <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="font-(family-name:--font-display) text-[34px] font-extrabold leading-[1.1] tracking-[-0.01em] text-ink sm:text-[36px]">
            {t('services.myServices')}
          </h1>
          <p className="text-[14px] text-ink-muted">
            {t('artistStudio.myServicesSubtitle')}
          </p>
        </div>
        <Link
          href="/artist/services/new"
          className="inline-flex items-center gap-2 rounded-md bg-[linear-gradient(170deg,#9b3f25_0%,#bb563b_100%)] px-5 py-3 text-[12px] font-bold uppercase tracking-[0.14em] text-white shadow-[0_1px_2px_rgba(0,0,0,0.06)] transition-[filter] hover:brightness-95"
        >
          <Plus className="size-4" strokeWidth={2.25} />
          {t('services.addService')}
        </Link>
      </div>

      {/* Stats cards */}
      <div className="mb-10 grid grid-cols-1 gap-5 sm:grid-cols-3">
        <StatCard
          label={t('artistStudio.totalServices')}
          value={totalStat}
          icon={<Wrench className="size-5" strokeWidth={1.75} />}
          tone="teal"
          locale={nf}
        />
        <StatCard
          label={t('artistStudio.activeServices')}
          value={activeStat}
          icon={<CheckCircle2 className="size-5" strokeWidth={1.75} />}
          tone="terracotta"
          locale={nf}
        />
        <StatCard
          label={t('artistStudio.bookedUpcoming')}
          value={bookedStat}
          icon={<CalendarDays className="size-5" strokeWidth={1.75} />}
          tone="terracotta"
          locale={nf}
        />
      </div>

      {/* Current Offerings header */}
      <div className="mb-5 flex items-center justify-between border-b border-[rgba(221,192,185,0.45)] pb-4">
        <h2 className="font-(family-name:--font-display) text-[22px] font-extrabold tracking-[-0.01em] text-ink">
          {t('artistStudio.currentOfferings')}
        </h2>
        <button
          type="button"
          className="inline-flex size-10 items-center justify-center rounded-full border border-[rgba(221,192,185,0.5)] bg-white text-ink-muted transition-colors hover:bg-[#fbf2ee] hover:text-ink"
          aria-label={t('artistStudio.filter')}
        >
          <Filter className="size-4" strokeWidth={1.75} />
        </button>
      </div>

      {/* Grid */}
      {paged.length === 0 ? (
        <EmptyServices title={t('services.noServices')} />
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {paged.map((s) => (
            <ServiceCard
              key={s.id}
              service={s}
              locale={nf}
              currency={t('common.currency')}
              activeLabel={t('services.active')}
              pausedLabel={t('services.paused')}
              priceLabels={{
                perSession: t('artistStudio.pricePerSession'),
                startingFrom: t('artistStudio.startingFrom'),
                priceRange: t('artistStudio.priceRange'),
              }}
              onDelete={() => deleteMutation.mutate(s.id)}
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

function StatCard({
  label,
  value,
  icon,
  tone,
  locale,
}: {
  label: string;
  value: number;
  icon: React.ReactNode;
  tone: 'teal' | 'terracotta';
  locale: string;
}) {
  const valueClr = tone === 'teal' ? 'text-[#30666f]' : 'text-primary';
  const tileClr =
    tone === 'teal'
      ? 'bg-[#e3eceb] text-[#30666f]'
      : 'bg-[#f3dcd2] text-primary';
  return (
    <div className="flex items-center gap-4 rounded-xl border border-[rgba(221,192,185,0.35)] bg-white px-5 py-5 shadow-[0_1px_2px_rgba(30,27,25,0.04)]">
      <span
        className={cn(
          'flex size-11 shrink-0 items-center justify-center rounded-lg',
          tileClr,
        )}
      >
        {icon}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-muted">
          {label}
        </span>
        <span
          className={cn(
            'font-(family-name:--font-display) text-[28px] font-extrabold leading-none tracking-[-0.01em]',
            valueClr,
          )}
        >
          {value.toLocaleString(locale)}
        </span>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

interface ServiceCardProps {
  service: ArtistService;
  locale: string;
  currency: string;
  activeLabel: string;
  pausedLabel: string;
  priceLabels: {
    perSession: string;
    startingFrom: string;
    priceRange: string;
  };
  onDelete: () => void;
}

function ServiceCard({
  service,
  locale,
  currency,
  activeLabel,
  pausedLabel,
  priceLabels,
  onDelete,
}: ServiceCardProps) {
  const img = service.images?.[0];
  const isActive = service.status === 'active';

  const resolveLocalized = (raw: LocalizedString | string | undefined) => {
    if (!raw) return null;
    if (typeof raw === 'string') return raw;
    return (locale.startsWith('ar') ? raw.ar : raw.en) ?? raw.en;
  };

  const categoryName = resolveLocalized(service.category?.name);
  const categorySlug = service.category?.slug?.toLowerCase() ?? '';

  const isWorkshop = /workshop|course|session/.test(categorySlug);
  const hasRange =
    typeof service.price_max === 'number' &&
    service.price_max > service.price_min;

  let priceText: string;
  let priceLabel: string;
  if (isWorkshop) {
    priceLabel = priceLabels.perSession;
    priceText = service.price_min.toLocaleString(locale, {
      minimumFractionDigits: 0,
    });
  } else if (hasRange) {
    priceLabel = priceLabels.priceRange;
    priceText = `${service.price_min.toLocaleString(locale)} – ${service.price_max!.toLocaleString(
      locale,
    )}`;
  } else {
    priceLabel = priceLabels.startingFrom;
    priceText = service.price_min.toLocaleString(locale, {
      minimumFractionDigits: 0,
    });
  }

  return (
    <article className="flex flex-col overflow-hidden rounded-xl border border-[rgba(221,192,185,0.35)] bg-white shadow-[0_1px_2px_rgba(30,27,25,0.04)] transition-shadow hover:shadow-[0_6px_16px_rgba(30,27,25,0.06)]">
      {/* Image */}
      <div className="relative aspect-[4/3] w-full bg-[#fbf2ee]">
        {img ? (
          <Image
            src={img.url}
            alt={service.title}
            fill
            className="object-cover"
            sizes="(max-width: 768px) 100vw, 33vw"
          />
        ) : (
          <div className="flex h-full items-center justify-center">
            <Wrench
              className="size-10 text-ink-muted/40"
              strokeWidth={1.25}
            />
          </div>
        )}
        <span
          className={cn(
            'absolute start-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-[11px] font-bold shadow-[0_1px_2px_rgba(0,0,0,0.06)]',
            isActive ? 'text-[#30666f]' : 'text-ink-muted',
          )}
        >
          <span
            className={cn(
              'size-1.5 rounded-full',
              isActive ? 'bg-[#30666f]' : 'bg-ink-muted',
            )}
          />
          {isActive ? activeLabel : pausedLabel}
        </span>
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col gap-2 p-5">
        {categoryName ? (
          <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-primary">
            {categoryName}
          </span>
        ) : null}
        <p className="font-(family-name:--font-display) text-[17px] font-bold leading-tight text-ink">
          {service.title}
        </p>

        <div className="mt-3 flex items-end justify-between gap-3">
          <div className="flex flex-col gap-0.5">
            <span className="text-[11px] text-ink-muted">{priceLabel}</span>
            <span className="font-(family-name:--font-display) text-[18px] font-extrabold tracking-[-0.01em] text-primary">
              {priceText}{' '}
              <span className="text-[12px] text-ink-muted">{currency}</span>
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <Link
              href={`/artist/services/${service.id}/edit`}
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
    if (page !== 1 && page !== 2 && page !== 3 && page !== totalPages)
      out.push(page);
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

function EmptyServices({ title }: { title: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 rounded-xl border border-dashed border-[rgba(221,192,185,0.6)] bg-white px-6 py-16 text-center">
      <span className="flex size-14 items-center justify-center rounded-full bg-[#fbf2ee]">
        <Wrench className="size-6 text-primary" strokeWidth={1.5} />
      </span>
      <p className="font-(family-name:--font-display) text-[18px] font-bold text-ink">
        {title}
      </p>
    </div>
  );
}
