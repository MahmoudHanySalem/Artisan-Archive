'use client';

import { use, useState, useEffect } from 'react';
import Image from 'next/image';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations, useLocale } from 'next-intl';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import {
  ShoppingCart,
  Heart,
  Share2,
  Truck,
  Clock3,
  X,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
} from 'lucide-react';

import { Link } from '@/i18n/navigation';
import api from '@/lib/axios';
import { useCart } from '@/hooks/useCart';
import { useAuthStore } from '@/stores/authStore';
import { useFavoriteIds, useToggleFavorite } from '@/hooks/useFavorites';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import StarRating from '@/components/shared/StarRating';
import Container from '@/components/shared/Container';
import { cn } from '@/lib/utils';
import type { ApiResponse, ApiError } from '@/types/api';
import type { Product, ProductReview } from '@/types/models';

const REVIEWS_INITIAL = 4;

export default function ProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const t = useTranslations();
  const locale = useLocale();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { addItem, isAdding } = useCart();
  const { user, token } = useAuthStore();
  const { data: favoriteIds } = useFavoriteIds();
  const toggleFavorite = useToggleFavorite();

  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [showAllReviews, setShowAllReviews] = useState(false);
  const [reviewFormOpen, setReviewFormOpen] = useState(false);

  const { data: product, isLoading } = useQuery({
    queryKey: ['product', id],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<Product>>(`/products/${id}`);
      return data.data;
    },
  });

  const { data: reviews } = useQuery({
    queryKey: ['product-reviews', id],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<ProductReview[]>>(
        `/products/${id}/reviews`
      );
      return data.data;
    },
  });

  const reviewMutation = useMutation({
    mutationFn: (payload: { rating: number; comment: string }) =>
      api.post(`/products/${id}/reviews`, payload),
    onSuccess: () => {
      toast.success(t('products.reviewSuccess'));
      setReviewComment('');
      setReviewRating(5);
      setReviewFormOpen(false);
      queryClient.invalidateQueries({ queryKey: ['product-reviews', id] });
    },
    onError: (err: ApiError) =>
      toast.error(err.response?.data?.message ?? t('errors.serverError')),
  });

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (!lightboxOpen) return;
      if (e.key === 'Escape') setLightboxOpen(false);
      if (e.key === 'ArrowRight')
        setLightboxIndex((i) => (i + 1) % (product?.images?.length ?? 1));
      if (e.key === 'ArrowLeft')
        setLightboxIndex(
          (i) =>
            (i - 1 + (product?.images?.length ?? 1)) %
            (product?.images?.length ?? 1)
        );
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [lightboxOpen, product?.images?.length]);

  if (isLoading || !product) {
    return (
      <Container>
        <div className="grid grid-cols-1 gap-10 py-12 lg:grid-cols-2">
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2 aspect-square animate-pulse rounded-lg bg-[#f1e6df]" />
            <div className="flex flex-col gap-3">
              <div className="aspect-square animate-pulse rounded-lg bg-[#f1e6df]" />
              <div className="aspect-square animate-pulse rounded-lg bg-[#f1e6df]" />
              <div className="aspect-square animate-pulse rounded-lg bg-[#f1e6df]" />
            </div>
          </div>
          <div className="space-y-4">
            <div className="h-6 w-1/3 animate-pulse rounded bg-[#f1e6df]" />
            <div className="h-10 w-3/4 animate-pulse rounded bg-[#f1e6df]" />
            <div className="h-6 w-1/4 animate-pulse rounded bg-[#f1e6df]" />
            <div className="h-24 animate-pulse rounded bg-[#f1e6df]" />
          </div>
        </div>
      </Container>
    );
  }

  const images = product.images ?? [];
  const heroImage = images[0];
  const sideImages = images.slice(1, 4);
  const extraCount = Math.max(0, images.length - 4);
  const lightboxImage = images[lightboxIndex] ?? heroImage;

  const categoryName = product.category?.name
    ? typeof product.category.name === 'string'
      ? product.category.name
      : product.category.name[locale as 'ar' | 'en'] ??
        product.category.name.en
    : '';

  const priceFmt = product.price.toLocaleString(
    locale === 'ar' ? 'ar-EG' : 'en-US'
  );

  const ratingFmt = product.average_rating.toLocaleString(
    locale === 'ar' ? 'ar-EG' : 'en-US',
    { minimumFractionDigits: 1, maximumFractionDigits: 1 }
  );

  const isFavorite = favoriteIds?.product_ids?.includes(product.id) ?? false;
  const isLowStock = product.stock > 0 && product.stock <= 5;

  const artist = product.artist;
  const artistDisplayName =
    artist?.artist_profile?.display_name ?? artist?.name ?? '';
  const artistRole = artist?.artist_profile?.craft_description
    ? `${artist.artist_profile.craft_description}${artist.artist_profile.city ? ` · ${artist.artist_profile.city}` : ''}`
    : artist?.artist_profile?.city
      ? artist.artist_profile.city
      : t('products.artistRoleDefault');
  const artistQuote = artist?.bio ?? artist?.artist_profile?.bio;

  const openLightbox = (i: number) => {
    setLightboxIndex(i);
    setLightboxOpen(true);
  };

  const handleAddToCart = async () => {
    if (!token) {
      toast.error(t('errors.unauthorized'));
      return;
    }
    try {
      await addItem({ product_id: product.id, quantity: 1 });
      toast.success(t('products.addToCart'));
    } catch (err) {
      toast.error(
        (err as ApiError).response?.data?.message ?? t('errors.serverError')
      );
    }
  };

  const handleBuyNow = async () => {
    if (!token) {
      toast.error(t('errors.unauthorized'));
      return;
    }
    try {
      await addItem({ product_id: product.id, quantity: 1 });
      router.push(`/${locale}/checkout`);
    } catch (err) {
      toast.error(
        (err as ApiError).response?.data?.message ?? t('errors.serverError')
      );
    }
  };

  const handleShare = async () => {
    if (typeof window === 'undefined') return;
    const url = window.location.href;
    const shareData = {
      title: product.title,
      text: product.description ?? product.title,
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

  const handleSave = () => {
    if (!token) {
      toast.error(t('errors.unauthorized'));
      return;
    }
    toggleFavorite.mutate({ type: 'product', id: product.id });
  };

  const visibleReviews = showAllReviews
    ? reviews ?? []
    : (reviews ?? []).slice(0, REVIEWS_INITIAL);

  return (
    <Container>
      <div className="flex flex-col gap-16 py-10 sm:py-14">
        {/* Top: Gallery + Info */}
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
          {/* Gallery — layout adapts to actual image count (1 to 4). */}
          <div className="grid grid-cols-3 gap-3">
            <button
              type="button"
              onClick={() => openLightbox(0)}
              className={cn(
                'group relative aspect-square overflow-hidden rounded-lg bg-[#f1e6df]',
                sideImages.length === 0 ? 'col-span-3' : 'col-span-2',
              )}
            >
              {heroImage ? (
                <Image
                  src={heroImage.url}
                  alt={product.title}
                  fill
                  priority
                  sizes={
                    sideImages.length === 0
                      ? '(max-width: 1024px) 100vw, 50vw'
                      : '(max-width: 1024px) 66vw, 33vw'
                  }
                  className="object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                />
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-ink-muted">
                  —
                </div>
              )}
            </button>

            {sideImages.length > 0 ? (
              <div className="flex flex-col gap-3">
                {sideImages.map((img, idx) => {
                  const isLastWithExtra = idx === sideImages.length - 1 && extraCount > 0;
                  return (
                    <button
                      key={img.id ?? idx}
                      type="button"
                      onClick={() => openLightbox(idx + 1)}
                      className="group relative aspect-square overflow-hidden rounded-lg bg-[#f1e6df]"
                    >
                      <Image
                        src={img.url}
                        alt=""
                        fill
                        sizes="(max-width: 1024px) 33vw, 16vw"
                        className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                      />
                      {isLastWithExtra ? (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/55 text-sm font-bold text-white">
                          {t('products.moreImages', { count: extraCount })}
                        </div>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>

          {/* Info column */}
          <div className="flex flex-col gap-5">
            {/* Pills */}
            <div className="flex flex-wrap items-center gap-2">
              {categoryName ? (
                <span className="rounded-full bg-primary/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-primary">
                  {t('products.heritageCraft')}
                </span>
              ) : null}
              {isLowStock ? (
                <span className="rounded-full border border-primary/30 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-primary">
                  {t('products.limitedEditionPill')}
                </span>
              ) : null}
            </div>

            {/* Title */}
            <h1 className="heading-display text-3xl leading-[1.1] text-ink sm:text-4xl lg:text-[40px]">
              {product.title}
            </h1>

            {/* Price */}
            <p className="font-(family-name:--font-display) text-2xl font-bold text-primary sm:text-3xl">
              {priceFmt}
              <span className="ms-1.5 text-sm font-semibold">
                {t('common.currency')}
              </span>
            </p>

            {/* Description */}
            {product.description ? (
              <p className="text-[15px] leading-relaxed text-ink-muted">
                {product.description}
              </p>
            ) : null}

            {/* Spec row */}
            <div className="grid grid-cols-2 gap-6 border-y border-[rgba(221,192,185,0.3)] py-5">
              {categoryName ? (
                <div className="flex flex-col gap-1.5">
                  <span className="label-caps">{t('products.category')}</span>
                  <span className="font-(family-name:--font-display) text-sm font-bold text-ink">
                    {categoryName}
                  </span>
                </div>
              ) : null}
              <div className="flex flex-col gap-1.5">
                <span className="label-caps">{t('products.inStockLabel')}</span>
                <span className="font-(family-name:--font-display) text-sm font-bold text-ink">
                  {product.stock > 0
                    ? t('products.stockUnits', { count: product.stock })
                    : t('products.outOfStock')}
                </span>
              </div>
            </div>

            {/* Delivery card */}
            <div className="flex flex-col gap-3 rounded-lg bg-[#fbf2ee] p-4 sm:flex-row sm:gap-6">
              <div className="flex flex-1 items-center gap-3">
                <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-md bg-white text-primary shadow-button">
                  <Truck className="size-4" strokeWidth={1.75} />
                </span>
                <div className="flex flex-col">
                  <span className="label-caps">
                    {t('products.deliveryCost')}
                  </span>
                  <span className="text-sm font-bold text-ink">
                    {t('products.shippingCalculatedAtCheckout', { fallback: 'Calculated at checkout' })}
                  </span>
                </div>
              </div>
              <div className="flex flex-1 items-center gap-3">
                <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-md bg-white text-primary shadow-button">
                  <Clock3 className="size-4" strokeWidth={1.75} />
                </span>
                <div className="flex flex-col">
                  <span className="label-caps">
                    {t('products.expectedDelivery')}
                  </span>
                  <span className="text-sm font-bold text-ink">
                    {t('products.businessDays', {
                      count: '3-7',
                    })}
                  </span>
                </div>
              </div>
            </div>

            {/* Primary CTA */}
            <Button
              size="lg"
              variant="default"
              className="h-12 w-full text-sm font-bold"
              disabled={product.stock === 0 || isAdding}
              onClick={handleAddToCart}
            >
              <ShoppingCart className="size-4" strokeWidth={1.75} />
              {product.stock === 0
                ? t('products.outOfStock')
                : t('products.addToCart')}
            </Button>

            {/* Buy It Now */}
            <button
              type="button"
              onClick={handleBuyNow}
              disabled={product.stock === 0 || isAdding}
              className="inline-flex h-12 w-full items-center justify-center rounded-md bg-ink text-sm font-bold text-white shadow-button transition-colors hover:bg-[#2a2522] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {t('products.buyNow')}
            </button>

            {/* Ghost actions */}
            <div className="flex items-center justify-center gap-8 pt-1 text-sm">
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

            {/* Artisan card */}
            {artist ? (
              <div className="mt-2 flex flex-col gap-3 rounded-lg bg-[#fbf2ee] p-5">
                <div className="flex items-start gap-3">
                  <div className="relative size-12 shrink-0 overflow-hidden rounded-full bg-white">
                    {artist.avatar ? (
                      <Image
                        src={artist.avatar}
                        alt={artistDisplayName}
                        fill
                        sizes="48px"
                        className="object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center font-(family-name:--font-display) text-sm font-bold text-primary">
                        {artistDisplayName.charAt(0)}
                      </div>
                    )}
                  </div>
                  <div className="flex flex-col">
                    <span className="font-(family-name:--font-display) text-sm font-bold text-ink">
                      {artistDisplayName}
                    </span>
                    <span className="text-xs text-ink-muted">{artistRole}</span>
                  </div>
                </div>
                {artistQuote ? (
                  <p className="text-sm italic leading-relaxed text-ink-muted">
                    &ldquo;{artistQuote}&rdquo;
                  </p>
                ) : null}
                {artist.username ? (
                  <Link
                    href={`/artist/${artist.username}`}
                    className="inline-flex items-center gap-1.5 self-start text-xs font-bold text-primary transition-colors hover:text-primary-dark"
                  >
                    {t('products.viewFullStudioProfile')}
                    <ArrowRight
                      className="size-3 rtl:rotate-180"
                      strokeWidth={2}
                    />
                  </Link>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>

        {/* Reviews */}
        <section className="flex flex-col gap-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <h2 className="heading-display text-2xl text-ink sm:text-3xl">
                {t('products.artisanReviews')}
              </h2>
              {product.total_reviews > 0 ? (
                <div className="inline-flex items-center gap-2 text-xs text-ink-muted">
                  <StarRating value={product.average_rating} size={12} />
                  <span className="font-semibold text-ink">{ratingFmt}</span>
                  <span>
                    {t('products.reviewsCount', {
                      count: product.total_reviews,
                    })}
                  </span>
                </div>
              ) : null}
            </div>
            {user && user.role === 'buyer' ? (
              <button
                type="button"
                onClick={() => setReviewFormOpen((v) => !v)}
                className="self-start text-xs font-bold text-primary transition-colors hover:text-primary-dark sm:self-auto"
              >
                {t('products.writeReview')}
              </button>
            ) : null}
          </div>

          {reviewFormOpen && user && user.role === 'buyer' ? (
            <div className="flex flex-col gap-3 rounded-lg bg-card p-5 shadow-card">
              <h3 className="font-(family-name:--font-display) text-base font-bold text-ink">
                {t('products.addReview')}
              </h3>
              <div className="flex items-center gap-2">
                <span className="text-sm text-ink-muted">
                  {t('products.yourRating')}:
                </span>
                <StarRating
                  value={reviewRating}
                  onChange={setReviewRating}
                  size={20}
                />
              </div>
              <Textarea
                placeholder={t('products.yourComment')}
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                rows={3}
              />
              <Button
                onClick={() =>
                  reviewMutation.mutate({
                    rating: reviewRating,
                    comment: reviewComment,
                  })
                }
                disabled={reviewMutation.isPending}
                size="sm"
                variant="default"
                className="self-start"
              >
                {t('products.submitReview')}
              </Button>
            </div>
          ) : null}

          {(reviews ?? []).length === 0 ? (
            <p className="rounded-lg bg-[#fbf2ee] p-6 text-center text-sm text-ink-muted">
              {t('products.noReviewsYet')}
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {visibleReviews.map((r) => (
                <ReviewCard key={r.id} review={r} locale={locale} />
              ))}
            </div>
          )}

          {(reviews ?? []).length > REVIEWS_INITIAL && !showAllReviews ? (
            <button
              type="button"
              onClick={() => setShowAllReviews(true)}
              className="mx-auto inline-flex h-11 items-center justify-center rounded-full border border-[rgba(221,192,185,0.5)] bg-card px-6 text-xs font-bold text-ink transition-colors hover:border-primary hover:text-primary"
            >
              {t('products.showMoreReviews')}
            </button>
          ) : null}
        </section>
      </div>

      {/* Lightbox */}
      {lightboxOpen && lightboxImage ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm"
          onClick={() => setLightboxOpen(false)}
        >
          <button
            type="button"
            className="absolute top-4 inset-e-4 inline-flex size-10 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
            onClick={() => setLightboxOpen(false)}
            aria-label="Close"
          >
            <X className="size-5" strokeWidth={1.75} />
          </button>
          {images.length > 1 ? (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIndex(
                    (i) => (i - 1 + images.length) % images.length
                  );
                }}
                aria-label="Previous"
                className="absolute inset-s-4 top-1/2 -translate-y-1/2 inline-flex size-10 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
              >
                <ChevronLeft className="size-5 rtl:rotate-180" strokeWidth={1.75} />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIndex((i) => (i + 1) % images.length);
                }}
                aria-label="Next"
                className="absolute inset-e-4 top-1/2 -translate-y-1/2 inline-flex size-10 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
              >
                <ChevronRight className="size-5 rtl:rotate-180" strokeWidth={1.75} />
              </button>
            </>
          ) : null}
          <div
            className="relative max-h-[90vh] max-w-[90vw]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={lightboxImage.url}
              alt={product.title}
              className="max-h-[90vh] max-w-[90vw] rounded-lg object-contain"
            />
          </div>
        </div>
      ) : null}
    </Container>
  );
}

function ReviewCard({
  review,
  locale,
}: {
  review: ProductReview;
  locale: string;
}) {
  const t = useTranslations();
  const initials = (review.buyer?.name ?? '?')
    .split(' ')
    .map((p) => p.charAt(0))
    .slice(0, 2)
    .join('')
    .toUpperCase();
  const dateFmt = new Date(review.created_at).toLocaleDateString(
    locale === 'ar' ? 'ar-EG' : 'en-US',
    { year: 'numeric', month: 'short', day: 'numeric' }
  );

  return (
    <div className="flex flex-col gap-3 rounded-lg bg-card p-5 shadow-card">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex size-9 items-center justify-center rounded-full bg-[#fbf2ee] font-(family-name:--font-display) text-xs font-bold text-primary">
            {initials}
          </div>
          <div className="flex flex-col">
            <span className="font-(family-name:--font-display) text-sm font-bold text-ink">
              {review.buyer?.name ?? t('products.anonymous')}
            </span>
            <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.1em] text-primary">
              {t('products.verifiedPurchase')}
            </span>
          </div>
        </div>
        <span className="shrink-0 text-xs text-ink-muted">{dateFmt}</span>
      </div>
      <StarRating value={review.rating} size={14} />
      {review.comment ? (
        <p className="text-sm leading-relaxed text-ink-muted">
          {review.comment}
        </p>
      ) : null}
    </div>
  );
}
