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
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { ApiError } from '@/types/api';

interface ResetForm {
  password: string;
  password_confirmation: string;
}

export default function ResetPasswordPage() {
  const t = useTranslations();
  const locale = useLocale();
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get('token') ?? '';
  const email = searchParams.get('email') ?? '';

  const { register, handleSubmit, formState: { errors } } = useForm<ResetForm>();

  const mutation = useMutation({
    mutationFn: (values: ResetForm) =>
      api.post('/auth/password/reset', { ...values, token, email }),
    onSuccess: () => {
      toast.success(t('password.resetSuccess'));
      router.push(`/${locale}/login`);
    },
    onError: (e: ApiError) => toast.error(e.response?.data?.message ?? t('errors.serverError')),
  });

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader>
        <CardTitle>{t('password.reset')}</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit((v) => mutation.mutate(v))} className="space-y-4">
          <div className="space-y-1">
            <Label>{t('password.newPassword')}</Label>
            <Input type="password" {...register('password', { required: true, minLength: 8 })} />
            {errors.password && <p className="text-sm text-destructive">{t('errors.minLength', { min: 8 })}</p>}
          </div>
          <div className="space-y-1">
            <Label>{t('password.confirmPassword')}</Label>
            <Input type="password" {...register('password_confirmation', { required: true })} />
            {errors.password_confirmation && <p className="text-sm text-destructive">{t('common.required')}</p>}
          </div>
          <Button type="submit" className="w-full" disabled={mutation.isPending}>
            {mutation.isPending ? t('common.loading') : t('password.reset')}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
