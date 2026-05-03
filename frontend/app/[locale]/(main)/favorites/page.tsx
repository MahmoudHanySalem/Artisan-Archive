'use client';

import { Suspense, useState } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import Image from 'next/image';
import { toast } from 'sonner';
import {
  BadgeCheck,
  Heart,
  Package,
  ShoppingCart,
  Star,
} from 'lucide-react';

import { Link } from '@/i18n/navigation';
import Container from '@/components/shared/Container';
import AccountSidebar from '@/components/shared/AccountSidebar';
import { FeedPostCard, type FeedPost } from '@/components/shared/FeedPostCard';
import { useFavorites, useToggleFavorite } from '@/hooks/useFavorites';
import { useCart } from '@/hooks/useCart';
import { useAuthStore } from '@/stores/authStore';
import { cn } from '@/lib/utils';
import type { Product, ArtistService } from '@/types/models';
import type { ApiError } from '@/types/api';

type Tab = 'products' | 'services' | 'posts';

const FAVORITE_POSTS: FeedPost[] = [
  {
    id: 1,
    artist: {
      name: 'Youssef Amin',
      role: 'Master Woodcrafter • Cairo',
      avatar: '/images/artist-profile/profile.png',
    },
    caption:
      'The final polish reveals the true character of the walnut. Each grain tells a story of the soil it grew in. This console piece is almost ready for the marketplace.',
    media: '/images/marketplace/product 1.png',
    mediaType: 'image',
    product: {
      title: 'Atlas Walnut Console',
      status: 'Available Soon',
      thumb: '/images/artist-profile/product-1.png',
    },
    likes: 1200,
    comments: 48,
  },
  {
    id: 2,
    artist: {
      name: 'Amira Hassan',
      role: 'Ceramic Alchemist • Aswan',
      avatar: '/images/artist-profile/profile.png',
    },
    caption:
      'Experimenting with a new blend of Aswan clay and local river sand for extra texture. The throwing process feels entirely different today.',
    media: '/images/home/pottery-ceramics.png',
    mediaType: 'video',
    likes: 856,
    comments: 12,
    liked: true,
  },
];

export default function FavoritesPage() {
  return (
    <Suspense fallback={null}>
      <FavoritesInner />
    </Suspense>
  );
}

function FavoritesInner() {
  const t = useTranslations();
  const locale = useLocale();
  const { data, isLoading } = useFavorites();
  const [tab, setTab] = useState<Tab>('products');

  const products = data?.products ?? [];
  const services = data?.services ?? [];

  const tabs: { key: Tab; label: string; count: number }[] = [
    {
      key: 'products',
      label: t('favorites.productsTab'),
      count: products.length,
    },
    {
      key: 'services',
      label: t('favorites.servicesTab'),
      count: services.length,
    },
    {
      key: 'posts',
      label: t('favorites.postsTab'),
      count: FAVORITE_POSTS.length,
    },
  ];

  return (
    <div className="bg-page">
      <Container className="py-10">
        <div className="flex flex-col gap-8 lg:flex-row lg:gap-12">
          <AccountSidebar active="favorites" />

          <main className="flex flex-1 min-w-0 flex-col gap-8">
            <header className="flex flex-col gap-2">
              <h1 className="font-(family-name:--font-display) text-[40px] font-bold leading-[1.05] tracking-[-1px] text-ink">
                {t('favorites.savedFavorites')}
              </h1>
              <p className="text-[15px] text-ink-muted">
                {t('favorites.curatorialSubtitle')}
              </p>
            </header>

            {/* Uppercase tabs */}
            <div
              role="tablist"
              className="flex items-center gap-8 border-b border-[rgba(221,192,185,0.4)]"
            >
              {tabs.map(({ key, label, count }) => {
                const isActive = tab === key;
                return (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setTab(key)}
                    className={cn(
                      'relative shrink-0 pb-3 text-[13px] font-bold uppercase tracking-[0.14em] transition-colors',
                      isActive
                        ? 'text-primary'
                        : 'text-ink-muted hover:text-ink',
                    )}
                  >
                    {label} ({count})
                    {isActive ? (
                      <span
                        aria-hidden
                        className="absolute inset-x-0 -bottom-px h-0.5 rounded-full bg-primary"
                      />
                    ) : null}
                  </button>
                );
              })}
            </div>

            {/* Grid */}
            {isLoading ? (
              <SkeletonGrid tab={tab} />
            ) : tab === 'products' ? (
              products.length === 0 ? (
                <EmptyState
                  text={t('favorites.emptyProductsBody')}
                />
              ) : (
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                  {products.map((p) => (
                    <FavProductCard key={p.id} product={p} locale={locale} />
                  ))}
                </div>
              )
            ) : tab === 'services' ? (
              services.length === 0 ? (
                <EmptyState text={t('favorites.emptyServicesBody')} />
              ) : (
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {services.map((s) => (
                    <FavServiceCard key={s.id} service={s} locale={locale} />
                  ))}
                </div>
              )
            ) : FAVORITE_POSTS.length === 0 ? (
              <EmptyState text={t('favorites.emptyPostsBody')} />
            ) : (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                {FAVORITE_POSTS.map((p) => (
                  <FeedPostCard key={p.id} post={p} compact />
                ))}
              </div>
            )}
          </main>
        </div>
      </Container>
    </div>
  );
}

function SkeletonGrid({ tab }: { tab: Tab }) {
  const n = tab === 'products' ? 4 : 3;
  return (
    <div
      className={cn(
        'grid gap-6',
        tab === 'products'
          ? 'grid-cols-1 sm:grid-cols-2'
          : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
      )}
    >
      {Array.from({ length: n }).map((_, i) => (
        <div
          key={i}
          className="animate-pulse rounded-xl bg-[#fbf2ee]/60 aspect-4/3"
        />
      ))}
    </div>
  );
}

