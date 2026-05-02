'use client';

import { use, useEffect, useState } from 'react';
import Image from 'next/image';
import { useQuery } from '@tanstack/react-query';
import { useTranslations, useLocale } from 'next-intl';
import {
  Clock,
  Heart,
  MessageCircle,
  Palette,
  RefreshCw,
  Share2,
  X,
  ZoomIn,
} from 'lucide-react';
import { toast } from 'sonner';

import { Link } from '@/i18n/navigation';
import api from '@/lib/axios';
import { useAuthStore } from '@/stores/authStore';
import { useFavoriteIds, useToggleFavorite } from '@/hooks/useFavorites';
import { buttonVariants } from '@/components/ui/button';
import Container from '@/components/shared/Container';
import { cn } from '@/lib/utils';
import type { ApiResponse } from '@/types/api';
import type { ArtistService } from '@/types/models';

export default function ServiceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const t = useTranslations();
  const locale = useLocale();
  const { token } = useAuthStore();
  const { data: favoriteIds } = useFavoriteIds();
  const toggleFavorite = useToggleFavorite();

  const [selectedImage, setSelectedImage] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const { data: service, isLoading } = useQuery({
    queryKey: ['service', id],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<ArtistService>>(
        `/services/${id}`
      );
      return data.data;
    },
  });

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxOpen(false);
    };
    if (lightboxOpen) document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [lightboxOpen]);

  const isFavorite = favoriteIds?.service_ids?.includes(service?.id ?? 0) ?? false;

  const handleSave = () => {
    if (!token || !service) {
      toast.error(t('errors.unauthorized'));
      return;
    }
    toggleFavorite.mutate({ type: 'service', id: service.id });
  };

  const handleShare = async () => {
    if (!service || typeof window === 'undefined') return;
    const url = window.location.href;
    const shareData = {
      title: service.title,
      text: service.description ?? service.title,
      url,
    };
    if (navigator.share) {
      try {
        await navigator.share(shareData);
        return;
      } catch {
        /* fall through to clipboard */
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      toast.success(t('products.linkCopied'));
    } catch {
      toast.error(t('errors.serverError'));
    }
  };

  if (isLoading || !service) {
    return (
      <Container>
        <div className="grid grid-cols-1 gap-10 py-10 md:grid-cols-2">
          <div className="aspect-4/3 animate-pulse rounded-lg bg-muted/60" />
          <div className="flex flex-col gap-4">
            <div className="h-6 w-1/3 animate-pulse rounded bg-muted/60" />
            <div className="h-10 w-3/4 animate-pulse rounded bg-muted/60" />
            <div className="h-20 animate-pulse rounded bg-muted/60" />
          </div>
        </div>
      </Container>
    );
  }

  const images = service.images ?? [];
  const currentImage = images[selectedImage] ?? images[0];
  const categoryName = service.category?.name
    ? typeof service.category.name === 'string'
      ? service.category.name
      : service.category.name[locale as 'ar' | 'en'] ??
        service.category.name.en
    : '';

  const fmt = (n: number) =>
    n.toLocaleString(locale === 'ar' ? 'ar-EG' : 'en-US');

  const priceLabel = service.price_max
    ? t('services.priceRange', {
        min: fmt(service.price_min),
        max: fmt(service.price_max),
      })
    : t('services.priceFrom', { price: fmt(service.price_min) });

  return (
    <Container>
      <div className="flex flex-col gap-16 py-10">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2">
          {/* Gallery */}
          <div className="flex flex-col gap-3">
            <div
              className="group relative aspect-4/3 cursor-zoom-in overflow-hidden rounded-lg border border-border/60 bg-card shadow-card"
              onClick={() => currentImage && setLightboxOpen(true)}
            >
              {currentImage ? (
                <>
                  <Image
                    src={currentImage.url}
                    alt={service.title}
                    fill
                    className="object-cover"
                    sizes="(max-width: 768px) 100vw, 50vw"
                    priority
                  />
                  <div className="absolute inset-0 flex items-center justify-center bg-black/0 transition-colors group-hover:bg-black/10">
                    <ZoomIn
                      size={32}
                      className="text-white opacity-0 drop-shadow transition-opacity group-hover:opacity-100"
                      strokeWidth={1.5}
                    />
                  </div>
                </>
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-ink-muted">
                  —
                </div>
              )}
            </div>
            {images.length > 1 ? (
              <div className="flex gap-2 overflow-x-auto">
                {images.map((img, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setSelectedImage(i)}
                    className={cn(
                      'relative size-20 shrink-0 overflow-hidden rounded-md border transition-colors',
                      i === selectedImage
                        ? 'border-primary'
                        : 'border-border/60 hover:border-border'
                    )}
                  >
                    <Image
                      src={img.url}
                      alt=""
                      fill
                      className="object-cover"
                      sizes="80px"
                    />
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          {/* Lightbox */}
          {lightboxOpen && currentImage ? (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm"
              onClick={() => setLightboxOpen(false)}
            >
              <button
                type="button"
                className="absolute top-4 inset-e-4 text-white transition-colors hover:text-gray-300"
                onClick={() => setLightboxOpen(false)}
                aria-label="Close"
              >
                <X size={32} strokeWidth={1.5} />
              </button>
              <div
                className="relative max-h-[90vh] max-w-[90vw]"
                onClick={(e) => e.stopPropagation()}
              >
                <img
                  src={currentImage.url}
                  alt={service.title}
                  className="max-h-[90vh] max-w-[90vw] rounded-lg object-contain"
                />
              </div>
            </div>
          ) : null}

          {/* Info */}
          <div className="flex flex-col gap-5">
            {categoryName ? (
              <Link
                href={`/services?category=${service.category?.slug}`}
                className="label-caps text-ink-muted transition-colors hover:text-primary"
              >
                {categoryName}
              </Link>
            ) : null}

            <h1 className="heading-display text-3xl text-ink sm:text-4xl">
              {service.title}
            </h1>

            {service.artist ? (
              <div className="flex items-center gap-2 text-sm">
                <span className="text-ink-muted">
                  {t('products.artist')}:
                </span>
                <Link
                  href={`/artist/${service.artist.username}`}
                  className="font-semibold text-accent-teal transition-colors hover:text-primary"
                >
                  {service.artist.name}
                </Link>
              </div>
            ) : null}

            <div className="flex items-baseline gap-2">
              <p className="font-(family-name:--font-display) text-3xl font-bold text-primary">
                {priceLabel}
              </p>
              <span className="text-sm font-semibold text-ink-muted">
                {t('common.currency')}
              </span>
            </div>

            <div className="flex flex-wrap gap-3 text-sm">
              <span className="inline-flex items-center gap-2 rounded-md border border-border/60 bg-[#fbf2ee] px-3 py-2 text-ink-muted">
                <Clock size={14} strokeWidth={1.75} />
                {t('services.deliveryDays', { days: service.delivery_days })}
              </span>
              <span className="inline-flex items-center gap-2 rounded-md border border-border/60 bg-[#fbf2ee] px-3 py-2 text-ink-muted">
                <RefreshCw size={14} strokeWidth={1.75} />
                {t('services.revisions', { count: service.revision_limit })}
              </span>
            </div>

            {service.description ? (
              <p className="leading-relaxed text-ink-muted">
                {service.description}
              </p>
            ) : null}

            {service.tags && service.tags.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {service.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full border border-border/60 bg-background px-3 py-1 text-xs font-semibold text-ink-muted"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            ) : null}

            <div className="flex flex-col gap-3 pt-2 sm:flex-row">
              <Link
                href={`/commissions/new?artist=${service.artist_id}&service=${service.id}`}
                className={cn(
                  buttonVariants({ variant: 'default', size: 'lg' }),
                  'flex-1 justify-center'
                )}
              >
                <Palette className="size-4" strokeWidth={1.75} />
                {t('services.requestService')}
              </Link>
              {service.artist ? (
                <Link
                  href={`/chat?with=${service.artist.username}`}
                  className={cn(
                    buttonVariants({ variant: 'outline', size: 'lg' }),
                    'flex-1 justify-center'
                  )}
                >
                  <MessageCircle className="size-4" strokeWidth={1.75} />
                  {t('chat.title')}
                </Link>
              ) : null}
            </div>

            {/* Ghost actions */}
            <div className="flex items-center justify-center gap-8 pt-3 text-sm">
              <button
                type="button"
                onClick={handleSave}
                disabled={toggleFavorite.isPending}
                className="inline-flex items-center gap-2 text-ink-muted transition-colors hover:text-primary disabled:opacity-60"
              >
                <Heart
                  className={cn(
                    'size-4 transition-colors',
                    isFavorite && 'fill-primary text-primary'
                  )}
                  strokeWidth={1.75}
                />
                {isFavorite
                  ? t('products.saved')
                  : t('products.saveToCollection')}
              </button>
              <button
                type="button"
                onClick={handleShare}
                className="inline-flex items-center gap-2 text-ink-muted transition-colors hover:text-primary"
              >
                <Share2 className="size-4" strokeWidth={1.75} />
                {t('products.shareCraft')}
              </button>
            </div>
          </div>
        </div>
      </div>
    </Container>
  );
}
