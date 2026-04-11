'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations, useLocale } from 'next-intl';
import { toast } from 'sonner';
import api from '@/lib/axios';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
// Button used for the withdraw confirmation CTA inside dialog
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { ApiResponse } from '@/types/api';
import type { Wallet, WalletTransaction } from '@/types/models';
import type { ApiError } from '@/types/api';

export default function ArtistWalletPage() {
  const t = useTranslations();
  const locale = useLocale();
  const queryClient = useQueryClient();
  const [amount, setAmount] = useState('');
  const [open, setOpen] = useState(false);

  const { data: wallet, isLoading: walletLoading } = useQuery({
    queryKey: ['wallet'],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<Wallet>>('/wallet');
      return data.data;
    },
  });

  const { data: transactions, isLoading: txLoading } = useQuery({
    queryKey: ['wallet-transactions'],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<WalletTransaction[]>>('/wallet/transactions');
      return data.data;
    },
  });

  const withdrawMutation = useMutation({
    mutationFn: (amt: number) => api.post('/wallet/withdraw', { amount: amt }),
    onSuccess: () => {
      toast.success(t('wallet.withdrawalRequested'));
      queryClient.invalidateQueries({ queryKey: ['wallet'] });
      setOpen(false);
      setAmount('');
    },
    onError: (e: ApiError) => toast.error(e.response?.data?.message ?? t('errors.serverError')),
  });

  const txTypeLabel: Record<string, string> = {
    credit: t('wallet.txCredit'),
    debit: t('wallet.txDebit'),
    hold: t('wallet.txHold'),
    release: t('wallet.txRelease'),
    commission: t('wallet.txCommission'),
  };

  const isLoading = walletLoading || txLoading;

  if (isLoading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-8 space-y-6">
        <div className="h-8 w-40 bg-muted rounded animate-pulse" />
        <div className="grid grid-cols-2 gap-4">
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="h-28 bg-muted rounded-xl animate-pulse" />
          ))}
        </div>
        <div className="h-10 w-32 bg-muted rounded animate-pulse" />
        <div className="space-y-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-16 bg-muted rounded-lg animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 space-y-6">
      <h1 className="text-2xl font-bold">{t('wallet.title')}</h1>

      <div className="grid grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">{t('wallet.available')}</CardTitle></CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-green-600">
              {wallet?.available_balance?.toLocaleString(locale === 'ar' ? 'ar-EG' : 'en-US') ?? '0'} {t('common.currency')}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">{t('wallet.pending')}</CardTitle></CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-yellow-600">
              {wallet?.pending_balance?.toLocaleString(locale === 'ar' ? 'ar-EG' : 'en-US') ?? '0'} {t('common.currency')}
            </p>
          </CardContent>
        </Card>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger className={cn(buttonVariants())}>
          {t('wallet.withdraw')}
        </DialogTrigger>
        <DialogContent>
          <DialogHeader><DialogTitle>{t('wallet.withdraw')}</DialogTitle></DialogHeader>
          <div className="space-y-4 pt-2">
            <div className="space-y-1">
              <Label>{t('wallet.withdrawAmount')}</Label>
              <Input type="number" min="1" value={amount} onChange={(e) => setAmount(e.target.value)} />
            </div>
            <p className="text-sm text-muted-foreground">{t('wallet.maxLimit', { amount: wallet?.available_balance?.toLocaleString(locale === 'ar' ? 'ar-EG' : 'en-US') ?? 0, currency: t('common.currency') })}</p>
            <Button
              className="w-full"
              onClick={() => withdrawMutation.mutate(Number(amount))}
              disabled={!amount || Number(amount) <= 0 || withdrawMutation.isPending}
            >
              {withdrawMutation.isPending ? t('common.loading') : t('common.submit')}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Separator />

      <div>
        <h2 className="font-semibold mb-4">{t('wallet.transactions')}</h2>
        <div className="space-y-2">
          {(transactions ?? []).length === 0 ? (
            <p className="text-muted-foreground text-sm">{t('common.noResults')}</p>
          ) : (
            (transactions ?? []).map((tx) => (
              <div key={tx.id} className="flex items-center justify-between rounded-lg border p-3">
                <div>
                  <p className="text-sm font-medium">{txTypeLabel[tx.type] ?? tx.type}</p>
                  {tx.description && <p className="text-xs text-muted-foreground">{tx.description}</p>}
                </div>
                <p className={`font-semibold ${tx.type === 'credit' || tx.type === 'release' ? 'text-green-600' : 'text-destructive'}`}>
                  {tx.type === 'credit' || tx.type === 'release' ? '+' : '-'}
                  {tx.amount.toLocaleString(locale === 'ar' ? 'ar-EG' : 'en-US')} {t('common.currency')}
                </p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
