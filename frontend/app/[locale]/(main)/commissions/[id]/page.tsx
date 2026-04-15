'use client';

import { use, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { Link } from '@/i18n/navigation';
import api from '@/lib/axios';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/stores/authStore';
import type { ApiResponse } from '@/types/api';
import type { CommissionRequest, CommissionNegotiation } from '@/types/models';
import type { ApiError } from '@/types/api';

const statusVariant: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
  pending: 'secondary', negotiating: 'default', accepted: 'default',
  declined: 'destructive', completed: 'default', disputed: 'destructive',
};

interface CommissionDetail extends Omit<CommissionRequest, 'artist' | 'buyer'> {
  negotiations: CommissionNegotiation[];
  artist?: { id: number; name: string };
  buyer?: { id: number; name: string };
}

export default function CommissionDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const t = useTranslations();
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const [message, setMessage] = useState('');
  const [priceOffer, setPriceOffer] = useState('');
  const [deadlineOffer, setDeadlineOffer] = useState('');

  const { data: commission, isLoading } = useQuery({
    queryKey: ['commissions', id],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<CommissionDetail>>(`/commissions/${id}`);
      return data.data;
    },
  });

  const respondMutation = useMutation({
    mutationFn: (payload: { action: string; message?: string; price_offer?: number; deadline_offer?: string }) =>
      api.post(`/commissions/${id}/respond`, payload),
    onSuccess: () => {
      toast.success(t('commissions.replySent'));
      queryClient.invalidateQueries({ queryKey: ['commissions', id] });
      setMessage('');
      setPriceOffer('');
      setDeadlineOffer('');
    },
    onError: (e: ApiError) => toast.error(e.response?.data?.message ?? t('errors.serverError')),
  });

  const deliverMutation = useMutation({
    mutationFn: () => api.post(`/commissions/${id}/deliver`),
    onSuccess: () => {
      toast.success(t('commissions.workSent'));
      queryClient.invalidateQueries({ queryKey: ['commissions', id] });
    },
    onError: (e: ApiError) => toast.error(e.response?.data?.message ?? t('errors.serverError')),
  });

  const confirmMutation = useMutation({
    mutationFn: () => api.post(`/commissions/${id}/confirm-delivery`),
    onSuccess: () => {
      toast.success(t('commissions.deliveryConfirmed'));
      queryClient.invalidateQueries({ queryKey: ['commissions', id] });
    },
    onError: (e: ApiError) => toast.error(e.response?.data?.message ?? t('errors.serverError')),
  });

  if (isLoading) {
    return <div className="flex justify-center p-20"><p className="text-muted-foreground">{t('common.loading')}</p></div>;
  }

  if (!commission) {
    return <div className="flex justify-center p-20"><p className="text-muted-foreground">{t('common.noResults')}</p></div>;
  }

  const isArtist = user?.role === 'artist';
  const isBuyer = user?.role === 'buyer';

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold">{commission.title}</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {commission.budget_min && commission.budget_max && (
              <>{t('commissions.budget', { min: commission.budget_min.toLocaleString(), max: commission.budget_max.toLocaleString(), currency: t('common.currency') })}</>
            )}
          </p>
          {commission.deadline && (
            <p className="text-sm text-muted-foreground">{t('commissions.deadline')}: {new Date(commission.deadline).toLocaleDateString()}</p>
          )}
        </div>
        <Badge variant={statusVariant[commission.status] ?? 'default'}>{t(`commissions.${commission.status}`)}</Badge>
      </div>

      <div className="rounded-lg border p-4 bg-muted/40">
        <p className="text-sm">{commission.description}</p>
      </div>

      <Separator />

      {/* Negotiation thread */}
      <div className="space-y-3">
        <h2 className="font-semibold">{t('commissions.negotiationHistory')}</h2>
        {(commission.negotiations ?? []).length === 0 ? (
          <p className="text-sm text-muted-foreground">{t('commissions.noMessages')}</p>
        ) : (
          <div className="space-y-3">
            {commission.negotiations.map((n) => (
              <div key={n.id} className={`rounded-lg border p-3 ${n.sender_id === user?.id ? 'ms-8 bg-primary/5' : 'me-8'}`}>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-medium text-muted-foreground">
                    {n.sender_id === user?.id ? t('commissions.you') : isArtist ? (commission.buyer?.name ?? t('auth.buyer')) : (commission.artist?.name ?? t('auth.artist'))}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {new Date(n.created_at).toLocaleDateString()}
                  </span>
                </div>
                {n.message && <p className="text-sm">{n.message}</p>}
                {n.proposed_price && (
                  <p className="text-sm font-semibold text-primary mt-1">
                    {t('commissions.proposedPrice')}: {n.proposed_price.toLocaleString()} {t('common.currency')}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Actions */}
      {commission.status === 'pending' && isArtist && (
        <div className="space-y-4 rounded-lg border p-4">
          <h3 className="font-medium">{t('commissions.respondTitle')}</h3>
          <Textarea
            placeholder={t('chat.typeMessage')}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={3}
          />
          {/* Price + deadline only shown for counter-offer, under a heading */}
          <div className="rounded-md border border-dashed p-3 space-y-3">
            <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">{t('commissions.propose')} — {t('commissions.optionalTerms')}</p>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>{t('commissions.offerPrice')}</Label>
                <Input type="number" value={priceOffer} onChange={(e) => setPriceOffer(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>{t('commissions.deadline')}</Label>
                <Input type="date" value={deadlineOffer} onChange={(e) => setDeadlineOffer(e.target.value)} />
              </div>
            </div>
          </div>
          <div className="flex gap-2">
            {/* Accept = agree to buyer's original terms, no price/deadline */}
            <Button
              onClick={() => respondMutation.mutate({ action: 'accept', message })}
              disabled={respondMutation.isPending}
            >
              {t('commissions.accept')}
            </Button>
            {/* Propose = counter with new terms */}
            <Button
              variant="outline"
              onClick={() => respondMutation.mutate({ action: 'counter_offer', message, price_offer: priceOffer ? Number(priceOffer) : undefined, deadline_offer: deadlineOffer || undefined })}
              disabled={respondMutation.isPending}
            >
              {t('commissions.propose')}
            </Button>
            <Button
              variant="destructive"
              onClick={() => respondMutation.mutate({ action: 'decline', message })}
              disabled={respondMutation.isPending}
            >
              {t('commissions.decline')}
            </Button>
          </div>
        </div>
      )}

      {commission.status === 'negotiating' && (
        <div className="space-y-4 rounded-lg border p-4">
          <h3 className="font-medium">{t('commissions.sendReply')}</h3>
          <Textarea
            placeholder={t('chat.typeMessage')}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={3}
          />
          {/* Price + deadline only for counter-offer */}
          <div className="rounded-md border border-dashed p-3 space-y-3">
            <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">{t('commissions.propose')} — {t('commissions.optionalTerms')}</p>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>{t('commissions.offerPrice')}</Label>
                <Input type="number" value={priceOffer} onChange={(e) => setPriceOffer(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>{t('commissions.deadline')}</Label>
                <Input type="date" value={deadlineOffer} onChange={(e) => setDeadlineOffer(e.target.value)} />
              </div>
            </div>
          </div>
          <div className="flex gap-2">
            {/* Both artist and buyer can counter-offer */}
            <Button
              variant="outline"
              onClick={() => respondMutation.mutate({ action: 'counter_offer', message, price_offer: priceOffer ? Number(priceOffer) : undefined, deadline_offer: deadlineOffer || undefined })}
              disabled={respondMutation.isPending || !message}
            >
              {t('commissions.propose')}
            </Button>
            {/* Accept = agree to the other party's last offer, no new terms */}
            <Button
              onClick={() => respondMutation.mutate({ action: 'accept', message })}
              disabled={respondMutation.isPending}
            >
              {t('commissions.accept')}
            </Button>
            {isArtist && (
              <Button
                variant="destructive"
                onClick={() => respondMutation.mutate({ action: 'decline', message })}
                disabled={respondMutation.isPending}
              >
                {t('commissions.decline')}
              </Button>
            )}
          </div>
        </div>
      )}

      {commission.status === 'accepted' && isArtist && (
        <Button onClick={() => deliverMutation.mutate()} disabled={deliverMutation.isPending}>
          {t('commissions.deliver')}
        </Button>
      )}

      {commission.status === 'delivered' && isBuyer && (
        <div className="flex gap-3">
          <Button onClick={() => confirmMutation.mutate()} disabled={confirmMutation.isPending}>
            {t('commissions.confirmDelivery')}
          </Button>
          <Link
            href={`/refunds/new?commission=${commission.id}`}
            className={cn(buttonVariants({ variant: 'outline' }))}
          >
            {t('orders.openDispute')}
          </Link>
        </div>
      )}

      <Link href="/commissions" className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }))}>
        {t('common.back')}
      </Link>
    </div>
  );
}
