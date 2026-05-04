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

                <div className="absolute inset-s-0 bottom-0 h-[70%] w-[44%] overflow-hidden rounded-lg shadow-card">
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
