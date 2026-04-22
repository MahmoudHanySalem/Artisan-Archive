'use client';

import { useEffect, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useTranslations, useLocale } from 'next-intl';
import { toast } from 'sonner';
import { Mail, CheckCircle2, XCircle, Loader2 } from 'lucide-react';

import api from '@/lib/axios';
import { useAuthStore } from '@/stores/authStore';
import { Button } from '@/components/ui/button';
import { AuthCard, AuthHeading } from '@/components/shared/AuthLayout';
import type { ApiError } from '@/types/api';

type State = 'pending' | 'verifying' | 'success' | 'error';

export default function VerifyEmailPage() {
  const t = useTranslations();
  const locale = useLocale();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { token } = useAuthStore();

  const id = searchParams.get('id');
  const hash = searchParams.get('hash');
  const expires = searchParams.get('expires');

  const [state, setState] = useState<State>(
    id && hash && expires ? 'verifying' : 'pending'
  );
  const [resending, setResending] = useState(false);

  useEffect(() => {
    if (!id || !hash || !expires) return;
    api
      .post('/auth/email/verify', { id, hash, expires })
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
      toast.error(
        (e as ApiError).response?.data?.message ?? t('errors.serverError')
      );
    } finally {
      setResending(false);
    }
  };

  let icon: React.ReactNode = (
    <Mail className="size-8 text-primary" strokeWidth={1.75} />
  );
  let iconBg = 'bg-[#fbf2ee] text-primary';
  let title = t('auth.verifyEmail');
  let description: string | undefined = t('auth.verifyEmailDesc');

  if (state === 'verifying') {
    icon = <Loader2 className="size-8 animate-spin text-primary" strokeWidth={1.75} />;
    title = t('common.loading');
    description = undefined;
  } else if (state === 'success') {
    icon = <CheckCircle2 className="size-8 text-success" strokeWidth={1.75} />;
    iconBg = 'bg-success/12 text-success';
    title = t('auth.verifySuccess');
    description = undefined;
  } else if (state === 'error') {
    icon = <XCircle className="size-8 text-destructive" strokeWidth={1.75} />;
    iconBg = 'bg-destructive/10 text-destructive';
    title = t('auth.verifyExpired');
    description = undefined;
  }

  return (
    <AuthCard>
      <div className="flex flex-col items-center gap-4 text-center">
        <div
          className={`inline-flex size-16 items-center justify-center rounded-full ${iconBg}`}
        >
          {icon}
        </div>
        <AuthHeading title={title} subtitle={description} />
      </div>

      <div className="flex flex-col gap-3">
        {state === 'success' ? (
          <Button
            variant="default"
            size="lg"
            className="w-full"
            onClick={() => router.push(`/${locale}/login`)}
          >
            {t('auth.login')}
          </Button>
        ) : null}

        {state === 'error' || state === 'pending' ? (
          <>
            {token ? (
              <Button
                variant="default"
                size="lg"
                className="w-full"
                onClick={resend}
                disabled={resending}
              >
                {resending ? t('common.loading') : t('auth.resendEmail')}
              </Button>
            ) : null}
            <Button
              variant="outline"
              size="lg"
              className="w-full"
              onClick={() => router.push(`/${locale}/login`)}
            >
              {t('auth.login')}
            </Button>
          </>
        ) : null}
      </div>
    </AuthCard>
  );
}
