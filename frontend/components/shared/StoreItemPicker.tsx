'use client';

import * as React from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Package, Search, Wrench, X } from 'lucide-react';

import { cn } from '@/lib/utils';
import { useMyProducts, useMyServices } from '@/hooks/usePosts';

export interface LinkedItem {
  id: number;
  title: string;
  thumb: string | null;
  price: number;
  type: 'product' | 'service';
}

interface Props {
  value: LinkedItem | null;
  onChange: (item: LinkedItem | null) => void;
  placeholder?: string;
  className?: string;
}

export function StoreItemPicker({ value, onChange, placeholder, className }: Props) {
  const t = useTranslations('posts.picker');
  const locale = useLocale();
  const nf = locale === 'ar' ? 'ar-EG' : 'en-US';

  const [query, setQuery] = React.useState('');
  const [open, setOpen] = React.useState(false);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);

  const { data: products = [], isLoading: loadingProducts } = useMyProducts();
  const { data: services = [], isLoading: loadingServices } = useMyServices();

  const q = query.toLowerCase().trim();
  const filteredProducts = products.filter(
    (p) => p.status === 'active' && p.title.toLowerCase().includes(q),
  );
  const filteredServices = services.filter(
    (s) => s.status === 'active' && s.title.toLowerCase().includes(q),
  );
  const hasResults = filteredProducts.length > 0 || filteredServices.length > 0;
  const isLoading = loadingProducts || loadingServices;

  React.useEffect(() => {
    function onMouseDown(e: MouseEvent) {
      if (!containerRef.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', onMouseDown);
    return () => document.removeEventListener('mousedown', onMouseDown);
  }, []);

  if (value) {
    return (
      <div
        className={cn(
          'flex items-center gap-3 rounded-xl border border-[rgba(221,192,185,0.4)] bg-white p-3 shadow-[0_1px_2px_rgba(30,27,25,0.04)]',
          className,
        )}
      >
        {value.thumb ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={value.thumb}
            alt=""
            className="size-12 shrink-0 rounded-md object-cover"
          />
        ) : (
          <div className="flex size-12 shrink-0 items-center justify-center rounded-md bg-[#fbf2ee]">
            {value.type === 'product' ? (
              <Package className="size-5 text-ink-muted" strokeWidth={1.5} />
            ) : (
              <Wrench className="size-5 text-ink-muted" strokeWidth={1.5} />
            )}
          </div>
        )}
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="truncate text-[13px] font-bold text-ink">
            {value.title}
          </span>
          <span className="text-[12px] font-semibold text-primary">
            {value.price.toLocaleString(nf)}{' '}
            {value.type === 'service' ? '+' : ''} EGP
          </span>
        </div>
        <button
          type="button"
          onClick={() => onChange(null)}
          className="flex size-7 shrink-0 items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-[#fbf2ee] hover:text-ink"
          aria-label="Remove"
        >
          <X className="size-4" strokeWidth={2} />
        </button>
      </div>
    );
  }

  return (
    <div ref={containerRef} className={cn('relative', className)}>
      <div className="relative">
        <Search
          className="pointer-events-none absolute start-4 top-1/2 size-4 -translate-y-1/2 text-ink-muted"
          strokeWidth={1.75}
          aria-hidden
        />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => setOpen(true)}
          placeholder={placeholder ?? t('placeholder')}
          className="h-12 w-full rounded-md border border-transparent bg-[#fbf2ee]/70 ps-11 pe-4 text-[14px] text-ink outline-none transition-colors placeholder:text-ink-muted/80 focus-visible:border-primary/40 focus-visible:ring-3 focus-visible:ring-ring/40"
        />
      </div>

      {open ? (
        <div className="absolute z-20 mt-1.5 w-full overflow-hidden rounded-xl border border-[rgba(221,192,185,0.4)] bg-white shadow-[0_4px_16px_rgba(30,27,25,0.08)]">
          {isLoading ? (
            <p className="py-6 text-center text-[13px] text-ink-muted">
              {t('loading')}
            </p>
          ) : !hasResults ? (
            <p className="py-6 text-center text-[13px] text-ink-muted">
              {t('noItems')}
            </p>
          ) : (
            <ul className="max-h-64 overflow-y-auto py-1">
              {filteredProducts.length > 0 ? (
                <>
                  <li className="px-4 py-2 text-[10.5px] font-bold uppercase tracking-[0.14em] text-ink-muted">
                    {t('products')}
                  </li>
                  {filteredProducts.map((p) => {
                    const thumb =
                      p.images?.find((i) => i.is_primary)?.url ??
                      p.images?.[0]?.url ??
                      null;
                    return (
                      <li key={`p-${p.id}`}>
                        <button
                          type="button"
                          onClick={() => {
                            onChange({
                              id: p.id,
                              title: p.title,
                              thumb,
                              price: Number(p.price),
                              type: 'product',
                            });
                            setQuery('');
                            setOpen(false);
                          }}
                          className="flex w-full items-center gap-3 px-4 py-2.5 text-start transition-colors hover:bg-[#fbf2ee]"
                        >
                          {thumb ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={thumb}
                              alt=""
                              className="size-9 shrink-0 rounded-md object-cover"
                            />
                          ) : (
                            <div className="flex size-9 shrink-0 items-center justify-center rounded-md bg-[#fbf2ee]">
                              <Package
                                className="size-4 text-ink-muted"
                                strokeWidth={1.5}
                              />
                            </div>
                          )}
                          <span className="min-w-0 flex-1 truncate text-[13px] font-semibold text-ink">
                            {p.title}
                          </span>
                          <span className="shrink-0 text-[12px] font-bold text-primary">
                            {Number(p.price).toLocaleString(nf)}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </>
              ) : null}

              {filteredServices.length > 0 ? (
                <>
                  <li className="px-4 py-2 text-[10.5px] font-bold uppercase tracking-[0.14em] text-ink-muted">
                    {t('services')}
                  </li>
                  {filteredServices.map((s) => {
                    const thumb = s.images?.[0]?.url ?? null;
                    return (
                      <li key={`s-${s.id}`}>
                        <button
                          type="button"
                          onClick={() => {
                            onChange({
                              id: s.id,
                              title: s.title,
                              thumb,
                              price: Number(s.price_min),
                              type: 'service',
                            });
                            setQuery('');
                            setOpen(false);
                          }}
                          className="flex w-full items-center gap-3 px-4 py-2.5 text-start transition-colors hover:bg-[#fbf2ee]"
                        >
                          {thumb ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={thumb}
                              alt=""
                              className="size-9 shrink-0 rounded-md object-cover"
                            />
                          ) : (
                            <div className="flex size-9 shrink-0 items-center justify-center rounded-md bg-[#fbf2ee]">
                              <Wrench
                                className="size-4 text-ink-muted"
                                strokeWidth={1.5}
                              />
                            </div>
                          )}
                          <span className="min-w-0 flex-1 truncate text-[13px] font-semibold text-ink">
                            {s.title}
                          </span>
                          <span className="shrink-0 text-[12px] font-bold text-primary">
                            {Number(s.price_min).toLocaleString(nf)}+
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </>
              ) : null}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}
