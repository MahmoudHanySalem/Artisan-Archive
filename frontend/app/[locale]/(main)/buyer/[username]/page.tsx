'use client';

import { use, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslations, useLocale } from 'next-intl';
import { toast } from 'sonner';
import Image from 'next/image';
import {
  MapPin,
  CalendarDays,
  Share2,
  Star,
  ShoppingCart,
  Heart,
  BadgeCheck,
  Package,
} from 'lucide-react';

import { Link } from '@/i18n/navigation';
import api from '@/lib/axios';
import Container from '@/components/shared/Container';
import { FeedPostCard } from '@/components/shared/FeedPostCard';
import type { PostDTO } from '@/hooks/usePosts';
import { cn } from '@/lib/utils';
import type { ApiResponse } from '@/types/api';

type Tab = 'products' | 'services' | 'posts' | 'reviews';

interface LocalizedName {
  ar?: string;
  en?: string;
}

interface ProductImg {
  id: number;
  url: string;
  is_primary: boolean;
}

interface ServiceImg {
  path: string;
  url: string;
}

interface ArtistRef {
  id: number;
  name: string;
  username: string;
  avatar?: string | null;
  average_rating?: number;
  total_reviews?: number;
}

interface FavoriteProduct {
  id: number;
  title: string;
  price: number | string;
  stock: number;
  average_rating: number | string;
  total_reviews: number;
  images: ProductImg[];
  category: { id: number; name: LocalizedName | string; slug: string } | null;
  artist: ArtistRef | null;
}

interface FavoriteService {
  id: number;
  artist_id: number;
  title: string;
  description: string | null;
  price_min: number | string;
  price_max: number | string | null;
  delivery_days: number;
  revision_limit: number;
  images: ServiceImg[];
  tags: string[];
  is_verified: boolean;
  category: { id: number; name: LocalizedName | string; slug: string } | null;
  artist: ArtistRef | null;
}

interface BuyerReview {
  id: number;
  rating: number;
  comment: string | null;
  created_at: string;
  product: {
    id: number;
    title: string;
    image: string | null;
    artist: { id: number; name: string; username: string } | null;
  } | null;
}

interface BuyerProfile {
  id: number;
  name: string;
  username: string;
  role: string;
  avatar: string | null;
  bio: string | null;
  governorate: string | null;
  joined_at: string;
  is_artist: boolean;
  favorite_products: FavoriteProduct[];
  favorite_services: FavoriteService[];
  favorite_posts: PostDTO[];
  reviews: BuyerReview[];
  stats: {
    favorite_products: number;
    favorite_services: number;
    favorite_posts: number;
    total_reviews: number;
  };
}

