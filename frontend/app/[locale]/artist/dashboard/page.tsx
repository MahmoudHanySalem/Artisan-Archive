'use client';

import { useQuery } from '@tanstack/react-query';
import { useTranslations, useLocale } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { Package, TrendingUp, ClipboardList, Wallet, Briefcase } from 'lucide-react';
import api from '@/lib/axios';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/stores/authStore';
import type { ApiResponse } from '@/types/api';
import type { Wallet as WalletType, Product, CommissionRequest, ArtistService } from '@/types/models';

export default function ArtistDashboardPage() {
  const t = useTranslations();
  const locale = useLocale();
  const { user } = useAuthStore();

  const { data: wallet } = useQuery({
    queryKey: ['wallet'],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<WalletType>>('/wallet');
      return data.data;
    },
  });

  const { data: productCount } = useQuery({
    queryKey: ['artist-products-count'],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<Product[]>>('/artist/products');
      return data.meta?.pagination?.total ?? (data.data as Product[] | undefined)?.length ?? 0;
    },
  });

  const { data: commissionCount } = useQuery({
    queryKey: ['artist-commissions-count'],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<CommissionRequest[]>>('/commissions');
      return data.meta?.pagination?.total ?? (data.data as CommissionRequest[] | undefined)?.length ?? 0;
    },
  });

  const { data: serviceCount } = useQuery({
    queryKey: ['artist-services-count'],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<ArtistService[]>>('/artist/services');
      return (data.data as ArtistService[] | undefined)?.length ?? 0;
    },
  });

  const stats = [
    { icon: Wallet, label: t('wallet.available'), value: `${wallet?.available_balance?.toLocaleString(locale === 'ar' ? 'ar-EG' : 'en-US') ?? '0'} ${t('common.currency')}`, href: '/artist/wallet' },
    { icon: TrendingUp, label: t('wallet.pending'), value: `${wallet?.pending_balance?.toLocaleString(locale === 'ar' ? 'ar-EG' : 'en-US') ?? '0'} ${t('common.currency')}`, href: '/artist/wallet' },
    { icon: Package, label: t('artist.myProducts'), value: productCount ?? '—', href: '/artist/products' },
    { icon: Briefcase, label: t('services.myServices'), value: serviceCount ?? '—', href: '/artist/services' },
    { icon: ClipboardList, label: t('artist.commissionRequests'), value: commissionCount ?? '—', href: '/commissions' },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t('artist.dashboard')}</h1>
        <Link href="/artist/products/new" className={cn(buttonVariants())}>
          {t('artist.addProduct')}
        </Link>
      </div>

      <p className="text-muted-foreground">{t('artist.welcome', { name: user?.name ?? '' })}</p>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {stats.map((stat) => (
          <Link key={stat.label} href={stat.href}>
            <Card className="hover:shadow-md transition-shadow cursor-pointer">
              <CardHeader className="pb-2 flex flex-row items-center justify-between">
                <CardTitle className="text-sm font-medium text-muted-foreground">{stat.label}</CardTitle>
                <stat.icon size={16} className="text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{stat.value}</p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
