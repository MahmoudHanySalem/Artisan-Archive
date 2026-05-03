'use client';

import * as React from 'react';
import {
  LayoutGrid,
  MessageCircle,
  Newspaper,
  Package,
  Settings,
  Wallet,
  Wrench,
} from 'lucide-react';
import { useTranslations } from 'next-intl';

import { Link, usePathname } from '@/i18n/navigation';
import { cn } from '@/lib/utils';

type Item = {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
};

export default function ArtistSidebar() {
  const t = useTranslations();
  const pathname = usePathname();

  const items: Item[] = [
    { href: '/artist/dashboard', label: t('nav.dashboard'), icon: LayoutGrid },
    { href: '/artist/wallet', label: t('nav.wallet'), icon: Wallet },
    { href: '/artist/products', label: t('nav.myProducts'), icon: Package },
    { href: '/artist/services', label: t('nav.myServices'), icon: Wrench },
    { href: '/artist/posts', label: t('nav.myPosts'), icon: Newspaper },
    { href: '/chat', label: t('nav.chat'), icon: MessageCircle },
    { href: '/profile?tab=security', label: t('nav.settings'), icon: Settings },
  ];

  return (
    <aside className="sticky top-20 hidden h-[calc(100vh-5rem)] w-64 shrink-0 flex-col border-e border-[rgba(221,192,185,0.3)] bg-[#fff8f5] lg:flex">
      {/* Studio header */}
      <div className="border-b border-[rgba(221,192,185,0.3)] px-6 py-6">
        <p className="font-(family-name:--font-display) text-[15px] font-extrabold tracking-[0.12em] text-primary">
          {t('artistStudio.title')}
        </p>
        <p className="mt-1 text-[10.5px] font-bold uppercase tracking-[0.18em] text-ink-muted">
          {t('artistStudio.verifiedArtisan')}
        </p>
      </div>

      {/* Nav */}
      <nav className="flex flex-1 flex-col gap-0.5 overflow-y-auto px-3 py-4">
        {items.map((item) => {
          const path = item.href.split('?')[0];
          const active =
            path === '/artist/dashboard'
              ? pathname === path
              : pathname.startsWith(path);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'relative flex items-center gap-3 rounded-md px-3 py-2.5 text-[13.5px] transition-colors',
                active
                  ? 'bg-[#f7e8e1] font-bold text-primary'
                  : 'font-medium text-ink-muted hover:bg-[#fbf2ee] hover:text-ink',
              )}
            >
              {active ? (
                <span
                  aria-hidden
                  className="absolute inset-y-1.5 start-0 w-[3px] rounded-full bg-primary"
                />
              ) : null}
              <Icon
                className={cn(
                  'size-[17px] transition-colors',
                  active ? 'text-primary' : 'text-ink-muted',
                )}
                strokeWidth={1.75}
              />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* New commission CTA */}
      <div className="border-t border-[rgba(221,192,185,0.3)] p-4">
        <Link
          href="/commissions/new"
          className="flex items-center justify-center rounded-md bg-[linear-gradient(170deg,#9b3f25_0%,#bb563b_100%)] px-5 py-3 text-[12px] font-bold uppercase tracking-[0.16em] text-white shadow-[0_1px_2px_rgba(0,0,0,0.08)] transition-[filter] hover:brightness-95"
        >
          {t('artistStudio.newCommission')}
        </Link>
      </div>
    </aside>
  );
}
