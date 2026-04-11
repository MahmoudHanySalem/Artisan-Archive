'use client';

import { useTranslations } from 'next-intl';
import Navbar from '@/components/shared/Navbar';
import ChatbotWidget from '@/components/shared/ChatbotWidget';

export default function MainLayout({ children }: { children: React.ReactNode }) {
  const t = useTranslations();

  return (
    <>
      <Navbar />
      <main className="flex-1">{children}</main>
      <footer className="border-t py-6 text-center text-sm text-muted-foreground">
        © 2026 Handmade Hub — {t('common.footerTagline')}
      </footer>
      <ChatbotWidget />
    </>
  );
}
