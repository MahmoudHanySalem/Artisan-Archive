'use client';

import * as React from 'react';
import { use } from 'react';
import { useTranslations } from 'next-intl';
import {
  BadgeCheck,
  Bookmark,
  Heart,
  MessageCircle,
  Share2,
  Tag,
} from 'lucide-react';

import { toast } from 'sonner';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/utils';
import api from '@/lib/axios';
import { useAuthStore } from '@/stores/authStore';
import {
  usePost,
  usePostComment,
  useToggleFollow,
  useToggleLike,
  type PostCommentDTO,
  type PostDTO,
} from '@/hooks/usePosts';
import { useAuthStore } from '@/stores/authStore';

interface RouteParams {
  id: string;
}

export default function PostDetailPage({
  params,
}: {
  params: Promise<RouteParams>;
}) {
  const t = useTranslations('postDetail');
  const { id } = use(params);
  const postId = Number(id);

  const { data: post, isLoading } = usePost(postId);

  if (isLoading || !post) {
    return (
      <div className="mx-auto w-full max-w-[1200px] px-4 py-8 sm:px-6 lg:px-8">
        <div className="h-[600px] animate-pulse rounded-2xl bg-[#fbf2ee]" />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-8 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        <MainColumn post={post} t={t} />
        <Sidebar post={post} t={t} />
      </div>
    </div>
  );
}

function MainColumn({
  post,
  t,
}: {
  post: PostDTO;
  t: ReturnType<typeof useTranslations>;
}) {
  const currentUser = useAuthStore((s) => s.user);
  const [liked, setLiked] = React.useState(post.liked);
  const [likes, setLikes] = React.useState(post.likes);
  const [bookmarked, setBookmarked] = React.useState(post.saved);
  const [following, setFollowing] = React.useState(
    post.artist?.following ?? false,
  );
  const [draft, setDraft] = React.useState('');
  const { user } = useAuthStore();

  const qc = useQueryClient();
  const toggleLike = useToggleLike(post.id);
  const toggleFollow = useToggleFollow(post.artist?.username ?? '');
  const postComment = usePostComment(post.id);

  React.useEffect(() => {
    setLiked(post.liked);
    setLikes(post.likes);
    setBookmarked(post.saved);
  }, [post.liked, post.likes, post.saved]);

  const heroSrc =
    post.media_url ?? post.artist?.avatar ?? DEFAULT_AVATAR;

  const handleLike = () => {
    const next = !liked;
    setLiked(next);
    setLikes((n) => Math.max(0, n + (next ? 1 : -1)));
    toggleLike.mutate(next, {
      onError: () => {
        setLiked(!next);
        setLikes((n) => Math.max(0, n + (next ? -1 : 1)));
      },
    });
  };

  const handleFollow = () => {
    if (!post.artist) return;
    const next = !following;
    setFollowing(next);
    toggleFollow.mutate(next, { onError: () => setFollowing(!next) });
  };

  const toggleSave = useMutation({
    mutationFn: async (save: boolean) => {
      if (save) {
        await api.post(`/posts/${post.id}/save`);
      } else {
        await api.delete(`/posts/${post.id}/save`);
      }
    },
    onSuccess: (_data, save) => {
      toast.success(save ? t('saved') : t('unsaved'));
      qc.invalidateQueries({ queryKey: ['saved-posts'] });
    },
    onError: () => {
      setBookmarked((prev) => !prev);
      toast.error('Failed to save post');
    },
  });

  const handleBookmark = () => {
    const next = !bookmarked;
    setBookmarked(next);
    toggleSave.mutate(next);
  };

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href).then(() =>
      toast.success(t('linkCopied')),
    );
  };

  const handleScrollToComments = () => {
    document.getElementById('comments')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSubmitComment = () => {
    if (!draft.trim()) return;
    const body = draft.trim();
    setDraft('');
    postComment.mutate(body);
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Hero */}
      {(() => {
        const isVideo =
          post.mediaType === 'video' &&
          post.media_url &&
          /\.(mp4|webm|mov|m4v|ogg)(\?|$)/i.test(post.media_url);

        const artistCard = post.artist ? (
          <div
            className={cn(
              'flex items-center justify-between gap-3 rounded-xl bg-white/95 px-4 py-3 shadow-[0_4px_16px_rgba(0,0,0,0.2)] backdrop-blur-md',
              isVideo ? 'mt-3' : 'absolute inset-x-4 bottom-4',
            )}
          >
            <div className="flex min-w-0 items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={post.artist.avatar ?? DEFAULT_AVATAR}
                alt={post.artist.name}
                className="size-10 shrink-0 rounded-full object-cover"
              />
              <div className="flex min-w-0 flex-col">
                <span className="inline-flex items-center gap-1 truncate font-(family-name:--font-display) text-[14px] font-bold text-ink">
                  {post.artist.name}
                  {post.artist.verified ? (
                    <BadgeCheck
                      className="size-4 fill-primary text-white"
                      strokeWidth={2.25}
                      aria-label={t('verified')}
                    />
                  ) : null}
                </span>
                <span className="truncate text-[12px] font-semibold text-primary">
                  {post.artist.role}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={handleFollow}
              disabled={toggleFollow.isPending}
              className={cn(
                'inline-flex h-9 items-center justify-center rounded-md px-5 text-[12.5px] font-bold transition-colors',
                following
                  ? 'border border-[rgba(221,192,185,0.6)] bg-white text-ink hover:bg-[#fbf2ee]'
                  : 'bg-[linear-gradient(170deg,#9b3f25_0%,#bb563b_100%)] text-white shadow-[0_1px_2px_rgba(0,0,0,0.06)] hover:brightness-105',
              )}
            >
              {following ? t('following') : t('follow')}
            </button>
          </div>
        ) : null;

        if (isVideo) {
          return (
            <div>
              <div className="overflow-hidden rounded-2xl bg-[#1e1b19] shadow-[0_2px_8px_rgba(30,27,25,0.06)]">
                {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
                <video
                  src={post.media_url!}
                  controls
                  playsInline
                  preload="metadata"
                  className="aspect-4/3 w-full object-contain"
                />
              </div>
              {artistCard}
            </div>
          );
        }

        return (
          <div className="relative overflow-hidden rounded-2xl bg-[#1e1b19] shadow-[0_2px_8px_rgba(30,27,25,0.06)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={heroSrc}
              alt={post.title ?? post.caption.slice(0, 60)}
              className="aspect-4/3 w-full object-cover"
            />
            {artistCard}
          </div>
        );
      })()}

      {/* Action row */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-5">
          <button
            type="button"
            onClick={handleLike}
            className="inline-flex cursor-pointer items-center gap-1.5 disabled:opacity-50"
            aria-pressed={liked}
            disabled={toggleLike.isPending}
          >
            <Heart
              className={cn(
                'size-5 transition-colors',
                liked ? 'fill-primary text-primary' : 'text-primary',
              )}
              strokeWidth={1.75}
            />
            <span className="text-[13px] font-semibold text-ink">
              {formatCount(likes)}
            </span>
          </button>
          <button
            type="button"
            onClick={handleScrollToComments}
            className="inline-flex cursor-pointer items-center gap-1.5 text-ink-muted transition-colors hover:text-ink"
          >
            <MessageCircle className="size-5" strokeWidth={1.75} />
            <span className="text-[13px] font-semibold text-ink">
              {post.comments}
            </span>
          </button>
        </div>

        <div className="flex items-center gap-5">
          <button
            type="button"
            onClick={handleBookmark}
            className="inline-flex cursor-pointer items-center gap-1.5 text-ink-muted transition-colors hover:text-ink"
            aria-pressed={bookmarked}
          >
            <Bookmark
              className={cn(
                'size-5',
                bookmarked ? 'fill-ink text-ink' : '',
              )}
              strokeWidth={1.75}
            />
            <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink">
              {t('save')}
            </span>
          </button>
          <button
            type="button"
            onClick={handleShare}
            className="inline-flex cursor-pointer items-center gap-1.5 text-ink-muted transition-colors hover:text-ink"
          >
            <Share2 className="size-5" strokeWidth={1.75} />
            <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink">
              {t('share')}
            </span>
          </button>
        </div>
      </div>

      {/* Title + body */}
      <div className="flex flex-col gap-3">
        {post.title ? (
          <h1 className="font-(family-name:--font-display) text-[24px] font-extrabold leading-tight tracking-[-0.01em] text-ink sm:text-[26px]">
            {post.title}
          </h1>
        ) : null}
        <ExpandableCaption caption={post.caption} t={t} />
      </div>

      {/* Tags */}
      {post.hashtags.length > 0 ? (
        <ul className="flex flex-wrap gap-2">
          {post.hashtags.map((tag) => (
            <li
              key={tag}
              className="rounded-full bg-[#fbf2ee] px-3 py-1.5 text-[12px] font-semibold text-primary"
            >
              #{tag.replace(/^#/, '')}
            </li>
          ))}
        </ul>
      ) : null}

      {/* Discussions */}
      <section id="comments" className="mt-4 flex flex-col gap-5">
        <h2 className="font-(family-name:--font-display) text-[18px] font-bold text-ink">
          {t('discussions', { count: post.comments })}
        </h2>

        {/* Composer */}
        <div className="flex items-start gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={user?.avatar ?? '/images/artist-profile/profile.png'}
            alt=""
            className="mt-1 size-9 shrink-0 rounded-full object-cover"
          />
          <div className="relative flex-1">
            <textarea
              rows={2}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={t('addDiscussion')}
              className="w-full resize-none rounded-md border border-transparent bg-[#fbf2ee]/70 px-4 py-3 pe-20 text-[13.5px] leading-relaxed text-ink outline-none transition-colors placeholder:text-ink-muted/80 focus-visible:border-primary/40 focus-visible:ring-3 focus-visible:ring-ring/40"
            />
            <button
              type="button"
              onClick={handleSubmitComment}
              disabled={!draft.trim() || postComment.isPending}
              className="absolute bottom-2.5 end-2.5 inline-flex h-8 items-center justify-center rounded-md bg-[linear-gradient(170deg,#9b3f25_0%,#bb563b_100%)] px-4 text-[12px] font-bold text-white shadow-[0_1px_2px_rgba(0,0,0,0.06)] transition-[filter] hover:brightness-105 disabled:opacity-50"
            >
              {t('post')}
            </button>
          </div>
        </div>

        {/* Threads */}
        {(post.comments_list ?? []).map((c) => (
          <Comment key={c.id} c={c} t={t} />
        ))}
      </section>
    </div>
  );
}

function ExpandableCaption({
  caption,
  t,
}: {
  caption: string;
  t: ReturnType<typeof useTranslations>;
}) {
  const [expanded, setExpanded] = React.useState(false);
  const overflows = caption.length > CAPTION_PREVIEW_LIMIT;
  const visible =
    expanded || !overflows ? caption : `${caption.slice(0, CAPTION_PREVIEW_LIMIT)}...`;

  return (
    <div className="flex flex-col gap-2">
      <p className="whitespace-pre-wrap text-[14px] leading-relaxed text-ink-muted">
        {visible}
      </p>
      {overflows ? (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="self-start text-[13px] font-bold text-primary transition-colors hover:text-[#7a3220]"
        >
          {expanded ? t('viewLess') : t('viewMore')}
        </button>
      ) : null}
    </div>
  );
}

function Sidebar({
  post,
  t,
}: {
  post: PostDTO;
  t: ReturnType<typeof useTranslations>;
}) {
  const featured = post.featured_products ?? [];
  return (
    <aside className="flex flex-col gap-6 lg:sticky lg:top-24 lg:self-start">
      <section className="rounded-2xl border border-[rgba(221,192,185,0.4)] bg-white p-5 shadow-[0_1px_2px_rgba(30,27,25,0.04)]">
        <h2 className="mb-4 inline-flex items-center gap-2 font-(family-name:--font-display) text-[15px] font-bold text-ink">
          <Tag className="size-4 text-ink-muted" strokeWidth={1.75} aria-hidden />
          {t('featured')}
        </h2>
        {featured.length === 0 ? (
          <p className="text-[12.5px] text-ink-muted">{t('noFeatured')}</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {featured.map((p) => (
              <li key={p.id}>
                <Link
                  href={`/products/${p.id}`}
                  className="group flex items-center gap-3 rounded-xl border border-[rgba(221,192,185,0.4)] bg-white p-2.5 transition-colors hover:border-primary/50 hover:bg-[#fbf2ee]/40"
                >
                  {p.thumb ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={p.thumb}
                      alt=""
                      className="size-14 shrink-0 rounded-md object-cover"
                    />
                  ) : (
                    <div className="size-14 shrink-0 rounded-md bg-[#fbf2ee]" />
                  )}
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="truncate text-[13px] font-bold leading-tight text-ink transition-colors group-hover:text-primary">
                      {p.title}
                    </span>
                    <span className="font-(family-name:--font-display) text-[13.5px] font-extrabold text-primary">
                      {p.price.toFixed(2)}
                    </span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
        {post.artist?.username ? (
          <Link
            href={`/artist/${post.artist.username}`}
            className="mt-4 block text-center text-[13px] font-bold text-primary transition-colors hover:text-[#7a3220]"
          >
            {t('viewCollection')}
          </Link>
        ) : null}
      </section>
    </aside>
  );
}

function Comment({
  c,
  t,
}: {
  c: PostCommentDTO;
  t: ReturnType<typeof useTranslations>;
}) {
  return (
    <div className="flex items-start gap-3">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={c.user?.avatar ?? DEFAULT_AVATAR}
        alt={c.user?.name ?? ''}
        className="mt-1 size-9 shrink-0 rounded-full object-cover"
      />
      <div className="flex flex-1 flex-col gap-2">
        <div className="rounded-xl bg-[#fbf2ee]/60 p-4">
          <div className="mb-1 flex items-center justify-between gap-3">
            <span className="text-[13.5px] font-bold text-ink">
              {c.user?.name ?? '—'}
            </span>
            <span className="text-[11.5px] text-ink-muted">
              {formatRelative(c.created_at)}
            </span>
          </div>
          <p className="text-[13.5px] leading-relaxed text-ink">{c.body}</p>
        </div>
        <div className="flex items-center gap-4 ps-1">
          <button
            type="button"
            className="text-[12px] font-bold text-primary transition-colors hover:text-[#7a3220]"
          >
            {t('reply')}
          </button>
        </div>
      </div>
    </div>
  );
}

function formatCount(n: number): string {
  if (n >= 1000) return `${(n / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  return String(n);
}

function formatRelative(iso: string): string {
  const then = new Date(iso).getTime();
  const diff = Math.max(0, Date.now() - then);
  const m = Math.floor(diff / 60_000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  return `${d}d ago`;
}
