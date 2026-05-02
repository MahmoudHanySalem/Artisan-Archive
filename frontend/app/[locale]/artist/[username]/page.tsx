'use client';

import * as React from 'react';
import { use } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslations, useLocale } from 'next-intl';
import Image from 'next/image';
import { toast } from 'sonner';
import {
  Heart,
  Info,
  MapPin,
  MessageCircle,
  ShoppingCart,
  Share2,
  Sparkles,
} from 'lucide-react';

import { Link } from '@/i18n/navigation';
import api from '@/lib/axios';
import { cn } from '@/lib/utils';
import { FeedPostCard } from '@/components/shared/FeedPostCard';
import { useArtistFeed } from '@/hooks/usePosts';
import type { ApiResponse } from '@/types/api';

type Tab = 'products' | 'services' | 'posts' | 'courses';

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

interface PublicProduct {
  id: number;
  title: string;
  description: string | null;
  price: number | string;
  stock: number;
  status: string;
  average_rating: number | string;
  total_reviews: number;
  images: ProductImg[];
  category: { id: number; slug: string; name: LocalizedName | string | null } | null;
}

interface PublicService {
  id: number;
  title: string;
  description: string | null;
  price_min: number | string | null;
  price_max: number | string | null;
  delivery_days: number;
  revision_limit: number;
  tags: string[] | null;
  images: ServiceImg[];
  category: { id: number; slug: string; name: LocalizedName | string | null } | null;
}

interface PublicProfile {
  id: number;
  name: string;
  username: string;
  bio: string | null;
  governorate: string | null;
  avatar: string | null;
  profile: {
    display_name?: string | null;
    specialties?: string[] | null;
    craft_description?: string | null;
    commission_status: 'open' | 'closed';
    average_rating: number | string;
    total_reviews: number;
    website?: string | null;
    instagram?: string | null;
    facebook?: string | null;
  } | null;
  products: PublicProduct[];
  services: PublicService[];
}

const PAGE_PRODUCTS = 4;
const PAGE_SERVICES = 4;
const PAGE_POSTS = 4;

