'use client';

import { useQuery } from '@tanstack/react-query';
import { useTranslations, useLocale } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { Plus } from 'lucide-react';
import api from '@/lib/axios';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/stores/authStore';
import type { ApiResponse } from '@/types/api';
import type { CommissionRequest } from '@/types/models';

const statusVariant: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
  pending: 'secondary', negotiating: 'default', accepted: 'default',
  declined: 'destructive', completed: 'default', disputed: 'destructive',
};

export default function CommissionsPage() {
  const t = useTranslations();
  const locale = useLocale();
  const { user } = useAuthStore();

  const { data: commissions, isLoading } = useQuery({
    queryKey: ['commissions'],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<CommissionRequest[]>>('/commissions');
      return data.data;
    },
    enabled: !!user,
  });

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">{t('commissions.title')}</h1>
        {user?.role === 'buyer' && (
          <Link href="/commissions/new" className={cn(buttonVariants())}>
            <Plus size={16} className="me-2" />{t('commissions.new')}
          </Link>
        )}
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-20 bg-muted rounded-xl animate-pulse" />
          ))}
        </div>
      ) : (commissions ?? []).length === 0 ? (
        <p className="text-center text-muted-foreground py-20">{t('common.noResults')}</p>
      ) : (
        <div className="space-y-3">
          {(commissions ?? []).map((c) => (
            <Link key={c.id} href={`/commissions/${c.id}`} className="block">
              <div className="rounded-xl border p-4 hover:shadow-sm transition-shadow space-y-2">
                <div className="flex items-start justify-between">
                  <h3 className="font-medium">{c.title}</h3>
                  <Badge variant={statusVariant[c.status] ?? 'default'}>
                    {t(`commissions.${c.status}`)}
                  </Badge>
                </div>
                <div className="flex gap-4 text-sm text-muted-foreground">
                  {c.budget_min && c.budget_max && (
                    <span>{c.budget_min.toLocaleString(locale === 'ar' ? 'ar-EG' : 'en-US')} – {c.budget_max.toLocaleString(locale === 'ar' ? 'ar-EG' : 'en-US')} {t('common.currency')}</span>
                  )}
                  {c.deadline && <span>{t('commissions.deadline')}: {new Date(c.deadline).toLocaleDateString(locale === 'ar' ? 'ar-EG' : 'en-US')}</span>}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
