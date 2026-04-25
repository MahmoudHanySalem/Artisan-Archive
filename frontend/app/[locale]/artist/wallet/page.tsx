'use client';

import * as React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations, useLocale } from 'next-intl';
import { toast } from 'sonner';
import {
  ArrowDownToLine,
  ArrowUpRight,
  Eye,
  Filter,
  Search,
  TrendingUp,
  Users,
} from 'lucide-react';

import api from '@/lib/axios';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { Link } from '@/i18n/navigation';
import type { ApiResponse, ApiError } from '@/types/api';
import type { Wallet } from '@/types/models';

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

interface RevenuePoint {
  key: string;
  month: string;
  amount: number;
}

interface WalletOverview {
  revenue_growth: RevenuePoint[];
  growth_pct: number;
  best_selling_category: {
    id: number;
    name: { ar?: string; en?: string } | string | null;
    units: number;
  } | null;
  new_customers_week: number;
  profile_views_30d: number;
}

interface TransactionRow {
  id: number;
  type: 'credit' | 'debit' | 'hold' | 'release' | 'commission';
  amount: number;
  description?: string;
  created_at: string;
  meta: {
    artpiece_title: string | null;
    order_number: string | null;
    commission_title: string | null;
    detail_label: 'direct_purchase' | 'commission_deposit' | null;
  };
}

interface WithdrawForm {
  amount: string;
  bank_name: string;
  account_number: string;
  account_holder_name: string;
}

interface ArtistProfileResponse {
  profile?: {
    bank_name?: string;
    account_number?: string;
    account_holder_name?: string;
  };
}

/* ------------------------------------------------------------------ */
/*  Page                                                               */
/* ------------------------------------------------------------------ */

