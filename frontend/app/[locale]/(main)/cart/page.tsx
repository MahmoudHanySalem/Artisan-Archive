'use client';

import Image from 'next/image';
import { Minus, Plus, Trash2 } from 'lucide-react';
import { useTranslations, useLocale } from 'next-intl';
import { toast } from 'sonner';
import { Link } from '@/i18n/navigation';
import { useCart } from '@/hooks/useCart';
import { Button, buttonVariants } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import type { ApiError } from '@/types/api';

export default function CartPage() {
  const t = useTranslations();
  const locale = useLocale();
  const { cart, isLoading, updateItem, removeItem } = useCart();
  const items = cart?.items ?? [];

  if (isLoading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-8 animate-pulse space-y-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="h-24 bg-muted rounded-xl" />
        ))}
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] gap-4">
        <p className="text-xl text-muted-foreground">{t('cart.empty')}</p>
        <Link href="/products" className={cn(buttonVariants())}>
          {t('cart.continueShopping')}
        </Link>
      </div>
    );
  }

  const total = cart?.total ?? items.reduce((sum, item) => sum + (item.product?.price ?? 0) * item.quantity, 0);

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="text-2xl font-bold mb-6">{t('cart.title')}</h1>

      <div className="space-y-4">
        {items.map((item) => {
          const img = item.product?.primary_image;
          return (
            <div key={item.id} className="flex gap-4 rounded-xl border p-4">
              <div className="relative h-20 w-20 flex-shrink-0 overflow-hidden rounded-lg bg-muted">
                {img && (
                  <Image
                    src={img}
                    alt={item.product?.title ?? ''}
                    fill
                    className="object-cover"
                  />
                )}
              </div>

              <div className="flex flex-1 flex-col justify-between">
                <div className="flex justify-between">
                  <Link href={`/products/${item.product_id}`} className="font-medium hover:underline line-clamp-1">
                    {item.product?.title}
                  </Link>
                  <button
                    onClick={async () => {
                      try { await removeItem(item.id); }
                      catch (e) { toast.error((e as ApiError).response?.data?.message ?? t('errors.serverError')); }
                    }}
                    className="text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        if (item.quantity > 1) updateItem({ itemId: item.id, quantity: item.quantity - 1 });
                      }}
                      disabled={item.quantity <= 1}
                      className="rounded border p-1 hover:bg-muted disabled:opacity-40"
                    >
                      <Minus size={12} />
                    </button>
                    <span className="w-8 text-center text-sm">{item.quantity}</span>
                    <button
                      onClick={() => {
                        const maxStock = item.product?.stock ?? 99;
                        if (item.quantity < maxStock) updateItem({ itemId: item.id, quantity: item.quantity + 1 });
                      }}
                      disabled={item.quantity >= (item.product?.stock ?? 99)}
                      className="rounded border p-1 hover:bg-muted disabled:opacity-40"
                    >
                      <Plus size={12} />
                    </button>
                  </div>
                  <p className="font-semibold">
                    {((item.product?.price ?? 0) * item.quantity).toLocaleString(locale === 'ar' ? 'ar-EG' : 'en-US')} {t('common.currency')}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <Separator className="my-6" />

      <div className="space-y-4">
        <div className="flex justify-between text-lg font-semibold">
          <span>{t('cart.total')}</span>
          <span>{total.toLocaleString(locale === 'ar' ? 'ar-EG' : 'en-US')} {t('common.currency')}</span>
        </div>
        <Link href="/checkout" className={cn(buttonVariants({ size: 'lg' }), 'w-full justify-center')}>
          {t('cart.checkout')}
        </Link>
        <Link href="/products" className={cn(buttonVariants({ variant: 'outline', size: 'lg' }), 'w-full justify-center')}>
          {t('cart.continueShopping')}
        </Link>
      </div>
    </div>
  );
}
