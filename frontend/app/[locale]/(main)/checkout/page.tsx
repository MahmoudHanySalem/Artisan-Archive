'use client';

import * as React from 'react';
import { useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { useTranslations, useLocale } from 'next-intl';
import { useRouter } from 'next/navigation';
import { AlertCircle, Loader2 as Loader2Icon, Pencil } from 'lucide-react';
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
  Check,
  CreditCard,
  Lock,
  MapPin,
  Phone as PhoneIcon,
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

interface SavedAddress {
  id: number;
  label: string;
  recipient_name: string;
  line1: string;
  city: string;
  governorate: string;
  phone: string;
  is_default: boolean;
}

interface SavedPaymentMethod {
  id: number;
  type: 'card' | 'paypal';
  brand: string | null;
  last4: string | null;
  exp_month: number | null;
  exp_year: number | null;
  holder_name: string | null;
  paypal_email: string | null;
  is_default: boolean;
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

interface StripeConfirmResult {
  paymentIntentId?: string;
  error?: string;
  processing?: boolean;
}

function CheckoutForm() {
  const t = useTranslations();
  const locale = useLocale();
  const router = useRouter();
  const queryClient = useQueryClient();
  const clearCartStore = useCartStore((s) => s.clear);
  const { cart } = useCart();
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');
  const [processing, setProcessing] = useState(false);
  const [resultStatus, setResultStatus] = useState<'success' | 'processing' | 'failed' | null>(null);
  const [resultReason, setResultReason] = useState('');
  const [createdOrderId, setCreatedOrderId] = useState<number | null>(null);
  const stripeConfirmRef = React.useRef<
    ((amount: number) => Promise<StripeConfirmResult>) | null
  >(null);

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

  const { data: savedAddresses = [] } = useQuery<SavedAddress[]>({
    queryKey: ['addresses'],
    queryFn: async () => {
      const { data } =
        await api.get<ApiResponse<SavedAddress[]>>('/addresses');
      return data.data;
    },
  });

  const { data: savedPaymentMethods = [] } = useQuery<SavedPaymentMethod[]>({
    queryKey: ['payment-methods'],
    queryFn: async () => {
      const { data } =
        await api.get<ApiResponse<SavedPaymentMethod[]>>('/payment-methods');
      return data.data;
    },
  });

  const {
    register,
    handleSubmit,
    control,
    watch,
    setValue,
    formState: { errors },
  } = useForm<ShippingForm>();
  const selectedGovernorate = watch('governorate');
  const [selectedAddressId, setSelectedAddressId] = useState<number | null>(null);
  const [selectedPaymentMethodId, setSelectedPaymentMethodId] = useState<number | null>(null);
  const hasAutoSelectedAddress = React.useRef(false);
  const hasAutoSelectedPayment = React.useRef(false);

  // Auto-select default saved address on first load
  React.useEffect(() => {
    if (hasAutoSelectedAddress.current || savedAddresses.length === 0) return;
    hasAutoSelectedAddress.current = true;
    const def =
      savedAddresses.find((a) => a.is_default) ?? savedAddresses[0];
    setSelectedAddressId(def.id);
    setValue('name', def.recipient_name);
    setValue('address', def.line1);
    setValue('city', def.city);
    setValue('governorate', def.governorate);
    setValue('phone', def.phone);
  }, [savedAddresses, setValue]);

  // Auto-select default saved payment method on first load
  React.useEffect(() => {
    if (hasAutoSelectedPayment.current || savedPaymentMethods.length === 0) return;
    hasAutoSelectedPayment.current = true;
    const def =
      savedPaymentMethods.find((m) => m.is_default) ?? savedPaymentMethods[0];
    setSelectedPaymentMethodId(def.id);
    setPaymentMethod(def.type === 'paypal' ? 'paypal' : 'stripe');
  }, [savedPaymentMethods]);

  const pickSavedAddress = (addr: SavedAddress) => {
    setSelectedAddressId(addr.id);
    setValue('name', addr.recipient_name, { shouldValidate: true });
    setValue('address', addr.line1, { shouldValidate: true });
    setValue('city', addr.city, { shouldValidate: true });
    setValue('governorate', addr.governorate, { shouldValidate: true });
    setValue('phone', addr.phone, { shouldValidate: true });
  };

  const clearSavedAddress = () => {
    setSelectedAddressId(null);
    setValue('name', '');
    setValue('address', '');
    setValue('city', '');
    setValue('governorate', '');
    setValue('phone', '');
  };

  const activeSavedCard =
    selectedPaymentMethodId != null
      ? savedPaymentMethods.find((m) => m.id === selectedPaymentMethodId) ?? null
      : null;

  const selectedRate =
    shippingRates.find((r) => r.governorate === selectedGovernorate) ?? null;
  const items = cart?.items ?? [];
  const productsTotal =
    cart?.total ??
    items.reduce((s, i) => s + (i.product?.price ?? 0) * i.quantity, 0);
  const shippingCost = selectedRate?.cost ?? 0;
  const grandTotal = productsTotal + shippingCost;

  const handleOrderSuccess = (orderId: number) => {
    clearCartStore();
    queryClient.setQueryData(['cart'], { id: null, items: [], total: 0 });
    queryClient.invalidateQueries({ queryKey: ['cart'] });
    setCreatedOrderId(orderId);
    setResultStatus('success');
  };

  const onSubmit = async (values: ShippingForm) => {
    if (!selectedRate) {
      toast.error(t('checkout.selectGovFirst'));
      return;
    }
    setProcessing(true);

    try {
      if (paymentMethod === 'cod') {
        const { data: orderData } = await api.post<ApiResponse<{ id: number }>>('/orders', {
          shipping_address: values,
          payment_method: 'cod',
        });
        handleOrderSuccess(orderData.data.id);
      } else if (paymentMethod === 'stripe') {
        // Saved Stripe card: skip Elements, create intent server-side and submit.
        if (activeSavedCard && activeSavedCard.type === 'card') {
          const { data: intentData } = await api.post<
            ApiResponse<{ payment_intent_id: string }>
          >('/payments/stripe/intent', {
            amount: grandTotal,
            currency: 'egp',
          });
          const { data: orderData } = await api.post<ApiResponse<{ id: number }>>('/orders', {
            shipping_address: values,
            payment_method: 'stripe',
            stripe_payment_intent_id: intentData.data.payment_intent_id,
          });
          handleOrderSuccess(orderData.data.id);
          return;
        }

        if (!stripeConfirmRef.current) {
          toast.error('Stripe not loaded');
          setProcessing(false);
          return;
        }

        const result = await stripeConfirmRef.current(grandTotal);

        if (result.error) {
          setResultReason(result.error);
          setResultStatus('failed');
          return;
        }

        if (result.paymentIntentId) {
          const { data: orderData } = await api.post<ApiResponse<{ id: number }>>('/orders', {
            shipping_address: values,
            payment_method: 'stripe',
            stripe_payment_intent_id: result.paymentIntentId,
          });
          handleOrderSuccess(orderData.data.id);
        } else {
          setResultStatus('processing');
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
      <div className={cn('flex flex-col gap-8 py-10 transition-[filter] duration-300', resultStatus ? 'pointer-events-none blur-sm' : '')}>
        <Stepper steps={steps} current={0} />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_380px]">
          <div className="flex flex-col gap-6">
            {/* Shipping */}
            <section className="flex flex-col gap-5 rounded-lg bg-card p-6 shadow-card">
              <h2 className="flex items-center gap-2 font-(family-name:--font-display) text-xl font-bold text-ink">
                <Truck className="size-5 text-primary" strokeWidth={1.75} />
                {t('checkout.shippingAddressTitle')}
              </h2>

              {savedAddresses.length > 0 ? (
                <div className="flex flex-col gap-3">
                  <span className="text-sm font-bold text-ink">
                    {t('checkout.savedAddresses')}
                  </span>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {savedAddresses.map((a) => (
                      <SavedAddressTile
                        key={a.id}
                        address={a}
                        active={selectedAddressId === a.id}
                        onSelect={() => pickSavedAddress(a)}
                        defaultLabel={t('checkout.default')}
                      />
                    ))}
                  </div>
                </div>
              ) : null}

              <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  {selectedAddressId != null ? (
                    <button
                      type="button"
                      onClick={clearSavedAddress}
                      className="text-sm font-bold text-primary transition-colors hover:text-[#7a3220]"
                    >
                      + {t('checkout.addNewAddress')}
                    </button>
                  ) : (
                    <span className="text-sm font-bold text-ink">
                      {t('checkout.addNewAddress')}
                    </span>
                  )}
                  {selectedAddressId == null && savedAddresses.length > 0 ? (
                    <button
                      type="button"
                      onClick={() => {
                        const def = savedAddresses.find((a) => a.is_default) ?? savedAddresses[0];
                        pickSavedAddress(def);
                      }}
                      className="text-[12px] font-semibold text-ink-muted transition-colors hover:text-primary"
                    >
                      {t('common.cancel', { fallback: 'Cancel' })}
                    </button>
                  ) : null}
                </div>

                <form
                  id="checkout-form"
                  onSubmit={handleSubmit(onSubmit)}
                  className={cn(
                    'grid transition-all duration-300',
                    selectedAddressId == null ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0 pointer-events-none'
                  )}
                >
                  <div className="overflow-hidden">
                    <div className="flex flex-col gap-4 pb-2 pt-1">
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
                    </div>
                  </div>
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

              {savedPaymentMethods.length > 0 ? (
                <div className="flex flex-col gap-3">
                  <span className="text-sm font-bold text-ink">
                    {t('checkout.savedMethods')}
                  </span>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {savedPaymentMethods.map((m) => (
                      <SavedPaymentTile
                        key={m.id}
                        method={m}
                        active={selectedPaymentMethodId === m.id}
                        onSelect={() => {
                          setSelectedPaymentMethodId(m.id);
                          setPaymentMethod(m.type === 'paypal' ? 'paypal' : 'stripe');
                        }}
                        defaultLabel={t('checkout.default')}
                      />
                    ))}
                  </div>
                  {activeSavedCard ? (
                    <p className="text-[12px] text-ink-muted">
                      {activeSavedCard.type === 'card'
                        ? t('checkout.usingSavedCard', {
                          brand: activeSavedCard.brand ?? 'Card',
                          last4: activeSavedCard.last4 ?? '••••',
                        })
                        : t('checkout.usingSavedPaypal', {
                          email: activeSavedCard.paypal_email ?? '',
                        })}
                    </p>
                  ) : null}
                </div>
              ) : null}

              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-ink">
                    {t('checkout.addNewMethod')}
                  </span>
                  {selectedPaymentMethodId != null ? (
                    <button
                      type="button"
                      onClick={() => setSelectedPaymentMethodId(null)}
                      className="text-[12px] font-semibold text-ink-muted transition-colors hover:text-primary"
                    >
                      {t('checkout.changeMethod')}
                    </button>
                  ) : null}
                </div>

                <div className="overflow-hidden rounded-md bg-[#fbf2ee]">
                  {/* Credit or Debit Card */}
                  <PaymentRow
                    active={paymentMethod === 'stripe'}
                    onSelect={() => {
                      setPaymentMethod('stripe');
                      setSelectedPaymentMethodId(null);
                    }}
                    label={t('checkout.creditOrDebit')}
                    right={
                      <div className="inline-flex items-center gap-1.5">
                        <BrandChip label="VISA" />
                        <BrandChip label="MC" />
                      </div>
                    }
                    expanded={
                      paymentMethod === 'stripe' &&
                      selectedPaymentMethodId == null
                    }
                    expandedContent={
                      <Elements stripe={stripePromise}>
                        <StripePaymentSection
                          t={t}
                          registerConfirm={(fn) => {
                            stripeConfirmRef.current = fn;
                          }}
                        />
                      </Elements>
                    }
                  />
                  <Divider />
                  {/* PayPal */}
                  <PaymentRow
                    active={paymentMethod === 'paypal'}
                    onSelect={() => {
                      setPaymentMethod('paypal');
                      setSelectedPaymentMethodId(null);
                    }}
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
                    onSelect={() => {
                      setPaymentMethod('cod');
                      setSelectedPaymentMethodId(null);
                    }}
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

      {/* ── Result overlay popup ─────────────────────────────────── */}
      {resultStatus ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 backdrop-blur-sm px-4">
          <div className="relative w-full max-w-md overflow-hidden rounded-xl bg-white shadow-[0_12px_48px_rgba(0,0,0,0.18)]">
            {resultStatus === 'success' ? (
              <>
                <div className="h-1.5 w-full bg-primary" />
                <div className="flex flex-col items-center gap-5 px-8 py-10 text-center">
                  <div className="flex size-14 items-center justify-center rounded-md bg-[#c9e6eb]">
                    <div className="flex size-10 items-center justify-center rounded-full bg-[#1e3a3d] text-white">
                      <Check className="size-5" strokeWidth={2.5} />
                    </div>
                  </div>
                  <h2 className="font-(family-name:--font-display) text-2xl font-bold leading-tight text-ink">
                    {t('checkout.resultSuccessTitle')}
                  </h2>
                  <p className="max-w-sm text-sm leading-relaxed text-ink-muted">
                    {t('checkout.resultSuccessBody')}
                  </p>
                  <div className="flex w-full flex-col gap-2.5 pt-2">
                    <Link
                      href={createdOrderId ? `/orders/${createdOrderId}` : '/orders'}
                      className="btn-brand inline-flex h-11 items-center justify-center rounded-md px-6 text-xs font-bold uppercase tracking-[0.12em]"
                    >
                      {t('checkout.viewOrderDetails')}
                    </Link>
                    <Link
                      href="/products"
                      className="inline-flex h-11 items-center justify-center rounded-md border border-[rgba(221,192,185,0.6)] bg-white px-6 text-xs font-bold uppercase tracking-[0.12em] text-ink transition-colors hover:border-primary hover:text-primary"
                    >
                      {t('checkout.returnToMarketplace')}
                    </Link>
                  </div>
                </div>
              </>
            ) : resultStatus === 'failed' ? (
              <>
                <div className="h-1.5 w-full bg-[#8b2a1e]" />
                <div className="flex flex-col items-center gap-5 px-8 py-10 text-center">
                  <div className="flex size-14 items-center justify-center rounded-md bg-[#fde3e1]">
                    <div className="flex size-10 items-center justify-center rounded-full bg-[#8b2a1e] text-white">
                      <AlertCircle className="size-5" strokeWidth={2.25} />
                    </div>
                  </div>
                  <h2 className="font-(family-name:--font-display) text-2xl font-bold text-ink">
                    {t('checkout.resultFailedTitle')}
                  </h2>
                  <p className="max-w-xs text-sm leading-relaxed text-ink-muted">
                    {resultReason || t('checkout.resultFailedBody')}
                  </p>
                  <div className="flex w-full flex-col gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={() => { setResultStatus(null); setResultReason(''); }}
                      className="btn-brand inline-flex h-11 items-center justify-center rounded-md px-6 text-xs font-bold uppercase tracking-[0.12em]"
                    >
                      {t('checkout.tryAgain')}
                    </button>
                    <button
                      type="button"
                      onClick={() => { setResultStatus(null); setResultReason(''); }}
                      className="inline-flex h-11 items-center justify-center gap-2 rounded-md border border-[rgba(221,192,185,0.6)] bg-white px-6 text-xs font-bold uppercase tracking-[0.12em] text-ink transition-colors hover:border-primary hover:text-primary"
                    >
                      <Pencil className="size-3.5" strokeWidth={2} />
                      {t('checkout.editPaymentDetails')}
                    </button>
                    <Link
                      href="/products"
                      className="inline-flex h-11 items-center justify-center rounded-md border border-[rgba(221,192,185,0.6)] bg-white px-6 text-xs font-bold uppercase tracking-[0.12em] text-ink transition-colors hover:border-primary hover:text-primary"
                    >
                      {t('checkout.returnToMarketplace')}
                    </Link>
                  </div>
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center gap-5 px-8 py-10 text-center">
                <div className="relative flex size-20 items-center justify-center">
                  <span className="absolute inset-0 rounded-full border-2 border-dashed border-primary/40" />
                  <Loader2Icon className="size-9 animate-spin text-primary" strokeWidth={1.75} />
                </div>
                <h2 className="font-(family-name:--font-display) text-2xl font-bold text-ink">
                  {t('checkout.resultProcessingTitle')}
                </h2>
                <p className="max-w-xs text-sm leading-relaxed text-ink-muted">
                  {t('checkout.resultProcessingBody')}
                </p>
              </div>
            )}
          </div>
        </div>
      ) : null}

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
      <div
        className={cn(
          'grid transition-all duration-300 ease-in-out',
          expanded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
        )}
      >
        <div className="overflow-hidden">
          {expandedContent ? (
            <div className="px-4 pb-4">{expandedContent}</div>
          ) : null}
        </div>
      </div>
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

function StripePaymentSection({
  t,
  registerConfirm,
}: {
  t: ReturnType<typeof useTranslations>;
  registerConfirm: (
    fn: (amount: number) => Promise<StripeConfirmResult>,
  ) => void;
}) {
  const stripe = useStripe();
  const elements = useElements();
  const inputWrap = 'flex h-11 items-center rounded-md bg-[#fbf2ee] px-3';

  React.useEffect(() => {
    registerConfirm(async (amount) => {
      if (!stripe || !elements) {
        return { error: 'Stripe not loaded' };
      }

      const cardNumber = elements.getElement(CardNumberElement);
      if (!cardNumber) {
        return { error: 'Card element not found' };
      }

      const { data: intentData } = await api.post<
        ApiResponse<{ client_secret: string; payment_intent_id: string }>
      >('/payments/stripe/intent', { amount });

      const { error, paymentIntent } = await stripe.confirmCardPayment(
        intentData.data.client_secret,
        { payment_method: { card: cardNumber } },
      );

      if (error) return { error: error.message ?? 'Payment failed' };
      if (paymentIntent?.status === 'succeeded') {
        return { paymentIntentId: paymentIntent.id };
      }
      return { processing: true };
    });
  }, [stripe, elements, registerConfirm]);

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

function SavedAddressTile({
  address,
  active,
  onSelect,
  defaultLabel,
}: {
  address: SavedAddress;
  active: boolean;
  onSelect: () => void;
  defaultLabel: string;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={active}
      className={cn(
        'relative flex flex-col gap-2 rounded-lg border p-4 text-start transition-colors',
        active
          ? 'border-primary bg-[#fbf2ee]/70 shadow-[0_0_0_1px_rgba(155,63,37,0.35)]'
          : 'border-[rgba(221,192,185,0.5)] bg-white hover:border-primary/40',
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className={cn(
              'flex size-8 items-center justify-center rounded-md',
              active ? 'bg-primary text-white' : 'bg-[#e6f2f4] text-accent-teal',
            )}
          >
            {active ? (
              <Check className="size-4" strokeWidth={2.25} />
            ) : (
              <MapPin className="size-4" strokeWidth={1.75} />
            )}
          </span>
          <span className="font-(family-name:--font-display) text-[14px] font-bold text-ink">
            {address.label}
          </span>
        </div>
        {address.is_default ? (
          <span className="inline-flex items-center rounded-full bg-[#e6f2f4] px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.12em] text-accent-teal">
            {defaultLabel}
          </span>
        ) : null}
      </div>
      <div className="flex flex-col gap-0.5 text-[12.5px] leading-relaxed text-ink">
        <span className="font-semibold">{address.recipient_name}</span>
        <span>{address.line1}</span>
        <span className="text-ink-muted">
          {address.city}, {address.governorate}
        </span>
      </div>
      <div className="inline-flex items-center gap-1.5 text-[11.5px] text-ink-muted">
        <PhoneIcon className="size-3" strokeWidth={1.75} />
        {address.phone}
      </div>
    </button>
  );
}

function SavedPaymentTile({
  method,
  active,
  onSelect,
  defaultLabel,
}: {
  method: SavedPaymentMethod;
  active: boolean;
  onSelect: () => void;
  defaultLabel: string;
}) {
  const isCard = method.type === 'card';
  const brand =
    method.brand?.toLowerCase() === 'visa'
      ? 'text-[#1a1f71]'
      : method.brand?.toLowerCase() === 'mastercard'
        ? 'text-[#cf4a1b]'
        : 'text-primary';

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={active}
      className={cn(
        'relative flex items-center gap-3 rounded-lg border p-4 text-start transition-colors',
        active
          ? 'border-primary bg-[#fbf2ee]/70 shadow-[0_0_0_1px_rgba(155,63,37,0.35)]'
          : 'border-[rgba(221,192,185,0.5)] bg-white hover:border-primary/40',
      )}
    >
      <span
        className={cn(
          'flex size-10 items-center justify-center rounded-md',
          active ? 'bg-primary/10' : 'bg-[#fbf2ee]',
        )}
      >
        <CreditCard className={cn('size-5', brand)} strokeWidth={1.5} />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <div className="flex items-center gap-2">
          <span className="font-(family-name:--font-display) text-[14px] font-bold text-ink">
            {isCard ? method.brand ?? 'Card' : 'PayPal'}
          </span>
          {method.is_default ? (
            <span className="inline-flex items-center rounded-full bg-[#e6f2f4] px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.12em] text-accent-teal">
              {defaultLabel}
            </span>
          ) : null}
        </div>
        {isCard ? (
          <span className="font-(family-name:--font-display) text-[13px] font-semibold tracking-[0.12em] text-ink-muted">
            •••• {method.last4}
          </span>
        ) : (
          <span className="truncate text-[12.5px] text-ink-muted">
            {method.paypal_email}
          </span>
        )}
      </div>
      {active ? (
        <span className="flex size-5 items-center justify-center rounded-full bg-primary text-white">
          <Check className="size-3" strokeWidth={2.5} />
        </span>
      ) : null}
    </button>
  );
}

export default function CheckoutPage() {
  return <CheckoutForm />;
}
