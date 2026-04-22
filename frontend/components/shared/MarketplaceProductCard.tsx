'use client';

import * as React from 'react';
import Image from 'next/image';
import { useTranslations, useLocale } from 'next-intl';
import { Star } from 'lucide-react';

import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/utils';
import type { Product } from '@/types/models';

interface MarketplaceProductCardProps {
  product: Product;
  showHeritageLabel?: boolean;
  className?: string;
}

export default function MarketplaceProductCard({
  product,
  showHeritageLabel = false,
  className,
}: MarketplaceProductCardProps) {
  const t = useTranslations();
  const locale = useLocale();

  const primaryImage =
    product.images?.find((i) => i.is_primary) ?? product.images?.[0];

  const makerName =
    product.artist?.artist_profile?.display_name ?? product.artist?.name ?? '';

  const priceFormatted = product.price.toLocaleString(
    locale === 'ar' ? 'ar-EG' : 'en-US'
  );

  const ratingFormatted = product.average_rating.toLocaleString(
    locale === 'ar' ? 'ar-EG' : 'en-US',
    { minimumFractionDigits: 1, maximumFractionDigits: 1 }
  );

  return (
    <Link
      href={`/products/${product.id}`}
      className={cn(
        'group flex flex-col gap-3',
        className
      )}
    >
      <div className="relative aspect-4/5 overflow-hidden rounded-lg bg-[#f1e6df]">
        {primaryImage ? (
          <Image
            src={primaryImage.url}
            alt={product.title}
            fill
            className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-ink-muted">
            —
          </div>
        )}

        {showHeritageLabel ? (
          <span className="absolute top-3 inset-s-3 rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-ink shadow-button">
            {t('products.heritageLabel')}
          </span>
        ) : null}

        {product.average_rating > 0 ? (
          <span className="absolute top-3 inset-e-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-ink shadow-button">
            <Star className="size-3 fill-primary text-primary" strokeWidth={0} />
            {ratingFormatted}
          </span>
        ) : null}
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="line-clamp-1 font-(family-name:--font-display) text-base font-bold text-ink">
            {product.title}
          </h3>
          <p className="shrink-0 font-(family-name:--font-display) text-base font-bold text-primary">
            {priceFormatted}
            <span className="ms-1 text-[11px] font-semibold text-ink-muted">
              {t('common.currency')}
            </span>
          </p>
        </div>
        {makerName ? (
          <p className="text-xs text-ink-muted">
            {t('products.by', { name: makerName })}
          </p>
        ) : null}
      </div>
    </Link>
  );
}
