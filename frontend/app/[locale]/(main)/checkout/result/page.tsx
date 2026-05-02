'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useLocale } from 'next-intl';

/**
 * This page is no longer used — results are shown as inline overlays
 * on the checkout page. Redirect back to checkout if anyone lands here.
 */
export default function CheckoutResultPage() {
  const router = useRouter();
  const locale = useLocale();

  useEffect(() => {
    router.replace(`/${locale}/checkout`);
  }, [router, locale]);

  return null;
}
