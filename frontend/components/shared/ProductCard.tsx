'use client';

import * as React from 'react';
import Image from 'next/image';
import { useTranslations, useLocale } from 'next-intl';
import { toast } from 'sonner';

import { Link } from '@/i18n/navigation';
import { Button } from '@/components/ui/button';
import StarRating from './StarRating';
import FavoriteButton from './FavoriteButton';
import { useCart } from '@/hooks/useCart';
import { useFavoriteIds, useToggleFavorite } from '@/hooks/useFavorites';
import { useAuthStore } from '@/stores/authStore';
import { cn } from '@/lib/utils';
import type { Product } from '@/types/models';
import type { ApiError } from '@/types/api';

interface ProductCardProps {
  product: Product;
  className?: string;
}

export default function ProductCard({
  product,
  className,
}: ProductCardProps) {
  const t = useTranslations();
  const locale = useLocale();
  const { addItem, isAdding } = useCart();
  const token = useAuthStore((s) => s.token);
  const { data: favoriteIds } = useFavoriteIds();
  const toggleFavorite = useToggleFavorite();
  const isFavorite =
    favoriteIds?.product_ids?.includes(product.id) ?? false;

  const primaryImage =
    product.images?.find((i: { is_primary: boolean }) => i.is_primary) ??
    product.images?.[0];

  const categoryName = product.category?.name
    ? typeof product.category.name === 'string'
      ? product.category.name
      : product.category.name[locale as 'ar' | 'en'] ??
        product.category.name.en
    : '';

  const priceFormatted = product.price.toLocaleString(
    locale === 'ar' ? 'ar-EG' : 'en-US'
  );

  const handleAddToCart = async (e: React.MouseEvent) => {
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
      const error = err as ApiError;
      toast.error(error.response?.data?.message ?? t('errors.serverError'));
    }
  };

  return (
    <Link
      href={`/products/${product.id}`}
      className={cn(
        'group flex flex-col overflow-hidden rounded-lg border border-border/60 bg-card shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg',
        className
      )}
    >
      <div className="relative aspect-square overflow-hidden bg-muted">
        {primaryImage ? (
          <Image
            src={primaryImage.url}
            alt={product.title}
            fill
            className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-ink-muted">
            —
          </div>
        )}

        {token ? (
          <div className="absolute top-3 inset-e-3">
            <FavoriteButton
              active={isFavorite}
              disabled={toggleFavorite.isPending}
              onToggle={() =>
                toggleFavorite.mutate({ type: 'product', id: product.id })
              }
              size="sm"
              variant="floating"
            />
          </div>
        ) : null}

        {product.stock === 0 ? (
          <div className="absolute inset-x-0 bottom-0 bg-[#1e1b19]/70 py-1.5 text-center text-[11px] font-semibold uppercase tracking-widest text-white">
            {t('products.outOfStock')}
          </div>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col gap-2 p-4">
        {categoryName ? (
          <span className="label-caps text-ink-muted">{categoryName}</span>
        ) : null}

        <h3 className="line-clamp-2 font-(family-name:--font-display) text-[15px] font-bold leading-tight text-ink">
          {product.title}
        </h3>

        <div className="flex items-center gap-1.5 text-xs text-ink-muted">
          <StarRating value={product.average_rating} size={12} />
          <span>({product.total_reviews})</span>
        </div>

        <div className="mt-auto flex items-end justify-between pt-2">
          <p className="font-(family-name:--font-display) text-lg font-bold text-primary">
            {priceFormatted}
            <span className="ms-1 text-xs font-semibold text-ink-muted">
              {t('common.currency')}
            </span>
          </p>
          <Button
            size="sm"
            variant="outline"
            disabled={product.stock === 0 || isAdding}
            onClick={handleAddToCart}
            className="h-9 px-3 text-xs"
          >
            {t('products.addToCart')}
          </Button>
        </div>
      </div>
    </Link>
  );
}
