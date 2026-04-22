'use client';

import * as React from 'react';
import Image from 'next/image';
import { useTranslations, useLocale } from 'next-intl';
import { BadgeCheck, Clock3, MessageSquare, RefreshCw, Star } from 'lucide-react';

import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/utils';
import type { ArtistService } from '@/types/models';

interface MarketplaceServiceCardProps {
  service: ArtistService;
  badge?: 'verified' | 'popular' | null;
  className?: string;
}

export default function MarketplaceServiceCard({
  service,
  badge = null,
  className,
}: MarketplaceServiceCardProps) {
  const t = useTranslations();
  const locale = useLocale();
  const nf = locale === 'ar' ? 'ar-EG' : 'en-US';

  const primaryImage = service.images?.[0];
  const priceFmt = service.price_min.toLocaleString(nf);

  const artist = service.artist;
  const artistName = artist?.name ?? '';
  const artistCity = artist?.governorate ?? '';
  const artistRating = artist?.average_rating ?? 0;
  const artistReviews = artist?.total_reviews ?? 0;
  const artistRatingFmt = artistRating
    ? artistRating.toLocaleString(nf, {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
      })
    : null;
  const artistReviewsFmt = artistReviews.toLocaleString(nf);

  const isCommission = service.revision_limit > 0;
  const priceLabel = isCommission
    ? t('services.commission')
    : t('services.startingFrom');

  const reviewCount = service.total_reviews ?? 0;

  return (
    <Link
      href={`/services/${service.id}`}
      className={cn(
        'group flex flex-col overflow-hidden rounded-lg bg-card shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:shadow-card-hover',
        className
      )}
    >
      <div className="relative aspect-4/3 overflow-hidden bg-[#f1e6df]">
        {primaryImage ? (
          <Image
            src={primaryImage.url}
            alt={service.title}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-ink-muted">
            —
          </div>
        )}

        {badge === 'verified' ? (
          <span className="absolute top-3 inset-s-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-ink shadow-button">
            <BadgeCheck
              className="size-3 fill-primary text-white"
              strokeWidth={2}
            />
            {t('services.verifiedMaster')}
          </span>
        ) : null}
        {badge === 'popular' ? (
          <span className="absolute top-3 inset-s-3 rounded-full bg-primary px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-white shadow-button">
            {t('services.popularChoice')}
          </span>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex items-start justify-between gap-3">
          <h3 className="line-clamp-2 flex-1 font-(family-name:--font-display) text-base font-bold leading-tight text-ink">
            {service.title}
          </h3>
          <div className="flex flex-col items-end">
            <span className="text-[10px] font-bold uppercase tracking-[0.1em] text-ink-muted">
              {priceLabel}
            </span>
            <p className="font-(family-name:--font-display) text-base font-bold text-primary">
              {priceFmt}
            </p>
            <span className="text-[10px] font-semibold text-ink-muted">
              {t('common.currency')}
            </span>
          </div>
        </div>

        {artist ? (
          <div className="flex items-center gap-2">
            <div className="relative size-7 shrink-0 overflow-hidden rounded-full bg-[#fbf2ee]">
              {artist.avatar ? (
                <Image
                  src={artist.avatar}
                  alt={artistName}
                  fill
                  sizes="28px"
                  className="object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-[10px] font-bold text-primary">
                  {artistName.charAt(0)}
                </div>
              )}
            </div>
            <span className="truncate text-xs font-semibold text-ink">
              {artistName}
            </span>
            {artistRatingFmt ? (
              <span className="inline-flex items-center gap-0.5 text-xs text-ink-muted">
                <Star
                  className="size-3 fill-[#e8a83b] text-[#e8a83b]"
                  strokeWidth={0}
                />
                <span className="font-semibold text-ink">
                  {artistRatingFmt}
                </span>
                <span>({artistReviewsFmt})</span>
              </span>
            ) : null}
            {artistCity ? (
              <span className="truncate text-xs text-ink-muted">
                · {artistCity}
              </span>
            ) : null}
          </div>
        ) : null}

        <div className="mt-auto flex items-center gap-4 border-t border-[rgba(221,192,185,0.3)] pt-3 text-[11px] text-ink-muted">
          <span className="inline-flex items-center gap-1.5">
            <Clock3 className="size-3.5" strokeWidth={1.75} />
            {t('services.deliveryDays', { days: service.delivery_days })}
          </span>
          {isCommission ? (
            <span className="inline-flex items-center gap-1.5">
              <RefreshCw className="size-3.5" strokeWidth={1.75} />
              {t('services.revisionsShort', { count: service.revision_limit })}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5">
              <MessageSquare className="size-3.5" strokeWidth={1.75} />
              {t('services.reviewsShort', { count: reviewCount })}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