export default function BuyerProfilePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = use(params);
  const t = useTranslations();
  const locale = useLocale();
  const [activeTab, setActiveTab] = useState<Tab>('products');

  const { data, isLoading, isError } = useQuery({
    queryKey: ['buyer-profile', username],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<BuyerProfile>>(
        `/buyers/${username}`,
      );
      return data.data;
    },
  });

  const nf = locale === 'ar' ? 'ar-EG' : 'en-US';
  const monthFmt = new Intl.DateTimeFormat(nf, { year: 'numeric', month: 'short' });
  const fullDateFmt = new Intl.DateTimeFormat(nf, {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
  });

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success(t('buyerProfile.linkCopied'));
    } catch {
      /* noop */
    }
  };

  if (isLoading) {
    return (
      <Container className="py-10">
        <div className="flex flex-col gap-8">
          <div className="h-72 animate-pulse rounded-xl bg-[#fbf2ee]/60" />
          <div className="h-10 animate-pulse rounded-md bg-[#fbf2ee]/40" />
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="aspect-4/3 animate-pulse rounded-lg bg-[#fbf2ee]/60" />
            ))}
          </div>
        </div>
      </Container>
    );
  }

  if (isError || !data) {
    return (
      <Container className="py-20">
        <div className="mx-auto max-w-md rounded-lg border border-[rgba(221,192,185,0.3)] bg-white p-10 text-center shadow-card">
          <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-full bg-[#fbf2ee] text-primary">
            <Package className="size-6" strokeWidth={1.5} />
          </div>
          <h2 className="font-(family-name:--font-display) text-xl font-bold text-ink">
            {t('buyerProfile.notFound')}
          </h2>
        </div>
      </Container>
    );
  }

  const tabs: { key: Tab; label: string; count: number }[] = [
    {
      key: 'products',
      label: t('buyerProfile.favoriteProducts'),
      count: data.stats.favorite_products,
    },
    {
      key: 'services',
      label: t('buyerProfile.favoriteServices'),
      count: data.stats.favorite_services,
    },
    {
      key: 'posts',
      label: t('buyerProfile.favoritePosts'),
      count: data.stats.favorite_posts ?? 0,
    },
    {
      key: 'reviews',
      label: t('buyerProfile.reviews'),
      count: data.stats.total_reviews,
    },
  ];

  return (
    <Container className="py-10">
      <div className="flex flex-col gap-10">
        {/* ── Hero card ─────────────────────────────────────────────── */}
        <section className="relative overflow-hidden rounded-xl border border-[rgba(221,192,185,0.3)] shadow-card">
          {/* immersive banner background */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-[url('/images/immersive-background-banner.png')] bg-cover bg-center"
          />
          <div className="relative flex flex-col items-start gap-6 p-8 sm:flex-row sm:items-center sm:gap-10 sm:p-10">
            {/* Avatar */}
            <div className="relative shrink-0">
              <div className="relative size-36 -rotate-3 overflow-hidden rounded-xl border-[6px] border-white bg-white shadow-[0_20px_40px_rgba(30,27,25,0.18)] sm:size-44">
                {data.avatar ? (
                  <Image
                    src={data.avatar}
                    alt={data.name}
                    fill
                    className="object-cover"
                    sizes="180px"
                  />
                ) : (
                  <div className="flex size-full items-center justify-center bg-[#fbf2ee] font-(family-name:--font-display) text-4xl font-bold text-primary">
                    {data.name?.[0]?.toUpperCase() ?? '?'}
                  </div>
                )}
              </div>
            </div>

            {/* Info */}
            <div className="flex flex-1 flex-col gap-4">
              <h1 className="font-(family-name:--font-display) text-[40px] font-bold leading-[1.05] tracking-[-1px] text-ink sm:text-[52px]">
                {data.name}
              </h1>

              {data.bio ? (
                <blockquote className="border-s-[3px] border-primary ps-4 text-[14px] font-medium italic leading-relaxed text-ink-muted sm:text-[15px]">
                  &ldquo;{data.bio}&rdquo;
                </blockquote>
              ) : null}

              <div className="flex flex-wrap items-center gap-2">
                {data.governorate ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[rgba(221,192,185,0.6)] bg-white/80 px-3 py-1.5 text-[12px] font-semibold text-accent-teal">
                    <MapPin className="size-3.5" strokeWidth={2} />
                    {data.governorate}
                  </span>
                ) : null}
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[rgba(221,192,185,0.6)] bg-white/80 px-3 py-1.5 text-[12px] font-semibold text-accent-teal">
                  <CalendarDays className="size-3.5" strokeWidth={2} />
                  {t('buyerProfile.joined', {
                    date: monthFmt.format(new Date(data.joined_at)),
                  })}
                </span>
              </div>

              <button
                type="button"
                onClick={handleShare}
                className="inline-flex h-10 w-fit items-center justify-center gap-2 rounded-full border border-ink/15 bg-white px-5 text-[12px] font-bold text-ink transition-colors hover:border-primary hover:text-primary"
              >
                {t('buyerProfile.shareProfile')}
                <Share2 className="size-3.5" strokeWidth={2} />
              </button>
            </div>
          </div>
        </section>

        {/* ── Tabs ──────────────────────────────────────────────────── */}
        <div role="tablist" className="flex items-center gap-8 border-b border-[rgba(221,192,185,0.35)]">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.key)}
                className={cn(
                  'relative shrink-0 pb-3 text-[15px] font-semibold transition-colors',
                  isActive ? 'text-primary' : 'text-ink hover:text-primary/80',
                )}
              >
                {tab.label} ({tab.count})
                {isActive ? (
                  <span
                    aria-hidden
                    className="absolute inset-x-0 -bottom-px h-[2px] rounded-full bg-primary"
                  />
                ) : null}
              </button>
            );
          })}
        </div>

        {/* ── Tab content ───────────────────────────────────────────── */}
        {activeTab === 'products' ? (
          data.favorite_products.length === 0 ? (
            <EmptyBox text={t('buyerProfile.noProducts')} />
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              {data.favorite_products.map((p) => (
                <ProductCard key={p.id} product={p} locale={locale} t={t} />
              ))}
            </div>
          )
        ) : null}

        {activeTab === 'services' ? (
          data.favorite_services.length === 0 ? (
            <EmptyBox text={t('buyerProfile.noServices')} />
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {data.favorite_services.map((s) => (
                <ServiceCard key={s.id} service={s} locale={locale} t={t} />
              ))}
            </div>
          )
        ) : null}

        {activeTab === 'posts' ? (
          (data.favorite_posts ?? []).length === 0 ? (
            <EmptyBox text={t('buyerProfile.noPosts')} />
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              {(data.favorite_posts ?? []).map((p) => (
                <FeedPostCard key={p.id} post={p} compact />
              ))}
            </div>
          )
        ) : null}

        {activeTab === 'reviews' ? (
          data.reviews.length === 0 ? (
            <EmptyBox text={t('buyerProfile.noReviews')} />
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              {data.reviews.map((r) => (
                <ReviewCard key={r.id} review={r} fullDateFmt={fullDateFmt} t={t} />
              ))}
            </div>
          )
        ) : null}
      </div>
    </Container>
  );
}

