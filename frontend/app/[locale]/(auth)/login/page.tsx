'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useTranslations, useLocale } from 'next-intl';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';

import { Link } from '@/i18n/navigation';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { AuthCard, AuthHeading } from '@/components/shared/AuthLayout';
import type { ApiError } from '@/types/api';

const schema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

type FormData = z.infer<typeof schema>;

export default function LoginPage() {
  const t = useTranslations();
  const locale = useLocale();
  const router = useRouter();
  const { login, loginLoading } = useAuth();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (values: FormData) => {
    try {
      await login(values);
      toast.success(t('auth.loginSuccess'));
      router.push(`/${locale}`);
    } catch (err) {
      const e = err as ApiError;
      if (e.response?.data?.errors?.email_unverified) {
        toast.error(t('auth.emailUnverified'));
        router.push(`/${locale}/verify-email`);
        return;
      }
      toast.error(e.response?.data?.message ?? t('errors.serverError'));
    }
  };

  const apiBase =
    process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000/api/v1';
  const googleLoginUrl = `${apiBase.replace('/api/v1', '')}/auth/google/redirect`;

  return (
    <AuthCard>
      <AuthHeading title={t('auth.login')} subtitle="Artisan" />

      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <Label htmlFor="email" variant="caps">
            {t('auth.email')}
          </Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            {...register('email')}
          />
          {errors.email ? (
            <p className="text-xs text-destructive">{errors.email.message}</p>
          ) : null}
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="password" variant="caps">
              {t('auth.password')}
            </Label>
            <Link
              href="/forgot-password"
              className="text-xs font-semibold text-accent-teal transition-colors hover:text-primary"
            >
              {t('auth.forgotPassword')}
            </Link>
          </div>
          <Input
            id="password"
            type="password"
            autoComplete="current-password"
            placeholder="••••••••"
            {...register('password')}
          />
          {errors.password ? (
            <p className="text-xs text-destructive">
              {errors.password.message}
            </p>
          ) : null}
        </div>

        <Button
          type="submit"
          variant="default"
          size="lg"
          className="w-full"
          disabled={loginLoading}
        >
          {loginLoading ? t('common.loading') : t('auth.login')}
        </Button>
      </form>

      <div className="hr-with-label">
        <span className="h-px flex-1 bg-border/70" />
        <span className="label-caps text-ink-muted">{t('common.or')}</span>
        <span className="h-px flex-1 bg-border/70" />
      </div>

      <a href={googleLoginUrl} className="block">
        <Button variant="outline" size="lg" className="w-full">
          <svg
            className="size-4"
            viewBox="0 0 24 24"
            aria-hidden
          >
            <path
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              fill="#4285F4"
            />
            <path
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              fill="#34A853"
            />
            <path
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              fill="#FBBC05"
            />
            <path
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              fill="#EA4335"
            />
          </svg>
          {t('auth.loginWithGoogle')}
        </Button>
      </a>

      <p className="text-center text-sm text-ink-muted">
        {t('auth.noAccount')}{' '}
        <Link
          href="/register"
          className="font-semibold text-primary transition-colors hover:text-primary-dark"
        >
          {t('auth.register')}
        </Link>
      </p>
    </AuthCard>
  );
}
