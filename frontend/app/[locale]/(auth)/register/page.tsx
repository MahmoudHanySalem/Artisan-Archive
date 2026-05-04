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
import { cn } from '@/lib/utils';
import type { ApiError } from '@/types/api';

const schema = z
  .object({
    name: z.string().min(2),
    email: z.string().email(),
    password: z.string().min(8),
    password_confirmation: z.string(),
    role: z.enum(['buyer', 'artist']),
    terms: z.boolean().refine((val) => val === true, {
      message: 'You must accept the terms and conditions',
    }),
  })
  .refine((d) => d.password === d.password_confirmation, {
    message: 'Passwords do not match',
    path: ['password_confirmation'],
  });

type FormData = z.infer<typeof schema>;

export default function RegisterPage() {
  const t = useTranslations();
  const locale = useLocale();
  const router = useRouter();
  const { register: registerUser, registerLoading } = useAuth();

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { role: 'buyer' },
  });

  const role = watch('role');

  const onSubmit = async (values: FormData) => {
    try {
      const { terms, ...apiData } = values;
      await registerUser(apiData as any);
      toast.success(t('auth.registerSuccess'));
      router.push(`/${locale}/verify-email`);
    } catch (err) {
      const e = err as ApiError;
      toast.error(e.response?.data?.message ?? t('errors.serverError'));
    }
  };

  return (
    <AuthCard>
      <AuthHeading title={t('auth.register')} subtitle="HandMadeHub" />

      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <Label htmlFor="name" variant="caps">
            {t('auth.name')}
          </Label>
          <Input id="name" autoComplete="name" {...register('name')} />
          {errors.name ? (
            <p className="text-xs text-destructive">{errors.name.message}</p>
          ) : null}
        </div>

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
          <Label htmlFor="password" variant="caps">
            {t('auth.password')}
          </Label>
          <Input
            id="password"
            type="password"
            autoComplete="new-password"
            placeholder="••••••••"
            {...register('password')}
          />
          {errors.password ? (
            <p className="text-xs text-destructive">{errors.password.message}</p>
          ) : null}
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="password_confirmation" variant="caps">
            Confirm Password
          </Label>
          <Input
            id="password_confirmation"
            type="password"
            placeholder="••••••••"
            {...register('password_confirmation')}
          />
          {errors.password_confirmation ? (
            <p className="text-xs text-destructive">
              {errors.password_confirmation.message}
            </p>
          ) : null}
        </div>

        <div className="flex flex-col gap-2">
          <Label variant="caps">{t('auth.registerAs')}</Label>
          <div className="grid grid-cols-2 gap-3">
            {(['buyer', 'artist'] as const).map((option) => {
              const isActive = role === option;
              return (
                <label
                  key={option}
                  className={cn(
                    'flex cursor-pointer items-center justify-center rounded-md border px-4 py-3 text-sm font-semibold transition-colors',
                    isActive
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'border-border/70 bg-input-fill text-ink-muted hover:bg-input-fill/70'
                  )}
                >
                  <input
                    type="radio"
                    value={option}
                    className="sr-only"
                    {...register('role')}
                  />
                  {t(`auth.${option}`)}
                </label>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2.5">
            <input
              type="checkbox"
              id="terms"
              className="size-4 shrink-0 rounded border-border text-primary focus:ring-primary focus:ring-offset-background"
              {...register('terms')}
            />
            <Label htmlFor="terms" className="text-sm font-medium leading-none text-ink cursor-pointer">
              {t('auth.acceptTerms', { fallback: 'I accept the ' })}
              <Link href="/terms" className="text-primary hover:underline" target="_blank" rel="noopener noreferrer">
                {t('checkout.termsOfCraftsmanship', { fallback: 'Terms and Conditions' })}
              </Link>
            </Label>
          </div>
          {errors.terms ? (
            <p className="text-xs text-destructive">{errors.terms.message}</p>
          ) : null}
        </div>

        <Button
          type="submit"
          variant="default"
          size="lg"
          className="w-full"
          disabled={registerLoading}
        >
          {registerLoading ? t('common.loading') : t('auth.register')}
        </Button>
      </form>

      <p className="text-center text-sm text-ink-muted">
        {t('auth.hasAccount')}{' '}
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
