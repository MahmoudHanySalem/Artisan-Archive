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
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { ApiError } from '@/types/api';

export default function ForgotPasswordPage() {
  const t = useTranslations();
  const { register, handleSubmit, formState: { errors } } = useForm<{ email: string }>();

  const mutation = useMutation({
    mutationFn: (values: { email: string }) => api.post('/auth/password/forgot', values),
    onSuccess: () => toast.success(t('password.linkSent')),
    onError: (e: ApiError) => toast.error(e.response?.data?.message ?? t('errors.serverError')),
  });

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader>
        <CardTitle>{t('password.forgot')}</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit((v) => mutation.mutate(v))} className="space-y-4">
          <div className="space-y-1">
            <Label>{t('auth.email')}</Label>
            <Input type="email" {...register('email', { required: true })} />
            {errors.email && <p className="text-sm text-destructive">{t('common.required')}</p>}
          </div>
          <Button type="submit" className="w-full" disabled={mutation.isPending}>
            {mutation.isPending ? t('common.loading') : t('password.sendLink')}
          </Button>
          <p className="text-sm text-center text-muted-foreground">
            <Link href="/login" className="text-primary hover:underline">{t('auth.login')}</Link>
          </p>
        </form>
      </CardContent>
    </Card>
  );
}
