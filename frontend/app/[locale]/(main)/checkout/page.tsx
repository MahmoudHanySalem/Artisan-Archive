'use client';

import { useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { useTranslations, useLocale } from 'next-intl';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { loadStripe } from '@stripe/stripe-js';
import { Elements, CardElement, useStripe, useElements } from '@stripe/react-stripe-js';
import api from '@/lib/axios';
import { useCart } from '@/hooks/useCart';
import { useCartStore } from '@/stores/cartStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { ApiResponse, ApiError } from '@/types/api';

interface ShippingRate {
  governorate: string;
  governorate_ar: string;
  cost: number;
  delivery_days_min: number;
  delivery_days_max: number;
}

interface ShippingForm {
  name: string;
  phone: string;
  governorate: string;
  city: string;
  address: string;
}

type PaymentMethod = 'stripe' | 'paypal' | 'cod';

const stripePromise = process.env.NEXT_PUBLIC_STRIPE_KEY
  ? loadStripe(process.env.NEXT_PUBLIC_STRIPE_KEY)
  : null;

function CheckoutForm() {
  const t = useTranslations();
  const locale = useLocale();
  const router = useRouter();
  const queryClient = useQueryClient();
  const clearCartStore = useCartStore((s) => s.clear);
  const { cart } = useCart();
  const stripe = useStripe();
  const elements = useElements();
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');
  const [processing, setProcessing] = useState(false);

  const { data: shippingRates = [] } = useQuery<ShippingRate[]>({
    queryKey: ['shipping-rates'],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<ShippingRate[]>>('/shipping/rates');
      return data.data;
    },
    staleTime: 30 * 60 * 1000,
  });

  const { register, handleSubmit, control, watch, formState: { errors } } = useForm<ShippingForm>();
  const selectedGovernorate = watch('governorate');

  const selectedRate = shippingRates.find((r) => r.governorate === selectedGovernorate) ?? null;
  const productsTotal = cart?.total ?? (cart?.items ?? []).reduce((s, i) => s + (i.product?.price ?? 0) * i.quantity, 0);
  const shippingCost = selectedRate?.cost ?? 0;
  const grandTotal = productsTotal + shippingCost;

  const handleOrderSuccess = () => {
    clearCartStore();
    queryClient.setQueryData(['cart'], { id: null, items: [], total: 0 });
    queryClient.invalidateQueries({ queryKey: ['cart'] });
    toast.success(t('checkout.orderPlaced'));
    router.push(`/${locale}/orders`);
  };

  const onSubmit = async (values: ShippingForm) => {
    if (!selectedRate) {
      toast.error(t('checkout.selectGovFirst'));
      return;
    }
    setProcessing(true);

    try {
      if (paymentMethod === 'cod') {
        await api.post('/orders', {
          shipping_address: values,
          payment_method: 'cod',
        });
        handleOrderSuccess();
      } else if (paymentMethod === 'stripe') {
        if (!stripe || !elements) {
          toast.error('Stripe not loaded');
          setProcessing(false);
          return;
        }

        const { data: intentData } = await api.post<ApiResponse<{ client_secret: string; payment_intent_id: string }>>('/payments/stripe/intent', {
          amount: grandTotal,
        });

        const cardElement = elements.getElement(CardElement);
        if (!cardElement) {
          toast.error('Card element not found');
          setProcessing(false);
          return;
        }

        const { error, paymentIntent } = await stripe.confirmCardPayment(intentData.data.client_secret, {
          payment_method: { card: cardElement },
        });

        if (error) {
          toast.error(error.message ?? 'Payment failed');
          setProcessing(false);
          return;
        }

        if (paymentIntent?.status === 'succeeded') {
          await api.post('/orders', {
            shipping_address: values,
            payment_method: 'stripe',
            stripe_payment_intent_id: paymentIntent.id,
          });
          handleOrderSuccess();
        }
      } else if (paymentMethod === 'paypal') {
        const { data: paypalData } = await api.post<ApiResponse<{ order_id: string; approve_url: string | null }>>('/payments/paypal/create', {
          amount: grandTotal,
        });

        if (paypalData.data.approve_url) {
          sessionStorage.setItem('pending_paypal_order', JSON.stringify({
            shipping_address: values,
            paypal_order_id: paypalData.data.order_id,
          }));
          window.location.href = paypalData.data.approve_url;
        } else {
          toast.error('PayPal redirect URL not available');
        }
      }
    } catch (e) {
      const err = e as ApiError;
      toast.error(err.response?.data?.message ?? t('errors.serverError'));
    } finally {
      setProcessing(false);
    }
  };

  const items = cart?.items ?? [];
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
                    <Controller
                      name="governorate"
                      control={control}
                      rules={{ required: true }}
                      render={({ field }) => (
                        <Select value={field.value ?? ''} onValueChange={field.onChange}>
                          <SelectTrigger>
                            <SelectValue placeholder={t('checkout.selectGovernorate')} />
                          </SelectTrigger>
                          <SelectContent className="max-h-60">
                            {shippingRates.map((r) => (
                              <SelectItem key={r.governorate} value={r.governorate}>
                                {locale === 'ar' ? r.governorate_ar : r.governorate}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    />
                    {errors.governorate && <p className="text-sm text-destructive">{t('common.required')}</p>}
                    {selectedRate && (
                      <p className="text-xs text-muted-foreground mt-1">
                        {t('checkout.deliveryEstimate', { min: selectedRate.delivery_days_min, max: selectedRate.delivery_days_max })}
                      </p>
                    )}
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
            <CardContent className="space-y-3">
              {paymentOptions.map((opt) => (
                <label key={opt.value} className={`flex items-center gap-3 rounded-lg border-2 p-3 cursor-pointer transition-colors ${paymentMethod === opt.value ? 'border-primary bg-primary/5' : 'border-border'}`}>
                  <input type="radio" name="payment" value={opt.value} checked={paymentMethod === opt.value} onChange={() => setPaymentMethod(opt.value)} className="sr-only" />
                  <div className={`h-4 w-4 rounded-full border-2 flex items-center justify-center ${paymentMethod === opt.value ? 'border-primary' : 'border-muted-foreground'}`}>
                    {paymentMethod === opt.value && <div className="h-2 w-2 rounded-full bg-primary" />}
                  </div>
                  <span className="text-sm font-medium">{opt.label}</span>
                </label>
              ))}

              {paymentMethod === 'stripe' && (
                <div className="mt-4 p-4 rounded-lg border bg-background">
                  <CardElement
                    options={{
                      style: {
                        base: { fontSize: '16px', color: '#424770', '::placeholder': { color: '#aab7c4' } },
                        invalid: { color: '#9e2146' },
                      },
                    }}
                  />
                </div>
              )}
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
                <span className="flex-shrink-0">{((item.product?.price ?? 0) * item.quantity).toLocaleString()}</span>
              </div>
            ))}
            <Separator />
            <div className="flex justify-between text-sm text-muted-foreground">
              <span>{t('checkout.subtotal')}</span>
              <span>{productsTotal.toLocaleString()} {t('common.currency')}</span>
            </div>
            <div className="flex justify-between text-sm text-muted-foreground">
              <span>{t('checkout.shipping')}</span>
              {selectedRate ? (
                <span className={shippingCost === 0 ? 'text-green-600' : ''}>
                  {shippingCost === 0 ? t('checkout.shippingFree') : `${shippingCost.toLocaleString()} ${t('common.currency')}`}
                </span>
              ) : (
                <span className="italic text-xs">{t('checkout.selectGovFirst')}</span>
              )}
            </div>
            <Separator />
            <div className="flex justify-between font-semibold">
              <span>{t('cart.total')}</span>
              <span>{grandTotal.toLocaleString()} {t('common.currency')}</span>
            </div>
            <Button type="submit" form="checkout-form" className="w-full" disabled={processing || items.length === 0 || !selectedGovernorate}>
              {processing ? t('common.loading') : t('checkout.placeOrder')}
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Elements stripe={stripePromise}>
      <CheckoutForm />
    </Elements>
  );
}
