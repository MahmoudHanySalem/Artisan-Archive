import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import FeaturedProducts from './_components/FeaturedProducts';
import CategoryGrid from './_components/CategoryGrid';

export default async function HomePage() {
  const t = await getTranslations();

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-12">
      {/* Hero */}
      <section className="rounded-2xl bg-gradient-to-br from-primary/10 to-primary/5 p-10 text-center space-y-4">
        <h1 className="text-4xl font-bold tracking-tight">{t('home.heroTitle')}</h1>
        <p className="text-lg text-muted-foreground max-w-xl mx-auto">
          {t('home.heroSubtitle')}
        </p>
        <div className="flex justify-center gap-3">
          <Link href="/products" className={cn(buttonVariants({ size: 'lg' }))}>
            {t('home.viewAllProducts')}
          </Link>
          <Link href="/commissions" className={cn(buttonVariants({ variant: 'outline', size: 'lg' }))}>
            {t('nav.commissions')}
          </Link>
        </div>
      </section>

      {/* Categories */}
      <section>
        <h2 className="text-2xl font-semibold mb-4">{t('home.categories')}</h2>
        <CategoryGrid />
      </section>

      {/* Featured products */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-2xl font-semibold">{t('home.latestProducts')}</h2>
          <Link href="/products" className={cn(buttonVariants({ variant: 'ghost' }))}>
            {t('common.viewAll')}
          </Link>
        </div>
        <FeaturedProducts />
      </section>
    </div>
  );
}
