'use client';

import { useForm } from 'react-hook-form';
import { useTranslations, useLocale } from 'next-intl';
import { useRouter, useSearchParams } from 'next/navigation';
import { toast } from 'sonner';
import { useMutation } from '@tanstack/react-query';
import api from '@/lib/axios';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent } from '@/components/ui/card';
import type { ApiResponse } from '@/types/api';
import type { RefundRequest } from '@/types/models';
import type { ApiError } from '@/types/api';

interface FormData {
  order_id: number;
  reason_category: string;
  description: string;
}

const REASONS = ['item_not_as_described', 'not_delivered', 'quality_issue', 'wrong_item', 'other'];

export default function NewRefundPage() {
  const t = useTranslations();
  const locale = useLocale();
  const router = useRouter();
  const searchParams = useSearchParams();
  const orderId = searchParams.get('order');

  const { register, handleSubmit, setValue, formState: { errors } } = useForm<FormData>({
    defaultValues: { order_id: orderId ? Number(orderId) : 0, reason_category: '', description: '' },
  });

  const mutation = useMutation({
    mutationFn: (values: FormData) =>
      api.post<ApiResponse<RefundRequest>>('/refunds', values),
    onSuccess: () => {
      toast.success(t('refunds.submitted'));
      router.push(`/${locale}/orders`);
    },
    onError: (e: ApiError) => toast.error(e.response?.data?.message ?? t('errors.serverError')),
  });

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <h1 className="text-2xl font-bold mb-6">{t('refunds.title')}</h1>

      <form onSubmit={handleSubmit((v) => mutation.mutate(v))}>
        <Card>
          <CardContent className="space-y-4 pt-6">
            <div className="space-y-1">
              <Label>{t('refunds.orderLabel')} *</Label>
              <input type="hidden" {...register('order_id', { valueAsNumber: true })} />
              <p className="text-sm bg-muted p-2 rounded"># {orderId}</p>
            </div>

            <div className="space-y-1">
              <Label>{t('refunds.reason')} *</Label>
              <Select onValueChange={(v: unknown) => { if (typeof v === 'string') setValue('reason_category', v); }}>
                <SelectTrigger><SelectValue placeholder={t('refunds.selectReason')} /></SelectTrigger>
                <SelectContent>
                  {REASONS.map((r) => (
                    <SelectItem key={r} value={r}>{r.replace(/_/g, ' ')}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.reason_category && <p className="text-sm text-destructive">{t('common.required')}</p>}
            </div>

            <div className="space-y-1">
              <Label>{t('refunds.description')} *</Label>
              <Textarea {...register('description', { required: true, minLength: 10 })} rows={5} />
              {errors.description && <p className="text-sm text-destructive">{t('refunds.requiredMin')}</p>}
            </div>

            <Button type="submit" className="w-full" disabled={mutation.isPending}>
              {mutation.isPending ? t('common.loading') : t('refunds.submit')}
            </Button>
          </CardContent>
        </Card>
      </form>
    </div>
  );
}