// ─── Cards ───────────────────────────────────────────────────────────

function ProductCard({
  product,
  locale,
  t,
}: {
  product: FavoriteProduct;
  locale: string;
  t: ReturnType<typeof useTranslations>;
}) {
  const nf = locale === 'ar' ? 'ar-EG' : 'en-US';
  const primary = product.images.find((i) => i.is_primary) ?? product.images[0];
  const rating = Number(product.average_rating);
  return (
    <Link
      href={`/products/${product.id}`}
      className="group flex flex-col overflow-hidden rounded-xl border border-[rgba(221,192,185,0.3)] bg-white shadow-card transition-shadow hover:shadow-card-hover"
    >
      <div className="relative aspect-4/3 overflow-hidden bg-[#fbf2ee]">
        {primary ? (
          <Image
            src={primary.url}
            alt={product.title}
            fill
            className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            sizes="(max-width: 640px) 100vw, 50vw"
          />
        ) : (
          <div className="flex size-full items-center justify-center text-ink-muted">
            <Package className="size-8" strokeWidth={1.5} />
          </div>
        )}
        {rating > 0 ? (
          <span className="absolute top-3 inset-e-3 inline-flex items-center gap-1 rounded-md bg-white/95 px-2 py-1 text-[11px] font-bold text-ink shadow-sm">
            <Star className="size-3 fill-ink text-ink" strokeWidth={0} />
            {rating.toFixed(1)}
          </span>
        ) : null}
      </div>
      <div className="flex flex-col gap-1 px-5 pb-5 pt-4">
        <h3 className="font-(family-name:--font-display) text-[17px] font-bold leading-tight text-ink">
          {product.title}
        </h3>
        {product.artist ? (
          <p className="text-[12px] text-ink-muted">
            {t('buyerProfile.byArtist', { name: product.artist.name })}
          </p>
        ) : null}
        <div className="mt-1 flex items-end justify-between">
          <span />
          <div className="flex items-center gap-2">
            <span className="font-(family-name:--font-display) text-[15px] font-bold text-primary">
              {Number(product.price).toLocaleString(nf)} {t('common.currency')}
            </span>
            <ShoppingCart className="size-4 text-primary" strokeWidth={1.75} />
          </div>
        </div>
      </div>
    </Link>
  );
}

