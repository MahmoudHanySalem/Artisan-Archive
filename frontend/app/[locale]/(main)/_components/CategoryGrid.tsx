'use client';

import Image from 'next/image';
import { useTranslations } from 'next-intl';

import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/utils';

interface GuildTileProps {
  href: string;
  image: string;
  label: string;
  title: string;
  className?: string;
}

function GuildTile({ href, image, label, title, className }: GuildTileProps) {
  return (
    <Link
      href={href}
      className={cn(
        'group relative flex h-full min-h-[180px] w-full flex-col justify-end overflow-hidden rounded-lg shadow-card transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg',
        className,
      )}
    >
      <Image
        src={image}
        alt=""
        fill
        sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
        className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
        aria-hidden
      />
      <div
        aria-hidden
        className="absolute inset-0 bg-gradient-to-t from-[#1e1b19]/85 via-[#1e1b19]/35 to-[#1e1b19]/0"
      />
      <div className="relative flex flex-col gap-1 p-5 text-white">
        <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/75">
          {label}
        </span>
        <span className="font-(family-name:--font-display) text-lg font-bold leading-tight sm:text-xl">
          {title}
        </span>
      </div>
    </Link>
  );
}

export default function CategoryGrid() {
  const t = useTranslations('home.guilds');

  return (
    <div className="grid grid-cols-1 gap-4 md:h-[560px] md:grid-cols-2">
      <GuildTile
        href="/products?category=textile-embroidery"
        image="/images/home/textile-embroidery.png"
        label={t('linensLabel')}
        title={t('linensTitle')}
        className="md:h-full"
      />

      <div className="grid grid-rows-[1.1fr_1fr] gap-4 md:h-full">
        <GuildTile
          href="/products?category=home-decor"
          image="/images/home/home-decor.png"
          label={t('brasswareLabel')}
          title={t('brasswareTitle')}
        />
        <div className="grid grid-cols-2 gap-4">
          <GuildTile
            href="/products?category=pottery-ceramics"
            image="/images/home/pottery-ceramics.png"
            label={t('potteryLabel')}
            title={t('potteryTitle')}
          />
          <GuildTile
            href="/products?category=woodwork"
            image="/images/home/paintings-art.png"
            label={t('woodworkLabel')}
            title={t('woodworkTitle')}
          />
        </div>
      </div>
    </div>
  );
}
