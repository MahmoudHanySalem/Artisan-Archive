'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import {
  Bookmark,
  Copy,
  Flag,
  Heart,
  MessageCircle,
  MoreHorizontal,
  Play,
  Share2,
  UserPlus,
} from 'lucide-react';

import { toast } from 'sonner';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { Link, useRouter } from '@/i18n/navigation';
import { cn } from '@/lib/utils';
import api from '@/lib/axios';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useToggleLike, useToggleFollow, type PostDTO } from '@/hooks/usePosts';

export type FeedPost = PostDTO;
export type FeedPostBadge = NonNullable<PostDTO['badge']>;

const FEED_CAPTION_LIMIT = 1000;

export function FeedPostCard({
  post,
  onReport,
  compact = false,
}: {
  post: PostDTO;
  onReport?: () => void;
  /** Smaller card variant for grids (favorites / artist profile) */
  compact?: boolean;
}) {
  const t = useTranslations('feed');
  const router = useRouter();
  const qc = useQueryClient();
  const [liked, setLiked] = React.useState(post.liked);
  const [likes, setLikes] = React.useState(post.likes);
  const [bookmarked, setBookmarked] = React.useState(post.saved);
  const [following, setFollowing] = React.useState(post.artist?.following ?? false);
  const toggleLike = useToggleLike(post.id);
  const toggleFollow = useToggleFollow(post.artist?.username ?? '');

  React.useEffect(() => {
    setLiked(post.liked);
    setLikes(post.likes);
    setBookmarked(post.saved);
    setFollowing(post.artist?.following ?? false);
  }, [post.liked, post.likes, post.saved, post.artist?.following]);

  const handleLike = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    const next = !liked;
    setLiked(next);
    setLikes((n) => Math.max(0, n + (next ? 1 : -1)));
    toggleLike.mutate(next, {
      onError: () => {
        // rollback
        setLiked(!next);
        setLikes((n) => Math.max(0, n + (next ? -1 : 1)));
      },
    });
  };

  const handleComment = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    router.push(`/posts/${post.id}#comments`);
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

  const handleBookmark = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    const next = !bookmarked;
    setBookmarked(next);
    toggleSave.mutate(next);
  };

  const postUrl = () =>
    `${window.location.origin}/${window.location.pathname.split('/')[1]}/posts/${post.id}`;

  const handleShare = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    const url = postUrl();
    navigator.clipboard.writeText(url).then(() => toast.success(t('linkCopied')));
  };

  const handleMenuShare = () => {
    const url = postUrl();
    if (typeof navigator.share === 'function') {
      navigator.share({ url }).catch(() => {
        navigator.clipboard.writeText(url).then(() => toast.success(t('linkCopied')));
      });
    } else {
      navigator.clipboard.writeText(url).then(() => toast.success(t('linkCopied')));
    }
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(postUrl()).then(() => toast.success(t('linkCopied')));
  };

  const handleFollow = () => {
    if (!post.artist) return;
    const next = !following;
    setFollowing(next);
    toggleFollow.mutate(next, {
      onSuccess: () => {
        toast.success(
          next
            ? t('followedArtist', { name: post.artist!.name })
            : t('unfollowedArtist', { name: post.artist!.name }),
        );
      },
      onError: () => setFollowing(!next),
    });
  };

  const artistName = post.artist?.name ?? '—';
  const artistRole = post.artist?.role ?? '';
  const artistAvatar = post.artist?.avatar ?? '/images/artist-profile/profile.png';

  return (
    <article className="group relative overflow-hidden rounded-2xl border border-[rgba(221,192,185,0.4)] bg-white shadow-[0_1px_2px_rgba(30,27,25,0.04)] transition-shadow hover:shadow-[0_4px_18px_rgba(30,27,25,0.08)]">
      {/* Click-through overlay — sits behind interactive children -- */}
      <Link
        href={`/posts/${post.id}`}
        aria-label={post.caption.slice(0, 60)}
        className="absolute inset-0 z-0"
      />

      {/* Header ------------------------------------------------- */}
      <div
        className={cn(
          'relative z-10 flex items-start justify-between',
          compact ? 'px-4 pt-4' : 'px-6 pt-5',
        )}
      >
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={artistAvatar}
            alt={artistName}
            className={cn(
              'rounded-full object-cover',
              compact ? 'size-9' : 'size-11',
            )}
          />
          <div className="flex flex-col">
            <span
              className={cn(
                'font-(family-name:--font-display) font-bold text-ink',
                compact ? 'text-[13.5px]' : 'text-[15px]',
              )}
            >
              {artistName}
            </span>
            <span
              className={cn(
                'font-semibold text-primary',
                compact ? 'text-[11.5px]' : 'text-[12.5px]',
              )}
            >
              {artistRole}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {post.badge ? <Badge kind={post.badge} /> : null}
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <button
                  type="button"
                  aria-label="post options"
                  className="inline-flex size-8 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-[#fbf2ee] hover:text-ink"
                />
              }
            >
              <MoreHorizontal className="size-5" strokeWidth={1.75} />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" sideOffset={6} className="w-48">
              {post.artist ? (
                <DropdownMenuItem onClick={handleFollow} disabled={toggleFollow.isPending}>
                  <UserPlus className="size-4" strokeWidth={1.75} />
                  {following ? t('menuUnfollow') : t('menuFollow')}
                </DropdownMenuItem>
              ) : null}
              <DropdownMenuItem onClick={handleMenuShare}>
                <Share2 className="size-4" strokeWidth={1.75} />
                {t('menuShare')}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleCopyLink}>
                <Copy className="size-4" strokeWidth={1.75} />
                {t('menuCopyLink')}
              </DropdownMenuItem>
              {onReport ? (
                <DropdownMenuItem variant="destructive" onClick={onReport}>
                  <Flag className="size-4" strokeWidth={1.75} />
                  {t('menuReport')}
                </DropdownMenuItem>
              ) : null}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Caption ----------------------------------------------- */}
      <p
        className={cn(
          'pointer-events-none relative whitespace-pre-wrap leading-relaxed text-ink',
          compact ? 'px-4 pt-2 pb-3 text-[13px]' : 'px-6 pt-3 pb-4 text-[14px]',
        )}
      >
        {post.caption.length > FEED_CAPTION_LIMIT
          ? `${post.caption.slice(0, FEED_CAPTION_LIMIT)}...`
          : post.caption}
      </p>

      {/* Media -------------------------------------------------- */}
      {post.media_url ? (
        <div
          className={cn(
            'pointer-events-none relative overflow-hidden rounded-lg bg-[#fbf2ee]',
            compact ? 'mx-3' : 'mx-5',
          )}
        >
          {post.mediaType === 'video' && /\.(mp4|webm|mov|m4v|ogg)(\?|$)/i.test(post.media_url) ? (
            // eslint-disable-next-line jsx-a11y/media-has-caption
            <video
              src={post.media_url}
              controls
              muted
              playsInline
              preload="metadata"
              className="pointer-events-auto aspect-4/3 w-full object-cover"
              onClick={(e) => e.stopPropagation()}
            />
          ) : (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={post.media_url}
              alt=""
              className="aspect-4/3 w-full object-cover"
            />
          )}

          {post.product ? <ProductOverlay product={post.product} /> : null}
        </div>
      ) : null}

      {/* Actions ----------------------------------------------- */}
      <div
        className={cn(
          'relative z-10 flex items-center justify-between',
          compact ? 'px-4 py-3' : 'px-6 py-4',
        )}
      >
        <div className="flex items-center gap-5">
          <button
            type="button"
            onClick={handleLike}
            className="inline-flex cursor-pointer items-center gap-1.5 text-ink-muted transition-colors hover:text-primary disabled:opacity-50"
            aria-pressed={liked}
            disabled={toggleLike.isPending}
          >
            <Heart
              className={cn(
                'size-5 transition-colors',
                liked ? 'fill-primary text-primary' : '',
              )}
              strokeWidth={1.75}
            />
            <span className="text-[13px] font-semibold text-ink">
              {formatCount(likes)}
            </span>
          </button>
          <button
            type="button"
            onClick={handleComment}
            className="inline-flex cursor-pointer items-center gap-1.5 text-ink-muted transition-colors hover:text-ink"
          >
            <MessageCircle className="size-5" strokeWidth={1.75} />
            <span className="text-[13px] font-semibold text-ink">
              {post.comments}
            </span>
          </button>
          <button
            type="button"
            onClick={handleBookmark}
            className="cursor-pointer text-ink-muted transition-colors hover:text-ink"
            aria-pressed={bookmarked}
            aria-label="save post"
          >
            <Bookmark
              className={cn('size-5', bookmarked ? 'fill-ink text-ink' : '')}
              strokeWidth={1.75}
            />
          </button>
        </div>

        <button
          type="button"
          onClick={handleShare}
          className="cursor-pointer text-ink-muted transition-colors hover:text-ink"
          aria-label="share post"
        >
          <Share2 className="size-5" strokeWidth={1.75} />
        </button>
      </div>
    </article>
  );
}

