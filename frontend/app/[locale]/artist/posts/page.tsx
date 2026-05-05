'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import {
  AlertTriangle,
  Edit,
  Heart,
  MessageCircle,
  Play,
  Plus,
  Trash2,
} from 'lucide-react';

import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/utils';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import {
  useArtistPosts,
  useDeletePost,
  type PostDTO,
} from '@/hooks/usePosts';

type Tab = 'all' | 'published' | 'drafts';

const TABS: { id: Tab; key: string }[] = [
  { id: 'all', key: 'tabAll' },
  { id: 'published', key: 'tabPublished' },
  { id: 'drafts', key: 'tabDrafts' },
];

export default function MyPostsPage() {
  const t = useTranslations('myPosts');
  const [tab, setTab] = React.useState<Tab>('all');
  const [pendingDelete, setPendingDelete] = React.useState<number | null>(null);
  const [deletedOpen, setDeletedOpen] = React.useState(false);

  const statusFilter =
    tab === 'published' ? 'published' : tab === 'drafts' ? 'draft' : undefined;

  const { data: posts, isLoading } = useArtistPosts(statusFilter);
  const deletePost = useDeletePost();

  const filtered = posts ?? [];

  return (
    <div className="mx-auto w-full max-w-[1080px] px-4 py-10 sm:px-6 lg:px-10">
      {/* Header */}
      <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="font-(family-name:--font-display) text-[34px] font-extrabold leading-[1.1] tracking-[-0.01em] text-ink sm:text-[36px]">
            {t('title')}
          </h1>
          <p className="text-[14px] text-ink-muted">{t('subtitle')}</p>
        </div>
        <Link
          href="/artist/posts/new"
          className="inline-flex items-center gap-2 rounded-md bg-[linear-gradient(170deg,#9b3f25_0%,#bb563b_100%)] px-5 py-3 text-[12px] font-bold uppercase tracking-[0.14em] text-white shadow-[0_1px_2px_rgba(0,0,0,0.06)] transition-[filter] hover:brightness-95"
        >
          <Plus className="size-4" strokeWidth={2.25} />
          {t('createNew')}
        </Link>
      </div>

      {/* Tabs */}
      <div className="mb-8 flex flex-wrap items-center gap-2 rounded-md border border-[rgba(221,192,185,0.4)] bg-white p-1 shadow-[0_1px_2px_rgba(30,27,25,0.04)] sm:w-fit">
        {TABS.map((tabItem) => {
          const active = tab === tabItem.id;
          return (
            <button
              key={tabItem.id}
              type="button"
              onClick={() => setTab(tabItem.id)}
              className={cn(
                'inline-flex h-9 items-center justify-center rounded px-4 text-[13px] font-bold transition-colors',
                active
                  ? 'bg-[#fbf2ee] text-ink'
                  : 'text-ink-muted hover:text-ink',
              )}
            >
              {t(tabItem.key)}
            </button>
          );
        })}
      </div>

      {/* Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="h-72 animate-pulse rounded-xl bg-[#fbf2ee]"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-4 rounded-xl border border-dashed border-[rgba(221,192,185,0.6)] bg-white px-6 py-16 text-center">
          <p className="font-(family-name:--font-display) text-[18px] font-bold text-ink">
            {t('emptyTitle')}
          </p>
          <p className="text-[13px] text-ink-muted">{t('emptyBody')}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((p) => (
            <PostCard
              key={p.id}
              post={p}
              onDelete={() => setPendingDelete(p.id)}
            />
          ))}
        </div>
      )}

      <DeleteConfirmDialog
        open={pendingDelete !== null}
        onOpenChange={(v) => {
          if (!v) setPendingDelete(null);
        }}
        onConfirm={() => {
          if (pendingDelete == null) return;
          const id = pendingDelete;
          deletePost.mutate(id, {
            onSuccess: () => {
              setPendingDelete(null);
              setDeletedOpen(true);
            },
            onError: () => {
              toast.error(t('deleteFailed'));
              setPendingDelete(null);
            },
          });
        }}
        loading={deletePost.isPending}
      />
      <PostDeletedDialog open={deletedOpen} onOpenChange={setDeletedOpen} />
    </div>
  );
}

/* ====================================================================
 * Post card — management variant
 * ================================================================= */
function PostCard({
  post,
  onDelete,
}: {
  post: PostDTO;
  onDelete: () => void;
}) {
  const t = useTranslations('myPosts');
  const categoryLabel = (() => {
    switch (post.category) {
      case 'work_in_progress':
        return t('catWip');
      case 'finished_work':
        return t('catFinished');
      case 'educational':
        return t('catEducational');
      default:
        return '';
    }
  })();
  const cover =
    post.media_url ?? post.product?.thumb ?? '/images/artist-profile/profile.png';

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-xl border border-[rgba(221,192,185,0.4)] bg-white shadow-[0_1px_2px_rgba(30,27,25,0.04)] transition-shadow hover:shadow-[0_4px_16px_rgba(30,27,25,0.08)]">
      {/* Clickable overlay — sits behind interactive children */}
      <Link
        href={`/posts/${post.id}`}
        aria-label={post.title ?? post.caption.slice(0, 60)}
        className="absolute inset-0 z-0"
      />
      <div className="relative z-10">
        {post.mediaType === 'video' ? (
          <>
            {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
            <video
              src={cover}
              muted
              playsInline
              preload="metadata"
              className="aspect-[4/3] w-full object-cover"
            />
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="flex size-10 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-sm">
                <Play className="size-5 fill-white" strokeWidth={0} />
              </span>
            </div>
          </>
        ) : (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={cover}
            alt={post.title ?? post.caption.slice(0, 40)}
            className="aspect-[4/3] w-full object-cover"
          />
        )}
        <span
          className={cn(
            'absolute end-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] shadow-[0_1px_2px_rgba(0,0,0,0.06)]',
            post.status === 'published' ? 'text-ink' : 'text-ink-muted',
          )}
        >
          <span
            className={cn(
              'size-1.5 rounded-full',
              post.status === 'published' ? 'bg-[#2f7a51]' : 'bg-ink-muted',
            )}
          />
          {post.status === 'published' ? t('statusPublished') : t('statusDraft')}
        </span>
      </div>

      <div className="relative z-10 flex flex-1 flex-col gap-3 p-4">
        {categoryLabel ? (
          <p className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-primary">
            {categoryLabel}
          </p>
        ) : null}
        <h3 className="line-clamp-2 font-(family-name:--font-display) text-[15.5px] font-bold leading-snug text-ink">
          {post.title ?? post.caption}
        </h3>

        <div className="mt-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 text-[12.5px] text-ink-muted">
            <span className="inline-flex items-center gap-1">
              <Heart className="size-4" strokeWidth={1.75} />
              {post.status === 'draft' ? '—' : post.likes}
            </span>
            <span className="inline-flex items-center gap-1">
              <MessageCircle className="size-4" strokeWidth={1.75} />
              {post.status === 'draft' ? '—' : post.comments}
            </span>
          </div>

          <div className="relative z-10 flex items-center gap-1.5">
            <Link
              href={`/artist/posts/${post.id}/edit`}
              onClick={(e) => e.stopPropagation()}
              className="flex size-8 items-center justify-center rounded-md bg-[#fbf2ee] text-ink-muted transition-colors hover:bg-[#f3e5dd] hover:text-ink"
              aria-label="edit"
            >
              <Edit className="size-4" strokeWidth={1.75} />
            </Link>
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); onDelete(); }}
              className="flex size-8 items-center justify-center rounded-md bg-[#fbe1d8] text-destructive transition-colors hover:bg-[#f7cbbb]"
              aria-label="delete"
            >
              <Trash2 className="size-4" strokeWidth={1.75} />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

/* ====================================================================
 * Delete dialogs (re-used pattern from edit page)
 * ================================================================= */
function DeleteConfirmDialog({
  open,
  onOpenChange,
  onConfirm,
  loading = false,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onConfirm: () => void;
  loading?: boolean;
}) {
  const t = useTranslations('posts.deleteConfirm');
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="overflow-hidden p-0 sm:max-w-md"
      >
        <div className="flex flex-col items-center gap-4 px-8 pt-10 pb-7 text-center">
          <span className="flex size-14 items-center justify-center rounded-xl bg-[#fbe1d8]">
            <AlertTriangle
              className="size-6 fill-destructive text-white"
              strokeWidth={2}
            />
          </span>
          <h2 className="font-(family-name:--font-display) text-[22px] font-extrabold text-ink">
            {t('title')}
          </h2>
          <p className="max-w-[300px] text-[13.5px] leading-relaxed text-ink-muted">
            {t('body')}
          </p>
          <div className="mt-2 flex w-full flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="inline-flex h-11 flex-1 items-center justify-center rounded-md bg-[#fbf2ee] px-5 text-[13px] font-bold text-ink transition-colors hover:bg-[#f3e5dd]"
            >
              {t('cancel')}
            </button>
            <button
              type="button"
              onClick={onConfirm}
              disabled={loading}
              className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-md bg-destructive px-5 text-[13px] font-bold text-white shadow-[0_1px_2px_rgba(0,0,0,0.06)] transition-[filter] hover:brightness-105 disabled:opacity-60"
            >
              <Trash2 className="size-4" strokeWidth={2} />
              {t('confirm')}
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function PostDeletedDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const t = useTranslations('posts.deleted');

  React.useEffect(() => {
    if (!open) return;
    const id = setTimeout(() => onOpenChange(false), 2400);
    return () => clearTimeout(id);
  }, [open, onOpenChange]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="overflow-hidden p-0 sm:max-w-md"
      >
        <div className="flex flex-col items-center gap-4 px-8 pt-10 pb-10 text-center">
          <span className="flex size-14 items-center justify-center rounded-xl bg-[#fbe1d8]">
            <Trash2 className="size-6 text-destructive" strokeWidth={2} />
          </span>
          <h2 className="font-(family-name:--font-display) text-[22px] font-extrabold text-ink">
            {t('title')}
          </h2>
          <p className="max-w-[300px] text-[13.5px] leading-relaxed text-ink-muted">
            {t('body')}
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}