export default function ArtistPublicProfilePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = use(params);
  const t = useTranslations();
  const locale = useLocale();
  const [tab, setTab] = React.useState<Tab>('products');
  const [productsShown, setProductsShown] = React.useState(PAGE_PRODUCTS);
  const [servicesShown, setServicesShown] = React.useState(PAGE_SERVICES);
  const [postsShown, setPostsShown] = React.useState(PAGE_POSTS);

  const { data: artist, isLoading } = useQuery({
    queryKey: ['artist-public', username],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<PublicProfile>>(
        `/artists/${username}`,
      );
      return data.data;
    },
  });

  const { data: artistPosts } = useArtistFeed(artist?.id);

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success(t('buyerProfile.linkCopied'));
    } catch {
      /* noop */
    }
  };

  if (isLoading) {
    return <PageSkeleton />;
  }

  if (!artist) {
    return (
      <div className="mx-auto w-full max-w-[1120px] px-4 py-20 text-center">
        <div className="inline-flex size-14 items-center justify-center rounded-full bg-[#fbf2ee] text-primary">
          <Sparkles className="size-6" strokeWidth={1.5} />
        </div>
        <p className="mt-4 font-(family-name:--font-display) text-xl font-bold text-ink">
          {t('common.noResults')}
        </p>
      </div>
    );
  }

  const profile = artist.profile;
  const isOpen = profile?.commission_status === 'open';
  const specialties = profile?.specialties ?? [];
  const displayName =
    profile?.display_name && locale === 'ar' ? profile.display_name : artist.name;

  const products = artist.products.slice(0, productsShown);
  const services = artist.services.slice(0, servicesShown);

  const tabs: { key: Tab; label: string; count: number | null; pill?: string }[] = [
    {
      key: 'products',
      label: t('artistPublic.productsTab'),
      count: artist.products.length,
    },
    {
      key: 'services',
      label: t('artistPublic.servicesTab'),
      count: artist.services.length,
    },
    {
      key: 'posts',
      label: t('artistPublic.postsTab'),
      count: artistPosts?.length ?? 0,
    },
    {
      key: 'courses',
      label: t('artistPublic.coursesTab'),
      count: null,
      pill: t('artistPublic.waitlist'),
    },
  ];

  return (
    <div className="flex flex-col gap-10 pb-20">
      {/* Hero with banner bg */}
      <section className="relative overflow-hidden border-b border-[rgba(221,192,185,0.35)]">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[url('/images/immersive-background-banner.png')] bg-cover bg-center"
        />
        <div className="relative mx-auto flex w-full max-w-[1120px] flex-col items-start gap-8 px-4 py-10 sm:px-6 sm:py-14 md:flex-row md:items-center md:gap-10">
          <div className="shrink-0">
            <div className="relative size-36 -rotate-3 overflow-hidden rounded-xl border-[6px] border-white bg-white shadow-[0_20px_40px_rgba(30,27,25,0.18)] sm:size-44">
              {artist.avatar ? (
                <Image
                  src={artist.avatar}
                  alt={displayName}
                  fill
                  className="object-cover"
                  sizes="180px"
                />
              ) : (
                <div className="flex size-full items-center justify-center bg-[#fbf2ee] font-(family-name:--font-display) text-4xl font-bold text-primary">
                  {displayName?.[0]?.toUpperCase() ?? '?'}
                </div>
              )}
            </div>
          </div>

          <div className="flex min-w-0 flex-1 flex-col gap-4">
            <h1 className="font-(family-name:--font-display) text-[40px] font-extrabold leading-[1.05] tracking-[-1px] text-ink sm:text-[52px]">
              {displayName}
            </h1>

            <div className="flex flex-wrap items-center gap-2 text-[14px] text-ink-muted">
              <MapPin className="size-4 shrink-0 text-primary" strokeWidth={1.75} />
              <span className="font-semibold text-ink">
                {artist.governorate ?? '—'}
              </span>
              {specialties[0] ? (
                <>
                  <span className="text-ink-muted/60">•</span>
                  <span className="text-ink-muted">{specialties[0]}</span>
                </>
              ) : null}
            </div>

            {specialties.length > 0 ? (
              <div className="flex flex-wrap items-center gap-2">
                {specialties.slice(0, 4).map((s, index) => (
                  <span
                    key={s}
                    className={cn(
                      'inline-flex h-8 items-center rounded-full px-4 text-[12px] font-semibold shadow-[0_1px_2px_rgba(30,27,25,0.06)] backdrop-blur-sm',
                      index === 0
                        ? 'border border-primary bg-primary text-white'
                        : 'border border-white/70 bg-white/85 text-ink'
                    )}
                  >
                    {s}
                  </span>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      </section>

      {/* Body: sidebar + main */}
      <div className="mx-auto grid w-full max-w-[1120px] grid-cols-1 gap-10 px-4 sm:px-6 lg:grid-cols-[280px_minmax(0,1fr)]">
        {/* Sidebar */}
        <aside className="flex flex-col gap-7">
          {/* Status card */}
          <div className="flex flex-col gap-4 rounded-xl border border-[rgba(221,192,185,0.45)] bg-white p-5 shadow-[0_1px_2px_rgba(30,27,25,0.04)]">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2">
                <span
                  className={cn(
                    'size-2 rounded-full',
                    isOpen ? 'bg-[#30a66f]' : 'bg-ink-muted',
                  )}
                />
                <span className="text-[12.5px] font-semibold text-ink">
                  {isOpen
                    ? t('artistPublic.openForCommissions')
                    : t('artistPublic.closedForCommissions')}
                </span>
              </div>
              <span className="text-[11px] font-medium leading-tight text-ink-muted">
                {t('artistPublic.estDeliveryDefault')}
              </span>
            </div>

            <Link
              href={
                isOpen
                  ? `/commissions/new?artist=${artist.id}`
                  : `/artist/${artist.username}`
              }
              className={cn(
                'inline-flex h-11 w-full items-center justify-center rounded-md text-[12px] font-bold uppercase tracking-[0.14em] shadow-[0_1px_2px_rgba(0,0,0,0.06)] transition-[filter]',
                isOpen
                  ? 'bg-[linear-gradient(170deg,#9b3f25_0%,#bb563b_100%)] text-white hover:brightness-95'
                  : 'pointer-events-none bg-[#f3dcd2] text-ink-muted',
              )}
            >
              {t('artistPublic.requestCustomOrder')}
            </Link>

            <Link
              href={`/chat?with=${artist.username}`}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-md border border-[rgba(221,192,185,0.6)] bg-white text-[12px] font-bold uppercase tracking-[0.14em] text-ink transition-colors hover:border-primary hover:text-primary"
            >
              <MessageCircle className="size-4" strokeWidth={1.75} />
              {t('artistPublic.messageArtist', { name: displayName.split(' ')[0] })}
            </Link>
          </div>

          {/* About the Artist */}
          {artist.bio || profile?.craft_description ? (
            <div className="flex flex-col gap-3">
              <h3 className="font-(family-name:--font-display) text-[17px] font-bold text-ink">
                {t('artistPublic.aboutTheArtist')}
              </h3>
              <p className="text-[13px] leading-relaxed text-ink-muted">
                {artist.bio ?? profile?.craft_description}
              </p>
              <div className="flex items-center gap-3">
                <IconButton onClick={handleShare} label={t('artistPublic.shareProfile')}>
                  <Share2 className="size-4" strokeWidth={1.75} />
                </IconButton>
                <IconButton label={t('artistPublic.saveToFavorites')}>
                  <Heart className="size-4" strokeWidth={1.75} />
                </IconButton>
                <IconButton label={t('artistPublic.moreInfo')}>
                  <Info className="size-4" strokeWidth={1.75} />
                </IconButton>
              </div>
            </div>
          ) : null}

          {/* Studio Location */}
          <div className="flex flex-col gap-3 rounded-xl border border-[rgba(221,192,185,0.45)] bg-white p-4 shadow-[0_1px_2px_rgba(30,27,25,0.04)]">
            <span className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-ink-muted">
              {t('artistPublic.studioLocation')}
            </span>
            <MapTile governorate={artist.governorate} />
            <p className="text-[12.5px] font-semibold text-ink">
              {artist.governorate ?? t('artistPublic.noStudioLocation')}
            </p>
          </div>
        </aside>

        {/* Main */}
        <main className="flex flex-col gap-6">
          {/* Tabs */}
          <div
            role="tablist"
            className="flex items-center gap-8 border-b border-[rgba(221,192,185,0.45)]"
          >
            {tabs.map((entry) => {
              const isActive = tab === entry.key;
              return (
                <button
                  key={entry.key}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setTab(entry.key)}
                  className={cn(
                    'relative inline-flex shrink-0 items-center gap-2 pb-3 text-[14.5px] font-semibold transition-colors',
                    isActive ? 'text-primary' : 'text-ink-muted hover:text-ink',
                  )}
                >
                  <span>
                    {entry.label}
                    {entry.count !== null ? ` (${entry.count})` : ''}
                  </span>
                  {entry.pill ? (
                    <span
                      className={cn(
                        'rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em]',
                        entry.key === 'posts'
                          ? 'bg-[#f3dcd2] text-primary'
                          : 'bg-[#e3eceb] text-[#30666f]',
                      )}
                    >
                      {entry.pill}
                    </span>
                  ) : null}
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

          {/* Tab content */}
          {tab === 'products' ? (
            artist.products.length === 0 ? (
              <EmptyTab text={t('artistPublic.noProducts')} />
            ) : (
              <>
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                  {products.map((p) => (
                    <ProductTile key={p.id} product={p} locale={locale} currency={t('common.currency')} />
                  ))}
                </div>
                {artist.products.length > productsShown ? (
                  <div className="flex justify-center pt-2">
                    <button
                      type="button"
                      onClick={() => setProductsShown((n) => n + PAGE_PRODUCTS)}
                      className="inline-flex h-10 items-center rounded-full border border-[rgba(221,192,185,0.6)] bg-white px-5 text-[12px] font-semibold text-ink transition-colors hover:border-primary hover:text-primary"
                    >
                      {t('artistPublic.loadMoreArtworks')}
                    </button>
                  </div>
                ) : null}
              </>
            )
          ) : null}

          {tab === 'services' ? (
            artist.services.length === 0 ? (
              <EmptyTab text={t('artistPublic.noServices')} />
            ) : (
              <>
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                  {services.map((s) => (
                    <ServiceTile
                      key={s.id}
                      service={s}
                      locale={locale}
                      currency={t('common.currency')}
                      t={t}
                    />
                  ))}
                </div>
                {artist.services.length > servicesShown ? (
                  <div className="flex justify-center pt-2">
                    <button
                      type="button"
                      onClick={() => setServicesShown((n) => n + PAGE_SERVICES)}
                      className="inline-flex h-10 items-center rounded-full border border-[rgba(221,192,185,0.6)] bg-white px-5 text-[12px] font-semibold text-ink transition-colors hover:border-primary hover:text-primary"
                    >
                      {t('artistPublic.viewAllServices')}
                    </button>
                  </div>
                ) : null}
              </>
            )
          ) : null}

          {tab === 'posts' ? (
            !artistPosts || artistPosts.length === 0 ? (
              <EmptyTab text={t('artistPublic.postsPlaceholder')} />
            ) : (
              <>
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                  {artistPosts.slice(0, postsShown).map((p) => (
                    <FeedPostCard key={p.id} post={p} compact />
                  ))}
                </div>
                {artistPosts.length > postsShown ? (
                  <div className="flex justify-center pt-2">
                    <button
                      type="button"
                      onClick={() => setPostsShown((n) => n + PAGE_POSTS)}
                      className="inline-flex h-10 items-center rounded-full border border-[rgba(221,192,185,0.6)] bg-white px-5 text-[12px] font-semibold text-ink transition-colors hover:border-primary hover:text-primary"
                    >
                      {t('artistPublic.loadMorePosts')}
                    </button>
                  </div>
                ) : null}
              </>
            )
          ) : null}
          {tab === 'courses' ? <EmptyTab text={t('artistPublic.coursesPlaceholder')} /> : null}
        </main>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

function IconButton({
  children,
  label,
  onClick,
}: {
  children: React.ReactNode;
  label: string;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="flex size-9 items-center justify-center rounded-full border border-[rgba(221,192,185,0.5)] bg-white text-ink-muted transition-colors hover:border-primary hover:text-primary"
    >
      {children}
    </button>
  );
}

function MapTile({ governorate }: { governorate: string | null }) {
  return (
    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg bg-[linear-gradient(135deg,#f7e8e1_0%,#eed2c2_55%,#e3b69f_100%)]">
      <svg
        aria-hidden
        className="absolute inset-0 h-full w-full opacity-70"
        viewBox="0 0 200 150"
        fill="none"
        preserveAspectRatio="xMidYMid slice"
      >
        <path
          d="M0 90 L40 70 L80 95 L120 75 L160 100 L200 80 V150 H0 Z"
          fill="#9b3f25"
          opacity="0.35"
        />
        <path
          d="M0 110 L30 100 L70 120 L110 105 L150 125 L200 115 V150 H0 Z"
          fill="#7a3220"
          opacity="0.4"
        />
        <circle cx="110" cy="55" r="18" fill="#30666f" opacity="0.6" />
        <rect
          x="85"
          y="35"
          width="12"
          height="22"
          fill="#1e1b19"
          opacity="0.65"
        />
        <rect
          x="120"
          y="42"
          width="10"
          height="18"
          fill="#1e1b19"
          opacity="0.5"
        />
        <rect
          x="140"
          y="30"
          width="14"
          height="26"
          fill="#1e1b19"
          opacity="0.6"
        />
      </svg>
      <div className="absolute inset-x-0 bottom-2 flex justify-center">
        <span className="flex size-6 items-center justify-center rounded-full bg-primary text-white shadow-[0_2px_4px_rgba(0,0,0,0.2)]">
          <MapPin className="size-3.5" strokeWidth={2.25} />
        </span>
      </div>
      <span className="sr-only">{governorate ?? ''}</span>
    </div>
  );
}

function EmptyTab({ text }: { text: string }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-[rgba(221,192,185,0.6)] bg-white px-6 py-16 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-[#fbf2ee] text-primary">
        <Sparkles className="size-5" strokeWidth={1.5} />
      </span>
      <p className="text-[13px] text-ink-muted">{text}</p>
    </div>
  );
}

function PageSkeleton() {
  return (
    <div className="mx-auto flex w-full max-w-[1120px] flex-col gap-10 px-4 py-10 sm:px-6">
      <div className="h-56 animate-pulse rounded-xl bg-[#fbf2ee]/60" />
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[280px_1fr]">
        <div className="h-96 animate-pulse rounded-xl bg-[#fbf2ee]/60" />
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="aspect-[4/3] animate-pulse rounded-xl bg-[#fbf2ee]/60"
            />
          ))}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

function resolveLocalized(
  raw: LocalizedName | string | null | undefined,
  locale: string,
): string | null {
  if (!raw) return null;
  if (typeof raw === 'string') return raw;
  return (locale === 'ar' ? raw.ar : raw.en) ?? raw.en ?? raw.ar ?? null;
}

function ProductTile({
  product,
  locale,
  currency,
}: {
  product: PublicProduct;
  locale: string;
  currency: string;
}) {
  const nf = locale === 'ar' ? 'ar-EG' : 'en-US';
  const img =
    product.images.find((i) => i.is_primary) ?? product.images[0];
  const price = Number(product.price);

  return (
    <Link
      href={`/products/${product.id}`}
      className="group flex flex-col overflow-hidden rounded-xl border border-[rgba(221,192,185,0.35)] bg-white shadow-[0_1px_2px_rgba(30,27,25,0.04)] transition-shadow hover:shadow-[0_6px_18px_rgba(30,27,25,0.08)]"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-[#fbf2ee]">
        {img ? (
          <Image
            src={img.url}
            alt={product.title}
            fill
            className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            sizes="(max-width: 640px) 100vw, 50vw"
          />
        ) : null}
        <span className="absolute end-3 top-3 inline-flex items-center rounded-full bg-white px-3 py-1 text-[12.5px] font-bold text-ink shadow-[0_1px_2px_rgba(0,0,0,0.08)]">
          {currency} {price.toLocaleString(nf)}
        </span>
      </div>
      <div className="flex flex-col gap-1 p-5">
        <h3 className="font-(family-name:--font-display) text-[17px] font-bold leading-tight text-ink">
          {product.title}
        </h3>
        {product.description ? (
          <p className="line-clamp-2 text-[12.5px] italic leading-relaxed text-ink-muted">
            {product.description}
          </p>
        ) : null}
        <div className="mt-3 flex items-center justify-end">
          <span className="flex size-9 items-center justify-center rounded-full bg-[#fbf2ee] text-primary transition-colors group-hover:bg-primary group-hover:text-white">
            <ShoppingCart className="size-4" strokeWidth={1.75} />
          </span>
        </div>
      </div>
    </Link>
  );
}

function ServiceTile({
  service,
  locale,
  currency,
  t,
}: {
  service: PublicService;
  locale: string;
  currency: string;
  t: ReturnType<typeof useTranslations>;
}) {
  const nf = locale === 'ar' ? 'ar-EG' : 'en-US';
  const hero = service.images?.[0];
  const categoryName = resolveLocalized(service.category?.name, locale);
  const slug = service.category?.slug?.toLowerCase() ?? '';
  const min = service.price_min != null ? Number(service.price_min) : null;
  const max = service.price_max != null ? Number(service.price_max) : null;

  const categoryKind: 'workshop' | 'commission' | 'restoration' | 'consulting' | 'default' =
    /workshop|course|class/.test(slug)
      ? 'workshop'
      : /commission|custom|bespoke/.test(slug)
        ? 'commission'
        : /restor/.test(slug)
          ? 'restoration'
          : /consult/.test(slug)
            ? 'consulting'
            : 'default';

  const priceText = (() => {
    if (min == null) return t('artistPublic.byConsultation');
    const fmt = `${currency} ${min.toLocaleString(nf)}`;
    if (categoryKind === 'workshop') return t('artistPublic.priceWorkshop', { price: fmt });
    if (categoryKind === 'consulting') return t('artistPublic.priceHourly', { price: fmt });
    if (categoryKind === 'restoration' && min === 0) return t('artistPublic.byConsultation');
    if (max != null && max > min) {
      return `${currency} ${min.toLocaleString(nf)} – ${max.toLocaleString(nf)}`;
    }
    return `${t('artistPublic.priceDefault')} ${fmt}`;
  })();

  const actionLabel = (() => {
    switch (categoryKind) {
      case 'workshop':
        return t('artistPublic.actionBookNow');
      case 'commission':
        return t('artistPublic.actionInquire');
      case 'restoration':
        return t('artistPublic.actionGetQuote');
      case 'consulting':
        return t('artistPublic.actionBookTime');
      default:
        return t('artistPublic.actionBookNow');
    }
  })();

  return (
    <Link
      href={`/services/${service.id}`}
      className="group flex flex-col overflow-hidden rounded-xl border border-[rgba(221,192,185,0.35)] bg-white shadow-[0_1px_2px_rgba(30,27,25,0.04)] transition-shadow hover:shadow-[0_6px_18px_rgba(30,27,25,0.08)]"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-[#fbf2ee]">
        {hero ? (
          <Image
            src={hero.url}
            alt={service.title}
            fill
            className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            sizes="(max-width: 640px) 100vw, 50vw"
          />
        ) : null}
        {categoryName ? (
          <span className="absolute start-3 bottom-3 inline-flex items-center rounded-md bg-primary px-3 py-1 text-[10.5px] font-bold uppercase tracking-[0.14em] text-white shadow-[0_1px_2px_rgba(0,0,0,0.14)]">
            {categoryName}
          </span>
        ) : null}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-5">
        <h3 className="font-(family-name:--font-display) text-[17px] font-bold leading-tight text-ink">
          {service.title}
        </h3>
        {service.description ? (
          <p className="line-clamp-2 text-[12.5px] leading-relaxed text-ink-muted">
            {service.description}
          </p>
        ) : null}
        <div className="mt-auto flex items-end justify-between gap-3 pt-3">
          <span className="font-(family-name:--font-display) text-[15px] font-bold text-primary">
            {priceText}
          </span>
          <span className="inline-flex h-9 items-center rounded-md bg-[#30666f] px-4 text-[11.5px] font-bold uppercase tracking-[0.12em] text-white shadow-[0_1px_2px_rgba(0,0,0,0.08)] transition-colors group-hover:bg-[#255258]">
            {actionLabel}
          </span>
        </div>
      </div>
    </Link>
  );
}
