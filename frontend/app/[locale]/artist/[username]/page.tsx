'use client';

import { use, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import Image from 'next/image';
import { MapPin, Palette, Sparkles } from 'lucide-react';

import { Link } from '@/i18n/navigation';
import api from '@/lib/axios';
import Container from '@/components/shared/Container';
import TabsNav from '@/components/shared/TabsNav';
import StatusPill from '@/components/shared/StatusPill';
import EmptyState from '@/components/shared/EmptyState';
import ProductCard from '@/components/shared/ProductCard';
import ServiceCard from '@/components/shared/ServiceCard';
import StarRating from '@/components/shared/StarRating';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { ApiResponse } from '@/types/api';
import type { Product, ArtistService } from '@/types/models';

interface ArtistPublicProfile {
  id: number;
  name: string;
  username: string;
  avatar?: string;
  bio?: string;
  governorate?: string;
  average_rating: number;
  total_reviews: number;
  artist_profile?: {
    craft_description?: string;
    commission_status: 'open' | 'closed';
    specialties?: string[];
  };
  products: Product[];
  services: ArtistService[];
}

type TabValue = 'products' | 'services';

export default function ArtistProfilePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = use(params);
  const t = useTranslations();
  const [tab, setTab] = useState<TabValue>('products');

  const { data: artist, isLoading } = useQuery({
    queryKey: ['artist-public', username],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<ArtistPublicProfile>>(
        `/artists/${username}`
      );
      return data.data;
    },
  });

  if (isLoading) {
    return (
      <Container>
        <div className="flex flex-col gap-8 py-10">
          <div className="h-40 animate-pulse rounded-lg bg-muted/60" />
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-60 animate-pulse rounded-lg bg-muted/60"
              />
            ))}
          </div>
        </div>
      </Container>
    );
  }

  if (!artist) {
    return (
      <Container>
        <div className="py-20">
          <EmptyState
            icon={<Sparkles size={24} strokeWidth={1.75} />}
            title={t('common.noResults')}
          />
        </div>
      </Container>
    );
  }

  const openForCommissions =
    artist.artist_profile?.commission_status === 'open';
  const specialties = artist.artist_profile?.specialties ?? [];

  return (
    <Container>
      <div className="flex flex-col gap-10 py-10">
        <section className="flex flex-col gap-6 rounded-lg border border-border/60 bg-card p-6 shadow-card sm:p-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:gap-6">
            <div className="shrink-0">
              {artist.avatar ? (
                <Image
                  src={`${process.env.NEXT_PUBLIC_STORAGE_URL}/${artist.avatar}`}
                  alt={artist.name}
                  width={96}
                  height={96}
                  className="size-24 rounded-full border-4 border-[#fbf2ee] object-cover"
                />
              ) : (
                <div className="flex size-24 items-center justify-center rounded-full border-4 border-[#fbf2ee] bg-[#fbf2ee] text-3xl font-bold text-primary">
                  {artist.name.charAt(0)}
                </div>
              )}
            </div>

            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="heading-display text-2xl text-ink sm:text-3xl">
                  {artist.name}
                </h1>
                {artist.artist_profile ? (
                  <StatusPill tone={openForCommissions ? 'success' : 'neutral'}>
                    {openForCommissions
                      ? t('artist.acceptsCommissions')
                      : t('artist.closedForCommissions')}
                  </StatusPill>
                ) : null}
              </div>
              <p className="text-sm text-ink-muted">@{artist.username}</p>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-muted">
                {artist.governorate ? (
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="size-4" />
                    {artist.governorate}
                  </span>
                ) : null}
                {artist.total_reviews > 0 ? (
                  <span className="inline-flex items-center gap-2">
                    <StarRating value={Math.round(artist.average_rating)} size={14} />
                    <span className="text-xs">
                      {artist.average_rating.toFixed(1)} · {artist.total_reviews}{' '}
                      {t('products.reviews')}
                    </span>
                  </span>
                ) : null}
              </div>

              {artist.bio ? (
                <p className="mt-1 text-sm leading-relaxed text-ink">
                  {artist.bio}
                </p>
              ) : null}
            </div>

            {openForCommissions ? (
              <Link
                href={`/commissions/new?artist=${artist.id}`}
                className={cn(buttonVariants({ size: 'sm' }), 'gap-1.5')}
              >
                <Palette className="size-4" />
                {t('artist.requestCommission')}
              </Link>
            ) : null}
          </div>

          {artist.artist_profile?.craft_description ? (
            <div className="flex flex-col gap-2 rounded-md bg-[#fbf2ee]/70 p-4">
              <p className="label-caps">{t('artist.aboutArtisan')}</p>
              <p className="text-sm leading-relaxed text-ink">
                {artist.artist_profile.craft_description}
              </p>
            </div>
          ) : null}

          {specialties.length > 0 ? (
            <div className="flex flex-col gap-2">
              <p className="label-caps">{t('artist.specialties')}</p>
              <div className="flex flex-wrap gap-2">
                {specialties.map((s) => (
                  <span
                    key={s}
                    className="inline-flex items-center rounded-full border border-border/70 bg-background px-3 py-1 text-xs font-medium text-ink"
                  >
                    {s}
                  </span>
                ))}
              </div>
            </div>
          ) : null}
        </section>

        <section className="flex flex-col gap-6">
          <TabsNav
            items={[
              {
                value: 'products',
                label: t('artist.artisanProducts'),
                count: artist.products.length,
              },
              {
                value: 'services',
                label: t('artist.artisanServices'),
                count: artist.services.length,
              },
            ]}
            active={tab}
            onChange={(v) => setTab(v as TabValue)}
          />

          {tab === 'products' ? (
            artist.products.length === 0 ? (
              <EmptyState
                icon={<Sparkles size={24} strokeWidth={1.75} />}
                title={t('common.noResults')}
              />
            ) : (
              <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
                {artist.products.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            )
          ) : artist.services.length === 0 ? (
            <EmptyState
              icon={<Palette size={24} strokeWidth={1.75} />}
              title={t('common.noResults')}
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
              {artist.services.map((s) => (
                <ServiceCard key={s.id} service={s} />
              ))}
            </div>
          )}
        </section>
      </div>
    </Container>
  );
}
