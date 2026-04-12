'use client';

import { ShoppingCart, Bell, Menu, User, LogOut, Palette, MessageSquare, Package, RotateCcw, LayoutDashboard, Wallet, Briefcase } from 'lucide-react';
import { useTranslations, useLocale } from 'next-intl';
import { Link, usePathname, useRouter } from '@/i18n/navigation';
import { Button, buttonVariants } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { useAuthStore } from '@/stores/authStore';
import { useCartStore } from '@/stores/cartStore';
import { useNotifications } from '@/hooks/useNotifications';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';

export default function Navbar() {
  const t = useTranslations();
  const locale = useLocale();
  const { user } = useAuthStore();
  const itemCount = useCartStore((s) => s.itemCount);
  const { unreadCount } = useNotifications();
  const { logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  const isActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname.startsWith(href);

  const initials = user?.name
    ?.split(' ')
    .map((n) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase() ?? '?';

  const navLinks = [
    { href: '/', label: t('nav.home') },
    { href: '/products', label: t('nav.products') },
    { href: '/services', label: t('nav.services') },
    { href: '/commissions', label: t('nav.commissions') },
  ];

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur">
      <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4">
        {/* Logo */}
        <Link href="/" className="text-xl font-bold text-primary">
          Handmade Hub
        </Link>

        {/* Desktop nav links */}
        <div className="hidden md:flex items-center gap-6">
          {navLinks.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={cn(
                'text-sm font-medium transition-colors relative',
                isActive(l.href)
                  ? 'text-foreground after:absolute after:-bottom-1 after:inset-s-0 after:w-full after:h-0.5 after:bg-primary'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              {l.label}
            </Link>
          ))}
        </div>

        {/* Right actions */}
        <div className="flex items-center gap-2">
          {/* Language switcher */}
          <button
            onClick={() => router.replace(pathname, { locale: locale === 'ar' ? 'en' : 'ar' })}
            className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }), 'text-xs font-medium')}
          >
            {locale === 'ar' ? 'EN' : 'عربي'}
          </button>

          {user ? (
            <>
              {/* Cart */}
              <Link
                href="/cart"
                className={cn(buttonVariants({ variant: 'ghost', size: 'icon' }), 'relative')}
              >
                <ShoppingCart size={20} />
                {itemCount > 0 && (
                  <Badge className="absolute -top-1 -end-1 h-4 w-4 p-0 text-xs flex items-center justify-center">
                    {itemCount}
                  </Badge>
                )}
              </Link>

              {/* Notifications */}
              <Link
                href="/notifications"
                className={cn(buttonVariants({ variant: 'ghost', size: 'icon' }), 'relative')}
              >
                <Bell size={20} />
                {unreadCount > 0 && (
                  <Badge variant="destructive" className="absolute -top-1 -end-1 h-4 w-4 p-0 text-xs flex items-center justify-center">
                    {unreadCount}
                  </Badge>
                )}
              </Link>

              {/* User menu */}
              <DropdownMenu>
                <DropdownMenuTrigger>
                  <Avatar className="h-8 w-8 cursor-pointer">
                    {user.avatar && <AvatarImage src={user.avatar} alt={user.name} />}
                    <AvatarFallback>{initials}</AvatarFallback>
                  </Avatar>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-52">
                  {/* Account */}
                  <DropdownMenuItem asChild>
                    <Link href="/profile" className="flex w-full items-center gap-2">
                      <User size={16} />
                      {t('nav.profile')}
                    </Link>
                  </DropdownMenuItem>

                  <DropdownMenuSeparator />

                  {/* Buyer activity */}
                  <DropdownMenuItem asChild>
                    <Link href="/orders" className="flex w-full items-center gap-2">
                      <Package size={16} />
                      {t('nav.orders')}
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/chat" className="flex w-full items-center gap-2">
                      <MessageSquare size={16} />
                      {t('nav.chat')}
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/refunds" className="flex w-full items-center gap-2">
                      <RotateCcw size={16} />
                      {t('nav.refunds')}
                    </Link>
                  </DropdownMenuItem>

                  {/* Artist-only section */}
                  {user.role === 'artist' && (
                    <>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem asChild>
                        <Link href="/artist/dashboard" className="flex w-full items-center gap-2">
                          <LayoutDashboard size={16} />
                          {t('nav.dashboard')}
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <Link href="/artist/products" className="flex w-full items-center gap-2">
                          <Palette size={16} />
                          {t('nav.myProducts')}
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <Link href="/artist/services" className="flex w-full items-center gap-2">
                          <Briefcase size={16} />
                          {t('nav.myServices')}
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <Link href="/artist/wallet" className="flex w-full items-center gap-2">
                          <Wallet size={16} />
                          {t('nav.wallet')}
                        </Link>
                      </DropdownMenuItem>
                    </>
                  )}

                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    className="flex items-center gap-2 text-destructive focus:text-destructive"
                    onClick={logout}
                  >
                    <LogOut size={16} />
                    {t('nav.logout')}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link href="/login" className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }))}>
                {t('nav.login')}
              </Link>
              <Link href="/register" className={cn(buttonVariants({ size: 'sm' }))}>
                {t('nav.register')}
              </Link>
            </div>
          )}

          {/* Mobile hamburger */}
          <Sheet>
            <SheetTrigger>
              <span className={cn(buttonVariants({ variant: 'ghost', size: 'icon' }), 'md:hidden cursor-pointer')}>
                <Menu size={20} />
              </span>
            </SheetTrigger>
            <SheetContent side={locale === 'ar' ? 'right' : 'left'}>
              <nav className="mt-8 flex flex-col gap-4">
                {navLinks.map((l) => (
                  <Link key={l.href} href={l.href} className="text-base font-medium">
                    {l.label}
                  </Link>
                ))}
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </nav>
    </header>
  );
}
