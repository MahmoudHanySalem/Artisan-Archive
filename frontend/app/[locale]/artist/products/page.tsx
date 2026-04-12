'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import Image from 'next/image';
import { Link } from '@/i18n/navigation';
import { Plus, Edit, Trash2 } from 'lucide-react';
import api from '@/lib/axios';
import { Button, buttonVariants } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { ApiResponse } from '@/types/api';
import type { Product } from '@/types/models';
import type { ApiError } from '@/types/api';

export default function ArtistProductsPage() {
  const t = useTranslations();
  const queryClient = useQueryClient();

  const { data: products, isLoading } = useQuery({
    queryKey: ['artist-products'],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<Product[]>>('/artist/products');
      return data.data;
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.delete(`/products/${id}`),
    onSuccess: () => {
      toast.success(t('artist.productDeleted'));
      queryClient.invalidateQueries({ queryKey: ['artist-products'] });
    },
    onError: (e: ApiError) => toast.error(e.response?.data?.message ?? t('errors.serverError')),
  });

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">{t('artist.myProducts')}</h1>
        <Link href="/artist/products/new" className={cn(buttonVariants())}>
          <Plus size={16} className="me-2" />{t('artist.addProduct')}
        </Link>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-20 bg-muted rounded-xl animate-pulse" />
          ))}
        </div>
      ) : (products ?? []).length === 0 ? (
        <p className="text-center text-muted-foreground py-20">{t('common.noResults')}</p>
      ) : (
        <div className="space-y-3">
          {(products ?? []).map((p) => {
            const img = p.images?.find((i) => i.is_primary) ?? p.images?.[0];
            return (
              <div key={p.id} className="flex items-center gap-4 rounded-xl border p-4">
                <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-muted">
                  {img && (
                    <Image
                      src={img.url}
                      alt={p.title}
                      fill
                      className="object-cover"
                    />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate">{p.title}</p>
                  <p className="text-sm text-muted-foreground">
                    {p.price.toLocaleString()} {t('common.currency')} · {t('artist.stock')}: {p.stock}
                  </p>
                </div>
                <Badge variant={p.status === 'active' ? 'default' : 'secondary'}>{t(`artist.${p.status}`)}</Badge>
                <div className="flex gap-2">
                  <Link
                    href={`/artist/products/${p.id}/edit`}
                    className={cn(buttonVariants({ variant: 'ghost', size: 'icon' }))}
                  >
                    <Edit size={16} />
                  </Link>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-destructive"
                    onClick={() => deleteMutation.mutate(p.id)}
                  >
                    <Trash2 size={16} />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
