'use client';

import { use, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations, useLocale } from 'next-intl';
import { toast } from 'sonner';
import { ArrowLeft, Calendar, Coins, Image as ImageIcon } from 'lucide-react';

import { Link } from '@/i18n/navigation';
import api from '@/lib/axios';
import Container from '@/components/shared/Container';
import StatusPill, { type StatusTone } from '@/components/shared/StatusPill';
import EmptyState from '@/components/shared/EmptyState';
import { Button, buttonVariants } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/stores/authStore';
import type { ApiResponse, ApiError } from '@/types/api';
import type {
  CommissionRequest,
  CommissionNegotiation,
  CommissionStatus,
} from '@/types/models';
import {
  CardNumberElement,
  CardExpiryElement,
  CardCvcElement,
  Elements,
  useStripe,
  useElements,
} from '@stripe/react-stripe-js';
import { loadStripe } from '@stripe/stripe-js';
import Image from 'next/image';
import {
  Check,
  CreditCard,
  Lock,
  MapPin,
  Phone as PhoneIcon,
  ShieldCheck,
  Truck,
  Loader2 as Loader2Icon,
  Calendar as CalendarIcon,
} from 'lucide-react';
import React from 'react';
import { useForm, Controller } from 'react-hook-form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const STATUS_TONE: Record<string, StatusTone> = {
  pending: 'pending',
  negotiating: 'info',
  in_progress: 'pending',
  accepted: 'active',
  declined: 'danger',
  delivered: 'active',
  completed: 'success',
  disputed: 'danger',
};

