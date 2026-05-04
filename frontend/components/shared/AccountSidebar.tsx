'use client';

import {
  Package,
  Heart,
  MapPin,
  CreditCard,
  User,
  ShieldCheck,
  Cog,
  ExternalLink,
} from 'lucide-react';
import { useTranslations } from 'next-intl';

import { Link } from '@/i18n/navigation';
import { useAuthStore } from '@/stores/authStore';
import { cn } from '@/lib/utils';

type Key =
  | 'orders'
  | 'favorites'
  | 'addresses'
  | 'payments'
  | 'personal'
  | 'security'
  | 'account';

interface NavItem {
  key: Key;
  href: string;
  labelKey: string;
  Icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}

const ITEMS: NavItem[] = [
  { key: 'orders',     href: '/orders',                  labelKey: 'account.myOrders',          Icon: Package },
  { key: 'favorites',  href: '/favorites',               labelKey: 'account.favorites',         Icon: Heart },
  { key: 'addresses',  href: '/profile?tab=addresses',   labelKey: 'account.savedAddresses',    Icon: MapPin },
  { key: 'payments',   href: '/profile?tab=payments',    labelKey: 'account.paymentMethods',    Icon: CreditCard },
  { key: 'personal',   href: '/profile?tab=personal',    labelKey: 'account.personalInfo',      Icon: User },
  { key: 'security',   href: '/profile?tab=security',    labelKey: 'account.security',          Icon: ShieldCheck },
  { key: 'account',    href: '/profile?tab=management',  labelKey: 'account.accountManagement', Icon: Cog },
];

export default function AccountSidebar({ active }: { active: Key }) {
  const t = useTranslations();
  const user = useAuthStore((s) => s.user);

  const publicHref = user?.username
    ? user.role === 'artist'
      ? `/artist/${user.username}`
      : `/buyer/${user.username}`
    : '/profile';

  return (
    <aside className="flex w-full flex-col gap-6 lg:w-72 lg:shrink-0 lg:sticky lg:top-24 lg:self-start">
      <div className="flex flex-col gap-1">
        <h2 className="font-(family-name:--font-display) text-[22px] font-bold leading-tight text-ink">
          {t('account.title')}
        </h2>
        <p className="text-[13px] leading-snug text-ink-muted">
          {t('account.subtitle')}
        </p>
      </div>

      <nav className="flex flex-col gap-1">
        {ITEMS.map(({ key, href, labelKey, Icon }) => {
          const isActive = key === active;
          return (
            <Link
              key={key}
              href={href}
              className={cn(
                'group flex items-center gap-3 rounded-md px-3 py-2.5 text-[13px] font-medium transition-colors',
                isActive
                  ? 'bg-[#fbf2ee] text-primary'
                  : 'text-ink-muted hover:bg-[#fbf2ee]/60 hover:text-ink',
              )}
            >
              <Icon
                className={cn(
                  'size-4 shrink-0',
                  isActive ? 'text-primary' : 'text-ink-muted group-hover:text-ink',
                )}
                strokeWidth={1.75}
              />
              <span>{t(labelKey)}</span>
            </Link>
          );
        })}
      </nav>

      <Link
        href={publicHref}
        className="inline-flex h-11 items-center justify-center gap-2 rounded-md border border-[rgba(221,192,185,0.6)] bg-white px-4 text-[11px] font-bold uppercase tracking-[0.12em] text-ink transition-colors hover:border-primary hover:text-primary"
      >
        <ExternalLink className="size-3.5" strokeWidth={2} />
        {t('account.viewPublicProfile')}
      </Link>
    </aside>
  );
}
