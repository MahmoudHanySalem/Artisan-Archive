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
import { AuthCard, AuthHeading } from '@/components/shared/AuthLayout';
import { Link } from '@/i18n/navigation';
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

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ResetForm>();

  const mutation = useMutation({
    mutationFn: (values: ResetForm) =>
      api.post('/auth/password/reset', { ...values, token, email }),
    onSuccess: () => {
      toast.success(t('password.resetSuccess'));
      router.push(`/${locale}/login`);
    },
    onError: (e: ApiError) =>
      toast.error(e.response?.data?.message ?? t('errors.serverError')),
  });

  return (
    <AuthCard>
      <AuthHeading
        title={t('password.reset')}
        subtitle={email ? email : undefined}
      />

      <form
        onSubmit={handleSubmit((v) => mutation.mutate(v))}
        className="flex flex-col gap-5"
      >
        <div className="flex flex-col gap-2">
          <Label variant="caps">{t('password.newPassword')}</Label>
          <Input
            type="password"
            autoComplete="new-password"
            placeholder="••••••••"
            {...register('password', { required: true, minLength: 8 })}
          />
          {errors.password ? (
            <p className="text-xs text-destructive">
              {t('errors.minLength', { min: 8 })}
            </p>
          ) : null}
        </div>

        <div className="flex flex-col gap-2">
          <Label variant="caps">{t('password.confirmPassword')}</Label>
          <Input
            type="password"
            placeholder="••••••••"
            {...register('password_confirmation', { required: true })}
          />
          {errors.password_confirmation ? (
            <p className="text-xs text-destructive">{t('common.required')}</p>
          ) : null}
        </div>

        <Button
          type="submit"
          variant="default"
          size="lg"
          className="w-full"
          disabled={mutation.isPending}
        >
          {mutation.isPending ? t('common.loading') : t('password.reset')}
        </Button>
      </form>

      <p className="text-center text-sm text-ink-muted">
        <Link
          href="/login"
          className="font-semibold text-primary transition-colors hover:text-primary-dark"
        >
          {t('auth.login')}
        </Link>
      </p>
    </AuthCard>
  );
}
