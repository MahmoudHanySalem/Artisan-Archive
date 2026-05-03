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

const STATUS_TONE: Record<CommissionStatus, StatusTone> = {
  pending: 'pending',
  negotiating: 'info',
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
  })[];
  ref_images?: string[];
  agreed_price?: number;
  revision_count?: number;
  artist?: { id: number; name: string; username?: string };
  buyer?: { id: number; name: string; username?: string };
}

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
    }) => api.post(`/commissions/${id}/respond`, payload),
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

  const STAGE_INDEX: Record<string, number> = {
    pending: 0,
    negotiating: 0,
    accepted: 1,
    delivered: 2,
    completed: 3,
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
                    const isMine =
                      (n.sender?.id ?? n.sender_id) === user?.id;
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
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {commission.status === 'pending' && isArtist ? (
              <RespondPanel
                heading={t('commissions.respondTitle')}
                showDecline
                pending={respondMutation.isPending}
                message={message}
                priceOffer={priceOffer}
                deadlineOffer={deadlineOffer}
                onMessage={setMessage}
                onPriceOffer={setPriceOffer}
                onDeadlineOffer={setDeadlineOffer}
                onAccept={() =>
                  respondMutation.mutate({ action: 'accept', message })
                }
                onPropose={() =>
                  respondMutation.mutate({
                    action: 'counter_offer',
                    message,
                    price_offer: priceOffer ? Number(priceOffer) : undefined,
                    deadline_offer: deadlineOffer || undefined,
                  })
                }
                onDecline={() =>
                  respondMutation.mutate({ action: 'decline', message })
                }
                t={t}
              />
            ) : null}

            {commission.status === 'negotiating' ? (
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
                onAccept={() =>
                  respondMutation.mutate({ action: 'accept', message })
                }
                onPropose={() =>
                  respondMutation.mutate({
                    action: 'counter_offer',
                    message,
                    price_offer: priceOffer ? Number(priceOffer) : undefined,
                    deadline_offer: deadlineOffer || undefined,
                  })
                }
                onDecline={() =>
                  respondMutation.mutate({ action: 'decline', message })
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
  onAccept: () => void;
  onPropose: () => void;
  onDecline: () => void;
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
  return (
    <div className="flex flex-col gap-4 rounded-lg border border-border/60 bg-[#fbf2ee]/40 p-5">
      <h3 className="heading-display text-base text-ink">{heading}</h3>
      <Textarea
        placeholder={t('chat.typeMessage')}
        value={message}
        onChange={(e) => onMessage(e.target.value)}
        rows={3}
        className="rounded-sm border-transparent bg-card px-4 py-3 text-sm text-ink placeholder:text-[#6b7280] focus-visible:border-primary/40 focus-visible:ring-3 focus-visible:ring-ring/40"
      />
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
        <Button onClick={onAccept} disabled={pending}>
          {t('commissions.accept')}
        </Button>
        <Button variant="outline" onClick={onPropose} disabled={pending}>
          {t('commissions.propose')}
        </Button>
        {showDecline ? (
          <Button
            variant="destructive"
            onClick={onDecline}
            disabled={pending}
          >
            {t('commissions.decline')}
          </Button>
        ) : null}
      </div>
    </div>
  );
}
