'use client';

import { useEffect } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';

import { useAuthStore } from '@/stores/authStore';
import { AuthCard, AuthHeading } from '@/components/shared/AuthLayout';
import type { User } from '@/types/models';

export default function GoogleCallbackPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const locale = useLocale();
  const t = useTranslations();
  const { setAuth } = useAuthStore();

  useEffect(() => {
    const token = searchParams.get('token');
    const userParam = searchParams.get('user');

    if (token && userParam) {
      try {
        const user: User = JSON.parse(decodeURIComponent(userParam));
        setAuth(user, token);
        toast.success(t('auth.loginSuccess'));
        router.replace(`/${locale}`);
      } catch {
        toast.error(t('auth.googleLoginFailed'));
        router.replace(`/${locale}/login`);
      }
    } else {
      toast.error(t('auth.googleLoginFailed'));
      router.replace(`/${locale}/login`);
    }
  }, [searchParams, router, locale, setAuth, t]);

  return (
    <AuthCard>
      <div className="flex flex-col items-center gap-4 py-4 text-center">
        <div className="inline-flex size-16 items-center justify-center rounded-full bg-[#fbf2ee] text-primary">
          <Loader2 className="size-8 animate-spin" strokeWidth={1.75} />
        </div>
        <AuthHeading
          title={t('common.loading')}
          subtitle={t('auth.loginWithGoogle')}
        />
      </div>
    </AuthCard>
  );
}
