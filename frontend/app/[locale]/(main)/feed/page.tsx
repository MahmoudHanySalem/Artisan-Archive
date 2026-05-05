'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { useQuery } from '@tanstack/react-query';
import { Check, Flag, X } from 'lucide-react';

import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/utils';
import api from '@/lib/axios';
import type { ApiResponse } from '@/types/api';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { FeedPostCard } from '@/components/shared/FeedPostCard';
import {
  useFeed,
  useToggleFollow,
  type FeedFilter,
} from '@/hooks/usePosts';

const FILTERS: { id: FeedFilter; key: string }[] = [
  { id: 'all', key: 'filterAll' },
  { id: 'finished', key: 'filterFinished' },
  { id: 'in_progress', key: 'filterInProgress' },
  { id: 'learn', key: 'filterLearn' },
];

export default function FeedPage() {
  const t = useTranslations('feed');
  const [active, setActive] = React.useState<FeedFilter>('all');
  const [reportOpen, setReportOpen] = React.useState(false);
  const [reportSent, setReportSent] = React.useState(false);

  const { data: posts, isLoading } = useFeed(active);

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-8 sm:px-6 lg:px-8">
      {/* Filter pills ------------------------------------------------ */}
      <div className="mb-8 flex flex-wrap items-center gap-2.5">
        {FILTERS.map((f) => {
          const isActive = active === f.id;
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => setActive(f.id)}
              className={cn(
                'inline-flex h-10 items-center justify-center rounded-md px-5 text-[13px] font-bold transition-colors',
                isActive
                  ? 'bg-[linear-gradient(170deg,#9b3f25_0%,#bb563b_100%)] text-white shadow-[0_1px_2px_rgba(0,0,0,0.06)]'
                  : 'border border-[rgba(221,192,185,0.55)] bg-white text-ink hover:bg-[#fbf2ee]',
              )}
            >
              {t(f.key)}
            </button>
          );
        })}
      </div>

      {/* Layout grid ------------------------------------------------- */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex flex-col gap-7">
          {isLoading ? (
            Array.from({ length: 2 }).map((_, i) => (
              <div
                key={i}
                className="h-[520px] animate-pulse rounded-2xl border border-[rgba(221,192,185,0.4)] bg-white"
              />
            ))
          ) : !posts || posts.length === 0 ? (
            <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-[rgba(221,192,185,0.6)] bg-white px-6 py-14 text-center">
              <p className="text-[14px] text-ink-muted">{t('emptyFeed')}</p>
            </div>
          ) : (
            posts.map((p) => (
              <FeedPostCard
                key={p.id}
                post={p}
                onReport={() => setReportOpen(true)}
              />
            ))
          )}
        </div>

        <aside className="sticky top-24 flex max-h-[calc(100vh-6rem)] flex-col gap-6 self-start overflow-y-auto pe-1">
          <CuratedArtisans />
          <TrendingTags />
        </aside>
      </div>

      <ReportPostDialog
        open={reportOpen}
        onOpenChange={setReportOpen}
        onSubmit={() => {
          setReportOpen(false);
          setReportSent(true);
        }}
      />
      <ReportSentDialog open={reportSent} onOpenChange={setReportSent} />
    </div>
  );
}

/* ====================================================================
 * Sidebar — Curated Artisans (live: top 3 verified artists)
 * ================================================================= */
interface CuratedArtist {
  id: number;
  name: string;
  username: string;
  avatar: string | null;
  craft: string;
  following: boolean;
}

function CuratedArtisans() {
  const t = useTranslations('feed');

  const { data, isLoading } = useQuery({
    queryKey: ['curated-artisans'],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<CuratedArtist[]>>(
        '/curated-artists',
      );
      return data.data;
    },
    // The endpoint may not exist yet — fall back to empty silently.
    retry: false,
  });

  const artists = data ?? [];

  return (
    <section className="rounded-2xl border border-[rgba(221,192,185,0.4)] bg-white p-5 shadow-[0_1px_2px_rgba(30,27,25,0.04)]">
      <h2 className="mb-4 font-(family-name:--font-display) text-[18px] font-bold text-primary">
        {t('curatedTitle')}
      </h2>
      {isLoading ? (
        <div className="flex flex-col gap-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="h-12 animate-pulse rounded-md bg-[#fbf2ee]"
            />
          ))}
        </div>
      ) : (
        <ul className="flex flex-col gap-3.5">
          {artists.map((a) => (
            <CuratedRow key={a.id} artist={a} />
          ))}
        </ul>
      )}
      <Link
        href="/artists"
        className="mt-5 inline-flex h-11 w-full items-center justify-center rounded-md border border-[rgba(221,192,185,0.6)] bg-white text-[13px] font-bold text-primary transition-colors hover:bg-[#fbf2ee]"
      >
        {t('exploreDirectory')}
      </Link>
    </section>
  );
}

function CuratedRow({ artist }: { artist: CuratedArtist }) {
  const t = useTranslations('feed');
  const [following, setFollowing] = React.useState(artist.following);
  const toggle = useToggleFollow(artist.username);

  return (
    <li className="flex items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={artist.avatar ?? '/images/artist-profile/profile.png'}
          alt={artist.name}
          className="size-10 shrink-0 rounded-full object-cover"
        />
        <div className="flex min-w-0 flex-col">
          <span className="truncate text-[13.5px] font-bold text-ink">
            {artist.name}
          </span>
          <span className="truncate text-[11.5px] text-ink-muted">
            {artist.craft}
          </span>
        </div>
      </div>
      <button
        type="button"
        onClick={() => {
          const next = !following;
          setFollowing(next);
          toggle.mutate(next, {
            onError: () => setFollowing(!next),
          });
        }}
        disabled={toggle.isPending}
        className="shrink-0 text-[13px] font-bold text-primary transition-colors hover:text-[#7a3220]"
      >
        {following ? t('following') : t('follow')}
      </button>
    </li>
  );
}

