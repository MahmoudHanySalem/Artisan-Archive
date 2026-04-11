'use client';

import { useEffect } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { useAuthStore } from '@/stores/authStore';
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
    <div className="flex min-h-screen items-center justify-center">
      <p className="text-muted-foreground">{t('common.loading')}</p>
    </div>
  );
}
