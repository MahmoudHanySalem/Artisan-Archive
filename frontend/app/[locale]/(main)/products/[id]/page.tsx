'use client';

import { use, useState, useEffect } from 'react';
import Image from 'next/image';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations, useLocale } from 'next-intl';
import { toast } from 'sonner';
import { Link } from '@/i18n/navigation';
import { MessageCircle, X, ZoomIn, Truck, Clock } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import api from '@/lib/axios';
import { useCart } from '@/hooks/useCart';
import { useAuthStore } from '@/stores/authStore';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import StarRating from '@/components/shared/StarRating';
import type { ApiResponse } from '@/types/api';
import type { Product, ProductReview } from '@/types/models';
import type { ApiError } from '@/types/api';

export default function ProductDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const t = useTranslations();
  const locale = useLocale();
  const queryClient = useQueryClient();
  const { addItem, isAdding } = useCart();
  const { user } = useAuthStore();
  const [selectedImage, setSelectedImage] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setLightboxOpen(false); };
    if (lightboxOpen) document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [lightboxOpen]);

  const { data: product, isLoading } = useQuery({
    queryKey: ['product', id],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<Product>>(`/products/${id}`);
      return data.data;
    },
  });

  const { data: reviews } = useQuery({
    queryKey: ['product-reviews', id],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<ProductReview[]>>(`/products/${id}/reviews`);
      return data.data;
    },
  });

  const reviewMutation = useMutation({
    mutationFn: (payload: { rating: number; comment: string }) =>
      api.post(`/products/${id}/reviews`, payload),
    onSuccess: () => {
      toast.success(t('products.reviewSuccess'));
      setReviewComment('');
      setReviewRating(5);
      queryClient.invalidateQueries({ queryKey: ['product-reviews', id] });
    },
    onError: (err: ApiError) => toast.error(err.response?.data?.message ?? t('errors.serverError')),
  });

  if (isLoading || !product) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 animate-pulse">
          <div className="aspect-square rounded-xl bg-muted" />
          <div className="space-y-4">
            <div className="h-8 bg-muted rounded w-3/4" />
            <div className="h-6 bg-muted rounded w-1/4" />
            <div className="h-24 bg-muted rounded" />
          </div>
        </div>
      </div>
    );
  }

  const images = product.images ?? [];
  const primaryImg = images[selectedImage] ?? images[0];
  const categoryName = product.category?.name
    ? (typeof product.category.name === 'string' ? product.category.name : (product.category.name[locale] ?? product.category.name.en))
    : '';

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-12">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Images */}
        <div className="space-y-3">
          <div
            className="relative aspect-square overflow-hidden rounded-xl bg-muted cursor-zoom-in group"
            onClick={() => primaryImg && setLightboxOpen(true)}
          >
            {primaryImg ? (
              <>
                <Image
                  src={primaryImg.url}
                  alt={product.title}
                  fill
                  className="object-contain"
                  sizes="(max-width: 768px) 100vw, 50vw"
                  priority
                />
                <div className="absolute inset-0 flex items-center justify-center bg-black/0 group-hover:bg-black/10 transition-colors">
                  <ZoomIn size={32} className="text-white drop-shadow opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
              </>
            ) : (
              <div className="flex h-full items-center justify-center text-muted-foreground">No image</div>
            )}
          </div>
          {images.length > 1 && (
            <div className="flex gap-2 overflow-x-auto">
              {images.map((img, i) => (
                <button
                  key={img.id}
                  onClick={() => setSelectedImage(i)}
                  className={`relative h-16 w-16 flex-shrink-0 overflow-hidden rounded-lg border-2 ${i === selectedImage ? 'border-primary' : 'border-transparent'}`}
                >
                  <Image
                    src={img.url}
                    alt=""
                    fill
                    className="object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Lightbox */}
        {lightboxOpen && primaryImg && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm"
            onClick={() => setLightboxOpen(false)}
          >
            <button
              className="absolute top-4 end-4 text-white hover:text-gray-300 transition-colors"
              onClick={() => setLightboxOpen(false)}
            >
              <X size={32} />
            </button>
            <div
              className="relative max-w-[90vw] max-h-[90vh]"
              onClick={(e) => e.stopPropagation()}
            >
              <img
                src={primaryImg.url}
                alt={product.title}
                className="max-w-[90vw] max-h-[90vh] object-contain rounded-lg"
              />
            </div>
          </div>
        )}

        {/* Info */}
        <div className="space-y-4">
          {categoryName && (
            <Link href={`/products?category=${product.category?.slug}`} className="text-sm text-muted-foreground hover:underline">
              {categoryName}
            </Link>
          )}
          <h1 className="text-3xl font-bold">{product.title}</h1>

          <div className="flex items-center gap-2">
            <StarRating value={product.average_rating} size={18} />
            <span className="text-sm text-muted-foreground">({product.total_reviews} {t('products.reviews')})</span>
          </div>

          <p className="text-3xl font-bold text-primary">
            {product.price.toLocaleString(locale === 'ar' ? 'ar-EG' : 'en-US')} {t('common.currency')}
          </p>

          {product.description && (
            <p className="text-muted-foreground leading-relaxed">{product.description}</p>
          )}

          {product.artist && (
            <div className="flex items-center gap-2 text-sm">
              <span className="text-muted-foreground">{t('products.artist')}:</span>
              <Link
                href={`/artist/${product.artist.username}`}
                className="font-medium text-primary hover:underline"
              >
                {product.artist.name}
              </Link>
            </div>
          )}

          {/* Shipping & delivery info */}
          <div className="rounded-lg border bg-muted/40 p-3 space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t('products.shippingInfo')}</p>
            <div className="flex items-center gap-2 text-sm">
              <Truck size={15} className="text-muted-foreground shrink-0" />
              {product.shipping_cost === 0
                ? <span className="text-green-600 font-medium">{t('products.freeShipping')}</span>
                : <span>{t('products.shippingCost', { cost: product.shipping_cost.toLocaleString(locale === 'ar' ? 'ar-EG' : 'en-US') })}</span>
              }
            </div>
            {product.delivery_days && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Clock size={15} className="shrink-0" />
                <span>{t('products.deliveryDays', { days: product.delivery_days })}</span>
              </div>
            )}
          </div>

          <div className="flex gap-3 pt-2">
            <Button
              size="lg"
              className="flex-1"
              disabled={product.stock === 0 || isAdding}
              onClick={async () => {
                if (!user) { toast.error(t('errors.unauthorized')); return; }
                try {
                  await addItem({ product_id: product.id, quantity: 1 });
                  toast.success(t('products.addToCart'));
                } catch (err) {
                  toast.error((err as ApiError).response?.data?.message ?? t('errors.serverError'));
                }
              }}
            >
              {product.stock === 0 ? t('products.outOfStock') : t('products.addToCart')}
            </Button>
            {user && product.artist_id !== user.id && (
              <Link
                href={`/chat?artist=${product.artist_id}`}
                className={cn(buttonVariants({ variant: 'outline', size: 'lg' }))}
              >
                <MessageCircle size={18} />
              </Link>
            )}
          </div>

          <p className="text-xs text-muted-foreground">
            {product.stock > 0 ? t('products.inStock', { count: product.stock }) : t('products.outOfStock')}
          </p>
        </div>
      </div>

      {/* Reviews */}
      <section className="space-y-6">
        <h2 className="text-xl font-semibold">{t('products.reviews')}</h2>

        {user && user.role === 'buyer' && (
          <div className="rounded-xl border p-4 space-y-3">
            <h3 className="font-medium">{t('products.addReview')}</h3>
            <div className="flex items-center gap-2">
              <span className="text-sm">{t('products.yourRating')}:</span>
              <StarRating value={reviewRating} onChange={setReviewRating} size={20} />
            </div>
            <Textarea
              placeholder={t('products.yourComment')}
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              rows={3}
            />
            <Button
              onClick={() => reviewMutation.mutate({ rating: reviewRating, comment: reviewComment })}
              disabled={reviewMutation.isPending}
              size="sm"
            >
              {t('common.submit')}
            </Button>
          </div>
        )}

        <div className="space-y-4">
          {(reviews ?? []).length === 0 ? (
            <p className="text-muted-foreground text-sm">{t('common.noResults')}</p>
          ) : (
            (reviews ?? []).map((r) => (
              <div key={r.id} className="rounded-lg border p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-sm">{r.buyer?.name ?? t('products.anonymous')}</span>
                  <StarRating value={r.rating} size={14} />
                </div>
                {r.comment && <p className="text-sm text-muted-foreground">{r.comment}</p>}
                <p className="text-xs text-muted-foreground">
                  {new Date(r.created_at).toLocaleDateString(locale === 'ar' ? 'ar-EG' : 'en-US')}
                </p>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
