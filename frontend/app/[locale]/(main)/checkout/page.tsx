'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslations, useLocale } from 'next-intl';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/axios';
import { useCart } from '@/hooks/useCart';
import { useCartStore } from '@/stores/cartStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { ApiResponse } from '@/types/api';
import type { Order } from '@/types/models';
import type { ApiError } from '@/types/api';

interface ShippingForm {
  name: string;
  phone: string;
  governorate: string;
  city: string;
  address: string;
}

type PaymentMethod = 'stripe' | 'paypal' | 'cod';

export default function CheckoutPage() {
  const t = useTranslations();
  const locale = useLocale();
  const router = useRouter();
  const queryClient = useQueryClient();
  const clearCartStore = useCartStore((s) => s.clear);
  const { cart } = useCart();
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');

  const items = cart?.items ?? [];
  const total = cart?.total ?? items.reduce((s, i) => s + (i.product?.price ?? 0) * i.quantity, 0);

  const { register, handleSubmit, formState: { errors } } = useForm<ShippingForm>();

  const orderMutation = useMutation({
    mutationFn: (payload: { shipping_address: ShippingForm; payment_method: PaymentMethod }) =>
      api.post<ApiResponse<{ order: Order; payment_url?: string }>>('/orders', payload),
    onSuccess: ({ data }) => {
      if (paymentMethod !== 'cod' && data.data.payment_url) {
        window.location.href = data.data.payment_url;
        return;
      }
      clearCartStore();
      queryClient.setQueryData(['cart'], { id: null, items: [], total: 0 });
      toast.success(t('checkout.orderPlaced'));
      router.push(`/${locale}/orders`);
    },
    onError: (e: ApiError) => toast.error(e.response?.data?.message ?? t('errors.serverError')),
  });

  const onSubmit = (values: ShippingForm) => {
    orderMutation.mutate({ shipping_address: values, payment_method: paymentMethod });
  };

  const paymentOptions: { value: PaymentMethod; label: string }[] = [
    { value: 'cod', label: t('checkout.cod') },
    { value: 'stripe', label: t('checkout.stripe') },
    { value: 'paypal', label: t('checkout.paypal') },
  ];

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="text-2xl font-bold mb-6">{t('checkout.title')}</h1>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-6">
          {/* Shipping */}
          <Card>
            <CardHeader><CardTitle>{t('checkout.shippingAddress')}</CardTitle></CardHeader>
            <CardContent>
              <form id="checkout-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div className="space-y-1">
                  <Label>{t('checkout.recipientName')}</Label>
                  <Input {...register('name', { required: true })} />
                  {errors.name && <p className="text-sm text-destructive">{t('common.required')}</p>}
                </div>
                <div className="space-y-1">
                  <Label>{t('checkout.addressLine')}</Label>
                  <Input {...register('address', { required: true, minLength: 5 })} />
                  {errors.address && <p className="text-sm text-destructive">{t('common.required')}</p>}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label>{t('checkout.city')}</Label>
                    <Input {...register('city', { required: true, minLength: 2 })} />
                    {errors.city && <p className="text-sm text-destructive">{t('common.required')}</p>}
                  </div>
                  <div className="space-y-1">
                    <Label>{t('checkout.governorate')}</Label>
                    <Input {...register('governorate', { required: true, minLength: 2 })} />
                    {errors.governorate && <p className="text-sm text-destructive">{t('common.required')}</p>}
                  </div>
                </div>
                <div className="space-y-1">
                  <Label>{t('checkout.phone')}</Label>
                  <Input {...register('phone', { required: true, minLength: 10 })} type="tel" />
                  {errors.phone && <p className="text-sm text-destructive">{t('common.required')}</p>}
                </div>
              </form>
            </CardContent>
          </Card>

          {/* Payment */}
          <Card>
            <CardHeader><CardTitle>{t('checkout.paymentMethod')}</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {paymentOptions.map((opt) => (
                <label key={opt.value} className={`flex items-center gap-3 rounded-lg border-2 p-3 cursor-pointer transition-colors ${paymentMethod === opt.value ? 'border-primary bg-primary/5' : 'border-border'}`}>
                  <input type="radio" name="payment" value={opt.value} checked={paymentMethod === opt.value} onChange={() => setPaymentMethod(opt.value)} className="sr-only" />
                  <div className={`h-4 w-4 rounded-full border-2 flex items-center justify-center ${paymentMethod === opt.value ? 'border-primary' : 'border-muted-foreground'}`}>
                    {paymentMethod === opt.value && <div className="h-2 w-2 rounded-full bg-primary" />}
                  </div>
                  <span className="text-sm font-medium">{opt.label}</span>
                </label>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* Summary */}
        <Card className="h-fit">
          <CardHeader><CardTitle>{t('checkout.orderSummary')}</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {items.map((item) => (
              <div key={item.id} className="flex justify-between text-sm">
                <span className="truncate me-2">{item.product?.title} x {item.quantity}</span>
                <span className="flex-shrink-0">{((item.product?.price ?? 0) * item.quantity).toLocaleString('ar-EG')}</span>
              </div>
            ))}
            <Separator />
            <div className="flex justify-between font-semibold">
              <span>{t('cart.total')}</span>
              <span>{total.toLocaleString('ar-EG')} {t('common.currency')}</span>
            </div>
            <Button type="submit" form="checkout-form" className="w-full" disabled={orderMutation.isPending || items.length === 0}>
              {orderMutation.isPending ? t('common.loading') : t('checkout.placeOrder')}
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
