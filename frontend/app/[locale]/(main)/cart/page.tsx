'use client';

import * as React from 'react';
import Image from 'next/image';
import {
  ArrowRight,
  Minus,
  Palette,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useTranslations, useLocale } from 'next-intl';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Link } from '@/i18n/navigation';
import { useCart } from '@/hooks/useCart';
import api from '@/lib/axios';
import Container from '@/components/shared/Container';
import EmptyState from '@/components/shared/EmptyState';
import { cn } from '@/lib/utils';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { ApiError, ApiResponse } from '@/types/api';
import type { ArtistService, ShippingRate } from '@/types/models';

const COMMISSION_RATE = 0.1;

interface ShippingRate {
  governorate: string;
  governorate_ar: string;
  cost: number;
  delivery_days_min: number;
  delivery_days_max: number;
}

export default function CartPage() {
  const t = useTranslations();
  const locale = useLocale();
  const { cart, isLoading, updateItem, removeItem } = useCart();
  const items = cart?.items ?? [];

  const [selectedGovernorate, setSelectedGovernorate] = React.useState('');
  const { data: shippingRates = [] } = useQuery<ShippingRate[]>({
    queryKey: ['shipping-rates'],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<ShippingRate[]>>(
        '/shipping/rates'
      );
      return data.data;
    },
    staleTime: 30 * 60 * 1000,
  });
  const selectedRate =
    shippingRates.find((r) => r.governorate === selectedGovernorate) ?? null;
  const shippingCost = selectedRate?.cost ?? 0;
  const nf = locale === 'ar' ? 'ar-EG' : 'en-US';
  const fmt = (n: number) => n.toLocaleString(nf);

  const { data: suggestedServices } = useQuery({
    queryKey: ['services', 'cart-suggestions'],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<ArtistService[]>>(
        '/services?per_page=3&sort=popular'
      );
      return data.data;
    },
    staleTime: 5 * 60 * 1000,
  });
  const suggestions = suggestedServices ?? [];
  const featured = suggestions[0];
  const minis = suggestions.slice(1, 3);

  const { data: shippingRates = [] } = useQuery<ShippingRate[]>({
    queryKey: ['shipping-rates'],
    queryFn: async () => {
      const { data } = await api.get('/shipping/rates');
      return data.data;
    },
  });

  const [selectedGovernorate, setSelectedGovernorate] = React.useState<string>('');
  const selectedRate = shippingRates.find((r) => r.governorate === selectedGovernorate);
  const shippingCost = selectedRate ? Number(selectedRate.cost) : 0;

  if (isLoading) {
    return (
      <Container>
        <div className="flex flex-col gap-8 py-10">
          <div className="h-10 w-64 animate-pulse rounded bg-[#f1e6df]" />
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_380px]">
            <div className="flex flex-col gap-4">
              {Array.from({ length: 3 }).map((_, i) => (
                <div
                  key={i}
                  className="h-36 animate-pulse rounded-lg bg-[#f1e6df]"
                />
              ))}
            </div>
            <div className="h-80 animate-pulse rounded-lg bg-[#f1e6df]" />
          </div>
        </div>
      </Container>
    );
  }

  if (items.length === 0) {
    return (
      <Container>
        <div className="flex flex-col gap-8 py-10 sm:py-14">
          <div className="flex flex-col gap-3">
            <h1 className="heading-display text-4xl leading-[1.04] text-ink sm:text-5xl">
              {t('cart.pageTitle')}
            </h1>
            <p className="text-sm text-ink-muted sm:text-[15px]">
              {t('cart.pageSubtitle')}
            </p>
          </div>
          <EmptyState
            icon={<ShoppingBag size={24} strokeWidth={1.75} />}
            title={t('cart.empty')}
            description={t('cart.emptyBody')}
            action={
              <Link
                href="/products"
                className="btn-brand inline-flex h-11 items-center justify-center rounded-md px-6 text-xs font-bold uppercase tracking-[0.12em]"
              >
                {t('cart.continueShopping')}
              </Link>
            }
          />
        </div>
      </Container>
    );
  }

  const subtotal =
    cart?.total ??
    items.reduce(
      (sum, item) => sum + (item.product?.price ?? 0) * item.quantity,
      0
    );
  const shipping = shippingCost;
  const commission = Math.round(subtotal * COMMISSION_RATE);
  const total = subtotal + shippingCost + commission;

  return (
    <Container>
      <div className="flex flex-col gap-10 py-10 sm:py-14">
        {/* Hero */}
        <div className="flex flex-col gap-3">
          <h1 className="heading-display text-4xl leading-[1.04] text-ink sm:text-5xl lg:text-6xl">
            {t('cart.pageTitle')}
          </h1>
          <p className="text-sm leading-relaxed text-ink-muted sm:text-[15px]">
            {t('cart.pageSubtitle')}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_380px]">
          {/* Items */}
          <div className="flex flex-col gap-5">
            {items.map((item) => {
              const img = item.product?.primary_image;
              const maxStock = item.product?.stock ?? 99;
              const unit = item.product?.price ?? 0;
              const lineTotal = unit * item.quantity;
              return (
                <div
                  key={item.id}
                  className="relative flex flex-col gap-4 rounded-lg bg-card p-5 shadow-card sm:flex-row sm:gap-5"
                >
                  <Link
                    href={`/products/${item.product_id}`}
                    className="relative aspect-square w-full shrink-0 overflow-hidden rounded-md bg-[#f1e6df] sm:size-32"
                  >
                    {img ? (
                      <Image
                        src={img}
                        alt={item.product?.title ?? ''}
                        fill
                        sizes="(max-width: 640px) 100vw, 128px"
                        className="object-cover"
                      />
                    ) : null}
                  </Link>

                  <div className="flex flex-1 flex-col gap-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex flex-col gap-1.5">
                        <Link
                          href={`/products/${item.product_id}`}
                          className="font-(family-name:--font-display) text-base font-bold leading-tight text-ink transition-colors hover:text-primary sm:text-lg"
                        >
                          {item.product?.title}
                        </Link>
                        {item.product?.artist?.name ? (
                          <span className="text-[13px] font-semibold text-primary">
                            {t('cart.artistLabel', {
                              name: item.product.artist.name,
                            })}
                          </span>
                        ) : null}
                        {(() => {
                          const cat = item.product?.category;
                          if (!cat) return null;
                          const label =
                            typeof cat.name === 'string'
                              ? cat.name
                              : cat.name[locale as 'ar' | 'en'] ?? cat.name.en;
                          const stockLabel = item.product?.stock
                            ? t('products.inStock', { count: item.product.stock })
                            : null;
                          const parts = [label, stockLabel].filter(Boolean);
                          return (
                            <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-muted">
                              {parts.join(' · ')}
                            </span>
                          );
                        })()}
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await removeItem(item.id);
                            toast.success(t('cart.remove'));
                          } catch (e) {
                            toast.error(
                              (e as ApiError).response?.data?.message ??
                              t('errors.serverError')
                            );
                          }
                        }}
                        aria-label={t('common.delete')}
                        className="flex size-8 shrink-0 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-[#fbf2ee] hover:text-primary"
                      >
                        <Trash2 size={15} strokeWidth={1.75} />
                      </button>
                    </div>

                    <div className="mt-auto flex flex-wrap items-end justify-between gap-3 border-t border-[rgba(221,192,185,0.3)] pt-3">
                      <div className="inline-flex items-center rounded-md border border-[rgba(221,192,185,0.5)] bg-white">
                        <button
                          type="button"
                          onClick={() => {
                            if (item.quantity > 1)
                              updateItem({
                                itemId: item.id,
                                quantity: item.quantity - 1,
                              });
                          }}
                          disabled={item.quantity <= 1}
                          aria-label="Decrease quantity"
                          className="flex size-9 items-center justify-center text-ink-muted transition-colors hover:text-primary disabled:opacity-40"
                        >
                          <Minus size={14} strokeWidth={2} />
                        </button>
                        <span className="w-8 text-center text-sm font-bold text-ink">
                          {fmt(item.quantity)}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            if (item.quantity < maxStock)
                              updateItem({
                                itemId: item.id,
                                quantity: item.quantity + 1,
                              });
                          }}
                          disabled={item.quantity >= maxStock}
                          aria-label="Increase quantity"
                          className="flex size-9 items-center justify-center text-ink-muted transition-colors hover:text-primary disabled:opacity-40"
                        >
                          <Plus size={14} strokeWidth={2} />
                        </button>
                      </div>
                      <div className="flex flex-col items-end">
                        <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-muted">
                          {t('cart.unitPrice')} · {fmt(unit)}{' '}
                          {t('common.currency')}
                        </span>
                        <p className="font-(family-name:--font-display) text-xl font-bold text-primary">
                          {fmt(lineTotal)}{' '}
                          <span className="text-xs font-semibold text-ink-muted">
                            {t('common.currency')}
                          </span>
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}

            <Link
              href="/products"
              className="inline-flex items-center gap-1.5 self-start text-sm font-semibold text-primary transition-colors hover:text-[#7a3220]"
            >
              <ArrowRight className="size-3.5 rotate-180 rtl:rotate-0" strokeWidth={2} />
              {t('cart.continueShopping')}
            </Link>
          </div>

          {/* Summary */}
          <aside className="lg:sticky lg:top-24 lg:self-start">
            <div className="flex flex-col gap-5 rounded-lg bg-card p-6 shadow-card">
              <h2 className="font-(family-name:--font-display) text-xl font-bold text-ink">
                {t('cart.orderSummary')}
              </h2>

              <div className="flex flex-col gap-3 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-ink-muted">{t('cart.subtotal')}</span>
                  <span className="font-semibold text-ink">
                    {fmt(subtotal)} {t('common.currency')}
                  </span>
                </div>                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-ink-muted whitespace-nowrap">
                        {t('cart.shippingCourier')}
                      </span>
                      <Select
                        value={selectedGovernorate}
                        onValueChange={(value) =>
                          setSelectedGovernorate(value ?? '')
                        }
                      >
                        <SelectTrigger className="h-8 w-fit bg-[#fbf2ee] px-2 text-xs">
                          <SelectValue
                            placeholder={t('checkout.selectGovernorate')}
                          />
                        </SelectTrigger>
                        <SelectContent className="max-h-60">
                          {shippingRates.map((r) => (
                            <SelectItem key={r.governorate} value={r.governorate}>
                              {locale === 'ar' ? r.governorate_ar : r.governorate}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <span className="font-semibold text-ink whitespace-nowrap">
                      {!selectedRate
                        ? '—'
                        : shipping === 0
                        ? t('cart.free')
                        : `${fmt(shipping)} ${t('common.currency')}`}
                    </span>
                  </div>
                  {selectedRate ? (
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] text-ink-muted">
                        {t('checkout.deliveryEstimate', {
                          min: selectedRate.delivery_days_min,
                          max: selectedRate.delivery_days_max,
                        })}
                      </span>
                    </div>
                  ) : null}
                </div>
              </div>

              <div className="h-px bg-[rgba(221,192,185,0.3)]" />

              <div className="flex items-start justify-between gap-3">
                <div className="flex flex-col">
                  <span className="font-(family-name:--font-display) text-base font-bold text-ink">
                    {t('cart.total')}
                  </span>
                  <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-muted">
                    {t('cart.vatIncluded')}
                  </span>
                </div>
                <span className="font-(family-name:--font-display) text-3xl font-bold leading-none text-primary">
                  {fmt(total)}{' '}
                  <span className="text-xs font-semibold text-ink-muted">
                    {t('common.currency')}
                  </span>
                </span>
              </div>

              <Link
                href="/checkout"
                className="btn-brand inline-flex h-12 items-center justify-center gap-2 rounded-md px-6 text-xs font-bold uppercase tracking-[0.12em]"
              >
                {t('cart.checkout')}
                <ArrowRight className="size-3.5 rtl:rotate-180" strokeWidth={2} />
              </Link>

              <div className="flex items-start gap-3 rounded-md bg-[#fbf2ee] p-3">
                <ShieldCheck
                  className="size-4 shrink-0 text-primary"
                  strokeWidth={2}
                />
                <p className="text-[11px] leading-relaxed text-ink-muted">
                  {t('cart.authenticityGuaranteed')}
                </p>
              </div>

              <div className="flex items-center justify-center gap-3 pt-1">
                <PayBadge label="Visa" />
                <PayBadge label="MC" />
                <PayBadge label="PayPal" />
                <PayBadge label="COD" />
              </div>
            </div>
          </aside>
        </div>

        {/* Commissions You Might Like */}
        {suggestions.length > 0 ? (
          <section className="flex flex-col gap-5 pt-4">
            <div className="flex items-end justify-between gap-3">
              <h2 className="heading-display text-2xl text-ink sm:text-3xl">
                {t('cart.commissionsYouMightLike')}
              </h2>
              <Link
                href="/services"
                className="hidden items-center gap-1.5 text-xs font-bold uppercase tracking-[0.12em] text-primary transition-colors hover:text-[#7a3220] sm:inline-flex"
              >
                {t('cart.exploreAllCommissions')}
                <ArrowRight className="size-3.5 rtl:rotate-180" strokeWidth={2} />
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {/* Feature tile — real service */}
              {featured ? (
                <Link
                  href={`/services/${featured.id}`}
                  className="group relative flex aspect-[2/1] flex-col justify-between overflow-hidden rounded-lg bg-[#a8d5db] p-6 md:aspect-auto md:min-h-[260px]"
                >
                  {featured.images?.[0]?.url ? (
                    <Image
                      src={featured.images[0].url}
                      alt=""
                      fill
                      aria-hidden
                      sizes="(max-width: 768px) 100vw, 50vw"
                      className="absolute inset-0 object-cover opacity-55 transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  ) : null}
                  <div className="absolute inset-0 bg-linear-to-t from-[#1e2e30]/75 via-[#1e2e30]/20 to-transparent" />
                  <span className="relative z-10 inline-flex w-fit items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-primary shadow-button">
                    <Sparkles className="size-3" strokeWidth={2} />
                    {t('cart.limitedCommissions')}
                  </span>
                  <div className="relative z-10 flex flex-col gap-2">
                    <h3 className="line-clamp-2 font-(family-name:--font-display) text-2xl font-bold leading-tight text-white sm:text-3xl">
                      {featured.title}
                    </h3>
                    <p className="text-sm text-white/90">
                      {featured.artist?.name
                        ? t('cart.byMaster', { name: featured.artist.name })
                        : null}
                      {featured.artist?.name ? ' · ' : null}
                      {t('services.deliveryDays', {
                        days: featured.delivery_days,
                      })}
                    </p>
                  </div>
                </Link>
              ) : null}

              {/* Two smaller cards — real services */}
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 md:grid-cols-1">
                {minis.map((svc, i) => (
                  <MiniCommission
                    key={svc.id}
                    href={`/services/${svc.id}`}
                    icon={
                      i === 0 ? (
                        <Palette className="size-5" strokeWidth={1.75} />
                      ) : (
                        <Sparkles className="size-5" strokeWidth={1.75} />
                      )
                    }
                    title={svc.title}
                    subtitle={[
                      svc.artist?.name,
                      t('services.deliveryDays', { days: svc.delivery_days }),
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                    price={`${fmt(svc.price_min)} ${t('common.currency')}`}
                  />
                ))}
              </div>
            </div>
          </section>
        ) : null}
      </div>
    </Container>
  );
}

function PayBadge({ label }: { label: string }) {
  return (
    <span
      className={cn(
        'inline-flex h-7 min-w-12 items-center justify-center rounded-md',
        'bg-[#fbf2ee] px-2 text-[10px] font-bold uppercase tracking-[0.08em] text-ink-muted'
      )}
    >
      {label}
    </span>
  );
}

function MiniCommission({
  icon,
  title,
  subtitle,
  price,
  href,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  price?: string;
  href: string;
}) {
  return (
    <Link
      href={href}
      className="group flex items-center gap-4 rounded-lg bg-card p-4 shadow-card transition-all hover:-translate-y-0.5 hover:shadow-card-hover"
    >
      <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-[#fbf2ee] text-primary">
        {icon}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <h4 className="truncate font-(family-name:--font-display) text-sm font-bold text-ink">
          {title}
        </h4>
        <p className="truncate text-xs text-ink-muted">{subtitle}</p>
      </div>
      {price ? (
        <span className="hidden shrink-0 text-xs font-bold text-primary sm:inline">
          {price}
        </span>
      ) : null}
      <ArrowRight
        className="size-4 shrink-0 text-ink-muted transition-colors group-hover:text-primary rtl:rotate-180"
        strokeWidth={1.75}
      />
    </Link>
  );
}
