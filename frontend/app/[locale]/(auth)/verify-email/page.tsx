'use client';

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useTranslations, useLocale } from 'next-intl';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Mail, CheckCircle, XCircle, Loader2 } from 'lucide-react';
import api from '@/lib/axios';
import { useAuthStore } from '@/stores/authStore';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { ApiError } from '@/types/api';

type State = 'pending' | 'verifying' | 'success' | 'error';

export default function VerifyEmailPage() {
  const t = useTranslations();
  const locale = useLocale();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { token } = useAuthStore();

  const id      = searchParams.get('id');
  const hash    = searchParams.get('hash');
  const expires = searchParams.get('expires');

  const [state, setState] = useState<State>(id && hash && expires ? 'verifying' : 'pending');
  const [resending, setResending] = useState(false);

  // Auto-verify when link params are present
  useEffect(() => {
    if (!id || !hash || !expires) return;

    api.post('/auth/email/verify', { id, hash, expires })
      .then(() => {
        setState('success');
        toast.success(t('auth.verifySuccess'));
      })
      .catch((e: ApiError) => {
        setState('error');
        toast.error(e.response?.data?.message ?? t('auth.verifyInvalid'));
      });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const resend = async () => {
    if (!token) {
      toast.error(t('errors.unauthorized'));
      return;
    }
    setResending(true);
    try {
      await api.post('/auth/email/resend');
      toast.success(t('auth.emailResent'));
    } catch (e) {
      toast.error((e as ApiError).response?.data?.message ?? t('errors.serverError'));
    } finally {
      setResending(false);
    }
  };

  if (state === 'verifying') {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-4 py-10">
          <Loader2 className="h-10 w-10 animate-spin text-primary" />
          <p className="text-muted-foreground">{t('common.loading')}</p>
        </CardContent>
      </Card>
    );
  }

  if (state === 'success') {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-4 py-10">
          <CheckCircle className="h-12 w-12 text-green-500" />
          <p className="text-lg font-semibold">{t('auth.verifySuccess')}</p>
          <Button onClick={() => router.push(`/${locale}/login`)}>
            {t('auth.login')}
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (state === 'error') {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-4 py-10">
          <XCircle className="h-12 w-12 text-destructive" />
          <p className="text-lg font-semibold">{t('auth.verifyExpired')}</p>
          {token && (
            <Button onClick={resend} disabled={resending}>
              {resending ? t('common.loading') : t('auth.resendEmail')}
            </Button>
          )}
          <Button variant="outline" onClick={() => router.push(`/${locale}/login`)}>
            {t('auth.login')}
          </Button>
        </CardContent>
      </Card>
    );
  }

  // Default: pending state — show after registration
  return (
    <Card>
      <CardHeader className="items-center text-center">
        <Mail className="h-12 w-12 text-primary mb-2" />
        <CardTitle>{t('auth.verifyEmail')}</CardTitle>
        <CardDescription>{t('auth.verifyEmailDesc')}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col items-center gap-3">
        {token && (
          <Button onClick={resend} disabled={resending} className="w-full max-w-xs">
            {resending ? t('common.loading') : t('auth.resendEmail')}
          </Button>
        )}
        <Button variant="outline" className="w-full max-w-xs" onClick={() => router.push(`/${locale}/login`)}>
          {t('auth.login')}
        </Button>
      </CardContent>
    </Card>
  );
}