interface CommissionDetail
  extends Omit<CommissionRequest, 'artist' | 'buyer'> {
  negotiations: (CommissionNegotiation & {
    sender?: { id: number; name: string };
    type?: string;
    price_offer?: number;
    deadline_offer?: string;
    attachments?: string[];
  })[];
  ref_images?: string[];
  agreed_price?: number;
  deadline?: string;
  revision_count?: number;
  payment_method?: string;
  payment_status?: string;
  shipping_address?: any;
  buyer?: { id: number; name: string; username: string };
  artist?: { id: number; name: string; username: string };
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

interface ShippingRate {
  governorate: string;
  governorate_ar: string;
  cost: number;
  delivery_days_min: number;
  delivery_days_max: number;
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

export default function CommissionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const t = useTranslations();
  const locale = useLocale();
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const [message, setMessage] = useState('');
  const [priceOffer, setPriceOffer] = useState('');
  const [deadlineOffer, setDeadlineOffer] = useState('');

  // Payment/Shipping state
  const [paymentMethod, setPaymentMethod] = useState<'stripe' | 'paypal' | 'cod'>('cod');
  const [selectedAddressId, setSelectedAddressId] = useState<number | null>(null);
  const [selectedPaymentMethodId, setSelectedPaymentMethodId] = useState<number | null>(null);
  const [processingPayment, setProcessingPayment] = useState(false);
  const stripeConfirmRef = React.useRef<((amount: number) => Promise<any>) | null>(null);

  const { data: shippingRates = [] } = useQuery<ShippingRate[]>({
    queryKey: ['shipping-rates'],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<ShippingRate[]>>('/shipping/rates');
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

  const hasAutoSelected = React.useRef(false);
  const hasAutoSelectedPayment = React.useRef(false);

  React.useEffect(() => {
    if (!hasAutoSelected.current && savedAddresses.length > 0) {
      hasAutoSelected.current = true;
      const def = savedAddresses.find((a) => a.is_default) ?? savedAddresses[0];
      setSelectedAddressId(def.id);
    }
  }, [savedAddresses]);

  React.useEffect(() => {
    if (!hasAutoSelectedPayment.current && savedPaymentMethods.length > 0) {
      hasAutoSelectedPayment.current = true;
      const def = savedPaymentMethods.find((m) => m.is_default) ?? savedPaymentMethods[0];
      setSelectedPaymentMethodId(def.id);
      setPaymentMethod(def.type === 'paypal' ? 'paypal' : 'stripe');
    }
  }, [savedPaymentMethods]);

  const payMutation = useMutation({
    mutationFn: (payload: any) => api.post(`/commissions/${id}/pay`, payload),
    onSuccess: () => {
      toast.success(t('commissions.replySent'));
      queryClient.invalidateQueries({ queryKey: ['commissions', id] });
    },
    onError: (err: ApiError) => {
      toast.error(err.response?.data?.message || t('errors.serverError'));
    },
  });

  const { data: commission, isLoading } = useQuery({
    queryKey: ['commissions', id],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<CommissionDetail>>(
        `/commissions/${id}`
      );
      return data.data;
    },
  });

  const respondMutation = useMutation({
    mutationFn: (payload: {
      action: string;
      message?: string;
      price_offer?: number;
      deadline_offer?: string;
      attachments?: File[];
    }) => {
      const formData = new FormData();
      formData.append('action', payload.action);
      if (payload.message) formData.append('message', payload.message);
      if (payload.price_offer)
        formData.append('price_offer', payload.price_offer.toString());
      if (payload.deadline_offer)
        formData.append('deadline_offer', payload.deadline_offer);
      if (payload.attachments) {
        payload.attachments.forEach((file) => {
          formData.append('attachments[]', file);
        });
      }
      return api.post(`/commissions/${id}/respond`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
    },
    onSuccess: () => {
      toast.success(t('commissions.replySent'));
      queryClient.invalidateQueries({ queryKey: ['commissions', id] });
      setMessage('');
      setPriceOffer('');
      setDeadlineOffer('');
    },
    onError: (e: ApiError) =>
      toast.error(e.response?.data?.message ?? t('errors.serverError')),
  });

  const deliverMutation = useMutation({
    mutationFn: () => api.post(`/commissions/${id}/deliver`),
    onSuccess: () => {
      toast.success(t('commissions.workSent'));
      queryClient.invalidateQueries({ queryKey: ['commissions', id] });
    },
    onError: (e: ApiError) =>
      toast.error(e.response?.data?.message ?? t('errors.serverError')),
  });

  const confirmMutation = useMutation({
    mutationFn: () => api.post(`/commissions/${id}/confirm-delivery`),
    onSuccess: () => {
      toast.success(t('commissions.deliveryConfirmed'));
      queryClient.invalidateQueries({ queryKey: ['commissions', id] });
    },
    onError: (e: ApiError) =>
      toast.error(e.response?.data?.message ?? t('errors.serverError')),
  });

  const nf = locale === 'ar' ? 'ar-EG' : 'en-US';
  const dateFmt = new Intl.DateTimeFormat(nf, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  if (isLoading) {
    return (
      <Container>
        <div className="flex flex-col gap-6 py-10">
          <div className="h-32 animate-pulse rounded-lg bg-muted/60" />
          <div className="h-64 animate-pulse rounded-lg bg-muted/40" />
        </div>
      </Container>
    );
  }

  if (!commission) {
    return (
      <Container>
        <div className="py-20">
          <EmptyState
            icon={<ImageIcon size={24} strokeWidth={1.75} />}
            title={t('common.noResults')}
          />
        </div>
      </Container>
    );
  }

  const isArtist = user?.role === 'artist';
  const isBuyer = user?.role === 'buyer';
  const tone = STATUS_TONE[commission.status] ?? 'neutral';

  const lastNegotiation = commission.negotiations[commission.negotiations.length - 1];
  const lastSenderId = lastNegotiation
    ? (lastNegotiation.sender?.id ?? lastNegotiation.sender_id)
    : commission.buyer?.id;
  const canAccept = lastSenderId !== user?.id;

  // Stepper position. Each value is the index of the stage the user is
  // CURRENTLY on (rendered as "active" → highlighted but not filled).
  // Anything with index < currentStage renders as "complete" (solid fill).
  // Setting `completed` to 4 (past the last index 3) fills all four circles.
  const STAGE_INDEX: Record<string, number> = {
    pending: 0,
    negotiating: 0,
    in_progress: 1,        // offer accepted — buyer is on "Accepted & Paid", needs to pay
    accepted: 2,           // payment confirmed — past the paid step, awaiting "Delivered"
    revision_requested: 2, // still pre-delivery
    delivered: 3,          // artist delivered — awaiting buyer confirmation on "Completed"
    completed: 4,          // every step done → all four circles filled
    declined: -1,
    disputed: -1,
  };
  const currentStage = STAGE_INDEX[commission.status] ?? 0;
  const stages = [
    { key: 'pending', label: t('commissions.pending') },
    { key: 'accepted', label: t('commissions.accepted') },
    { key: 'delivered', label: t('commissions.delivered') },
    { key: 'completed', label: t('commissions.completed') },
  ];

  return (
    <Container>
      <div className="flex flex-col gap-8 py-10">
        <Link
          href="/commissions"
          className="inline-flex items-center gap-1.5 text-sm text-ink-muted transition-colors hover:text-primary"
        >
          <ArrowLeft className="size-4 rtl:rotate-180" />
          {t('nav.myCommissions')}
        </Link>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col gap-2">
            <span className="label-caps">{t('commissions.title')}</span>
            <h1 className="heading-display text-3xl text-ink sm:text-[40px] sm:leading-[1.05]">
              {commission.title}
            </h1>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-muted">
              <span>
                {isArtist
                  ? commission.buyer?.name ?? t('auth.buyer')
                  : commission.artist?.name ?? t('auth.artist')}
              </span>
              <span>{dateFmt.format(new Date(commission.created_at))}</span>
            </div>
          </div>
          <StatusPill tone={tone}>
            {t(`commissions.${commission.status}`)}
          </StatusPill>
        </div>

        {currentStage >= 0 ? (
          <ol className="flex w-full items-center gap-2 overflow-x-auto sm:gap-4">
            {stages.map((stage, i) => {
              const state =
                i < currentStage
                  ? 'complete'
                  : i === currentStage
                    ? 'active'
                    : 'upcoming';
              return (
                <div
                  key={stage.key}
                  className="flex min-w-0 flex-1 items-center gap-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                      className={cn(
                        'flex size-9 shrink-0 items-center justify-center rounded-full border text-xs font-semibold transition-colors',
                        state === 'complete' &&
                          'border-transparent bg-primary text-white',
                        state === 'active' &&
                          'border-primary bg-primary/10 text-primary',
                        state === 'upcoming' &&
                          'border-border/80 bg-background text-ink-muted'
                      )}
                    >
                      {i + 1}
                    </div>
                    <span
                      className={cn(
                        'truncate text-xs font-semibold',
                        state === 'upcoming'
                          ? 'text-ink-muted'
                          : 'text-ink'
                      )}
                    >
                      {stage.label}
                    </span>
                  </div>
                  {i < stages.length - 1 ? (
                    <div
                      className={cn(
                        'h-px min-w-4 flex-1 transition-colors',
                        i < currentStage ? 'bg-primary' : 'bg-border/80'
                      )}
                    />
                  ) : null}
                </div>
              );
            })}
          </ol>
        ) : null}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_360px]">
          <section className="flex flex-col gap-5 rounded-lg border border-border/60 bg-card p-6 shadow-card">
            <div>
              <h2 className="heading-display text-lg text-ink">
                {t('commissions.description')}
              </h2>
              <p className="mt-2 whitespace-pre-line text-sm text-ink">
                {commission.description}
              </p>
            </div>

            {commission.ref_images && commission.ref_images.length > 0 ? (
              <div>
                <span className="label-caps">{t('common.attachments') ?? 'Attachments'}</span>
                <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4">
                  {commission.ref_images.map((src, i) => (
                    <a
                      key={i}
                      href={src}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="relative aspect-square overflow-hidden rounded-md border border-border/60 bg-muted"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={src}
                        alt=""
                        className="size-full object-cover"
                      />
                    </a>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="border-t border-border/60 pt-5">
              <h2 className="heading-display text-lg text-ink">
                {t('commissions.negotiationHistory')}
              </h2>
              {commission.negotiations.length === 0 ? (
                <p className="mt-3 text-sm text-ink-muted">
                  {t('commissions.noMessages')}
                </p>
              ) : (
                <ul className="mt-4 flex flex-col gap-3">
                  {commission.negotiations.map((n) => {
                    const isSystem = n.type === 'system';
                    const isMine = !isSystem && (n.sender?.id ?? n.sender_id) === user?.id;
                    
                    if (isSystem) {
                      return (
                        <li key={n.id} className="flex justify-center py-2">
                          <div className="rounded-full border border-primary/20 bg-primary/5 px-6 py-1.5 text-[11px] font-bold uppercase tracking-wider text-primary shadow-sm">
                            {n.message}
                          </div>
                        </li>
                      );
                    }

                    return (
                      <li
                        key={n.id}
                        className={cn(
                          'flex',
                          isMine ? 'justify-end' : 'justify-start'
                        )}
                      >
                        <div
                          className={cn(
                            'max-w-[80%] rounded-lg px-4 py-3 text-sm shadow-card',
                            isMine
                              ? 'bg-[linear-gradient(170deg,#9b3f25_0%,#bb563b_100%)] text-white'
                              : 'bg-[#fbf2ee] text-ink'
                          )}
                        >
                          <div className="mb-1 flex items-center justify-between gap-3 text-[11px] opacity-80">
                            <span className="font-semibold">
                              {isMine
                                ? t('commissions.you')
                                : n.sender?.name ?? '—'}
                            </span>
                            <span>
                              {dateFmt.format(new Date(n.created_at))}
                            </span>
                          </div>
                          {n.message ? (
                            <p className="whitespace-pre-line">{n.message}</p>
                          ) : null}
                          {n.price_offer ? (
                            <p
                              className={cn(
                                'mt-2 text-xs font-semibold',
                                isMine ? 'text-white/95' : 'text-primary'
                              )}
                            >
                              {t('commissions.proposedPrice')}:{' '}
                              {Number(n.price_offer).toLocaleString(nf)}{' '}
                              {t('common.currency')}
                            </p>
                          ) : null}
                          {n.deadline_offer ? (
                            <p
                              className={cn(
                                'mt-1 text-xs',
                                isMine
                                  ? 'text-white/85'
                                  : 'text-ink-muted'
                              )}
                            >
                              {t('commissions.deadline')}:{' '}
                              {dateFmt.format(new Date(n.deadline_offer))}
                            </p>
                          ) : null}
                          {n.attachments && n.attachments.length > 0 ? (
                            <div className="mt-3 grid grid-cols-2 gap-2">
                              {n.attachments.map((src, i) => (
                                <a
                                  key={i}
                                  href={src}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="relative aspect-square overflow-hidden rounded-md border border-white/20 bg-black/5"
                                >
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img
                                    src={src}
                                    alt=""
                                    className="size-full object-cover"
                                  />
                                </a>
                              ))}
                            </div>
                          ) : null}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {(commission.status === 'pending' || commission.status === 'negotiating') ? (
              <RespondPanel
                heading={t('commissions.sendReply')}
                showDecline={isArtist}
                pending={respondMutation.isPending}
                message={message}
                priceOffer={priceOffer}
                deadlineOffer={deadlineOffer}
                onMessage={setMessage}
                onPriceOffer={setPriceOffer}
                onDeadlineOffer={setDeadlineOffer}
                onAccept={
                  canAccept
                    ? (attachments) =>
                        respondMutation.mutate({
                          action: 'accept',
                          message,
                          attachments,
                        })
                    : undefined
                }
                onPropose={(attachments) =>
                  respondMutation.mutate({
                    action: 'counter_offer',
                    message,
                    price_offer: priceOffer ? Number(priceOffer) : undefined,
                    deadline_offer: deadlineOffer || undefined,
                    attachments,
                  })
                }
                onDecline={(attachments) =>
                  respondMutation.mutate({ action: 'decline', message, attachments })
                }
                t={t}
              />
            ) : null}

            {commission.status === 'accepted' && isArtist ? (
              <Button
                onClick={() => deliverMutation.mutate()}
                disabled={deliverMutation.isPending}
                size="lg"
                className="self-start"
              >
                {t('commissions.deliver')}
              </Button>
            ) : null}

            {commission.status === 'in_progress' && isBuyer ? (
              <CommissionPaymentPanel
                commission={commission}
                shippingRates={shippingRates}
                savedAddresses={savedAddresses}
                savedPaymentMethods={savedPaymentMethods}
                paymentMethod={paymentMethod}
                onPaymentMethodChange={setPaymentMethod}
                selectedAddressId={selectedAddressId}
                onAddressSelect={setSelectedAddressId}
                selectedPaymentMethodId={selectedPaymentMethodId}
                onPaymentMethodSelect={setSelectedPaymentMethodId}
                processing={processingPayment}
                onPay={async (values) => {
                  setProcessingPayment(true);
                  try {
                    // ── Saved payment method ──
                    if (selectedPaymentMethodId != null) {
                      await payMutation.mutateAsync({
                        payment_method: paymentMethod,
                        shipping_address: values,
                        saved_payment_method_id: selectedPaymentMethodId,
                      });
                      return;
                    }

                    // ── New payment methods ──
                    if (paymentMethod === 'cod') {
                      await payMutation.mutateAsync({
                        payment_method: 'cod',
                        shipping_address: values,
                      });
                    } else if (paymentMethod === 'stripe') {
                      if (!stripeConfirmRef.current) {
                        toast.error('Stripe not loaded');
                        return;
                      }
                      const result = await stripeConfirmRef.current(commission.agreed_price || 0);
                      if (result.error) {
                        toast.error(result.error);
                        return;
                      }
                      if (result.paymentIntentId) {
                        await payMutation.mutateAsync({
                          payment_method: 'stripe',
                          shipping_address: values,
                          stripe_payment_intent_id: result.paymentIntentId,
                        });
                      }
                    } else if (paymentMethod === 'paypal') {
                      const { data: paypalData } = await api.post<
                        ApiResponse<{ order_id: string; approve_url: string | null }>
                      >('/payments/paypal/create', { amount: commission.agreed_price });

                      if (paypalData.data.approve_url) {
                        sessionStorage.setItem(
                          'pending_paypal_commission',
                          JSON.stringify({
                            commission_id: id,
                            shipping_address: values,
                            paypal_order_id: paypalData.data.order_id,
                          })
                        );
                        window.location.href = paypalData.data.approve_url;
                      }
                    }
                  } finally {
                    setProcessingPayment(false);
                  }
                }}
                registerStripeConfirm={(fn) => {
                  stripeConfirmRef.current = fn;
                }}
                t={t}
              />
            ) : null}

            {commission.status === 'delivered' && isBuyer ? (
              <div className="flex flex-wrap gap-3">
                <Button
                  onClick={() => confirmMutation.mutate()}
                  disabled={confirmMutation.isPending}
                  size="lg"
                >
                  {t('commissions.confirmDelivery')}
                </Button>
                <Link
                  href={`/refunds/new?commission=${commission.id}`}
                  className={cn(buttonVariants({ variant: 'outline', size: 'lg' }))}
                >
                  {t('orders.openDispute')}
                </Link>
              </div>
            ) : null}
          </section>

          <aside className="flex flex-col gap-4">
            <div className="flex flex-col gap-3 rounded-lg border border-border/60 bg-card p-5 shadow-card">
              <h3 className="heading-display text-base text-ink">
                {t('commissions.status')}
              </h3>
              <div className="flex items-center justify-between text-sm">
                <span className="inline-flex items-center gap-2 text-ink-muted">
                  <Coins className="size-4" strokeWidth={1.75} />
                  {commission.agreed_price
                    ? t('commissions.agreedPrice') ?? 'Agreed price'
                    : t('commissions.budget', {
                        min: '',
                        max: '',
                        currency: '',
                      }).replace(/[:\s]+$/, '')}
                </span>
                <span className="font-(family-name:--font-display) text-base font-bold text-primary">
                  {commission.agreed_price
                    ? `${Number(commission.agreed_price).toLocaleString(nf)} ${t('common.currency')}`
                    : commission.budget_min || commission.budget_max
                      ? `${(commission.budget_min ?? 0).toLocaleString(nf)} – ${(commission.budget_max ?? 0).toLocaleString(nf)}`
                      : '—'}
                </span>
              </div>
              {commission.deadline ? (
                <div className="flex items-center justify-between text-sm">
                  <span className="inline-flex items-center gap-2 text-ink-muted">
                    <Calendar className="size-4" strokeWidth={1.75} />
                    {t('commissions.deadline')}
                  </span>
                  <span className="font-medium text-ink">
                    {dateFmt.format(new Date(commission.deadline))}
                  </span>
                </div>
              ) : null}
              {commission.revision_count ? (
                <div className="flex items-center justify-between text-sm">
                  <span className="text-ink-muted">
                    {t('commissions.revisions') ?? 'Revisions'}
                  </span>
                  <span className="font-medium text-ink">
                    {commission.revision_count}
                  </span>
                </div>
              ) : null}
            </div>

            {commission.artist ? (
              <Link
                href={`/buyer/${commission.artist.username ?? ''}`}
                className="flex flex-col gap-1 rounded-lg border border-border/60 bg-card p-5 shadow-card transition-shadow hover:shadow-lg"
              >
                <span className="label-caps">{t('auth.artist')}</span>
                <span className="text-sm font-semibold text-ink">
                  {commission.artist.name}
                </span>
                {commission.artist.username ? (
                  <span className="text-xs text-ink-muted">
                    @{commission.artist.username}
                  </span>
                ) : null}
              </Link>
            ) : null}

            {commission.shipping_address && (
              <div className="flex flex-col gap-3 rounded-lg border border-border/60 bg-card p-5 shadow-card">
                <h3 className="heading-display text-xs font-bold uppercase tracking-wider text-ink">
                  {t('checkout.shippingAddressTitle')}
                </h3>
                <div className="flex flex-col gap-1 text-sm">
                  <span className="font-semibold text-ink">
                    {commission.shipping_address.name}
                  </span>
                  <span className="text-ink-muted">
                    {commission.shipping_address.address}, {commission.shipping_address.city}
                  </span>
                  <span className="text-ink-muted">
                    {commission.shipping_address.governorate}
                  </span>
                  <div className="mt-1 flex items-center gap-1.5 text-xs text-ink-muted">
                    <PhoneIcon className="size-3" />
                    {commission.shipping_address.phone}
                  </div>
                </div>
              </div>
            )}
          </aside>
        </div>
      </div>
    </Container>
  );
}

interface RespondPanelProps {
  heading: string;
  showDecline: boolean;
  pending: boolean;
  message: string;
  priceOffer: string;
  deadlineOffer: string;
  onMessage: (v: string) => void;
  onPriceOffer: (v: string) => void;
  onDeadlineOffer: (v: string) => void;
  onAccept?: (attachments: File[]) => void;
  onPropose: (attachments: File[]) => void;
  onDecline: (attachments: File[]) => void;
  t: ReturnType<typeof useTranslations>;
}

function RespondPanel({
  heading,
  showDecline,
  pending,
  message,
  priceOffer,
  deadlineOffer,
  onMessage,
  onPriceOffer,
  onDeadlineOffer,
  onAccept,
  onPropose,
  onDecline,
  t,
}: RespondPanelProps) {
  const [attachments, setAttachments] = useState<File[]>([]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setAttachments(Array.from(e.target.files));
    }
  };

  return (
    <div className="flex flex-col gap-4 rounded-lg border border-border/60 bg-[#fbf2ee]/40 p-5">
      <h3 className="heading-display text-base text-ink">{heading}</h3>
      <div className="flex flex-col gap-2">
        <Textarea
          placeholder={t('chat.typeMessage')}
          value={message}
          onChange={(e) => onMessage(e.target.value)}
          rows={3}
          className="rounded-sm border-transparent bg-card px-4 py-3 text-sm text-ink placeholder:text-[#6b7280] focus-visible:border-primary/40 focus-visible:ring-3 focus-visible:ring-ring/40"
        />

        <div className="flex flex-wrap gap-2">
          {attachments.map((file, i) => (
            <div
              key={i}
              className="group relative size-12 overflow-hidden rounded-md border border-border/60"
            >
              <img
                src={URL.createObjectURL(file)}
                alt=""
                className="size-full object-cover"
              />
              <button
                type="button"
                onClick={() =>
                  setAttachments((prev) => prev.filter((_, idx) => idx !== i))
                }
                className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity group-hover:opacity-100"
              >
                <span className="text-[10px] font-bold text-white">X</span>
              </button>
            </div>
          ))}
          <label className="flex size-12 cursor-pointer items-center justify-center rounded-md border border-dashed border-border/80 bg-card hover:bg-muted/30">
            <ImageIcon className="size-5 text-ink-muted" />
            <input
              type="file"
              multiple
              accept="image/*"
              className="hidden"
              onChange={handleFileChange}
            />
          </label>
        </div>
      </div>

      <div className="flex flex-col gap-3 rounded-md border border-dashed border-border/70 p-3">
        <p className="label-caps">
          {t('commissions.propose')} — {t('commissions.optionalTerms')}
        </p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label variant="caps">{t('commissions.offerPrice')}</Label>
            <Input
              type="number"
              inputMode="numeric"
              value={priceOffer}
              onChange={(e) => onPriceOffer(e.target.value)}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label variant="caps">{t('commissions.deadline')}</Label>
            <Input
              type="date"
              value={deadlineOffer}
              onChange={(e) => onDeadlineOffer(e.target.value)}
            />
          </div>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {onAccept && (
          <Button
            onClick={() => {
              onAccept(attachments);
              setAttachments([]);
            }}
            disabled={pending}
          >
            {t('commissions.accept')}
          </Button>
        )}
        <Button
          variant="outline"
          onClick={() => {
            onPropose(attachments);
            setAttachments([]);
          }}
          disabled={pending}
        >
          {t('commissions.propose')}
        </Button>
        {showDecline ? (
          <Button
            variant="destructive"
            onClick={() => {
              onDecline(attachments);
              setAttachments([]);
            }}
            disabled={pending}
          >
            {t('commissions.decline')}
          </Button>
        ) : null}
      </div>
    </div>
  );
}

// ── Components from Checkout ──────────────────────────────────────────────

function SavedAddressTile({ address, active, onSelect, defaultLabel }: any) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        'flex flex-col items-start gap-1 rounded-md border p-3 text-left transition-all',
        active
          ? 'border-primary bg-primary/5 ring-1 ring-primary'
          : 'border-border/60 bg-card hover:border-primary/40'
      )}
    >
      <div className="flex w-full items-center justify-between gap-2">
        <span className="text-xs font-bold text-ink">{address.label || address.recipient_name}</span>
        {address.is_default && (
          <span className="rounded bg-primary/10 px-1 py-0.5 text-[8px] font-bold text-primary">
            {defaultLabel}
          </span>
        )}
      </div>
      <span className="text-[10px] text-ink-muted line-clamp-1">{address.recipient_name} — {address.line1}</span>
    </button>
  );
}

function SavedPaymentTile({ method, active, onSelect, defaultLabel }: any) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        'flex flex-col items-start gap-1 rounded-md border p-3 text-left transition-all',
        active
          ? 'border-primary bg-primary/5 ring-1 ring-primary'
          : 'border-border/60 bg-card hover:border-primary/40'
      )}
    >
      <div className="flex w-full items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <CreditCard className="size-3 text-ink-muted" />
          <span className="text-xs font-bold text-ink">
            {method.type === 'paypal' ? 'PayPal' : (method.brand || 'Card')}
          </span>
        </div>
        {method.is_default && (
          <span className="rounded bg-primary/10 px-1 py-0.5 text-[8px] font-bold text-primary">
            {defaultLabel}
          </span>
        )}
      </div>
      <span className="text-[10px] text-ink-muted">
        {method.type === 'paypal' ? method.paypal_email : `•••• ${method.last4}`}
      </span>
    </button>
  );
}

function Field({ label, children, error, hint }: any) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between">
        <Label variant="caps">{label}</Label>
        {error && <span className="text-[10px] font-bold text-danger">{error}</span>}
      </div>
      {children}
      {hint && <p className="text-[10px] text-ink-muted">{hint}</p>}
    </div>
  );
}

function BrandChip({ label, tone = 'default' }: any) {
  const styles = tone === 'paypal' ? 'bg-[#003087] text-white' : 'bg-ink/5 text-ink-muted';
  return (
    <span className={cn('rounded px-1 py-0.5 text-[8px] font-black italic tracking-tighter', styles)}>
      {label}
    </span>
  );
}

function Divider() {
  return <div className="h-px bg-border/40" />;
}

interface CommissionPaymentPanelProps {
  commission: CommissionDetail;
  shippingRates: ShippingRate[];
  savedAddresses: SavedAddress[];
  savedPaymentMethods: SavedPaymentMethod[];
  paymentMethod: 'stripe' | 'paypal' | 'cod';
  onPaymentMethodChange: (m: 'stripe' | 'paypal' | 'cod') => void;
  selectedAddressId: number | null;
  onAddressSelect: (id: number | null) => void;
  selectedPaymentMethodId: number | null;
  onPaymentMethodSelect: (id: number | null) => void;
  processing: boolean;
  onPay: (values: any) => Promise<void>;
  registerStripeConfirm: (fn: (amount: number) => Promise<any>) => void;
  t: any;
}

function CommissionPaymentPanel({
  commission,
  shippingRates,
  savedAddresses,
  savedPaymentMethods,
  paymentMethod,
  onPaymentMethodChange,
  selectedAddressId,
  onAddressSelect,
  selectedPaymentMethodId,
  onPaymentMethodSelect,
  processing,
  onPay,
  registerStripeConfirm,
  t,
}: CommissionPaymentPanelProps) {
  const {
    register,
    handleSubmit,
    setValue,
    control,
    watch,
    formState: { errors },
  } = useForm({
    defaultValues: {
      name: '',
      phone: '',
      governorate: '',
      city: '',
      address: '',
    },
  });

  const selectedGovernorate = watch('governorate');
  const selectedRate = shippingRates.find((r) => r.governorate === selectedGovernorate);

  // Auto-select address logic (similar to checkout)
  React.useEffect(() => {
    if (selectedAddressId != null) {
      const addr = savedAddresses.find((a) => a.id === selectedAddressId);
      if (addr) {
        setValue('name', addr.recipient_name);
        setValue('phone', addr.phone);
        setValue('governorate', addr.governorate);
        setValue('city', addr.city);
        setValue('address', addr.line1);
      }
    }
  }, [selectedAddressId, savedAddresses, setValue]);

  return (
    <div className="flex flex-col gap-6 rounded-lg border border-primary/20 bg-[#fbf2ee]/40 p-6 shadow-sm">
      <div className="flex flex-col gap-1">
        <h3 className="heading-display text-lg text-ink">
          {t('commissions.paymentTitle')}
        </h3>
        <p className="text-sm text-ink-muted">
          {t('commissions.provideShipping')}
        </p>
      </div>

      <form id="comm-pay-form" onSubmit={handleSubmit(onPay)} className="flex flex-col gap-8">
        {/* Shipping Section */}
        <div className="flex flex-col gap-5">
          <h4 className="flex items-center gap-2 font-(family-name:--font-display) text-base font-bold text-ink">
            <Truck className="size-5 text-primary" strokeWidth={1.75} />
            {t('checkout.shippingAddressTitle')}
          </h4>

          {savedAddresses.length > 0 && (
            <div className="flex flex-col gap-3">
              <span className="text-xs font-bold text-ink-muted uppercase tracking-wider">
                {t('checkout.savedAddresses')}
              </span>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {savedAddresses.map((addr) => (
                  <SavedAddressTile
                    key={addr.id}
                    address={addr}
                    active={selectedAddressId === addr.id}
                    onSelect={() => onAddressSelect(addr.id)}
                    defaultLabel={t('checkout.default')}
                  />
                ))}
              </div>
              <div className="flex items-center justify-between">
                {selectedAddressId !== null ? (
                  <button
                    type="button"
                    onClick={() => onAddressSelect(null)}
                    className="text-xs font-bold text-primary hover:underline"
                  >
                    + {t('checkout.addNewAddress')}
                  </button>
                ) : (
                  <span className="text-xs font-bold text-ink-muted uppercase tracking-wider">
                    {t('checkout.addNewAddress')}
                  </span>
                )}
                {selectedAddressId === null && savedAddresses.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      const def = savedAddresses.find((a) => a.is_default) ?? savedAddresses[0];
                      onAddressSelect(def.id);
                    }}
                    className="text-[10px] font-semibold text-primary hover:underline"
                  >
                    {t('common.cancel', { fallback: 'Cancel' })}
                  </button>
                )}
              </div>
            </div>
          )}

          {selectedAddressId === null && (
            <div className="flex flex-col gap-4">
              <Field label={t('checkout.fullName')} error={errors.name && t('common.required')}>
                <Input {...register('name', { required: true })} placeholder={t('checkout.fullNamePlaceholder')} />
              </Field>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label={t('checkout.governorate')} error={errors.governorate && t('common.required')}>
                  <Controller
                    name="governorate"
                    control={control}
                    rules={{ required: true }}
                    render={({ field }) => (
                      <Select value={field.value} onValueChange={field.onChange}>
                        <SelectTrigger className="h-11 bg-card">
                          <SelectValue placeholder={t('checkout.selectGovernorate')} />
                        </SelectTrigger>
                        <SelectContent className="max-h-60">
                          {shippingRates.map((r) => (
                            <SelectItem key={r.governorate} value={r.governorate}>
                              {r.governorate}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                </Field>

                <Field label={t('checkout.city')} error={errors.city && t('common.required')}>
                  <Input {...register('city', { required: true })} placeholder={t('checkout.cityPlaceholder')} />
                </Field>
              </div>

              <Field label={t('checkout.fullAddress')} error={errors.address && t('common.required')}>
                <Input {...register('address', { required: true })} placeholder={t('checkout.addressPlaceholder')} />
              </Field>

              <Field label={t('checkout.phoneNumber')} error={errors.phone && t('common.required')}>
                <Input {...register('phone', { required: true })} placeholder={t('checkout.phonePlaceholder')} />
              </Field>
            </div>
          )}
        </div>

        {/* Payment Section */}
        <div className="flex flex-col gap-5">
          <h4 className="flex items-center gap-2 font-(family-name:--font-display) text-base font-bold text-ink">
            <CreditCard className="size-5 text-primary" strokeWidth={1.75} />
            {t('checkout.paymentMethod')}
          </h4>

          {savedPaymentMethods.length > 0 && (
            <div className="flex flex-col gap-3">
              <span className="text-xs font-bold text-ink-muted uppercase tracking-wider">
                {t('checkout.savedMethods')}
              </span>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {savedPaymentMethods.map((m) => (
                  <SavedPaymentTile
                    key={m.id}
                    method={m}
                    active={selectedPaymentMethodId === m.id}
                    onSelect={() => {
                      onPaymentMethodSelect(m.id);
                      onPaymentMethodChange(m.type === 'paypal' ? 'paypal' : 'stripe');
                    }}
                    defaultLabel={t('checkout.default')}
                  />
                ))}
              </div>
            </div>
          )}

          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-ink-muted uppercase tracking-wider">
              {t('checkout.addNewMethod')}
            </span>
            {selectedPaymentMethodId != null && (
              <button
                type="button"
                onClick={() => onPaymentMethodSelect(null)}
                className="text-[10px] font-semibold text-primary hover:underline"
              >
                {t('checkout.changeMethod')}
              </button>
            )}
          </div>

          <div className="overflow-hidden rounded-md bg-card border border-border/60">
            <PaymentRow
              active={paymentMethod === 'stripe'}
              onSelect={() => {
                onPaymentMethodChange('stripe');
                onPaymentMethodSelect(null);
              }}
              label={t('checkout.creditOrDebit')}
              right={
                <div className="inline-flex items-center gap-1.5">
                  <BrandChip label="VISA" />
                  <BrandChip label="MC" />
                </div>
              }
              expanded={paymentMethod === 'stripe' && selectedPaymentMethodId === null}
              expandedContent={
                <Elements stripe={stripePromise}>
                  <StripePaymentSection
                    t={t}
                    registerConfirm={registerStripeConfirm}
                  />
                </Elements>
              }
            />
            <Divider />
            <PaymentRow
              active={paymentMethod === 'paypal'}
              onSelect={() => {
                onPaymentMethodChange('paypal');
                onPaymentMethodSelect(null);
              }}
              label={t('checkout.paypal')}
              right={<BrandChip label="PayPal" tone="paypal" />}
              expanded={paymentMethod === 'paypal'}
              expandedContent={
                <div className="flex flex-col items-center gap-3 p-5 text-center bg-muted/20">
                   <div className="flex size-10 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <ShieldCheck className="size-5" strokeWidth={1.75} />
                  </div>
                  <p className="max-w-xs text-[10px] leading-relaxed text-ink-muted">{t('checkout.paypalRedirectNotice')}</p>
                  
                  {selectedPaymentMethodId === null && (
                    <button
                      type="submit"
                      form="comm-pay-form"
                      disabled={processing}
                      className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-[#ffc439] px-6 text-[10px] font-bold uppercase tracking-[0.12em] text-[#253b80] transition-colors hover:bg-[#ffb000] disabled:opacity-60"
                    >
                      {t('checkout.payWithPaypal')}
                      <span className="inline-flex size-5 items-center justify-center rounded bg-[#253b80] text-[10px] font-black text-white">
                        P
                      </span>
                    </button>
                  )}
                </div>
              }
            />
            <Divider />
            <PaymentRow
              active={paymentMethod === 'cod'}
              onSelect={() => {
                onPaymentMethodChange('cod');
                onPaymentMethodSelect(null);
              }}
              label={t('checkout.cod')}
              right={<Truck className="size-4 text-ink-muted" strokeWidth={1.75} />}
            />
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between py-2 border-t border-dashed border-border/60">
            <span className="text-sm font-bold text-ink">{t('cart.total')}</span>
            <span className="text-xl font-bold text-primary">
              {Number(commission.agreed_price || 0).toLocaleString()} {t('common.currency')}
            </span>
          </div>

          <Button type="submit" disabled={processing} className="h-12 w-full text-xs font-bold uppercase tracking-[0.12em]">
            {processing ? (
              <>
                <Loader2Icon className="size-4 animate-spin mr-2" />
                {t('common.loading')}
              </>
            ) : (
              t('commissions.payAndConfirm')
            )}
          </Button>

          <p className="text-center text-[10px] font-bold uppercase tracking-[0.1em] text-ink-muted">
            {t('checkout.termsAgreement')}{' '}
            <Link href="/terms" className="underline decoration-primary/40 underline-offset-2 hover:text-primary">
              {t('checkout.termsOfCraftsmanship')}
            </Link>
          </p>
        </div>
      </form>
    </div>
  );
}

function PaymentRow({ active, onSelect, label, right, expanded, expandedContent }: any) {
  return (
    <div className="flex flex-col">
      <button
        type="button"
        onClick={onSelect}
        className={cn(
          'flex items-center justify-between p-4 transition-colors',
          active ? 'bg-primary/5' : 'hover:bg-muted/30'
        )}
      >
        <div className="flex items-center gap-3">
          <div className={cn(
            'flex size-4 items-center justify-center rounded-full border transition-all',
            active ? 'border-primary bg-primary text-white' : 'border-border/80'
          )}>
            {active && <div className="size-1.5 rounded-full bg-white" />}
          </div>
          <span className="text-sm font-semibold text-ink">{label}</span>
        </div>
        {right}
      </button>
      {expanded && (
        <div className="border-t border-border/40 bg-muted/10 p-4">
          {expandedContent}
        </div>
      )}
    </div>
  );
}

function StripePaymentSection({ t, registerConfirm }: any) {
  const stripe = useStripe();
  const elements = useElements();

  React.useEffect(() => {
    registerConfirm(async (amount: number) => {
      if (!stripe || !elements) return { error: 'Stripe not loaded' };

      try {
        const { data: intentData } = await api.post<ApiResponse<{ client_secret: string, payment_intent_id: string }>>(
          '/payments/stripe/intent',
          { amount, currency: 'egp' }
        );

        const cardElement = elements.getElement(CardNumberElement);
        if (!cardElement) return { error: 'Card element not found' };

        const { error, paymentIntent } = await stripe.confirmCardPayment(
          intentData.data.client_secret,
          { payment_method: { card: cardElement } }
        );

        if (error) return { error: error.message };
        return { paymentIntentId: paymentIntent.id };
      } catch (e: any) {
        return { error: e.response?.data?.message || 'Payment failed' };
      }
    });
  }, [stripe, elements, registerConfirm]);

  return (
    <div className="flex flex-col gap-4">
      <Field label={t('checkout.cardNumber')}>
        <div className="rounded-md border border-border/60 bg-white px-3 py-2.5">
          <CardNumberElement options={{ style: STRIPE_ELEMENT_STYLE }} />
        </div>
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label={t('checkout.expirationDate')}>
          <div className="rounded-md border border-border/60 bg-white px-3 py-2.5">
            <CardExpiryElement options={{ style: STRIPE_ELEMENT_STYLE }} />
          </div>
        </Field>
        <Field label={t('checkout.securityCode')}>
          <div className="rounded-md border border-border/60 bg-white px-3 py-2.5">
            <CardCvcElement options={{ style: STRIPE_ELEMENT_STYLE }} />
          </div>
        </Field>
      </div>
    </div>
  );
}
