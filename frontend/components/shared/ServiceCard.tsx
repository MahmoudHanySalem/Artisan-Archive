'use client';

import * as React from 'react';
import Image from 'next/image';
import { Clock, RefreshCw } from 'lucide-react';
import { useTranslations, useLocale } from 'next-intl';

import { Link } from '@/i18n/navigation';
import StarRating from './StarRating';
import FavoriteButton from './FavoriteButton';
import { useFavoriteIds, useToggleFavorite } from '@/hooks/useFavorites';
import { useAuthStore } from '@/stores/authStore';
import { cn } from '@/lib/utils';
import type { ArtistService } from '@/types/models';

interface ServiceCardProps {
  service: ArtistService;
  className?: string;
}

export default function ServiceCard({
  service,
  className,
}: ServiceCardProps) {
  const t = useTranslations();
  const locale = useLocale();
  const token = useAuthStore((s) => s.token);
  const { data: favoriteIds } = useFavoriteIds();
  const toggleFavorite = useToggleFavorite();
  const isFavorite =
    favoriteIds?.service_ids?.includes(service.id) ?? false;

  const primaryImage = service.images?.[0];
  const categoryName = service.category?.name
    ? typeof service.category.name === 'string'
      ? service.category.name
      : service.category.name[locale as 'ar' | 'en'] ??
        service.category.name.en
    : '';

  const nf = locale === 'ar' ? 'ar-EG' : 'en-US';
  const priceLabel = service.price_max
    ? `${service.price_min.toLocaleString(nf)} – ${service.price_max.toLocaleString(nf)} ${t('common.currency')}`
    : t('services.priceFrom', {
        price: service.price_min.toLocaleString(nf),
      });

  return (
    <Link
      href={`/services/${service.id}`}
      className={cn(
        'group flex flex-col overflow-hidden rounded-lg border border-border/60 bg-card shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg',
        className
      )}
    >
      <div className="relative aspect-4/3 overflow-hidden bg-muted">
        {primaryImage ? (
          <Image
            src={primaryImage.url}
            alt={service.title}
            fill
            className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-ink-muted">
            —
          </div>
        )}

        {token ? (
          <div className="absolute top-3 inset-e-3">
            <FavoriteButton
              active={isFavorite}
              disabled={toggleFavorite.isPending}
              onToggle={() =>
                toggleFavorite.mutate({ type: 'service', id: service.id })
              }
              size="sm"
              variant="floating"
            />
          </div>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col gap-2 p-4">
        {categoryName ? (
          <span className="label-caps text-ink-muted">{categoryName}</span>
        ) : null}

        <h3 className="line-clamp-2 font-(family-name:--font-display) text-[15px] font-bold leading-tight text-ink">
          {service.title}
        </h3>

        {service.artist ? (
          <p className="truncate text-xs text-ink-muted">
            {service.artist.name}
          </p>
        ) : null}

        {typeof service.average_rating === 'number' && service.total_reviews ? (
          <div className="flex items-center gap-1.5 text-xs text-ink-muted">
            <StarRating value={service.average_rating} size={12} />
            <span>({service.total_reviews})</span>
          </div>
        ) : null}

        <div className="flex items-center gap-3 text-xs text-ink-muted">
          <span className="inline-flex items-center gap-1">
            <Clock className="size-3" strokeWidth={1.75} />
            {t('services.deliveryDays', { days: service.delivery_days })}
          </span>
          <span className="inline-flex items-center gap-1">
            <RefreshCw className="size-3" strokeWidth={1.75} />
            {t('services.revisions', { count: service.revision_limit })}
          </span>
        </div>

        <div className="mt-auto flex items-end justify-between pt-2">
          <p className="font-(family-name:--font-display) text-base font-bold text-primary">
            {priceLabel}
          </p>
          {service.total_orders > 0 ? (
            <span className="label-caps text-ink-muted">
              {service.total_orders}+ orders
            </span>
          ) : null}
        </div>
      </div>
    </Link>
  );
}
