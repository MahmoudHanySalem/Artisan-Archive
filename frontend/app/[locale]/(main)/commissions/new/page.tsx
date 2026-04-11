'use client';

import { useForm } from 'react-hook-form';
import { useTranslations, useLocale } from 'next-intl';
import { useRouter, useSearchParams } from 'next/navigation';
import { toast } from 'sonner';
import { useMutation } from '@tanstack/react-query';
import api from '@/lib/axios';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent } from '@/components/ui/card';
import type { ApiResponse } from '@/types/api';
import type { CommissionRequest } from '@/types/models';
import type { ApiError } from '@/types/api';

interface FormData {
  title: string;
  description: string;
  budget_min: string;
  budget_max: string;
  deadline?: string;
}

export default function NewCommissionPage() {
  const t = useTranslations();
  const locale = useLocale();
  const router = useRouter();
  const searchParams = useSearchParams();
  const artistId = searchParams.get('artist');

  const { register, handleSubmit, formState: { errors } } = useForm<FormData>();

  const mutation = useMutation({
    mutationFn: (values: FormData) =>
      api.post<ApiResponse<CommissionRequest>>('/commissions', {
        ...values,
        artist_id: artistId ? Number(artistId) : undefined,
        budget_min: Number(values.budget_min),
        budget_max: Number(values.budget_max),
      }),
    onSuccess: ({ data }) => {
      toast.success(t('commissions.replySent'));
      router.push(`/${locale}/commissions/${data.data.id}`);
    },
    onError: (e: ApiError) => toast.error(e.response?.data?.message ?? t('errors.serverError')),
  });

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <h1 className="text-2xl font-bold mb-6">{t('commissions.new')}</h1>

      <form onSubmit={handleSubmit((v) => mutation.mutate(v))}>
        <Card>
          <CardContent className="space-y-4 pt-6">
            <div className="space-y-1">
              <Label>{t('commissions.requestTitle')} *</Label>
              <Input {...register('title', { required: true, minLength: 3 })} />
              {errors.title && <p className="text-sm text-destructive">{t('errors.minLength', { min: 3 })}</p>}
            </div>
            <div className="space-y-1">
              <Label>{t('commissions.description')} *</Label>
              <Textarea {...register('description', { required: true, minLength: 10 })} rows={5} />
              {errors.description && <p className="text-sm text-destructive">{t('errors.minLength', { min: 10 })}</p>}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>{t('commissions.budgetMin')} ({t('common.currency')})</Label>
                <Input type="number" {...register('budget_min', { required: true })} />
                {errors.budget_min && <p className="text-sm text-destructive">{t('common.required')}</p>}
              </div>
              <div className="space-y-1">
                <Label>{t('commissions.budgetMax')} ({t('common.currency')})</Label>
                <Input type="number" {...register('budget_max', { required: true })} />
                {errors.budget_max && <p className="text-sm text-destructive">{t('common.required')}</p>}
              </div>
            </div>
            <div className="space-y-1">
              <Label>{t('commissions.deadline')}</Label>
              <Input type="date" {...register('deadline')} />
            </div>
            <Button type="submit" className="w-full" disabled={mutation.isPending}>
              {mutation.isPending ? t('common.loading') : t('common.submit')}
            </Button>
          </CardContent>
        </Card>
      </form>
    </div>
  );
}