export default function ArtistWalletPage() {
  const t = useTranslations();
  const locale = useLocale();
  const queryClient = useQueryClient();
  const nf = locale === 'ar' ? 'ar-EG' : 'en-US';

  const [open, setOpen] = React.useState(false);
  const [search, setSearch] = React.useState('');
  const [range, setRange] = React.useState<'6m' | '1y'>('6m');
  const [form, setForm] = React.useState<WithdrawForm>({
    amount: '',
    bank_name: '',
    account_number: '',
    account_holder_name: '',
  });
  const [estimatedArrivalISO] = React.useState(() =>
    new Date(Date.now() + 3 * 864e5).toISOString(),
  );

  const { data: wallet } = useQuery({
    queryKey: ['wallet'],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<Wallet>>('/wallet');
      return data.data;
    },
  });

  const { data: overview } = useQuery({
    queryKey: ['wallet-overview'],
    queryFn: async () => {
      const { data } =
        await api.get<ApiResponse<WalletOverview>>('/wallet/overview');
      return data.data;
    },
  });

  const { data: transactions } = useQuery({
    queryKey: ['wallet-transactions'],
    queryFn: async () => {
      const { data } =
        await api.get<ApiResponse<TransactionRow[]>>('/wallet/transactions');
      return data.data;
    },
  });

  const { data: profileData } = useQuery({
    queryKey: ['artist-profile'],
    queryFn: async () => {
      const { data } =
        await api.get<ApiResponse<ArtistProfileResponse>>('/artist/profile');
      return data.data;
    },
  });

  React.useEffect(() => {
    if (open && profileData?.profile) {
      setForm((prev) => ({
        ...prev,
        bank_name: profileData.profile?.bank_name ?? prev.bank_name,
        account_number:
          profileData.profile?.account_number ?? prev.account_number,
        account_holder_name:
          profileData.profile?.account_holder_name ?? prev.account_holder_name,
      }));
    }
  }, [open, profileData]);

  const withdrawMutation = useMutation({
    mutationFn: () =>
      api.post('/wallet/withdraw', {
        amount: Number(form.amount),
        bank_name: form.bank_name,
        account_number: form.account_number,
        account_holder_name: form.account_holder_name,
      }),
    onSuccess: () => {
      toast.success(t('wallet.withdrawalRequested'));
      queryClient.invalidateQueries({ queryKey: ['wallet'] });
      setOpen(false);
      setForm((p) => ({ ...p, amount: '' }));
    },
    onError: (e: ApiError) =>
      toast.error(e.response?.data?.message ?? t('errors.serverError')),
  });

  const formatCurrency = (n: number) =>
    n.toLocaleString(nf, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const formatCompact = (n: number) =>
    new Intl.NumberFormat(nf, { notation: 'compact', maximumFractionDigits: 1 }).format(n);
  const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString(nf, {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });

  const available = Number(wallet?.available_balance ?? 0);
  const pending = Number(wallet?.pending_balance ?? 0);
  const growthPct = overview?.growth_pct ?? 0;
  const growthSign = growthPct >= 0 ? '+' : '';

  const canSubmit =
    !!form.amount &&
    Number(form.amount) > 0 &&
    !!form.bank_name.trim() &&
    !!form.account_number.trim() &&
    !!form.account_holder_name.trim();

  const filteredTx = (transactions ?? []).filter((tx) => {
    if (!search.trim()) return true;
    const needle = search.toLowerCase();
    return (
      (tx.meta.order_number ?? '').toLowerCase().includes(needle) ||
      (tx.meta.artpiece_title ?? '').toLowerCase().includes(needle) ||
      (tx.description ?? '').toLowerCase().includes(needle)
    );
  });

  const bestCategoryName = (() => {
    const raw = overview?.best_selling_category?.name;
    if (!raw) return null;
    if (typeof raw === 'string') return raw;
    return (raw[locale as 'ar' | 'en'] ?? raw.en ?? null);
  })();

  return (
    <div className="mx-auto w-full max-w-[1080px] px-4 py-10 sm:px-6 lg:px-10">
      {/* Header */}
      <div className="mb-8 flex flex-col gap-1">
        <h1 className="font-(family-name:--font-display) text-[34px] font-extrabold leading-[1.1] tracking-[-0.01em] text-ink sm:text-[36px]">
          {t('artistStudio.financialOverview')}
        </h1>
        <p className="text-[14px] text-ink-muted">
          {t('artistStudio.financialOverviewSubtitle')}
        </p>
      </div>

      {/* Row 1: Balance cards */}
      <div className="mb-6 grid grid-cols-1 gap-5 lg:grid-cols-[2fr_1fr]">
        {/* Available Balance (dark teal) */}
        <div className="relative overflow-hidden rounded-xl bg-[#0f3c42] p-7 text-white shadow-[0_1px_2px_rgba(15,60,66,0.18)]">
          <svg
            aria-hidden
            className="absolute -bottom-8 end-0 size-56 text-white/5"
            viewBox="0 0 100 100"
            fill="currentColor"
          >
            <path d="M50 5 L88 27 V73 L50 95 L12 73 V27 Z" />
          </svg>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-white/70">
            {t('artistStudio.availableBalance')}
          </p>
          <div className="mt-3 flex flex-wrap items-baseline gap-3">
            <p className="font-(family-name:--font-display) text-[38px] font-extrabold leading-none tracking-[-0.01em]">
              {t('common.currency')} {formatCurrency(available)}
            </p>
            <span className="inline-flex items-center rounded-full bg-[#8aa86a]/30 px-2.5 py-1 text-[11.5px] font-semibold text-[#c6da95]">
              {t('artistStudio.vsLastMonth', { pct: `${growthSign}${growthPct}%` })}
            </span>
          </div>
          <div className="mt-6 flex flex-wrap gap-2.5">
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger
                className="inline-flex items-center gap-1.5 rounded-md bg-white px-4 py-2.5 text-[12.5px] font-bold uppercase tracking-[0.14em] text-[#0f3c42] transition-colors hover:bg-white/90"
              >
                <ArrowDownToLine className="size-4" strokeWidth={2} />
                {t('artistStudio.withdrawFunds')}
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>{t('wallet.withdraw')}</DialogTitle>
                </DialogHeader>
                <div className="flex flex-col gap-5 pt-2">
                  <div className="flex flex-col gap-2">
                    <Label variant="caps">{t('wallet.withdrawAmount')}</Label>
                    <Input
                      type="number"
                      min="1"
                      value={form.amount}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, amount: e.target.value }))
                      }
                    />
                    <p className="text-xs text-ink-muted">
                      {t('wallet.maxLimit', {
                        amount: formatCurrency(available),
                        currency: t('common.currency'),
                      })}
                    </p>
                  </div>

                  <div className="flex flex-col gap-3 border-t border-border/60 pt-4">
                    <div className="flex flex-col gap-1">
                      <p className="text-sm font-semibold text-ink">
                        {t('wallet.bankInfo')}
                      </p>
                      {!profileData?.profile?.bank_name ? (
                        <p className="text-xs text-ink-muted">
                          {t('wallet.bankInfoHint')}
                        </p>
                      ) : null}
                    </div>
                    <div className="flex flex-col gap-2">
                      <Label variant="caps">{t('wallet.bankName')}</Label>
                      <Input
                        value={form.bank_name}
                        onChange={(e) =>
                          setForm((p) => ({ ...p, bank_name: e.target.value }))
                        }
                      />
                    </div>
                    <div className="flex flex-col gap-2">
                      <Label variant="caps">{t('wallet.accountNumber')}</Label>
                      <Input
                        value={form.account_number}
                        onChange={(e) =>
                          setForm((p) => ({ ...p, account_number: e.target.value }))
                        }
                      />
                    </div>
                    <div className="flex flex-col gap-2">
                      <Label variant="caps">{t('wallet.accountHolderName')}</Label>
                      <Input
                        value={form.account_holder_name}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            account_holder_name: e.target.value,
                          }))
                        }
                      />
                    </div>
                  </div>

                  <Button
                    size="lg"
                    onClick={() => withdrawMutation.mutate()}
                    disabled={!canSubmit || withdrawMutation.isPending}
                  >
                    {withdrawMutation.isPending
                      ? t('common.loading')
                      : t('common.submit')}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>

            <button
              type="button"
              className="inline-flex items-center rounded-md border border-white/30 bg-white/5 px-4 py-2.5 text-[12.5px] font-bold uppercase tracking-[0.14em] text-white transition-colors hover:bg-white/10"
            >
              {t('artistStudio.viewStatements')}
            </button>
          </div>
        </div>

        {/* Pending Balance (cream) */}
        <div className="relative overflow-hidden rounded-xl border border-[rgba(221,192,185,0.35)] bg-[#fbf2ee] p-6 shadow-[0_1px_2px_rgba(30,27,25,0.04)]">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-ink-muted">
            {t('artistStudio.pendingBalance')}
          </p>
          <p className="mt-3 font-(family-name:--font-display) text-[30px] font-extrabold leading-none tracking-[-0.01em] text-ink">
            {t('common.currency')} {formatCurrency(pending)}
          </p>
          <p className="mt-2 text-[12px] text-ink-muted">
            {t('artistStudio.estimatedArrival', {
              date: formatDate(estimatedArrivalISO),
            })}
          </p>
          <div className="mt-6">
            <div className="flex items-center justify-between text-[11px] font-semibold text-ink-muted">
              <span>{t('artistStudio.verificationProgress')}</span>
              <span className="text-ink">85%</span>
            </div>
            <div className="mt-2 h-[3px] w-full overflow-hidden rounded-full bg-[#ebdad3]">
              <div className="h-full w-[85%] rounded-full bg-primary" />
            </div>
          </div>
        </div>
      </div>

      {/* Row 2: Revenue growth + Insights */}
      <div className="mb-6 grid grid-cols-1 gap-5 lg:grid-cols-[2fr_1fr]">
        <RevenueGrowthCard
          data={overview?.revenue_growth ?? []}
          range={range}
          onRangeChange={setRange}
          nfFormat={formatCompact}
          currency={t('common.currency')}
          title={t('artistStudio.revenueGrowth')}
          sixMonths={t('artistStudio.sixMonths')}
          oneYear={t('artistStudio.oneYear')}
        />
        <InsightsCard
          eyebrow={t('artistStudio.recentInsights')}
          bestCategoryLabel={t('artistStudio.bestSellingCategory')}
          bestCategoryValue={bestCategoryName ?? '—'}
          newCustomersLabel={t('artistStudio.newCustomers')}
          newCustomersValue={t('artistStudio.newCustomersValue', {
            count: overview?.new_customers_week ?? 0,
          })}
          profileViewsLabel={t('artistStudio.profileViews')}
          profileViewsValue={t('artistStudio.profileViewsValue', {
            count: formatCompact(overview?.profile_views_30d ?? 0),
          })}
          fullAnalyticsLabel={t('artistStudio.fullAnalytics')}
        />
      </div>

      {/* Row 3: Recent Transactions */}
      <TransactionsCard
        transactions={filteredTx}
        search={search}
        onSearch={setSearch}
        nf={nf}
        locale={locale}
        title={t('artistStudio.recentTransactions')}
        searchPlaceholder={t('artistStudio.searchOrders')}
        headers={{
          id: t('artistStudio.transactionId'),
          detail: t('artistStudio.artpieceDetail'),
          date: t('artistStudio.date'),
          status: t('artistStudio.status'),
          amount: t('artistStudio.amount'),
        }}
        detailLabels={{
          direct_purchase: t('artistStudio.directPurchase'),
          commission_deposit: t('artistStudio.commissionDeposit'),
        }}
        statusLabels={{
          completed: t('artistStudio.statusCompleted'),
          processing: t('artistStudio.statusProcessing'),
          pending: t('artistStudio.statusPending'),
        }}
        loadMoreLabel={t('artistStudio.loadMoreTransactions')}
        currency={t('common.currency')}
        formatCurrency={formatCurrency}
        formatDate={formatDate}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Revenue Growth                                                     */
