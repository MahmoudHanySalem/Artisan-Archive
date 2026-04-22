'use client';

import * as React from 'react';
import { useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { useTranslations, useLocale } from 'next-intl';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { loadStripe } from '@stripe/stripe-js';
import {
  Elements,
  CardNumberElement,
  CardExpiryElement,
  CardCvcElement,
  useStripe,
  useElements,
} from '@stripe/react-stripe-js';
import Image from 'next/image';
import {
  CreditCard,
  Lock,
  ShieldCheck,
  Truck,
} from 'lucide-react';

import api from '@/lib/axios';
import { useCart } from '@/hooks/useCart';
import { useCartStore } from '@/stores/cartStore';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import Container from '@/components/shared/Container';
import Stepper from '@/components/shared/Stepper';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/utils';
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

const STRIPE_ELEMENT_STYLE = {
  base: {
    fontSize: '14px',
    color: '#1e1b19',
    fontFamily: 'var(--font-body), system-ui, sans-serif',
    '::placeholder': { color: '#9c8a83' },
  },
  invalid: { color: '#9e2146' },
};

function CheckoutForm() {
  const t = useTranslations();
  const locale = useLocale();
  const router = useRouter();
  const queryClient = useQueryClient();
  const clearCartStore = useCartStore((s) => s.clear);
  const { cart } = useCart();
  const stripe = useStripe();
  const elements = useElements();
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('stripe');
  const [processing, setProcessing] = useState(false);

  const nf = locale === 'ar' ? 'ar-EG' : 'en-US';
  const fmt = (n: number) => n.toLocaleString(nf);

  const { data: shippingRates = [] } = useQuery<ShippingRate[]>({
    queryKey: ['shipping-rates'],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<ShippingRate[]>>(
        '/shipping/rates'
      );
      return data.data;
    },
    staleTime: 30 * 60 * 1000,
  });

  const {
    register,
    handleSubmit,
    control,
    watch,
    formState: { errors },
  } = useForm<ShippingForm>();
  const selectedGovernorate = watch('governorate');

  const selectedRate =
    shippingRates.find((r) => r.governorate === selectedGovernorate) ?? null;
  const items = cart?.items ?? [];
  const productsTotal =
    cart?.total ??
    items.reduce((s, i) => s + (i.product?.price ?? 0) * i.quantity, 0);
  const shippingCost = selectedRate?.cost ?? 0;
  const grandTotal = productsTotal + shippingCost;

  const handleOrderSuccess = () => {
    clearCartStore();
    queryClient.setQueryData(['cart'], { id: null, items: [], total: 0 });
    queryClient.invalidateQueries({ queryKey: ['cart'] });
    router.push(`/${locale}/checkout/result?status=success`);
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

        const { data: intentData } = await api.post<
          ApiResponse<{ client_secret: string; payment_intent_id: string }>
        >('/payments/stripe/intent', { amount: grandTotal });

        const cardNumber = elements.getElement(CardNumberElement);
        if (!cardNumber) {
          toast.error('Card element not found');
          setProcessing(false);
          return;
        }

        const { error, paymentIntent } = await stripe.confirmCardPayment(
          intentData.data.client_secret,
          { payment_method: { card: cardNumber } }
        );

        if (error) {
          router.push(
            `/${locale}/checkout/result?status=failed&reason=${encodeURIComponent(error.message ?? 'Payment failed')}`
          );
          return;
        }

        if (paymentIntent?.status === 'succeeded') {
          await api.post('/orders', {
            shipping_address: values,
            payment_method: 'stripe',
            stripe_payment_intent_id: paymentIntent.id,
          });
          handleOrderSuccess();
        } else {
          router.push(`/${locale}/checkout/result?status=processing`);
        }
      } else if (paymentMethod === 'paypal') {
        const { data: paypalData } = await api.post<
          ApiResponse<{ order_id: string; approve_url: string | null }>
        >('/payments/paypal/create', { amount: grandTotal });

        if (paypalData.data.approve_url) {
          sessionStorage.setItem(
            'pending_paypal_order',
            JSON.stringify({
              shipping_address: values,
              paypal_order_id: paypalData.data.order_id,
            })
          );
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

  const steps = [
    { label: t('checkout.stepShipping') },
    { label: t('checkout.stepPayment') },
    { label: t('checkout.stepReview') },
  ];

  return (
    <Container>
      <div className="flex flex-col gap-8 py-10">
        <Stepper steps={steps} current={0} />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_380px]">
          <div className="flex flex-col gap-6">
            {/* Shipping */}
            <section className="flex flex-col gap-5 rounded-lg bg-card p-6 shadow-card">
              <h2 className="flex items-center gap-2 font-(family-name:--font-display) text-xl font-bold text-ink">
                <Truck className="size-5 text-primary" strokeWidth={1.75} />
                {t('checkout.shippingAddressTitle')}
              </h2>

              {/* Saved addresses — hidden until backend exists */}
              {/* <SavedAddressPicker /> */}

              <div className="flex flex-col gap-4">
                <span className="text-sm font-bold text-ink">
                  {t('checkout.addNewAddress')}
                </span>

                <form
                  id="checkout-form"
                  onSubmit={handleSubmit(onSubmit)}
                  className="flex flex-col gap-4"
                >
                  <Field
                    label={t('checkout.fullName')}
                    error={errors.name && t('common.required')}
                  >
                    <Input
                      placeholder={t('checkout.fullNamePlaceholder')}
                      {...register('name', { required: true })}
                    />
                  </Field>

                  <Field
                    label={t('checkout.fullAddress')}
                    error={errors.address && t('common.required')}
                  >
                    <Input
                      placeholder={t('checkout.addressPlaceholder')}
                      {...register('address', {
                        required: true,
                        minLength: 5,
                      })}
                    />
                  </Field>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Field
                      label={t('checkout.city')}
                      error={errors.city && t('common.required')}
                    >
                      <Input
                        placeholder={t('checkout.cityPlaceholder')}
                        {...register('city', {
                          required: true,
                          minLength: 2,
                        })}
                      />
                    </Field>

                    <Field
                      label={t('checkout.governorate')}
                      error={errors.governorate && t('common.required')}
                      hint={
                        selectedRate
                          ? t('checkout.deliveryEstimate', {
                              min: selectedRate.delivery_days_min,
                              max: selectedRate.delivery_days_max,
                            })
                          : undefined
                      }
                    >
                      <Controller
                        name="governorate"
                        control={control}
                        rules={{ required: true }}
                        render={({ field }) => (
                          <Select
                            value={field.value ?? ''}
                            onValueChange={field.onChange}
                          >
                            <SelectTrigger className="h-11 bg-[#fbf2ee]">
                              <SelectValue
                                placeholder={t('checkout.selectGovernorate')}
                              />
                            </SelectTrigger>
                            <SelectContent className="max-h-60">
                              {shippingRates.map((r) => (
                                <SelectItem
                                  key={r.governorate}
                                  value={r.governorate}
                                >
                                  {locale === 'ar'
                                    ? r.governorate_ar
                                    : r.governorate}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        )}
                      />
                    </Field>
                  </div>

                  <Field
                    label={t('checkout.phoneNumber')}
                    error={errors.phone && t('common.required')}
                  >
                    <Input
                      type="tel"
                      placeholder={t('checkout.phonePlaceholder')}
                      {...register('phone', {
                        required: true,
                        minLength: 10,
                      })}
                    />
                  </Field>
                </form>
              </div>
            </section>

            {/* Payment */}
            <section className="flex flex-col gap-5 rounded-lg bg-card p-6 shadow-card">
              <h2 className="flex items-center gap-2 font-(family-name:--font-display) text-xl font-bold text-ink">
                <CreditCard
                  className="size-5 text-primary"
                  strokeWidth={1.75}
                />
                {t('checkout.paymentMethod')}
              </h2>

              <div className="flex flex-col gap-3">
                <span className="text-sm font-bold text-ink">
                  {t('checkout.addNewMethod')}
                </span>

                <div className="overflow-hidden rounded-md bg-[#fbf2ee]">
                  {/* Credit or Debit Card */}
                  <PaymentRow
                    active={paymentMethod === 'stripe'}
                    onSelect={() => setPaymentMethod('stripe')}
                    label={t('checkout.creditOrDebit')}
                    right={
                      <div className="inline-flex items-center gap-1.5">
                        <BrandChip label="VISA" />
                        <BrandChip label="MC" />
                      </div>
                    }
                    expanded={paymentMethod === 'stripe'}
                    expandedContent={<StripeCardFields t={t} />}
                  />
                  <Divider />
                  {/* PayPal */}
                  <PaymentRow
                    active={paymentMethod === 'paypal'}
                    onSelect={() => setPaymentMethod('paypal')}
                    label={t('checkout.paypal')}
                    right={<BrandChip label="PayPal" tone="paypal" />}
                    expanded={paymentMethod === 'paypal'}
                    expandedContent={
                      <div className="flex flex-col items-center gap-3 rounded-md bg-white p-5 text-center">
                        <div className="flex size-10 items-center justify-center rounded-full bg-[#fbf2ee] text-primary">
                          <ShieldCheck
                            className="size-5"
                            strokeWidth={1.75}
                          />
                        </div>
                        <p className="max-w-md text-xs leading-relaxed text-ink-muted">
                          {t('checkout.paypalRedirectNotice')}
                        </p>
                        <button
                          type="submit"
                          form="checkout-form"
                          disabled={processing}
                          className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-[#ffc439] px-6 text-xs font-bold uppercase tracking-[0.12em] text-[#253b80] transition-colors hover:bg-[#ffb000] disabled:opacity-60"
                        >
                          {t('checkout.payWithPaypal')}
                          <span className="inline-flex size-5 items-center justify-center rounded bg-[#253b80] text-[10px] font-black text-white">
                            P
                          </span>
                        </button>
                      </div>
                    }
                  />
                  <Divider />
                  {/* Cash on Delivery */}
                  <PaymentRow
                    active={paymentMethod === 'cod'}
                    onSelect={() => setPaymentMethod('cod')}
                    label={t('checkout.cod')}
                    right={
                      <Truck
                        className="size-4 text-ink-muted"
                        strokeWidth={1.75}
                      />
                    }
                  />
                </div>
              </div>
            </section>
          </div>

          {/* Summary */}
          <aside className="lg:sticky lg:top-24 lg:self-start">
            <div className="flex flex-col gap-5 rounded-lg bg-card p-6 shadow-card">
              <h2 className="font-(family-name:--font-display) text-xl font-bold text-ink">
                {t('checkout.orderSummary')}
              </h2>

              <div className="flex flex-col gap-4">
                {items.map((item) => {
                  const cat = item.product?.category;
                  const catLabel = cat
                    ? typeof cat.name === 'string'
                      ? cat.name
                      : cat.name[locale as 'ar' | 'en'] ?? cat.name.en
                    : null;
                  const unit = item.product?.price ?? 0;
                  return (
                    <div
                      key={item.id}
                      className="flex items-start gap-3"
                    >
                      <div className="relative size-14 shrink-0 overflow-hidden rounded-md bg-[#f1e6df]">
                        {item.product?.primary_image ? (
                          <Image
                            src={item.product.primary_image}
                            alt={item.product.title ?? ''}
                            fill
                            sizes="56px"
                            className="object-cover"
                          />
                        ) : null}
                      </div>
                      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <h3 className="truncate font-(family-name:--font-display) text-sm font-bold text-ink">
                          {item.product?.title}
                        </h3>
                        {catLabel ? (
                          <span className="truncate text-[10px] font-bold uppercase tracking-[0.12em] text-ink-muted">
                            {catLabel}
                            {item.quantity > 1
                              ? ` · ×${fmt(item.quantity)}`
                              : null}
                          </span>
                        ) : null}
                        <span className="text-sm font-bold text-primary">
                          {fmt(unit * item.quantity)}{' '}
                          <span className="text-[10px] font-semibold text-ink-muted">
                            {t('common.currency')}
                          </span>
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="h-px bg-[rgba(221,192,185,0.3)]" />

              <div className="flex flex-col gap-2 text-sm">
                <div className="flex items-center justify-between text-ink-muted">
                  <span>{t('checkout.subtotal')}</span>
                  <span className="font-semibold text-ink">
                    {fmt(productsTotal)} {t('common.currency')}
                  </span>
                </div>
                <div className="flex items-center justify-between text-ink-muted">
                  <span>{t('checkout.shipping')}</span>
                  {selectedRate ? (
                    <span className="font-semibold text-ink">
                      {shippingCost === 0
                        ? t('checkout.shippingFree')
                        : `${fmt(shippingCost)} ${t('common.currency')}`}
                    </span>
                  ) : (
                    <span className="text-xs italic">
                      {t('checkout.selectGovFirst')}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-baseline justify-between">
                <span className="font-(family-name:--font-display) text-base font-bold text-ink">
                  {t('cart.total')}
                </span>
                <span className="font-(family-name:--font-display) text-2xl font-bold text-primary">
                  {fmt(grandTotal)}{' '}
                  <span className="text-xs font-semibold text-ink-muted">
                    {t('common.currency')}
                  </span>
                </span>
              </div>

              <button
                type="submit"
                form="checkout-form"
                disabled={
                  processing || items.length === 0 || !selectedGovernorate
                }
                className="btn-brand inline-flex h-12 items-center justify-center gap-2 rounded-md px-6 text-xs font-bold uppercase tracking-[0.12em] disabled:opacity-60"
              >
                {processing ? (
                  <>
                    <Lock className="size-3.5" strokeWidth={2} />
                    {t('common.loading')}
                  </>
                ) : (
                  t('checkout.placeOrder')
                )}
              </button>

              <p className="text-center text-[10px] font-bold uppercase tracking-[0.1em] text-ink-muted">
                {t('checkout.termsAgreement')}{' '}
                <Link
                  href="/terms"
                  className="underline decoration-primary/40 underline-offset-2 hover:text-primary"
                >
                  {t('checkout.termsOfCraftsmanship')}
                </Link>
              </p>
            </div>
          </aside>
        </div>
      </div>
    </Container>
  );
}

function Field({
  label,
  error,
  hint,
  children,
}: {
  label: string;
  error?: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-muted">
        {label}
      </label>
      {children}
      {error ? <p className="text-xs text-destructive">{error}</p> : null}
      {hint && !error ? (
        <p className="text-xs text-ink-muted">{hint}</p>
      ) : null}
    </div>
  );
}

function PaymentRow({
  active,
  onSelect,
  label,
  right,
  expanded,
  expandedContent,
}: {
  active: boolean;
  onSelect: () => void;
  label: string;
  right?: React.ReactNode;
  expanded?: boolean;
  expandedContent?: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        'transition-colors',
        active ? 'bg-white' : 'bg-transparent'
      )}
    >
      <button
        type="button"
        onClick={onSelect}
        className="flex w-full items-center gap-3 px-4 py-4 text-start"
      >
        <span
          className={cn(
            'flex size-4 shrink-0 items-center justify-center rounded-full border-2 transition-colors',
            active ? 'border-primary' : 'border-[rgba(221,192,185,0.7)]'
          )}
        >
          {active ? (
            <span className="size-2 rounded-full bg-primary" />
          ) : null}
        </span>
        <span className="flex-1 text-sm font-semibold text-ink">{label}</span>
        {right ? <span className="shrink-0">{right}</span> : null}
      </button>
      {expanded && expandedContent ? (
        <div className="px-4 pb-4">{expandedContent}</div>
      ) : null}
    </div>
  );
}

function Divider() {
  return <div className="h-px bg-[rgba(221,192,185,0.35)]" />;
}

function BrandChip({
  label,
  tone = 'default',
}: {
  label: string;
  tone?: 'default' | 'paypal';
}) {
  return (
    <span
      className={cn(
        'inline-flex h-5 min-w-10 items-center justify-center rounded-sm px-1.5 text-[9px] font-bold uppercase tracking-[0.08em]',
        tone === 'paypal'
          ? 'bg-[#003087] text-white'
          : 'bg-white text-ink-muted ring-1 ring-inset ring-[rgba(221,192,185,0.5)]'
      )}
    >
      {label}
    </span>
  );
}

function StripeCardFields({
  t,
}: {
  t: ReturnType<typeof useTranslations>;
}) {
  const inputWrap =
    'flex h-11 items-center rounded-md bg-[#fbf2ee] px-3';
  return (
    <div className="flex flex-col gap-4 rounded-md bg-white p-4">
      <div className="inline-flex items-center gap-1.5 text-[11px] text-ink-muted">
        <Lock className="size-3" strokeWidth={2} />
        {t('checkout.paymentsStripeNotice')}
      </div>

      <Field label={t('checkout.cardNumber')}>
        <div className={inputWrap}>
          <CardNumberElement
            options={{
              style: STRIPE_ELEMENT_STYLE,
              placeholder: '0000 0000 0000 0000',
              showIcon: true,
            }}
            className="w-full"
          />
        </div>
      </Field>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label={t('checkout.expirationDate')}>
          <div className={inputWrap}>
            <CardExpiryElement
              options={{
                style: STRIPE_ELEMENT_STYLE,
                placeholder: 'MM / YY',
              }}
              className="w-full"
            />
          </div>
        </Field>
        <Field label={t('checkout.securityCode')}>
          <div className={inputWrap}>
            <CardCvcElement
              options={{
                style: STRIPE_ELEMENT_STYLE,
                placeholder: '123',
              }}
              className="w-full"
            />
          </div>
        </Field>
      </div>

      <Field label={t('checkout.nameOnCard')}>
        <Input placeholder={t('checkout.cardHolderPlaceholder')} />
      </Field>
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
