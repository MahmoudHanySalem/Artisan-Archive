'use client';

import Image from 'next/image';
import { ShoppingCart } from 'lucide-react';
import { useTranslations, useLocale } from 'next-intl';
import { toast } from 'sonner';
import { Link } from '@/i18n/navigation';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import StarRating from './StarRating';
import { useCart } from '@/hooks/useCart';
import { useAuthStore } from '@/stores/authStore';
import type { Product } from '@/types/models';
import type { ApiError } from '@/types/api';

interface ProductCardProps {
  product: Product;
}

export default function ProductCard({ product }: ProductCardProps) {
  const t = useTranslations();
  const locale = useLocale();
  const { addItem, isAdding } = useCart();
  const token = useAuthStore((s) => s.token);

  const primaryImage = product.images?.find((i: { is_primary: boolean }) => i.is_primary) ?? product.images?.[0];
  const categoryName = product.category?.name
    ? (typeof product.category.name === 'string' ? product.category.name : (product.category.name[locale] ?? product.category.name.en))
    : '';

  const handleAddToCart = async (e: React.MouseEvent) => {
    e.preventDefault();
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
    <Link href={`/products/${product.id}`} className="group block">
      <div className="overflow-hidden rounded-xl border bg-card shadow-sm transition-shadow hover:shadow-md">
        <div className="relative aspect-square overflow-hidden bg-muted">
          {primaryImage ? (
            <Image
              src={primaryImage.url}
              alt={product.title}
              fill
              className="object-cover transition-transform duration-300 group-hover:scale-105"
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-muted-foreground text-sm">
              No image
            </div>
          )}
          {product.stock === 0 && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/40">
              <Badge variant="secondary">{t('products.outOfStock')}</Badge>
            </div>
          )}
        </div>

        <div className="p-3 space-y-2">
          {categoryName && (
            <p className="text-xs text-muted-foreground">{categoryName}</p>
          )}
          <h3 className="font-medium text-sm leading-tight line-clamp-2">{product.title}</h3>

          <div className="flex items-center gap-1">
            <StarRating value={product.average_rating} size={12} />
            <span className="text-xs text-muted-foreground">({product.total_reviews})</span>
          </div>

          <div className="flex items-center justify-between">
            <p className="font-semibold">
              {product.price.toLocaleString(locale === 'ar' ? 'ar-EG' : 'en-US')} {t('common.currency')}
            </p>
            <Button
              size="sm"
              variant="outline"
              disabled={product.stock === 0 || isAdding}
              onClick={handleAddToCart}
              className="h-8 w-8 p-0"
            >
              <ShoppingCart size={14} />
            </Button>
          </div>
        </div>
      </div>
    </Link>
  );
}