/* ------------------------------------------------------------------ */
function ProductOverlay({
  product,
}: {
  product: NonNullable<PostDTO['product']>;
}) {
  return (
    <Link
      href={`/products/${product.id}`}
      onClick={(e) => e.stopPropagation()}
      className="pointer-events-auto absolute bottom-3 inset-s-3 z-10 flex items-center gap-3 rounded-lg bg-white/95 p-2 pe-4 shadow-[0_4px_14px_rgba(30,27,25,0.12)] backdrop-blur-sm transition-opacity hover:opacity-90"
    >
      {product.thumb ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={product.thumb}
          alt=""
          className="size-10 rounded-md object-cover"
        />
      ) : (
        <div className="size-10 rounded-md bg-[#fbf2ee]" />
      )}
      <div className="flex flex-col">
        <span className="text-[12.5px] font-bold text-ink">
          {product.title}
        </span>
        <span className="text-[11px] font-semibold text-primary">
          {product.status}
        </span>
      </div>
    </Link>
  );
}

function Badge({ kind }: { kind: FeedPostBadge }) {
  const t = useTranslations('feed');
  const label =
    kind === 'in_progress'
      ? t('badgeInProgress')
      : kind === 'finished'
        ? t('badgeFinished')
        : t('badgeLearn');
  return (
    <span className="rounded-full bg-[#fff5e8] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-[#b5731a]">
      {label}
    </span>
  );
}

function formatCount(n: number) {
  if (n >= 1000) {
    return `${(n / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  }
  return String(n);
}
