'use client';

import * as React from 'react';
import { Search, Package, User, Wrench, ArrowRight, Loader2 } from 'lucide-react';
import { useTranslations, useLocale } from 'next-intl';
import Image from 'next/image';

import api from '@/lib/axios';
import { useRouter } from '@/i18n/navigation';
import { cn } from '@/lib/utils';
import type { ApiResponse } from '@/types/api';
import type { LocalizedString } from '@/types/models';

/* ── Types ──────────────────────────────────────────────────────────────── */

interface ProductHit {
  id: number;
  title: string;
  price: number;
  image: string | null;
  artist: string | null;
  category: LocalizedString | null;
}

interface ArtistHit {
  id: number;
  name: string;
  username: string;
  avatar: string | null;
  specialties: string[];
  governorate: string | null;
}

interface ServiceHit {
  id: number;
  title: string;
  price_min: number;
  price_max: number | null;
  artist: string | null;
  category: LocalizedString | null;
}

interface SearchResults {
  products: ProductHit[];
  artists: ArtistHit[];
  services: ServiceHit[];
}

/* ── Component ──────────────────────────────────────────────────────────── */

export default function SearchDropdown({ className }: { className?: string }) {
  const t = useTranslations();
  const locale = useLocale();
  const router = useRouter();

  const [query, setQuery] = React.useState('');
  const [results, setResults] = React.useState<SearchResults | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [open, setOpen] = React.useState(false);
  const wrapperRef = React.useRef<HTMLDivElement>(null);
  const debounceRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const fmt = (n: number) =>
    n.toLocaleString(locale === 'ar' ? 'ar-EG' : 'en-US');

  // Debounced API search
  React.useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);

    const q = query.trim();
    if (q.length < 2) {
      setResults(null);
      setOpen(false);
      return;
    }

    setLoading(true);
    debounceRef.current = setTimeout(async () => {
      try {
        const { data } = await api.get<ApiResponse<SearchResults>>(
          `/search?q=${encodeURIComponent(q)}&limit=5`,
        );
        setResults(data.data);
        setOpen(true);
      } catch {
        setResults(null);
      } finally {
        setLoading(false);
      }
    }, 300);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [query]);

  // Close dropdown on outside click
  React.useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const navigate = (href: string) => {
    setOpen(false);
    setQuery('');
    setResults(null);
    router.push(href);
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    navigate(`/products?q=${encodeURIComponent(q)}`);
  };

  const hasResults =
    results &&
    (results.products.length > 0 ||
      results.artists.length > 0 ||
      results.services.length > 0);

  const noResults =
    results &&
    results.products.length === 0 &&
    results.artists.length === 0 &&
    results.services.length === 0;

  const catLabel = (cat: LocalizedString | null) =>
    cat ? (cat[locale as 'ar' | 'en'] ?? cat.en) : null;

  return (
    <div ref={wrapperRef} className={cn('relative', className)}>
      {/* Search input */}
      <form
        onSubmit={onSubmit}
        className="flex h-10 w-full items-center gap-2 rounded-lg bg-input-fill px-3 text-sm text-ink transition focus-within:ring-2 focus-within:ring-primary/30"
      >
        {loading ? (
          <Loader2
            className="size-4 animate-spin text-ink-muted"
            strokeWidth={1.75}
          />
        ) : (
          <Search className="size-4 text-ink-muted" strokeWidth={1.75} />
        )}
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => {
            if (results && query.trim().length >= 2) setOpen(true);
          }}
          placeholder={t('nav.search')}
          className="w-full bg-transparent text-sm outline-none placeholder:text-ink-muted/80"
          aria-label={t('common.search')}
          autoComplete="off"
        />
      </form>

      {/* Dropdown */}
      {open && (hasResults || noResults) ? (
        <div className="absolute top-full mt-2 inset-s-0 z-[100] w-full min-w-[340px] max-h-[min(80vh,540px)] overflow-y-auto rounded-xl border border-[rgba(221,192,185,0.35)] bg-white shadow-[0_8px_30px_rgba(0,0,0,0.1)] custom-scrollbar">
          {noResults ? (
            <div className="px-5 py-6 text-center text-[13px] text-ink-muted">
              {t('common.noResults')}
            </div>
          ) : null}

          {/* Products */}
          {results!.products.length > 0 ? (
            <Section
              icon={<Package className="size-3.5" strokeWidth={1.75} />}
              label={t('nav.marketplace')}
            >
              {results!.products.map((p) => (
                <button
                  key={`p-${p.id}`}
                  type="button"
                  onClick={() => navigate(`/products/${p.id}`)}
                  className="flex w-full items-center gap-3 px-4 py-2.5 text-start transition-colors hover:bg-[#fbf2ee]"
                >
                  <div className="relative size-9 shrink-0 overflow-hidden rounded-md bg-[#f1e6df]">
                    {p.image ? (
                      <Image
                        src={p.image}
                        alt={p.title}
                        fill
                        sizes="36px"
                        className="object-cover"
                      />
                    ) : null}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-semibold text-ink">
                      {p.title}
                    </p>
                    <p className="truncate text-[11px] text-ink-muted">
                      {p.artist}
                      {catLabel(p.category) ? ` · ${catLabel(p.category)}` : ''}
                    </p>
                  </div>
                  <span className="shrink-0 text-[12px] font-bold text-primary">
                    {fmt(p.price)} {t('common.currency')}
                  </span>
                </button>
              ))}
            </Section>
          ) : null}

          {/* Artists */}
          {results!.artists.length > 0 ? (
            <Section
              icon={<User className="size-3.5" strokeWidth={1.75} />}
              label={t('products.artist')}
            >
              {results!.artists.map((a) => (
                <button
                  key={`a-${a.id}`}
                  type="button"
                  onClick={() => navigate(`/artist/${a.username}`)}
                  className="flex w-full items-center gap-3 px-4 py-2.5 text-start transition-colors hover:bg-[#fbf2ee]"
                >
                  <div className="relative size-9 shrink-0 overflow-hidden rounded-full bg-[#e9e1dd]">
                    {a.avatar ? (
                      <Image
                        src={a.avatar}
                        alt={a.name}
                        fill
                        sizes="36px"
                        className="object-cover"
                      />
                    ) : (
                      <span className="flex size-full items-center justify-center text-[11px] font-bold text-primary">
                        {a.name?.[0]?.toUpperCase()}
                      </span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-semibold text-ink">
                      {a.name}
                    </p>
                    <p className="truncate text-[11px] text-ink-muted">
                      @{a.username}
                      {a.governorate ? ` · ${a.governorate}` : ''}
                    </p>
                  </div>
                </button>
              ))}
            </Section>
          ) : null}

          {/* Services */}
          {results!.services.length > 0 ? (
            <Section
              icon={<Wrench className="size-3.5" strokeWidth={1.75} />}
              label={t('nav.services')}
            >
              {results!.services.map((s) => (
                <button
                  key={`s-${s.id}`}
                  type="button"
                  onClick={() => navigate(`/services/${s.id}`)}
                  className="flex w-full items-center gap-3 px-4 py-2.5 text-start transition-colors hover:bg-[#fbf2ee]"
                >
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-md bg-[#e6f2f4] text-accent-teal">
                    <Wrench className="size-4" strokeWidth={1.5} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-semibold text-ink">
                      {s.title}
                    </p>
                    <p className="truncate text-[11px] text-ink-muted">
                      {s.artist}
                      {catLabel(s.category) ? ` · ${catLabel(s.category)}` : ''}
                    </p>
                  </div>
                  <span className="shrink-0 text-[12px] font-bold text-primary">
                    {fmt(s.price_min)}+ {t('common.currency')}
                  </span>
                </button>
              ))}
            </Section>
          ) : null}

          {/* "View all" footer */}
          {hasResults ? (
            <button
              type="button"
              onClick={() =>
                navigate(`/products?q=${encodeURIComponent(query.trim())}`)
              }
              className="flex w-full items-center justify-center gap-2 border-t border-[rgba(221,192,185,0.3)] px-4 py-3 text-[12px] font-bold uppercase tracking-[0.1em] text-primary transition-colors hover:bg-[#fbf2ee]"
            >
              {t('common.viewAll')}
              <ArrowRight className="size-3.5" strokeWidth={2} />
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

/* ── Section helper ────────────────────────────────────────────────────── */

function Section({
  icon,
  label,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="border-b border-[rgba(221,192,185,0.2)] last:border-b-0">
      <div className="flex items-center gap-2 px-4 pt-3 pb-1">
        <span className="text-ink-muted">{icon}</span>
        <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink-muted">
          {label}
        </span>
      </div>
      {children}
    </div>
  );
}
