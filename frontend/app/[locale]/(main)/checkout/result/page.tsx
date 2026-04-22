'use client';

import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { AlertCircle, Check, Loader2, Pencil } from 'lucide-react';

import { Link } from '@/i18n/navigation';
import Container from '@/components/shared/Container';
import { cn } from '@/lib/utils';

type Status = 'success' | 'processing' | 'failed';

function ResultInner() {
  const t = useTranslations();
  const searchParams = useSearchParams();
  const status = (searchParams.get('status') ?? 'success') as Status;
  const reason = searchParams.get('reason') ?? '';

  if (status === 'processing') {
    return <ProcessingCard t={t} />;
  }
  if (status === 'failed') {
    return <FailedCard t={t} reason={reason} />;
  }
  return <SuccessCard t={t} />;
}

function ProcessingCard({
  t,
}: {
  t: ReturnType<typeof useTranslations>;
}) {
  return (
    <ResultFrame topBar={null}>
      <div className="flex flex-col items-center gap-5 px-8 py-10 text-center">
        <div className="relative flex size-20 items-center justify-center">
          <span className="absolute inset-0 rounded-full border-2 border-dashed border-primary/40" />
          <Loader2
            className="size-9 animate-spin text-primary"
            strokeWidth={1.75}
          />
        </div>
        <h1 className="font-(family-name:--font-display) text-2xl font-bold text-ink">
          {t('checkout.resultProcessingTitle')}
        </h1>
        <p className="max-w-xs text-sm leading-relaxed text-ink-muted">
          {t('checkout.resultProcessingBody')}
        </p>
        <div className="flex items-center gap-1.5 pt-1">
          <Dot delay={0} />
          <Dot delay={200} />
          <Dot delay={400} />
        </div>
      </div>
    </ResultFrame>
  );
}

function FailedCard({
  t,
  reason,
}: {
  t: ReturnType<typeof useTranslations>;
  reason: string;
}) {
  return (
    <ResultFrame topBar="failed">
      <div className="flex flex-col items-center gap-5 px-8 py-10 text-center">
        <div className="flex size-14 items-center justify-center rounded-md bg-[#fde3e1]">
          <div className="flex size-10 items-center justify-center rounded-full bg-[#8b2a1e] text-white">
            <AlertCircle className="size-5" strokeWidth={2.25} />
          </div>
        </div>
        <h1 className="font-(family-name:--font-display) text-2xl font-bold text-ink">
          {t('checkout.resultFailedTitle')}
        </h1>
        <p className="max-w-xs text-sm leading-relaxed text-ink-muted">
          {reason || t('checkout.resultFailedBody')}
        </p>
        <div className="flex w-full flex-col gap-2.5 pt-2">
          <Link
            href="/checkout"
            className="btn-brand inline-flex h-11 items-center justify-center rounded-md px-6 text-xs font-bold uppercase tracking-[0.12em]"
          >
            {t('checkout.tryAgain')}
          </Link>
          <Link
            href="/checkout"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-md border border-[rgba(221,192,185,0.6)] bg-white px-6 text-xs font-bold uppercase tracking-[0.12em] text-ink transition-colors hover:border-primary hover:text-primary"
          >
            <Pencil className="size-3.5" strokeWidth={2} />
            {t('checkout.editPaymentDetails')}
          </Link>
          <Link
            href="/products"
            className="inline-flex h-11 items-center justify-center rounded-md border border-[rgba(221,192,185,0.6)] bg-white px-6 text-xs font-bold uppercase tracking-[0.12em] text-ink transition-colors hover:border-primary hover:text-primary"
          >
            {t('checkout.returnToMarketplace')}
          </Link>
        </div>
      </div>
    </ResultFrame>
  );
}

function SuccessCard({
  t,
}: {
  t: ReturnType<typeof useTranslations>;
}) {
  return (
    <ResultFrame topBar="success">
      <div className="flex flex-col items-center gap-5 px-8 py-10 text-center">
        <div className="flex size-14 items-center justify-center rounded-md bg-[#c9e6eb]">
          <div className="flex size-10 items-center justify-center rounded-full bg-[#1e3a3d] text-white">
            <Check className="size-5" strokeWidth={2.5} />
          </div>
        </div>
        <h1 className="font-(family-name:--font-display) text-2xl font-bold leading-tight text-ink">
          {t('checkout.resultSuccessTitle')}
        </h1>
        <p className="max-w-sm text-sm leading-relaxed text-ink-muted">
          {t('checkout.resultSuccessBody')}
        </p>
        <div className="flex w-full flex-col gap-2.5 pt-2">
          <Link
            href="/orders"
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
    </ResultFrame>
  );
}

function ResultFrame({
  topBar,
  children,
}: {
  topBar: 'success' | 'failed' | null;
  children: React.ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-ink/45 px-4 py-10">
      <div className="relative w-full max-w-md overflow-hidden rounded-lg bg-white shadow-card-hover">
        {topBar ? (
          <div
            className={cn(
              'h-1.5 w-full',
              topBar === 'success'
                ? 'bg-primary'
                : 'bg-[#8b2a1e]'
            )}
          />
        ) : null}
        {children}
      </div>
    </div>
  );
}

function Dot({ delay }: { delay: number }) {
  return (
    <span
      className="size-1.5 animate-pulse rounded-full bg-primary"
      style={{ animationDelay: `${delay}ms` }}
    />
  );
}

export default function CheckoutResultPage() {
  return (
    <Suspense
      fallback={
        <Container>
          <div className="flex min-h-[60vh] items-center justify-center">
            <Loader2
              className="size-8 animate-spin text-primary"
              strokeWidth={1.5}
            />
          </div>
        </Container>
      }
    >
      <ResultInner />
    </Suspense>
  );
}
