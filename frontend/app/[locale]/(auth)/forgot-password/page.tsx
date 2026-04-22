'use client';

import { useForm } from 'react-hook-form';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { useMutation } from '@tanstack/react-query';

import { Link } from '@/i18n/navigation';
import api from '@/lib/axios';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { AuthCard, AuthHeading } from '@/components/shared/AuthLayout';
import type { ApiError } from '@/types/api';

export default function ForgotPasswordPage() {
  const t = useTranslations();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<{ email: string }>();

  const mutation = useMutation({
    mutationFn: (values: { email: string }) =>
      api.post('/auth/password/forgot', values),
    onSuccess: () => toast.success(t('password.linkSent')),
    onError: (e: ApiError) =>
      toast.error(e.response?.data?.message ?? t('errors.serverError')),
  });

  return (
    <AuthCard>
      <AuthHeading
        title={t('password.forgot')}
        subtitle="We'll email you a reset link"
      />

      <form
        onSubmit={handleSubmit((v) => mutation.mutate(v))}
        className="flex flex-col gap-5"
      >
        <div className="flex flex-col gap-2">
          <Label variant="caps">{t('auth.email')}</Label>
          <Input
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            {...register('email', { required: true })}
          />
          {errors.email ? (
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
          {mutation.isPending ? t('common.loading') : t('password.sendLink')}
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
