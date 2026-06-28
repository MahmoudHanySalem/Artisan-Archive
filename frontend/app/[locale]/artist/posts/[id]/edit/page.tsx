'use client';

import * as React from 'react';
import { use } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { AlertTriangle, Check, Hash, Trash2, UploadCloud, X } from 'lucide-react';

import { cn } from '@/lib/utils';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { StoreItemPicker, type LinkedItem } from '@/components/shared/StoreItemPicker';
import {
  useDeletePost,
  usePost,
  useUpdatePost,
} from '@/hooks/usePosts';
import type { ApiError } from '@/types/api';

const MAX_CAPTION = 20000;
const MAX_TITLE = 120;

type PostCategory = 'finished_work' | 'work_in_progress' | 'educational';

const CATEGORIES: { id: PostCategory; key: string }[] = [
  { id: 'finished_work', key: 'categoryFinished' },
  { id: 'work_in_progress', key: 'categoryInProgress' },
  { id: 'educational', key: 'categoryTutorial' },
];

interface RouteParams {
  id: string;
}

interface ExistingMedia {
  path: string;
  url: string;
}

export default function EditPostPage({
  params,
}: {
  params: Promise<RouteParams>;
}) {
  const t = useTranslations('posts.edit');
  const tErrors = useTranslations('errors');
  const locale = useLocale();
  const router = useRouter();
  const fileRef = React.useRef<HTMLInputElement>(null);

  const { id } = use(params);
  const postId = Number(id);

  const { data: post, isLoading } = usePost(postId);
  const updatePost = useUpdatePost(postId);
  const deletePost = useDeletePost();

  const [existing, setExisting] = React.useState<ExistingMedia[]>([]);
  const [removedPaths, setRemovedPaths] = React.useState<string[]>([]);
  const [files, setFiles] = React.useState<File[]>([]);
  const [dragActive, setDragActive] = React.useState(false);
  const [title, setTitle] = React.useState('');
  const [caption, setCaption] = React.useState('');
  const [category, setCategory] = React.useState<PostCategory>('finished_work');
  const [tags, setTags] = React.useState<string[]>([]);
  const [tagInput, setTagInput] = React.useState('');
  const [linkedItem, setLinkedItem] = React.useState<LinkedItem | null>(null);
  const [confirmDelete, setConfirmDelete] = React.useState(false);
  const [deleted, setDeleted] = React.useState(false);

  // Hydrate from API once loaded
  React.useEffect(() => {
    if (!post) return;
    setExisting(
      (post.media_paths ?? []).map((p, i) => ({
        path: p,
        url: post.media[i] ?? '',
      })),
    );
    setTitle(post.title ?? '');
    setCaption(post.caption ?? '');
    if (post.category) setCategory(post.category as PostCategory);
    setTags((post.hashtags ?? []).map((h) => h.replace(/^#/, '')));
    if (post.product) {
      setLinkedItem({
        id: post.product.id,
        title: post.product.title,
        thumb: post.product.thumb,
        price: Number(post.product.price),
        type: 'product',
      });
    }
  }, [post]);

  const addTag = (raw: string) => {
    const clean = raw.replace(/^#/, '').trim().replace(/\s+/g, '-');
    if (!clean) return;
    setTags((prev) => (prev.includes(clean) ? prev : [...prev, clean]));
  };

  const removeTag = (tag: string) => {
    setTags((prev) => prev.filter((t) => t !== tag));
  };

  const onTagKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addTag(tagInput);
      setTagInput('');
    } else if (e.key === 'Backspace' && tagInput === '' && tags.length > 0) {
      e.preventDefault();
      removeTag(tags[tags.length - 1]);
    }
  };

  const handleFilesSelected = (picked: FileList | File[] | null) => {
    if (!picked) return;
    const valid = Array.from(picked).find((f) =>
      /image\/(jpeg|png|webp)|video\/mp4/.test(f.type),
    );
    if (!valid) return;
    // Only one media slot. Drop any in-progress new file and queue any
    // existing media for removal so the saved post ends up with just this one.
    setFiles([valid]);
    if (existing.length > 0) {
      setRemovedPaths((prev) => [...prev, ...existing.map((m) => m.path)]);
      setExisting([]);
    }
  };

  const removeFile = (index: number) =>
    setFiles((prev) => prev.filter((_, i) => i !== index));
  const removeExisting = (index: number) => {
    const target = existing[index];
    if (!target) return;
    setRemovedPaths((prev) => [...prev, target.path]);
    setExisting((prev) => prev.filter((_, i) => i !== index));
  };

  const onDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    handleFilesSelected(e.dataTransfer.files);
  };

  const totalThumbs = existing.length + files.length;

  const submit = (status: 'draft' | 'published') => {
    const pending = tagInput.replace(/^#/, '').trim().replace(/\s+/g, '-');
    const finalTags =
      pending && !tags.includes(pending) ? [...tags, pending] : tags;
    updatePost.mutate(
      {
        caption,
        title: title.trim(),
        category,
        status,
        hashtags: finalTags,
        media: files,
        remove_media: removedPaths,
        linked_product_id: linkedItem?.id ?? null,
      },
      {
        onSuccess: () => {
          toast.success(t('updated'));
          setRemovedPaths([]);
          setFiles([]);
          if (status === 'draft') {
            router.push(`/${locale}/artist/posts`);
          } else {
            router.push(`/${locale}/posts/${postId}`);
          }
        },
        onError: (e: unknown) => {
          const err = e as ApiError;
          toast.error(err.response?.data?.message ?? tErrors('serverError'));
        },
      },
    );
  };

  if (isLoading) {
    return (
      <div className="mx-auto w-full max-w-[920px] px-4 py-12 sm:px-6 lg:px-8">
        <div className="h-[600px] animate-pulse rounded-2xl bg-[#fbf2ee]" />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[920px] px-4 py-12 sm:px-6 lg:px-8">
      {/* Heading ------------------------------------------------------- */}
      <header className="mb-8 flex flex-col gap-2">
        <h1 className="font-(family-name:--font-display) text-[34px] font-extrabold leading-[1.1] tracking-[-0.01em] text-ink sm:text-[38px]">
          {t('title')}
        </h1>
        <p className="text-[14.5px] text-ink-muted">{t('subtitle')}</p>
      </header>

      {/* Card ---------------------------------------------------------- */}
      <section className="rounded-2xl border border-[rgba(221,192,185,0.4)] bg-white p-6 shadow-[0_1px_2px_rgba(30,27,25,0.04)] sm:p-8">
        {/* Media ------------------------------------------------------ */}
        <div className="mb-7">
          <p className="mb-3 text-[14px] font-semibold text-ink">
            {t('mediaLabel')}
          </p>

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={onDrop}
            onClick={() => fileRef.current?.click()}
            role="button"
            tabIndex={0}
            className={cn(
              'flex cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed bg-[#fbf2ee]/60 px-6 py-12 text-center transition-colors',
              dragActive
                ? 'border-primary bg-[#fbf2ee]'
                : 'border-[rgba(155,63,37,0.28)] hover:border-primary/60',
            )}
          >
            <UploadCloud
              className="size-9 text-primary"
              strokeWidth={1.5}
              aria-hidden
            />
            <p className="text-[14.5px] font-bold text-ink">
              {t('mediaPrompt')}
            </p>
            <p className="-mt-1 text-[12.5px] text-ink-muted">
              {t('mediaHint')}
            </p>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                fileRef.current?.click();
              }}
              className="mt-2 inline-flex items-center justify-center rounded-md border border-[rgba(221,192,185,0.55)] bg-white px-5 py-2 text-[13px] font-bold text-ink shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-colors hover:bg-[#fbf2ee]"
            >
              {t('browseFiles')}
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,video/mp4"
              className="sr-only"
              onChange={(e) => handleFilesSelected(e.target.files)}
            />
          </div>

          {totalThumbs > 0 ? (
            <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {existing.map((m, i) => (
                <li
                  key={`existing-${m.path}`}
                  className="group relative overflow-hidden rounded-md border border-[rgba(221,192,185,0.4)] bg-[#fbf2ee]"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={m.url}
                    alt=""
                    className="h-24 w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => removeExisting(i)}
                    className="absolute end-1.5 top-1.5 flex size-5 items-center justify-center rounded-sm bg-white/90 text-ink shadow-[0_1px_2px_rgba(0,0,0,0.08)] transition-colors hover:bg-white"
                    aria-label="Remove"
                  >
                    <X className="size-3" strokeWidth={2.5} />
                  </button>
                </li>
              ))}
              {files.map((file, i) => (
                <li
                  key={`new-${file.name}-${i}`}
                  className="group relative overflow-hidden rounded-md border border-[rgba(221,192,185,0.4)] bg-[#fbf2ee]"
                >
                  {file.type.startsWith('video/') ? (
                    <video
                      src={URL.createObjectURL(file)}
                      className="h-24 w-full object-cover"
                      muted
                    />
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={URL.createObjectURL(file)}
                      alt={file.name}
                      className="h-24 w-full object-cover"
                    />
                  )}
                  <button
                    type="button"
                    onClick={() => removeFile(i)}
                    className="absolute end-1.5 top-1.5 flex size-5 items-center justify-center rounded-sm bg-white/90 text-ink shadow-[0_1px_2px_rgba(0,0,0,0.08)] transition-colors hover:bg-white"
                    aria-label="Remove"
                  >
                    <X className="size-3" strokeWidth={2.5} />
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        {/* Title ----------------------------------------------------- */}
        <div className="mb-7">
          <p className="mb-3 text-[14px] font-semibold text-ink">
            {t('titleLabel')}
          </p>
          <div className="relative">
            <input
              type="text"
              maxLength={MAX_TITLE}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t('titlePlaceholder')}
              className="h-12 w-full rounded-md border border-transparent bg-[#fbf2ee]/70 px-4 pe-16 text-[14px] text-ink outline-none transition-colors placeholder:text-ink-muted/80 focus-visible:border-primary/40 focus-visible:ring-3 focus-visible:ring-ring/40"
            />
            <span
              className="pointer-events-none absolute top-1/2 -translate-y-1/2 end-4 text-[12px] text-ink-muted"
              aria-live="polite"
            >
              {title.length} / {MAX_TITLE}
            </span>
          </div>
        </div>

        {/* Storytelling ---------------------------------------------- */}
        <div className="mb-7">
          <p className="mb-3 text-[14px] font-semibold text-ink">
            {t('storytellingLabel')}
          </p>
          <div className="relative">
            <textarea
              rows={5}
              maxLength={MAX_CAPTION}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder={t('storytellingPlaceholder')}
              className="w-full resize-y rounded-md border border-transparent bg-[#fbf2ee]/70 px-4 py-3.5 text-[14px] leading-relaxed text-ink outline-none transition-colors placeholder:text-ink-muted/80 focus-visible:border-primary/40 focus-visible:ring-3 focus-visible:ring-ring/40"
            />
            <span
              className="pointer-events-none absolute bottom-3 end-4 text-[12px] text-ink-muted"
              aria-live="polite"
            >
              {caption.length}/{MAX_CAPTION}
            </span>
          </div>
        </div>

        {/* Category --------------------------------------------------- */}
        <div className="mb-7">
          <p className="mb-3 text-[14px] font-semibold text-ink">
            {t('categoryLabel')}
          </p>
          <div className="flex flex-wrap items-center gap-2.5">
            {CATEGORIES.map((c) => {
              const isActive = category === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCategory(c.id)}
                  className={cn(
                    'inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-md px-4 text-[13px] font-bold transition-colors',
                    isActive
                      ? 'bg-[linear-gradient(170deg,#9b3f25_0%,#bb563b_100%)] text-white shadow-[0_1px_2px_rgba(0,0,0,0.06)]'
                      : 'border border-[rgba(221,192,185,0.55)] bg-white text-ink hover:bg-[#fbf2ee]',
                  )}
                >
                  {isActive ? <Check className="size-3.5" strokeWidth={2.75} /> : null}
                  {t(c.key)}
                </button>
              );
            })}
          </div>
        </div>

        {/* Hashtags --------------------------------------------------- */}
        <div className="mb-7">
          <p className="mb-3 text-[14px] font-semibold text-ink">
            {t('hashtagsLabel')}
          </p>
          <div className="relative">
            <Hash
              className="pointer-events-none absolute start-4 top-1/2 size-4 -translate-y-1/2 text-ink-muted"
              strokeWidth={1.75}
              aria-hidden
            />
            <input
              type="text"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={onTagKeyDown}
              onBlur={() => {
                if (tagInput.trim()) {
                  addTag(tagInput);
                  setTagInput('');
                }
              }}
              placeholder={t('hashtagsPlaceholder')}
              className="h-12 w-full rounded-md border border-transparent bg-[#fbf2ee]/70 ps-11 pe-4 text-[14px] text-ink outline-none transition-colors placeholder:text-ink-muted/80 focus-visible:border-primary/40 focus-visible:ring-3 focus-visible:ring-ring/40"
            />
          </div>
          {tags.length > 0 ? (
            <ul className="mt-3 flex flex-wrap gap-2">
              {tags.map((tag) => (
                <li
                  key={tag}
                  className="inline-flex items-center gap-1.5 rounded-md bg-primary/10 ps-2.5 pe-1.5 py-1 text-[12.5px] font-semibold text-primary"
                >
                  #{tag}
                  <button
                    type="button"
                    onClick={() => removeTag(tag)}
                    aria-label={`Remove ${tag}`}
                    className="inline-flex size-4 items-center justify-center rounded-full text-primary/70 transition-colors hover:bg-primary/15 hover:text-primary"
                  >
                    <X className="size-3" strokeWidth={2.5} />
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
          <p className="mt-2 text-[12.5px] text-ink-muted">
            {t('hashtagsHint')}
          </p>
        </div>

        {/* Link to Store Item ---------------------------------------- */}
        <div>
          <p className="mb-3 text-[14px] font-semibold text-ink">
            {t('storeItemLabel')}
          </p>
          <StoreItemPicker value={linkedItem} onChange={setLinkedItem} />
          <p className="mt-2 text-[12.5px] text-ink-muted">
            {t('storeItemHint')}
          </p>
        </div>

        {/* Footer actions -------------------------------------------- */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[rgba(221,192,185,0.4)] pt-6">
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="text-[14px] font-bold text-destructive transition-colors hover:text-[#8b2814]"
          >
            {t('deletePost')}
          </button>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={updatePost.isPending}
              onClick={() => submit('draft')}
              className="inline-flex items-center justify-center rounded-md border border-[rgba(221,192,185,0.55)] bg-white px-5 py-2.5 text-[13.5px] font-bold text-ink shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-colors hover:bg-[#fbf2ee] disabled:opacity-60"
            >
              {t('saveAsDraft')}
            </button>
            <button
              type="button"
              disabled={updatePost.isPending}
              onClick={() => submit('published')}
              className="inline-flex items-center justify-center rounded-md bg-[linear-gradient(170deg,#9b3f25_0%,#bb563b_100%)] px-6 py-2.5 text-[13.5px] font-bold text-white shadow-[0_1px_2px_rgba(0,0,0,0.06)] transition-[filter] hover:brightness-105 active:brightness-95 disabled:opacity-60"
            >
              {updatePost.isPending ? t('saving') : t('saveChanges')}
            </button>
          </div>
        </div>
      </section>

      <DeleteConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        loading={deletePost.isPending}
        onConfirm={() => {
          deletePost.mutate(postId, {
            onSuccess: () => {
              setConfirmDelete(false);
              setDeleted(true);
            },
            onError: () => {
              toast.error(tErrors('serverError'));
              setConfirmDelete(false);
            },
          });
        }}
      />
      <PostDeletedDialog
        open={deleted}
        onOpenChange={(v) => {
          setDeleted(v);
          if (!v) router.push(`/${locale}/artist/posts`);
        }}
      />
    </div>
  );
}

/* ====================================================================
 * Delete confirmation dialog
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
              disabled={loading}
              onClick={onConfirm}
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

/* ====================================================================
 * Post Deleted success dialog
 * ================================================================= */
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
            <Trash2
              className="size-6 text-destructive"
              strokeWidth={2}
            />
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