function EmptyState({ text }: { text: string }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-[rgba(221,192,185,0.3)] bg-white px-6 py-14 text-center shadow-card">
      <div className="flex size-12 items-center justify-center rounded-full bg-[#fbf2ee] text-primary">
        <Heart className="size-5" strokeWidth={1.5} />
      </div>
      <p className="text-sm text-ink-muted">{text}</p>
    </div>
  );
}

// ─── Product card ───────────────────────────────────────────────────────────

function FavProductCard({
  product,
  locale,
}: {
  product: Product;
  locale: string;
}) {
  const t = useTranslations();
  const token = useAuthStore((s) => s.token);
  const { addItem, isAdding } = useCart();
  const primary =
    product.images?.find((i) => i.is_primary) ?? product.images?.[0];
  const rating = Number(product.average_rating ?? 0);
  const nf = locale === 'ar' ? 'ar-EG' : 'en-US';

  const subtitle =
    typeof product.description === 'string' && product.description
      ? product.description
      : product.category
      ? typeof product.category.name === 'string'
        ? product.category.name
        : (locale === 'ar'
            ? product.category.name.ar
            : product.category.name.en) ?? ''
      : '';

  const handleAdd = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!token) {
      toast.error(t('errors.unauthorized'));
      return;
    }
    try {
      await addItem({ product_id: product.id, quantity: 1 });
      toast.success(t('products.addToCart'));
    } catch (err) {
      toast.error(
        (err as ApiError).response?.data?.message ?? t('errors.serverError'),
      );
    }
  };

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

      <div className="flex flex-1 flex-col gap-1.5 px-5 pb-5 pt-4">
        <div className="flex items-start justify-between gap-3">
          <h3 className="line-clamp-1 font-(family-name:--font-display) text-[18px] font-bold leading-tight text-ink">
            {product.title}
          </h3>
          <span className="shrink-0 whitespace-nowrap font-(family-name:--font-display) text-[15px] font-bold text-primary">
            {Number(product.price).toLocaleString(nf)} {t('common.currency')}
          </span>
        </div>
        <div className="flex items-end justify-between gap-3">
          {subtitle ? (
            <p className="line-clamp-1 text-[12.5px] text-ink-muted">
              {subtitle}
            </p>
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={handleAdd}
            disabled={isAdding || product.stock === 0}
            className="shrink-0 text-primary transition-colors hover:text-primary-dark disabled:opacity-40"
            aria-label={t('products.addToCart')}
          >
            <ShoppingCart className="size-4" strokeWidth={1.75} />
          </button>
        </div>
      </div>
    </Link>
  );
}

// ─── Service card ───────────────────────────────────────────────────────────

function FavServiceCard({
  service,
  locale,
}: {
  service: ArtistService;
  locale: string;
}) {
  const t = useTranslations();
  const toggle = useToggleFavorite();
  const nf = locale === 'ar' ? 'ar-EG' : 'en-US';
  const hero = service.images?.[0];
  const min = Number(service.price_min);
  const max =
    service.price_max != null ? Number(service.price_max) : null;
  const rangeLabel = max
    ? `${t('common.currency')} ${min.toLocaleString(nf)} - ${max.toLocaleString(nf)}`
    : `${t('common.currency')} ${min.toLocaleString(nf)}+`;

  const categoryName = (() => {
    if (!service.category) return null;
    const n = service.category.name;
    if (typeof n === 'string') return n;
    return (locale === 'ar' ? n.ar : n.en) ?? n.en ?? n.ar ?? null;
  })();

  const isVerified = Boolean(
    (service.artist as unknown as { is_verified?: boolean })?.is_verified ??
      service.artist?.artist_profile?.is_verified,
  );
  const artistRating = Number(
    service.artist?.artist_profile?.average_rating ??
      service.artist?.average_rating ??
      0,
  );
  const artistReviews = Number(
    service.artist?.artist_profile?.total_reviews ??
      service.artist?.total_reviews ??
      0,
  );

  return (
    <Link
      href={`/services/${service.id}`}
      className="group flex flex-col overflow-hidden rounded-xl border border-[rgba(221,192,185,0.3)] bg-white shadow-card transition-shadow hover:shadow-card-hover"
    >
      <div className="relative aspect-4/3 overflow-hidden bg-[#fbf2ee]">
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
            <span className="inline-flex items-center rounded-md bg-[#2a1d18]/90 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-white backdrop-blur-sm">
              {categoryName}
            </span>
          ) : null}
          {isVerified ? (
            <span className="inline-flex items-center gap-1 rounded-md bg-[#fbf2ee] px-2 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-primary">
              <BadgeCheck className="size-3" strokeWidth={2.25} />
              {t('buyerProfile.verified')}
            </span>
          ) : null}
        </div>

        {/* Filled heart top-end (removes from favorites) */}
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            toggle.mutate({ type: 'service', id: service.id });
          }}
          disabled={toggle.isPending}
          className="absolute top-3 inset-e-3 inline-flex size-9 items-center justify-center rounded-md bg-white/95 text-primary shadow-sm transition-transform hover:scale-105"
          aria-label="Remove from favorites"
        >
          <Heart className="size-4 fill-primary" strokeWidth={0} />
        </button>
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
            {artistReviews > 0 ? (
              <span className="ms-auto inline-flex items-center gap-1 text-ink">
                <Star
                  className="size-3 fill-[#e3b341] text-[#e3b341]"
                  strokeWidth={0}
                />
                <span className="font-semibold">{artistRating.toFixed(1)}</span>
                <span className="text-ink-muted">({artistReviews})</span>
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
