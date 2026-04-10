'use client';

import { useEffect } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useLocale } from 'next-intl';
import { toast } from 'sonner';
import { useAuthStore } from '@/stores/authStore';
import type { User } from '@/types/models';

export default function GoogleCallbackPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const locale = useLocale();
  const { setAuth } = useAuthStore();

  useEffect(() => {
    const token = searchParams.get('token');
    const userParam = searchParams.get('user');

    if (token && userParam) {
      try {
        const user: User = JSON.parse(decodeURIComponent(userParam));
        setAuth(user, token);
        toast.success('تم تسجيل الدخول بنجاح');
        router.replace(`/${locale}`);
      } catch {
        toast.error('فشل تسجيل الدخول بحساب جوجل');
        router.replace(`/${locale}/login`);
      }
    } else {
      toast.error('فشل تسجيل الدخول بحساب جوجل');
      router.replace(`/${locale}/login`);
    }
  }, [searchParams, router, locale, setAuth]);

  return (
    <div className="flex min-h-screen items-center justify-center">
      <p className="text-muted-foreground">جاري تسجيل الدخول...</p>
    </div>
  );
}
