'use client';

import * as React from 'react';
import {
  ShoppingBag,
  Bell,
  Menu as MenuIcon,
  Search,
  User,
  LogOut,
  Package,
  Heart,
  MessageSquare,
  RotateCcw,
  LayoutDashboard,
  Wallet,
  Briefcase,
  Palette,
  Settings,
  Sparkles,
  Globe,
} from 'lucide-react';
import { useTranslations, useLocale } from 'next-intl';

import { Link, usePathname, useRouter } from '@/i18n/navigation';
import { Button, buttonVariants } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Sheet,
  SheetContent,
  SheetTrigger,
} from '@/components/ui/sheet';
import { useAuthStore } from '@/stores/authStore';
import { useCartStore } from '@/stores/cartStore';
import { useNotifications } from '@/hooks/useNotifications';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';

type NavItem = { href: string; label: string };

export default function Navbar() {
  const t = useTranslations();
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const { user } = useAuthStore();
  const itemCount = useCartStore((s) => s.itemCount);
  const { unreadCount } = useNotifications();
  const { logout } = useAuth();

  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [searchTerm, setSearchTerm] = React.useState('');

  const isActive = React.useCallback(
    (href: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href)),
    [pathname]
  );

  const topLinks: NavItem[] = React.useMemo(() => {
    const base: NavItem[] = [
      { href: '/', label: t('nav.discover') },
      { href: '/feed', label: t('nav.feed') },
      { href: '/products', label: t('nav.marketplace') },
      { href: '/services', label: t('nav.services') },
    ];
    if (user?.role === 'artist') {
      base.push({ href: '/artist/dashboard', label: t('nav.dashboard') });
    }
    return base;
  }, [t, user?.role]);

  const initials =
    user?.name
      ?.split(' ')
      .map((n) => n[0])
      .slice(0, 2)
      .join('')
      .toUpperCase() ?? '?';

  const go = (href: string) => router.push(href);

  const switchLocale = () => {
    router.replace(pathname, { locale: locale === 'ar' ? 'en' : 'ar' });
  };

  const onSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchTerm.trim();
    if (!q) return;
    router.push(`/products?q=${encodeURIComponent(q)}`);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/50 bg-background/80 backdrop-blur-[6px]">
      <nav className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-4 px-4 sm:h-20 sm:gap-6 sm:px-8">
        {/* Brand */}
        <Link
          href="/"
          className="shrink-0 font-(family-name:--font-display) text-lg font-extrabold uppercase tracking-[0.02em] text-primary sm:text-2xl"
        >
          HandMadeHub
        </Link>

        {/* Desktop nav */}
        <div className="hidden flex-1 items-center justify-center gap-7 md:flex">
          {topLinks.map((l) => {
            const active = isActive(l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                className={cn(
                  'relative font-(family-name:--font-display) text-[15px] font-bold transition-colors',
                  active
                    ? 'text-primary'
                    : 'text-ink/70 hover:text-ink'
                )}
              >
                {l.label}
                {active ? (
                  <span className="absolute -bottom-2 inset-s-0 h-0.5 w-full rounded-full bg-primary" />
                ) : null}
              </Link>
            );
          })}
        </div>

        {/* Right cluster */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Desktop search */}
          <form
            onSubmit={onSearchSubmit}
            className="hidden lg:flex h-10 w-64 items-center gap-2 rounded-lg bg-input-fill px-3 text-sm text-ink transition focus-within:ring-2 focus-within:ring-primary/30"
          >
            <Search className="size-4 text-ink-muted" strokeWidth={1.75} />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={t('nav.search')}
              className="w-full bg-transparent text-sm outline-none placeholder:text-ink-muted/80"
              aria-label={t('common.search')}
            />
          </form>

          {/* Locale toggle */}
          <button
            type="button"
            onClick={switchLocale}
            aria-label="Toggle language"
            className="hidden items-center gap-1 rounded-md px-2 py-1 font-(family-name:--font-display) text-sm font-semibold text-ink/80 transition hover:text-primary sm:inline-flex"
          >
            <Globe className="size-4" strokeWidth={1.75} />
            <span>{locale === 'ar' ? 'EN' : 'ع'}</span>
          </button>

          {user ? (
            <>
              {/* Cart */}
              <Link
                href="/cart"
                aria-label={t('nav.cart')}
                className="relative inline-flex size-10 items-center justify-center rounded-full text-ink transition hover:bg-input-fill"
              >
                <ShoppingBag className="size-5" strokeWidth={1.75} />
                {itemCount > 0 ? (
                  <span className="absolute -top-0.5 -inset-e-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold leading-none text-primary-foreground">
                    {itemCount}
                  </span>
                ) : null}
              </Link>

              {/* Notifications */}
              <Link
                href="/notifications"
                aria-label={t('nav.notifications')}
                className="relative inline-flex size-10 items-center justify-center rounded-full text-ink transition hover:bg-input-fill"
              >
                <Bell className="size-5" strokeWidth={1.75} />
                {unreadCount > 0 ? (
                  <span className="absolute -top-0.5 -inset-e-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold leading-none text-primary-foreground">
                    {unreadCount}
                  </span>
                ) : null}
              </Link>

              {/* Avatar dropdown */}
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <button
                      type="button"
                      aria-label={t('nav.account')}
                      className="ms-1 inline-flex cursor-pointer items-center justify-center rounded-xl outline-none transition hover:opacity-90 focus-visible:ring-2 focus-visible:ring-primary/40"
                    />
                  }
                >
                  <Avatar className="size-10 rounded-xl after:rounded-xl">
                    {user.avatar ? <AvatarImage src={user.avatar} alt={user.name} /> : null}
                    <AvatarFallback className="rounded-xl bg-[#e9e1dd] font-(family-name:--font-display) text-sm font-bold text-primary">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" sideOffset={12} className="w-60 p-2">
                  <div className="px-2 py-2">
                    <p className="truncate font-(family-name:--font-display) text-sm font-bold text-ink">
                      {user.name}
                    </p>
                    <p className="truncate text-xs text-ink-muted">{user.email}</p>
                  </div>
                  <DropdownMenuSeparator />

                  <DropdownMenuItem
                    onClick={() =>
                      go(
                        user.username
                          ? user.role === 'artist'
                            ? `/artist/${user.username}`
                            : `/buyer/${user.username}`
                          : '/profile',
                      )
                    }
                  >
                    <User className="size-4" strokeWidth={1.75} />
                    {t('nav.profile')}
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => go('/orders')}>
                    <Package className="size-4" strokeWidth={1.75} />
                    {t('nav.orders')}
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => go('/commissions')}>
                    <Sparkles className="size-4" strokeWidth={1.75} />
                    {t('nav.myCommissions')}
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => go('/favorites')}>
                    <Heart className="size-4" strokeWidth={1.75} />
                    {t('nav.favorites')}
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => go('/chat')}>
                    <MessageSquare className="size-4" strokeWidth={1.75} />
                    {t('nav.chat')}
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => go('/refunds')}>
                    <RotateCcw className="size-4" strokeWidth={1.75} />
                    {t('nav.refunds')}
                  </DropdownMenuItem>

                  {user.role === 'artist' ? (
                    <>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onClick={() => go('/artist/dashboard')}>
                        <LayoutDashboard className="size-4" strokeWidth={1.75} />
                        {t('nav.dashboard')}
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => go('/artist/products')}>
                        <Palette className="size-4" strokeWidth={1.75} />
                        {t('nav.myProducts')}
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => go('/artist/services')}>
                        <Briefcase className="size-4" strokeWidth={1.75} />
                        {t('nav.myServices')}
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => go('/artist/wallet')}>
                        <Wallet className="size-4" strokeWidth={1.75} />
                        {t('nav.wallet')}
                      </DropdownMenuItem>
                    </>
                  ) : null}

                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => go('/profile?tab=security')}>
                    <Settings className="size-4" strokeWidth={1.75} />
                    {t('nav.settings')}
                  </DropdownMenuItem>
                  <DropdownMenuItem variant="destructive" onClick={logout}>
                    <LogOut className="size-4" strokeWidth={1.75} />
                    {t('nav.logout')}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Link
                href="/login"
                className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }))}
              >
                {t('nav.login')}
              </Link>
              <Link
                href="/register"
                className={cn(buttonVariants({ variant: 'default', size: 'sm' }))}
              >
                {t('nav.register')}
              </Link>
            </div>
          )}

          {/* Mobile trigger */}
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger
              render={
                <button
                  type="button"
                  aria-label={t('nav.openMenu')}
                  className="inline-flex size-10 items-center justify-center rounded-full text-ink transition hover:bg-input-fill md:hidden"
                />
              }
            >
              <MenuIcon className="size-5" strokeWidth={1.75} />
            </SheetTrigger>
            <SheetContent
              side={locale === 'ar' ? 'right' : 'left'}
              className="flex w-full max-w-xs flex-col gap-0 bg-background p-0"
            >
              <div className="border-b border-border/50 px-6 py-6">
                <Link
                  href="/"
                  onClick={() => setMobileOpen(false)}
                  className="font-(family-name:--font-display) text-xl font-extrabold uppercase text-primary"
                >
                  HandMadeHub
                </Link>
              </div>

              <form
                onSubmit={onSearchSubmit}
                className="mx-6 mt-6 flex h-11 items-center gap-2 rounded-lg bg-input-fill px-3"
              >
                <Search className="size-4 text-ink-muted" strokeWidth={1.75} />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder={t('nav.search')}
                  className="w-full bg-transparent text-sm outline-none placeholder:text-ink-muted/80"
                />
              </form>

              <nav className="mt-4 flex flex-col gap-1 px-4 py-2">
                {topLinks.map((l) => {
                  const active = isActive(l.href);
                  return (
                    <Link
                      key={l.href}
                      href={l.href}
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        'rounded-md px-3 py-2 font-(family-name:--font-display) text-base font-semibold transition',
                        active ? 'bg-input-fill text-primary' : 'text-ink hover:bg-input-fill/60'
                      )}
                    >
                      {l.label}
                    </Link>
                  );
                })}
              </nav>

              <div className="mt-auto flex flex-col gap-3 border-t border-border/50 px-6 py-6">
                {!user ? (
                  <>
                    <Button
                      variant="default"
                      className="w-full"
                      onClick={() => {
                        setMobileOpen(false);
                        router.push('/login');
                      }}
                    >
                      {t('nav.login')}
                    </Button>
                    <Button
                      variant="outline"
                      className="w-full"
                      onClick={() => {
                        setMobileOpen(false);
                        router.push('/register');
                      }}
                    >
                      {t('nav.register')}
                    </Button>
                  </>
                ) : null}
                <button
                  type="button"
                  onClick={switchLocale}
                  className="inline-flex items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-semibold text-ink transition hover:bg-input-fill"
                >
                  <Globe className="size-4" strokeWidth={1.75} />
                  {locale === 'ar' ? 'English' : 'العربية'}
                </button>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </nav>
    </header>
  );
}