/* ------------------------------------------------------------------ */

interface RevenueGrowthProps {
  data: RevenuePoint[];
  range: '6m' | '1y';
  onRangeChange: (r: '6m' | '1y') => void;
  nfFormat: (n: number) => string;
  currency: string;
  title: string;
  sixMonths: string;
  oneYear: string;
}

function RevenueGrowthCard({
  data,
  range,
  onRangeChange,
  nfFormat,
  currency,
  title,
  sixMonths,
  oneYear,
}: RevenueGrowthProps) {
  const [hoverIndex, setHoverIndex] = React.useState<number | null>(null);
  const max = Math.max(1, ...data.map((d) => d.amount));
  const peakIdx = data.reduce(
    (best, d, i) => (d.amount >= (data[best]?.amount ?? 0) ? i : best),
    0,
  );
  const active = hoverIndex ?? peakIdx;

  return (
    <div className="rounded-xl border border-[rgba(221,192,185,0.3)] bg-white p-6 shadow-[0_1px_2px_rgba(30,27,25,0.04)] sm:p-7">
      <div className="mb-6 flex items-start justify-between gap-3">
        <h3 className="font-(family-name:--font-display) text-[18px] font-bold text-ink">
          {title}
        </h3>
        <div className="inline-flex items-center gap-1 rounded-full border border-[rgba(221,192,185,0.5)] bg-[#fbf2ee] p-1">
          <ToggleBtn
            active={range === '6m'}
            onClick={() => onRangeChange('6m')}
          >
            {sixMonths}
          </ToggleBtn>
          <ToggleBtn
            active={range === '1y'}
            onClick={() => onRangeChange('1y')}
          >
            {oneYear}
          </ToggleBtn>
        </div>
      </div>

      {/* Chart */}
      {data.length === 0 ? (
        <div className="flex h-[240px] items-center justify-center text-sm text-ink-muted">
          —
        </div>
      ) : (
        <>
          <div className="flex h-[240px] items-end gap-4 sm:gap-6">
            {data.map((d, i) => {
              const pct = (d.amount / max) * 100;
              const height = d.amount > 0 ? Math.max(pct, 4) : 2;
              const isActive = i === active;
              return (
                <div
                  key={d.key}
                  className="relative flex h-full flex-1 items-end"
                  onMouseEnter={() => setHoverIndex(i)}
                  onMouseLeave={() => setHoverIndex(null)}
                >
                  {isActive && d.amount > 0 ? (
                    <div className="pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-md bg-ink px-2 py-1 text-[11px] font-semibold text-white shadow-[0_2px_6px_rgba(30,27,25,0.2)]">
                      {currency} {nfFormat(d.amount)}
                    </div>
                  ) : null}
                  <div
                    className={cn(
                      'w-full rounded-t-md transition-colors',
                      isActive && d.amount > 0 ? 'bg-[#0f3c42]' : 'bg-[#f3dcd2]',
                    )}
                    style={{ height: `${height}%` }}
                    aria-label={`${d.month} ${d.amount}`}
                  />
                </div>
              );
            })}
          </div>
          <div className="mt-3 flex gap-4 sm:gap-6">
            {data.map((d) => (
              <span
                key={d.key}
                className="flex-1 text-center text-[10.5px] font-semibold uppercase tracking-[0.14em] text-ink-muted"
              >
                {d.month}
              </span>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function ToggleBtn({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'rounded-full px-3.5 py-1.5 text-[11.5px] font-semibold transition-colors',
        active
          ? 'bg-white text-ink shadow-[0_1px_2px_rgba(30,27,25,0.08)]'
          : 'text-ink-muted hover:text-ink',
      )}
    >
      {children}
    </button>
  );
}

/* ------------------------------------------------------------------ */
/*  Insights                                                           */
/* ------------------------------------------------------------------ */

interface InsightsProps {
  eyebrow: string;
  bestCategoryLabel: string;
  bestCategoryValue: string;
  newCustomersLabel: string;
  newCustomersValue: string;
  profileViewsLabel: string;
  profileViewsValue: string;
  fullAnalyticsLabel: string;
}

function InsightsCard({
  eyebrow,
  bestCategoryLabel,
  bestCategoryValue,
  newCustomersLabel,
  newCustomersValue,
  profileViewsLabel,
  profileViewsValue,
  fullAnalyticsLabel,
}: InsightsProps) {
  return (
    <div className="flex flex-col rounded-xl border border-[rgba(221,192,185,0.3)] bg-[#fbf2ee]/80 p-6 shadow-[0_1px_2px_rgba(30,27,25,0.04)]">
      <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-ink-muted">
        {eyebrow}
      </p>
      <ul className="mt-5 flex flex-col gap-4">
        <InsightRow
          icon={TrendingUp}
          iconTone="terracotta"
          label={bestCategoryLabel}
          value={bestCategoryValue}
        />
        <InsightRow
          icon={Users}
          iconTone="teal"
          label={newCustomersLabel}
          value={newCustomersValue}
        />
        <InsightRow
          icon={Eye}
          iconTone="terracotta"
          label={profileViewsLabel}
          value={profileViewsValue}
        />
      </ul>
      <div className="mt-auto pt-5">
        <Link
          href="/artist/wallet"
          className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-[0.18em] text-primary transition-colors hover:text-[#7a3220]"
        >
          {fullAnalyticsLabel}
          <ArrowUpRight className="size-3.5 rtl:rotate-270" strokeWidth={2} />
        </Link>
      </div>
    </div>
  );
}

function InsightRow({
  icon: Icon,
  iconTone,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  iconTone: 'terracotta' | 'teal';
  label: string;
  value: string;
}) {
  const tileBg = iconTone === 'terracotta' ? 'bg-[#f3dcd2]' : 'bg-[#d5e6e8]';
  const iconColor = iconTone === 'terracotta' ? 'text-primary' : 'text-[#30666f]';
  return (
    <li className="flex items-start gap-3">
      <span className={cn('flex size-9 shrink-0 items-center justify-center rounded-md', tileBg)}>
        <Icon className={cn('size-4', iconColor)} strokeWidth={1.75} />
      </span>
      <div className="flex min-w-0 flex-col">
        <p className="text-[12.5px] font-semibold text-ink">{label}</p>
        <p className="text-[12px] text-ink-muted">{value}</p>
      </div>
    </li>
  );
}

/* ------------------------------------------------------------------ */
/*  Transactions                                                       */
/* ------------------------------------------------------------------ */

interface TransactionsProps {
  transactions: TransactionRow[];
  search: string;
  onSearch: (s: string) => void;
  nf: string;
  locale: string;
  title: string;
  searchPlaceholder: string;
  headers: { id: string; detail: string; date: string; status: string; amount: string };
  detailLabels: { direct_purchase: string; commission_deposit: string };
  statusLabels: { completed: string; processing: string; pending: string };
  loadMoreLabel: string;
  currency: string;
  formatCurrency: (n: number) => string;
  formatDate: (iso: string) => string;
}

function TransactionsCard({
  transactions,
  search,
  onSearch,
  title,
  searchPlaceholder,
  headers,
  detailLabels,
  statusLabels,
  loadMoreLabel,
  currency,
  formatCurrency,
  formatDate,
}: TransactionsProps) {
  const getStatus = (tx: TransactionRow): keyof typeof statusLabels => {
    if (tx.type === 'release' || tx.type === 'credit') return 'completed';
    if (tx.type === 'hold') return 'processing';
    return 'pending';
  };

  return (
    <div className="rounded-xl border border-[rgba(221,192,185,0.3)] bg-white p-6 shadow-[0_1px_2px_rgba(30,27,25,0.04)] sm:p-7">
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <h3 className="font-(family-name:--font-display) text-[18px] font-bold text-ink">
          {title}
        </h3>
        <div className="ms-auto flex items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-ink-muted" />
            <input
              type="search"
              value={search}
              onChange={(e) => onSearch(e.target.value)}
              placeholder={searchPlaceholder}
              className="h-10 w-[240px] rounded-full border border-[rgba(221,192,185,0.5)] bg-white ps-10 pe-4 text-[13px] text-ink outline-none placeholder:text-ink-muted focus:border-primary/40 focus:ring-3 focus:ring-ring/40"
            />
          </div>
          <button
            type="button"
            className="flex size-10 items-center justify-center rounded-md border border-[rgba(221,192,185,0.5)] bg-white text-ink-muted transition-colors hover:text-ink"
            aria-label="filter"
          >
            <Filter className="size-4" strokeWidth={1.75} />
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-[rgba(221,192,185,0.4)]">
              <Th>{headers.id}</Th>
              <Th>{headers.detail}</Th>
              <Th>{headers.date}</Th>
              <Th>{headers.status}</Th>
              <Th className="text-end">{headers.amount}</Th>
            </tr>
          </thead>
          <tbody>
            {transactions.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-12 text-center text-[13px] text-ink-muted">
                  —
                </td>
              </tr>
            ) : (
              transactions.map((tx) => {
                const status = getStatus(tx);
                const code = tx.meta.order_number ?? `#TXN-${tx.id.toString().padStart(6, '0')}`;
                const detailKey = tx.meta.detail_label ?? 'direct_purchase';
                return (
                  <tr
                    key={tx.id}
                    className="border-b border-[rgba(221,192,185,0.25)] last:border-b-0"
                  >
                    <Td>
                      <span className="font-mono text-[12.5px] font-semibold text-ink">
                        {code}
                      </span>
                    </Td>
                    <Td>
                      <div className="flex items-center gap-3">
                        <div className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-md bg-[#fbf2ee]">
                          <span className="size-2 rounded-full bg-primary/50" />
                        </div>
                        <div className="flex min-w-0 flex-col">
                          <p className="truncate text-[13px] font-semibold text-ink">
                            {tx.meta.artpiece_title ?? tx.description ?? '—'}
                          </p>
                          <p className="text-[11.5px] text-ink-muted">
                            {detailLabels[detailKey]}
                          </p>
                        </div>
                      </div>
                    </Td>
                    <Td>
                      <span className="text-[13px] text-ink-muted">
                        {formatDate(tx.created_at)}
                      </span>
                    </Td>
                    <Td>
                      <StatusPill status={status} label={statusLabels[status]} />
                    </Td>
                    <Td className="text-end">
                      <span className="font-(family-name:--font-display) text-[14px] font-bold text-ink">
                        {currency} {formatCurrency(tx.amount)}
                      </span>
                    </Td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {transactions.length > 0 ? (
        <div className="mt-5 flex justify-center">
          <button
            type="button"
            className="text-[11px] font-bold uppercase tracking-[0.18em] text-primary transition-colors hover:text-[#7a3220]"
          >
            {loadMoreLabel}
          </button>
        </div>
      ) : null}
    </div>
  );
}

function Th({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <th
      className={cn(
        'py-3 text-[10.5px] font-bold uppercase tracking-[0.14em] text-ink-muted',
        className,
      )}
    >
      {children}
    </th>
  );
}

function Td({ children, className }: { children: React.ReactNode; className?: string }) {
  return <td className={cn('py-4 align-middle', className)}>{children}</td>;
}

function StatusPill({
  status,
  label,
}: {
  status: 'completed' | 'processing' | 'pending';
  label: string;
}) {
  const tone = {
    completed: 'bg-[#dbf0d9] text-[#3e7d36]',
    processing: 'bg-[#fae7c2] text-[#8a6021]',
    pending: 'bg-[#f1e4de] text-ink-muted',
  }[status];
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-[0.14em]',
        tone,
      )}
    >
      {label}
    </span>
  );
}
