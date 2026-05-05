import Image from 'next/image';
import { getTranslations } from 'next-intl/server';
import { ArrowRight } from 'lucide-react';

import { Link } from '@/i18n/navigation';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import Container from '@/components/shared/Container';
import SectionHeader from '@/components/shared/SectionHeader';
import FeaturedProducts from './_components/FeaturedProducts';
import CategoryGrid from './_components/CategoryGrid';

export default async function HomePage() {
  const t = await getTranslations();

  return (
    <div className="flex flex-col gap-20 pb-10 pt-2 sm:gap-24 sm:pb-14 sm:pt-4">
      {/* Hero */}
      <section>
        <Container>
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-2 lg:gap-16">
            <div className="flex flex-col items-start gap-6 text-start">
              <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">
                {t('home.heroEyebrow')}
              </span>
              <h1 className="heading-display text-5xl leading-[1.02] text-ink sm:text-6xl lg:text-7xl">
                {t('home.heroTitle')}
                <br />
                <span className="text-primary">
                  {t('home.heroTitleAccent')}
                </span>
              </h1>
              <p className="max-w-lg text-sm leading-relaxed text-ink-muted sm:text-base">
                {t('home.heroSubtitle')}
              </p>
              <div className="flex flex-wrap items-center gap-5 pt-2">
                <Link
                  href="/products"
                  className={cn(buttonVariants({ variant: 'default', size: 'lg' }))}
                >
                  {t('home.heroCtaPrimary')}
                </Link>
                <Link
                  href="/services"
                  className="inline-flex items-center gap-2 text-sm font-semibold text-ink transition-colors hover:text-primary"
                >
                  {t('home.heroCtaSecondary')}
                  <ArrowRight className="size-4 rtl:rotate-180" strokeWidth={2} />
                </Link>
              </div>
            </div>

            <div className="relative mx-auto w-full max-w-xl lg:max-w-none">
              <div className="relative aspect-6/5 w-full">
                <div
                  aria-hidden
                  className="pointer-events-none absolute top-0 inset-e-0 h-[92%] w-[61%] rounded-lg bg-[#a8d5db] mt-11"
                />

                <div className="absolute inset-s-0 bottom-5 h-[70%] w-[44%] overflow-hidden rounded-lg shadow-card">
                  <Image
                    src="/images/home/hero.png"
                    alt=""
                    fill
                    priority
                    sizes="(min-width: 1024px) 280px, 44vw"
                    className="object-cover"
                    aria-hidden
                  />
                </div>

                <div className="absolute inset-e-[6%] top-[18%] h-[70%] w-[48%] overflow-hidden rounded-lg shadow-card">
                  <Image
                    src="/images/home/cta-band.png"
                    alt=""
                    fill
                    priority
                    sizes="(min-width: 1024px) 300px, 48vw"
                    className="object-cover"
                    aria-hidden
                  />
                </div>
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* Curated Guilds */}
      <section>
        <Container>
          <div className="flex flex-col gap-8">
            <SectionHeader
              title={t('home.categories')}
              subtitle={t('home.categoriesSubtitle')}
              viewAll={{ href: '/products', label: t('home.viewAllGuilds') }}
            />
            <CategoryGrid />
          </div>
        </Container>
      </section>

      {/* Curator's Selection */}
      <section>
        <Container>
          <div className="flex flex-col gap-8">
            <SectionHeader
              title={t('home.latestProducts')}
              subtitle={t('home.latestProductsSubtitle')}
              viewAll={{ href: '/products', label: t('common.viewAll') }}
            />
            <FeaturedProducts />
          </div>
        </Container>
      </section>

      {/* From the Workshops, Today */}
      <section>
        <Container className='px-0 sm:px-0 lg:px-0'>
          <div className="relative overflow-hidden rounded-lg bg-secondary px-6 py-12 sm:px-12 sm:py-16 lg:py-20">
            <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-2 lg:gap-10">
              <div className="flex flex-col items-start gap-5 text-start">
                <span className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-muted">
                  <span
                    aria-hidden
                    className="relative inline-flex size-2 items-center justify-center"
                  >
                    <span className="absolute inline-flex size-full animate-ping rounded-full bg-success/60" />
                    <span className="relative inline-flex size-2 rounded-full bg-success" />
                  </span>
                  {t('home.feedSectionEyebrow')}
                </span>
                <h2 className="heading-display text-4xl leading-[1.05] text-ink sm:text-5xl">
                  {t('home.feedSectionTitle1')}
                  <br />
                  <span className="text-primary">
                    {t('home.feedSectionTitle2')}
                  </span>
                </h2>
                <p className="max-w-md text-sm leading-relaxed text-ink-muted sm:text-base">
                  {t('home.feedSectionBody')}
                </p>
                <Link
                  href="/feed"
                  className={cn(
                    buttonVariants({ variant: 'default', size: 'lg' }),
                    'gap-2'
                  )}
                >
                  {t('home.feedSectionCta')}
                  <ArrowRight className="size-4 rtl:rotate-180" strokeWidth={2.5} />
                </Link>
              </div>

              <div className="relative mx-auto h-[420px] w-full max-w-md sm:h-[460px] lg:max-w-none">
                {/* Card 1 — top-left */}
                <article className="absolute top-0 inset-s-0 w-[58%] -rotate-6 overflow-hidden rounded-lg bg-card p-3 shadow-card ring-1 ring-border/60">
                  <header className="mb-2 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="grid size-7 place-items-center rounded-full bg-accent-teal/15 text-[10px] font-bold text-accent-teal">
                        AR
                      </span>
                      <span className="text-xs font-semibold text-ink">Amina R.</span>
                    </div>
                    <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">
                      {t('home.feedCardLiveNow')}
                    </span>
                  </header>
                  <div className="aspect-square overflow-hidden rounded-md bg-linear-to-br from-[#a8d5db] via-[#7fb8c0] to-[#3d6e76]" />
                  <p className="mt-2 truncate text-[11px] italic text-ink-muted">
                    “{t('home.feedCard1Caption')}”
                  </p>
                </article>

                {/* Card 2 — bottom-center, in front */}
                <article className="absolute bottom-0 inset-s-[24%] z-10 w-[58%] rotate-2 overflow-hidden rounded-lg bg-card p-3 shadow-card-hover ring-1 ring-border/60">
                  <header className="mb-2 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="grid size-7 place-items-center rounded-full bg-primary/15 text-[10px] font-bold text-primary">
                        FH
                      </span>
                      <span className="text-xs font-semibold text-ink">Fatima H.</span>
                    </div>
                    <span className="text-[10px] text-ink-muted">
                      {t('home.feedCardHoursAgo', { hours: 4 })}
                    </span>
                  </header>
                  <div className="relative aspect-square overflow-hidden rounded-md">
                    <Image
                      src="/images/home/Curator's Selection/product 2.png"
                      alt=""
                      fill
                      sizes="(min-width: 1024px) 220px, 50vw"
                      className="object-cover"
                      aria-hidden
                    />
                  </div>
                  <p className="mt-2 truncate text-[11px] italic text-ink-muted">
                    “{t('home.feedCard2Caption')}”
                  </p>
                </article>

                {/* Card 3 — top-right */}
                <article className="absolute top-[14%] inset-e-0 w-[52%] rotate-6 overflow-hidden rounded-lg bg-card p-3 shadow-card ring-1 ring-border/60">
                  <header className="mb-2 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="grid size-7 place-items-center rounded-full bg-warning/15 text-[10px] font-bold text-warning">
                        TM
                      </span>
                      <span className="text-xs font-semibold text-ink">Tariq M.</span>
                    </div>
                    <span className="text-[10px] text-ink-muted">
                      {t('home.feedCardHoursAgo', { hours: 2 })}
                    </span>
                  </header>
                  <div className="relative aspect-square overflow-hidden rounded-md">
                    <Image
                      src="/images/home/Curator's Selection/product 4.png"
                      alt=""
                      fill
                      sizes="(min-width: 1024px) 200px, 50vw"
                      className="object-cover"
                      aria-hidden
                    />
                  </div>
                  <p className="mt-2 truncate text-[11px] italic text-ink-muted">
                    “{t('home.feedCard3Caption')}”
                  </p>
                </article>
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* Your Vision CTA Band */}
      <section>
        <Container>
          <div className="relative overflow-hidden rounded-lg bg-[#1f3a3d] px-6 py-12 sm:px-12 sm:py-16 lg:py-20">
            <Image
              src="/images/home/your-vesion-bg.png"
              alt=""
              fill
              sizes="(min-width: 1280px) 1200px, 100vw"
              className="pointer-events-none select-none object-cover"
              aria-hidden
            />
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 bg-linear-to-r from-[#1e2e30]/90 via-[#1e2e30]/75 to-[#1e2e30]/55"
            />
            <div className="relative flex max-w-xl flex-col gap-5 text-white">
              <h2 className="heading-display text-3xl leading-tight sm:text-4xl lg:text-5xl">
                {t('home.ctaBandTitle')}
              </h2>
              <p className="text-sm leading-relaxed text-white/80 sm:text-base">
                {t('home.ctaBandBody')}
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  href="/services"
                  className={cn(buttonVariants({ variant: 'default', size: 'lg' }))}
                >
                  {t('home.ctaBandButtonPrimary')}
                </Link>
                <Link
                  href="/products"
                  className="inline-flex h-12 items-center justify-center rounded-md border border-white/35 bg-white/5 px-6 font-(family-name:--font-display) text-sm font-bold text-white backdrop-blur-sm transition-colors hover:bg-white/10"
                >
                  {t('home.ctaBandButtonSecondary')}
                </Link>
              </div>
            </div>
          </div>
        </Container>
      </section>
    </div>
  );
}
