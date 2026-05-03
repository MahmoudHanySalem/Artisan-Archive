'use client';

import { useForm } from 'react-hook-form';
import { useTranslations, useLocale } from 'next-intl';
import { useRouter, useSearchParams } from 'next/navigation';
import { toast } from 'sonner';
import { useMutation } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';

import { Link } from '@/i18n/navigation';
import api from '@/lib/axios';
import Container from '@/components/shared/Container';
import PageHeader from '@/components/shared/PageHeader';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import type { ApiResponse, ApiError } from '@/types/api';
import type { RefundRequest } from '@/types/models';

interface FormData {
  reason_category: string;
  description: string;
}

const REASONS = [
  'item_not_as_described',
  'not_delivered',
  'quality_issue',
  'wrong_item',
  'other',
] as const;

export default function NewRefundPage() {
  const t = useTranslations();
  const locale = useLocale();
  const router = useRouter();
  const searchParams = useSearchParams();
  const orderId = searchParams.get('order');
  const commissionId = searchParams.get('commission');

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>({
    defaultValues: { reason_category: '', description: '' },
  });

  const mutation = useMutation({
    mutationFn: (values: FormData) => {
      const payload: Record<string, unknown> = {
        reason_category: values.reason_category,
        description: values.description,
      };
      if (orderId) payload.order_id = Number(orderId);
      if (commissionId) payload.commission_id = Number(commissionId);
      return api.post<ApiResponse<RefundRequest>>('/refunds', payload);
    },
    onSuccess: () => {
      toast.success(t('refunds.submitted'));
      router.push(`/${locale}/orders?tab=refunds`);
    },
    onError: (e: ApiError) =>
      toast.error(e.response?.data?.message ?? t('errors.serverError')),
  });

  return (
    <Container size="narrow">
      <div className="flex flex-col gap-8 py-10">
        <Link
          href="/orders?tab=refunds"
          className="inline-flex items-center gap-1.5 text-sm text-ink-muted transition-colors hover:text-primary"
        >
          <ArrowLeft className="size-4 rtl:rotate-180" />
          {t('refunds.listTitle')}
        </Link>

        <PageHeader
          eyebrow={t('nav.account')}
          title={t('refunds.title')}
        />

        <form
          onSubmit={handleSubmit((v) => mutation.mutate(v))}
          className="flex flex-col gap-5 rounded-lg border border-border/60 bg-card p-6 shadow-card sm:p-8"
        >
          {orderId ? (
            <div className="flex flex-col gap-1.5">
              <Label variant="caps">{t('refunds.orderLabel')}</Label>
              <p className="rounded-sm bg-input-fill px-4 py-3 text-sm font-medium text-ink">
                #{orderId}
              </p>
            </div>
          ) : null}
          {commissionId ? (
            <div className="flex flex-col gap-1.5">
              <Label variant="caps">{t('refunds.commissionLabel')}</Label>
              <p className="rounded-sm bg-input-fill px-4 py-3 text-sm font-medium text-ink">
                #{commissionId}
              </p>
            </div>
          ) : null}

          <div className="flex flex-col gap-2">
            <Label variant="caps">{t('refunds.reason')} *</Label>
            <select
              {...register('reason_category', { required: true })}
              className="h-12 w-full rounded-sm border border-transparent bg-input-fill px-4 text-sm text-ink outline-none transition-colors focus-visible:border-primary/40 focus-visible:ring-3 focus-visible:ring-ring/40"
              defaultValue=""
            >
              <option value="" disabled>
                {t('refunds.selectReason')}
              </option>
              {REASONS.map((r) => (
                <option key={r} value={r}>
                  {t(`refunds.${r}`)}
                </option>
              ))}
            </select>
            {errors.reason_category ? (
              <p className="text-xs text-destructive">
                {t('common.required')}
              </p>
            ) : null}
          </div>

          <div className="flex flex-col gap-2">
            <Label variant="caps">{t('refunds.description')} *</Label>
            <Textarea
              {...register('description', {
                required: true,
                minLength: 10,
              })}
              rows={6}
              className="rounded-sm border-transparent bg-input-fill px-4 py-3 text-sm text-ink placeholder:text-[#6b7280] focus-visible:border-primary/40 focus-visible:ring-3 focus-visible:ring-ring/40"
            />
            {errors.description ? (
              <p className="text-xs text-destructive">
                {t('refunds.requiredMin')}
              </p>
            ) : null}
          </div>

          <Button
            type="submit"
            size="lg"
            disabled={mutation.isPending}
            className="mt-2 w-full sm:w-auto sm:self-end"
          >
            {mutation.isPending
              ? t('common.loading')
              : t('refunds.submit')}
          </Button>
        </form>
      </div>
    </Container>
  );
}