function ServiceCard({
  service,
  locale,
  t,
}: {
  service: FavoriteService;
  locale: string;
  t: ReturnType<typeof useTranslations>;
}) {
  const nf = locale === 'ar' ? 'ar-EG' : 'en-US';
  const hero = service.images?.[0];
  const min = Number(service.price_min);
  const max = service.price_max != null ? Number(service.price_max) : null;
  const rangeLabel = max
    ? `${t('common.currency')} ${min.toLocaleString(nf)} - ${max.toLocaleString(nf)}`
    : `${t('common.currency')} ${min.toLocaleString(nf)}+`;

  const categoryName = (() => {
    if (!service.category) return null;
    const n = service.category.name;
    if (typeof n === 'string') return n;
    return (locale === 'ar' ? n.ar : n.en) ?? n.en ?? n.ar ?? null;
  })();

  return (
    <Link
      href={`/services/${service.id}`}
      className="group flex flex-col overflow-hidden rounded-xl border border-[rgba(221,192,185,0.3)] bg-white shadow-card transition-shadow hover:shadow-card-hover"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-[#fbf2ee]">
        {hero ? (
          <Image
            src={hero.url}
            alt={service.title}
            fill
            className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            sizes="(max-width: 640px) 100vw, 33vw"
          />
        ) : (
          <div className="flex size-full items-center justify-center text-ink-muted">
            <Package className="size-8" strokeWidth={1.5} />
          </div>
        )}

        {/* Category + verified pills bottom-start */}
        <div className="absolute bottom-3 inset-s-3 flex items-center gap-1.5">
          {categoryName ? (
            <span className="inline-flex items-center rounded-md bg-[#2a1d18]/85 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-white backdrop-blur-sm">
              {categoryName}
            </span>
          ) : null}
          {service.is_verified ? (
            <span className="inline-flex items-center gap-1 rounded-md bg-[#fbf2ee] px-2 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-primary">
              <BadgeCheck className="size-3" strokeWidth={2.25} />
              {t('buyerProfile.verified')}
            </span>
          ) : null}
        </div>

        {/* Heart top-end */}
        <span className="absolute top-3 inset-e-3 inline-flex size-8 items-center justify-center rounded-md bg-white/95 text-primary shadow-sm">
          <Heart className="size-4 fill-primary" strokeWidth={0} />
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-2 p-5">
        <h3 className="line-clamp-2 font-(family-name:--font-display) text-[17px] font-bold leading-snug text-ink">
          {service.title}
        </h3>

        {service.artist ? (
          <div className="flex items-center gap-2 text-[12px]">
            <div className="relative size-5 overflow-hidden rounded-full bg-[#fbf2ee]">
              {service.artist.avatar ? (
                <Image
                  src={service.artist.avatar}
                  alt={service.artist.name}
                  fill
                  className="object-cover"
                  sizes="20px"
                />
              ) : null}
            </div>
            <span className="text-ink-muted">
              {t('buyerProfile.byArtistLower', { name: service.artist.name })}
            </span>
            {service.artist.total_reviews && service.artist.total_reviews > 0 ? (
              <span className="ms-auto inline-flex items-center gap-1 text-ink">
                <Star className="size-3 fill-ink text-ink" strokeWidth={0} />
                <span className="font-semibold">
                  {Number(service.artist.average_rating ?? 0).toFixed(1)}
                </span>
                <span className="text-ink-muted">
                  ({service.artist.total_reviews})
                </span>
              </span>
            ) : null}
          </div>
        ) : null}

        {service.description ? (
          <p className="line-clamp-2 text-[12.5px] leading-relaxed text-ink-muted">
            {service.description}
          </p>
        ) : null}

        <div className="mt-auto border-t border-[rgba(221,192,185,0.35)] pt-3">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink-muted">
            {t('buyerProfile.estimatedRange')}
          </p>
          <p className="mt-1 font-(family-name:--font-display) text-[15px] font-bold text-primary">
            {rangeLabel}
          </p>
        </div>
      </div>
    </Link>
  );
}

function ReviewCard({
  review,
  fullDateFmt,
  t,
}: {
  review: BuyerReview;
  fullDateFmt: Intl.DateTimeFormat;
  t: ReturnType<typeof useTranslations>;
}) {
  const date = new Date(review.created_at);
  return (
    <div className="rounded-xl border border-[rgba(221,192,185,0.3)] bg-white p-5 shadow-card">
      <div className="flex items-start gap-3">
        {review.product?.image ? (
          <Link
            href={`/products/${review.product.id}`}
            className="relative size-12 shrink-0 overflow-hidden rounded-md bg-[#fbf2ee]"
          >
            <Image
              src={review.product.image}
              alt={review.product.title}
              fill
              className="object-cover"
              sizes="48px"
            />
          </Link>
        ) : (
          <div className="flex size-12 shrink-0 items-center justify-center rounded-md bg-[#fbf2ee] text-ink-muted">
            <Package className="size-4" strokeWidth={1.5} />
          </div>
        )}
        <div className="flex flex-1 flex-col gap-0.5 min-w-0">
          {review.product ? (
            <Link
              href={`/products/${review.product.id}`}
              className="line-clamp-1 font-(family-name:--font-display) text-[14px] font-bold text-ink transition-colors hover:text-primary"
            >
              {review.product.title}
            </Link>
          ) : null}
          {review.product?.artist ? (
            <Link
              href={`/artist/${review.product.artist.username}`}
              className="text-[11px] text-ink-muted transition-colors hover:text-primary"
            >
              {t('buyerProfile.byArtistLower', {
                name: review.product.artist.name,
              })}
            </Link>
          ) : null}
        </div>
        <div className="shrink-0 text-end">
          <p className="text-[11px] text-ink-muted">
            {fullDateFmt.format(date)}
          </p>
          <div className="mt-1 flex items-center justify-end gap-0.5">
            {Array.from({ length: 5 }).map((_, i) => (
              <Star
                key={i}
                className={cn(
                  'size-3',
                  i < review.rating
                    ? 'fill-[#e3b341] text-[#e3b341]'
                    : 'text-[#d7c8c3]',
                )}
                strokeWidth={0}
              />
            ))}
          </div>
        </div>
      </div>
      {review.comment ? (
        <p className="mt-4 text-[13px] leading-relaxed text-ink">
          {review.comment}
        </p>
      ) : null}
    </div>
  );
}

function EmptyBox({ text }: { text: string }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-[rgba(221,192,185,0.3)] bg-white px-6 py-14 text-center shadow-card">
      <div className="flex size-12 items-center justify-center rounded-full bg-[#fbf2ee] text-primary">
        <Heart className="size-5" strokeWidth={1.5} />
      </div>
      <p className="text-sm text-ink-muted">{text}</p>
    </div>
  );
}