/* ====================================================================
 * Sidebar — Trending hashtags
 * ================================================================= */
interface TrendingTag {
  tag: string;
  posts_count: number;
}

function TrendingTags() {
  const t = useTranslations('feed');

  const { data, isLoading } = useQuery({
    queryKey: ['trending-hashtags'],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<TrendingTag[]>>(
        '/trending-hashtags',
      );
      return data.data;
    },
    retry: false,
  });

  const tags = data ?? [];

  return (
    <section className="rounded-2xl border border-[rgba(221,192,185,0.4)] bg-white p-5 shadow-[0_1px_2px_rgba(30,27,25,0.04)]">
      <h2 className="mb-4 font-(family-name:--font-display) text-[18px] font-bold text-primary">
        {t('trendingTitle')}
      </h2>
      {isLoading ? (
        <div className="flex flex-col gap-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="h-10 animate-pulse rounded-md bg-[#fbf2ee]"
            />
          ))}
        </div>
      ) : (
        <ul className="flex flex-col gap-4">
          {tags.map((tt) => (
            <li key={tt.tag} className="flex flex-col gap-0.5">
              <span className="font-(family-name:--font-display) text-[14px] font-bold text-ink">
                #{tt.tag}
              </span>
              <span className="text-[12px] text-ink-muted">
                {t('hashtagPosts', { count: tt.posts_count })}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/* ====================================================================
 * Report dialogs
 * ================================================================= */
const REPORT_REASONS = [
  'inappropriate',
  'spam',
  'harassment',
  'ip_violation',
] as const;
type ReportReason = (typeof REPORT_REASONS)[number];

function ReportPostDialog({
  open,
  onOpenChange,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onSubmit: () => void;
}) {
  const t = useTranslations('feed.report');
  const [reason, setReason] = React.useState<ReportReason | null>(null);

  React.useEffect(() => {
    if (!open) setReason(null);
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="overflow-hidden p-0 sm:max-w-md"
      >
        <div className="flex items-center justify-between border-b border-[rgba(221,192,185,0.4)] px-6 py-4">
          <h2 className="font-(family-name:--font-display) text-[16px] font-bold text-ink">
            {t('title')}
          </h2>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            aria-label="close"
            className="inline-flex size-8 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-[#fbf2ee] hover:text-ink"
          >
            <X className="size-5" strokeWidth={1.75} />
          </button>
        </div>

        <div className="px-6 pt-5">
          <p className="text-[13px] leading-relaxed text-ink-muted">
            {t('description')}
          </p>

          <div className="mt-5 flex flex-col gap-2.5 rounded-xl bg-[#fbf2ee]/60 p-3">
            {REPORT_REASONS.map((r) => {
              const checked = reason === r;
              return (
                <label
                  key={r}
                  className={cn(
                    'flex cursor-pointer items-center gap-3 rounded-lg border bg-white px-4 py-3 transition-colors',
                    checked
                      ? 'border-primary/50 ring-2 ring-ring/30'
                      : 'border-[rgba(221,192,185,0.5)] hover:bg-[#fdf6f2]',
                  )}
                >
                  <input
                    type="radio"
                    name="report-reason"
                    value={r}
                    checked={checked}
                    onChange={() => setReason(r)}
                    className="sr-only"
                  />
                  <span
                    className={cn(
                      'flex size-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors',
                      checked
                        ? 'border-primary'
                        : 'border-[rgba(86,66,61,0.3)]',
                    )}
                  >
                    {checked ? (
                      <span className="size-2.5 rounded-full bg-primary" />
                    ) : null}
                  </span>
                  <span className="text-[13.5px] font-semibold text-ink">
                    {t(`reasons.${r}`)}
                  </span>
                </label>
              );
            })}
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-3 border-t border-[rgba(221,192,185,0.4)] px-6 py-4">
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="text-[13px] font-bold text-ink transition-colors hover:text-primary"
          >
            {t('cancel')}
          </button>
          <button
            type="button"
            disabled={!reason}
            onClick={onSubmit}
            className="inline-flex items-center justify-center gap-2 rounded-md bg-[linear-gradient(170deg,#9b3f25_0%,#bb563b_100%)] px-5 py-2.5 text-[13px] font-bold text-white shadow-[0_1px_2px_rgba(0,0,0,0.06)] transition-[filter] hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Flag className="size-4" strokeWidth={2} />
            {t('submit')}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function ReportSentDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const t = useTranslations('feed.reportSent');
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="overflow-hidden p-0 sm:max-w-md"
      >
        <div className="flex flex-col items-center gap-4 px-8 pt-10 pb-8 text-center">
          <span className="flex size-14 items-center justify-center rounded-xl bg-[#f9d9cc]">
            <span className="flex size-9 items-center justify-center rounded-full bg-primary text-white">
              <Check className="size-5" strokeWidth={2.75} />
            </span>
          </span>
          <h2 className="font-(family-name:--font-display) text-[22px] font-extrabold text-ink">
            {t('title')}
          </h2>
          <p className="max-w-[300px] text-[13.5px] leading-relaxed text-ink-muted">
            {t('body')}
          </p>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="mt-2 inline-flex h-12 w-full items-center justify-center rounded-md bg-[linear-gradient(170deg,#9b3f25_0%,#bb563b_100%)] text-[14px] font-bold text-white shadow-[0_1px_2px_rgba(0,0,0,0.06)] transition-[filter] hover:brightness-105"
          >
            {t('back')}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
