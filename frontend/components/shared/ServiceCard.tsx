'use client';

import Image from 'next/image';
import { Clock, RefreshCw } from 'lucide-react';
import { useTranslations, useLocale } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { Badge } from '@/components/ui/badge';
import type { ArtistService } from '@/types/models';

interface ServiceCardProps {
  service: ArtistService;
}

export default function ServiceCard({ service }: ServiceCardProps) {
  const t = useTranslations();
  const locale = useLocale();

  const primaryImage = service.images?.[0];
  const categoryName = service.category?.name
    ? (typeof service.category.name === 'string'
        ? service.category.name
        : (service.category.name[locale as 'ar' | 'en'] ?? service.category.name.en))
    : '';

  const priceLabel = service.price_max
    ? `${service.price_min.toLocaleString(locale === 'ar' ? 'ar-EG' : 'en-US')} – ${service.price_max.toLocaleString(locale === 'ar' ? 'ar-EG' : 'en-US')} ${t('common.currency')}`
    : `${t('services.priceFrom', { price: service.price_min.toLocaleString(locale === 'ar' ? 'ar-EG' : 'en-US') })}`;

  return (
    <Link href={`/services/${service.id}`} className="group block">
      <div className="overflow-hidden rounded-xl border bg-card shadow-sm transition-shadow hover:shadow-md">
        <div className="relative aspect-video overflow-hidden bg-muted">
          {primaryImage ? (
            <Image
              src={primaryImage.url}
              alt={service.title}
              fill
              className="object-cover transition-transform duration-300 group-hover:scale-105"
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-muted-foreground text-sm">
              No image
            </div>
          )}
        </div>

        <div className="p-3 space-y-2">
          {categoryName && (
            <p className="text-xs text-muted-foreground">{categoryName}</p>
          )}
          <h3 className="font-medium text-sm leading-tight line-clamp-2">{service.title}</h3>

          {service.artist && (
            <p className="text-xs text-muted-foreground truncate">{service.artist.name}</p>
          )}

          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <Clock size={11} />
              {t('services.deliveryDays', { days: service.delivery_days })}
            </span>
            <span className="flex items-center gap-1">
              <RefreshCw size={11} />
              {t('services.revisions', { count: service.revision_limit })}
            </span>
          </div>

          <div className="flex items-center justify-between pt-1">
            <p className="font-semibold text-sm">{priceLabel}</p>
            {service.total_orders > 0 && (
              <Badge variant="secondary" className="text-xs">
                {service.total_orders}+ orders
              </Badge>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}
