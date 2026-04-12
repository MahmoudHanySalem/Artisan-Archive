'use client';

import { use, useState } from 'react';
import Image from 'next/image';
import { useQuery } from '@tanstack/react-query';
import { useTranslations, useLocale } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { Clock, RefreshCw, MessageCircle, Palette, X } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import api from '@/lib/axios';
import type { ApiResponse } from '@/types/api';
import type { ArtistService } from '@/types/models';

export default function ServiceDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const t = useTranslations();
  const locale = useLocale();
  const [selectedImage, setSelectedImage] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const { data: service, isLoading } = useQuery({
    queryKey: ['service', id],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<ArtistService>>(`/services/${id}`);
      return data.data;
    },
  });

  if (isLoading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-8">
        <div className="grid md:grid-cols-2 gap-8">
          <div className="aspect-video rounded-xl bg-muted animate-pulse" />
          <div className="space-y-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-6 rounded bg-muted animate-pulse" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!service) {
    return (
      <div className="text-center py-20 text-muted-foreground">
        {t('errors.notFound')}
      </div>
    );
  }

  const images = service.images ?? [];
  const currentImage = images[selectedImage];
  const categoryName = service.category?.name
    ? (typeof service.category.name === 'string'
        ? service.category.name
        : (service.category.name[locale as 'ar' | 'en'] ?? service.category.name.en))
    : '';

  const priceLabel = service.price_max
    ? t('services.priceRange', {
        min: service.price_min.toLocaleString(locale === 'ar' ? 'ar-EG' : 'en-US'),
        max: service.price_max.toLocaleString(locale === 'ar' ? 'ar-EG' : 'en-US'),
      })
    : t('services.priceFrom', { price: service.price_min.toLocaleString(locale === 'ar' ? 'ar-EG' : 'en-US') });

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <div className="grid md:grid-cols-2 gap-8">
        {/* Image gallery */}
        <div className="space-y-3">
          <div
            className="relative aspect-video rounded-xl overflow-hidden bg-muted cursor-zoom-in"
            onClick={() => images.length > 0 && setLightboxOpen(true)}
          >
            {currentImage ? (
              <Image
                src={currentImage.url}
                alt={service.title}
                fill
                className="object-cover"
                sizes="(max-width: 768px) 100vw, 50vw"
                priority
              />
            ) : (
              <div className="flex h-full items-center justify-center text-muted-foreground text-sm">
                No image
              </div>
            )}
          </div>
          {images.length > 1 && (
            <div className="flex gap-2 overflow-x-auto">
              {images.map((img, i) => (
                <button
                  key={i}
                  onClick={() => setSelectedImage(i)}
                  className={cn(
                    'relative h-16 w-16 flex-shrink-0 overflow-hidden rounded-lg border-2 transition-colors',
                    i === selectedImage ? 'border-primary' : 'border-transparent'
                  )}
                >
                  <Image src={img.url} alt="" fill className="object-cover" sizes="64px" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Details */}
        <div className="space-y-4">
          {categoryName && <Badge variant="outline">{categoryName}</Badge>}
          <h1 className="text-2xl font-bold">{service.title}</h1>

          {/* Artist */}
          {service.artist && (
            <Link
              href={`/artist/${service.artist.username}`}
              className="flex items-center gap-2 text-sm text-primary hover:underline"
            >
              {service.artist.name}
            </Link>
          )}

          <p className="text-3xl font-bold text-primary">{priceLabel}</p>

          <div className="flex items-center gap-4 text-sm text-muted-foreground">
            <span className="flex items-center gap-1">
              <Clock size={14} />
              {t('services.deliveryDays', { days: service.delivery_days })}
            </span>
            <span className="flex items-center gap-1">
              <RefreshCw size={14} />
              {t('services.revisions', { count: service.revision_limit })}
            </span>
          </div>

          {service.description && (
            <p className="text-muted-foreground leading-relaxed">{service.description}</p>
          )}

          {service.tags && service.tags.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {service.tags.map((tag) => (
                <Badge key={tag} variant="secondary">{tag}</Badge>
              ))}
            </div>
          )}

          <div className="flex flex-col gap-3 pt-2">
            <Link
              href={`/commissions/new?artist=${service.artist_id}&service=${service.id}`}
              className={cn(buttonVariants({ size: 'lg' }), 'w-full')}
            >
              <Palette size={16} className="me-2" />
              {t('services.requestService')}
            </Link>
            {service.artist && (
              <Link
                href={`/chat?artist=${service.artist_id}`}
                className={cn(buttonVariants({ variant: 'outline', size: 'lg' }), 'w-full')}
              >
                <MessageCircle size={16} className="me-2" />
                {t('chat.title')}
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Lightbox */}
      {lightboxOpen && currentImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80"
          onClick={() => setLightboxOpen(false)}
        >
          <button
            className="absolute top-4 end-4 text-white"
            onClick={() => setLightboxOpen(false)}
          >
            <X size={28} />
          </button>
          <div className="relative h-[80vh] w-[90vw] max-w-3xl" onClick={(e) => e.stopPropagation()}>
            <Image src={currentImage.url} alt={service.title} fill className="object-contain" sizes="90vw" />
          </div>
        </div>
      )}
    </div>
  );
}
