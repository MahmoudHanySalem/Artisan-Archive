'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useTranslations, useLocale } from 'next-intl';
import { toast } from 'sonner';
import { Link } from '@/i18n/navigation';
import { useAuth } from '@/hooks/useAuth';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { ApiError } from '@/types/api';

const schema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(8),
  password_confirmation: z.string(),
  role: z.enum(['buyer', 'artist']),
}).refine((d) => d.password === d.password_confirmation, {
  message: 'Passwords do not match',
  path: ['password_confirmation'],
});

type FormData = z.infer<typeof schema>;

export default function RegisterPage() {
  const t = useTranslations();
  const locale = useLocale();
  const router = useRouter();
  const { register: registerUser, registerLoading } = useAuth();

  const { register, handleSubmit, watch, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { role: 'buyer' },
  });

  const role = watch('role');

  const onSubmit = async (values: FormData) => {
    try {
      await registerUser(values);
      toast.success(t('auth.registerSuccess'));
      router.push(`/${locale}/verify-email`);
    } catch (err) {
      const e = err as ApiError;
      toast.error(e.response?.data?.message ?? t('errors.serverError'));
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-2xl">{t('auth.register')}</CardTitle>
        <CardDescription>Handmade Hub</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1">
            <Label htmlFor="name">{t('auth.name')}</Label>
            <Input id="name" autoComplete="name" {...register('name')} />
            {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
          </div>

          <div className="space-y-1">
            <Label htmlFor="email">{t('auth.email')}</Label>
            <Input id="email" type="email" autoComplete="email" {...register('email')} />
            {errors.email && <p className="text-sm text-destructive">{errors.email.message}</p>}
          </div>

          <div className="space-y-1">
            <Label htmlFor="password">{t('auth.password')}</Label>
            <Input id="password" type="password" autoComplete="new-password" {...register('password')} />
            {errors.password && <p className="text-sm text-destructive">{errors.password.message}</p>}
          </div>

          <div className="space-y-1">
            <Label htmlFor="password_confirmation">Confirm Password</Label>
            <Input id="password_confirmation" type="password" {...register('password_confirmation')} />
            {errors.password_confirmation && <p className="text-sm text-destructive">{errors.password_confirmation.message}</p>}
          </div>

          <div className="space-y-2">
            <Label>{t('auth.registerAs')}</Label>
            <div className="flex gap-3">
              <label className={`flex flex-1 cursor-pointer items-center justify-center rounded-lg border-2 p-3 transition-colors ${role === 'buyer' ? 'border-primary bg-primary/10' : 'border-border'}`}>
                <input type="radio" value="buyer" className="sr-only" {...register('role')} />
                <span className="text-sm font-medium">{t('auth.buyer')}</span>
              </label>
              <label className={`flex flex-1 cursor-pointer items-center justify-center rounded-lg border-2 p-3 transition-colors ${role === 'artist' ? 'border-primary bg-primary/10' : 'border-border'}`}>
                <input type="radio" value="artist" className="sr-only" {...register('role')} />
                <span className="text-sm font-medium">{t('auth.artist')}</span>
              </label>
            </div>
          </div>

          <Button type="submit" className="w-full" disabled={registerLoading}>
            {registerLoading ? t('common.loading') : t('auth.register')}
          </Button>
        </form>

        <p className="mt-4 text-center text-sm text-muted-foreground">
          {t('auth.hasAccount')}{' '}
          <Link href="/login" className="font-medium text-primary hover:underline">
            {t('auth.login')}
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
