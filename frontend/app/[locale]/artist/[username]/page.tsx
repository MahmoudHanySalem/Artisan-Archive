'use client';

import { use } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import Image from 'next/image';
import { Link } from '@/i18n/navigation';
import api from '@/lib/axios';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import ProductCard from '@/components/shared/ProductCard';
import ServiceCard from '@/components/shared/ServiceCard';
import StarRating from '@/components/shared/StarRating';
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

export default function ArtistProfilePage({ params }: { params: Promise<{ username: string }> }) {
  const { username } = use(params);
  const t = useTranslations();

  const { data: artist, isLoading } = useQuery({
    queryKey: ['artist-public', username],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<ArtistPublicProfile>>(`/artists/${username}`);
      return data.data;
    },
  });

  if (isLoading) {
    return <div className="flex justify-center p-20"><p className="text-muted-foreground">{t('common.loading')}</p></div>;
  }

  if (!artist) {
    return <div className="flex justify-center p-20"><p className="text-muted-foreground">{t('common.noResults')}</p></div>;
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 space-y-8">
      {/* Profile header */}
      <div className="flex items-start gap-5">
        <div className="shrink-0">
          {artist.avatar ? (
            <Image
              src={`${process.env.NEXT_PUBLIC_STORAGE_URL}/${artist.avatar}`}
              alt={artist.name}
              width={80}
              height={80}
              className="rounded-full object-cover"
            />
          ) : (
            <div className="h-20 w-20 rounded-full bg-muted flex items-center justify-center text-2xl font-bold">
              {artist.name.charAt(0)}
            </div>
          )}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-2xl font-bold">{artist.name}</h1>
            {artist.artist_profile && (
              <Badge variant={artist.artist_profile.commission_status === 'open' ? 'default' : 'secondary'}>
                {artist.artist_profile.commission_status === 'open' ? t('artist.acceptsCommissions') : t('artist.closedForCommissions')}
              </Badge>
            )}
          </div>
          {artist.governorate && (
            <p className="text-sm text-muted-foreground">{artist.governorate}</p>
          )}
          <div className="flex items-center gap-2 mt-1">
            <StarRating value={Math.round(artist.average_rating)} size={16} />
            <span className="text-sm text-muted-foreground">
              ({artist.total_reviews} {t('products.reviews')})
            </span>
          </div>
          {artist.bio && <p className="text-sm mt-2">{artist.bio}</p>}
        </div>
        {artist.artist_profile?.commission_status === 'open' && (
          <Link
            href={`/commissions/new?artist=${artist.id}`}
            className={cn(buttonVariants())}
          >
            {t('artist.requestCommission')}
          </Link>
        )}
      </div>

      {/* Craft description */}
      {artist.artist_profile?.craft_description && (
        <div className="rounded-lg border p-4 bg-muted/40">
          <h2 className="font-semibold mb-2">{t('artist.aboutArtisan')}</h2>
          <p className="text-sm">{artist.artist_profile.craft_description}</p>
        </div>
      )}

      {/* Specialties */}
      {(artist.artist_profile?.specialties ?? []).length > 0 && (
        <div>
          <h2 className="font-semibold mb-3">{t('artist.specialties')}</h2>
          <div className="flex flex-wrap gap-2">
            {artist.artist_profile!.specialties!.map((s) => (
              <Badge key={s} variant="outline">{s}</Badge>
            ))}
          </div>
        </div>
      )}

      {/* Services */}
      {(artist.services ?? []).length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold">{t('artist.artisanServices')}</h2>
            <Link
              href={`/services?artist_id=${artist.id}`}
              className="text-sm text-primary hover:underline"
            >
              {t('artist.viewAllServices')}
            </Link>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {artist.services.map((s) => <ServiceCard key={s.id} service={s} />)}
          </div>
        </div>
      )}

      {/* Products */}
      <div>
        <h2 className="text-xl font-semibold mb-4">{t('artist.artisanProducts')}</h2>
        {artist.products.length === 0 ? (
          <p className="text-muted-foreground text-sm">{t('common.noResults')}</p>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {artist.products.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        )}
      </div>

      {/* R3 stub */}
      <div className="rounded-lg border border-dashed p-6 text-center">
        <p className="text-muted-foreground text-sm">{t('artist.coursesComingSoon')}</p>
      </div>
    </div>
  );
}
