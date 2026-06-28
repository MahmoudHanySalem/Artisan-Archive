'use client';

import * as React from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { ArrowRight, Check, Hash, UploadCloud, X } from 'lucide-react';

import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/utils';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { StoreItemPicker, type LinkedItem } from '@/components/shared/StoreItemPicker';
import { useCreatePost } from '@/hooks/usePosts';
import type { ApiError } from '@/types/api';

const MAX_CAPTION = 20000;
const MAX_TITLE = 120;

type PostCategory = 'finished_work' | 'work_in_progress' | 'educational';

const CATEGORIES: { id: PostCategory; key: string }[] = [
  { id: 'finished_work', key: 'categoryFinished' },
  { id: 'work_in_progress', key: 'categoryInProgress' },
  { id: 'educational', key: 'categoryTutorial' },
];

export default function NewPostPage() {
  const t = useTranslations('posts.new');
  const tErrors = useTranslations('errors');
  const locale = useLocale();
  const router = useRouter();
  const fileRef = React.useRef<HTMLInputElement>(null);

  const [files, setFiles] = React.useState<File[]>([]);
  const [dragActive, setDragActive] = React.useState(false);
  const [title, setTitle] = React.useState('');
  const [caption, setCaption] = React.useState('');
  const [category, setCategory] = React.useState<PostCategory>('finished_work');
  const [tags, setTags] = React.useState<string[]>([]);
  const [tagInput, setTagInput] = React.useState('');
  const [linkedItem, setLinkedItem] = React.useState<LinkedItem | null>(null);
  const [published, setPublished] = React.useState(false);
  const [createdId, setCreatedId] = React.useState<number | null>(null);

  const createPost = useCreatePost();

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

  const submit = (status: 'draft' | 'published') => {
    if (!caption.trim()) {
      toast.error(t('captionRequired'));
      return;
    }
    // Commit any pending hashtag still typed in the input.
    const pending = tagInput.replace(/^#/, '').trim().replace(/\s+/g, '-');
    const finalTags =
      pending && !tags.includes(pending) ? [...tags, pending] : tags;
    createPost.mutate(
      {
        caption: caption.trim(),
        title: title.trim() || undefined,
        category,
        status,
        hashtags: finalTags,
        media: files,
        linked_product_id: linkedItem?.id ?? null,
      },
      {
        onSuccess: (post) => {
          setCreatedId(post.id);
          if (status === 'published') {
            setPublished(true);
          } else {
            toast.success(t('draftSaved'));
            router.push(`/${locale}/artist/posts`);
          }
        },
        onError: (e: unknown) => {
          const err = e as ApiError;
          toast.error(
            err.response?.data?.message ?? tErrors('serverError'),
          );
        },
      },
    );
  };

  const handleFilesSelected = (picked: FileList | File[] | null) => {
    if (!picked) return;
    const valid = Array.from(picked).find((f) =>
      /image\/(jpeg|png|webp)|video\/mp4/.test(f.type),
    );
    if (valid) setFiles([valid]);
  };

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const onDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    handleFilesSelected(e.dataTransfer.files);
  };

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

          {files.length > 0 ? (
            <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {files.map((file, i) => (
                <li
                  key={`${file.name}-${i}`}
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
                    className="absolute end-1.5 top-1.5 flex size-6 items-center justify-center rounded-full bg-ink/70 text-white transition-colors hover:bg-ink"
                    aria-label="Remove"
                  >
                    <X className="size-3.5" />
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
              className="w-full resize-y rounded-md border border-transparent bg-[#fbf2ee]/70 px-4 py-3.5 pe-4 text-[14px] leading-relaxed text-ink outline-none transition-colors placeholder:text-ink-muted/80 focus-visible:border-primary/40 focus-visible:ring-3 focus-visible:ring-ring/40"
            />
            <span
              className="pointer-events-none absolute bottom-3 end-4 text-[12px] text-ink-muted"
              aria-live="polite"
            >
              {caption.length} / {MAX_CAPTION}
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
        <div className="mt-8 flex flex-wrap items-center justify-end gap-5">
          <button
            type="button"
            disabled={createPost.isPending}
            onClick={() => submit('draft')}
            className="text-[14px] font-bold text-ink transition-colors hover:text-primary disabled:opacity-50"
          >
            {t('saveDraft')}
          </button>
          <button
            type="button"
            disabled={createPost.isPending}
            onClick={() => submit('published')}
            className="inline-flex items-center justify-center rounded-md bg-[linear-gradient(170deg,#9b3f25_0%,#bb563b_100%)] px-6 py-3 text-[13.5px] font-bold text-white shadow-[0_1px_2px_rgba(0,0,0,0.06)] transition-[filter] hover:brightness-105 active:brightness-95 disabled:opacity-60"
          >
            {createPost.isPending ? t('publishing') : t('publishPost')}
          </button>
        </div>
      </section>

      <PostPublishedDialog
        open={published}
        onOpenChange={setPublished}
        postId={createdId}
        onReturn={() => router.push(`/${locale}/artist/dashboard`)}
      />
    </div>
  );
}

/* ====================================================================
 * Post Published success dialog
 * ================================================================= */
function PostPublishedDialog({
  open,
  onOpenChange,
  onReturn,
  postId,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onReturn: () => void;
  postId: number | null;
}) {
  const t = useTranslations('posts.published');
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="overflow-hidden p-0 sm:max-w-md"
      >
        {/* terracotta top stripe */}
        <span
          aria-hidden
          className="absolute inset-x-0 top-0 h-1.5 bg-[linear-gradient(90deg,#9b3f25_0%,#bb563b_100%)]"
        />
        <div className="flex flex-col items-center gap-4 px-8 pt-10 pb-8 text-center">
          <span className="flex size-14 items-center justify-center rounded-xl bg-[#f9d9cc]">
            <span className="flex size-9 items-center justify-center rounded-full bg-primary text-white">
              <Check className="size-5" strokeWidth={2.75} />
            </span>
          </span>
          <h2 className="font-(family-name:--font-display) text-[22px] font-extrabold text-ink">
            {t('title')}
          </h2>
          <p className="max-w-[280px] text-[13.5px] leading-relaxed text-ink-muted">
            {t('body')}
          </p>
          <Link
            href={postId ? `/posts/${postId}` : '/feed'}
            className="mt-2 inline-flex h-12 w-full items-center justify-center gap-2 rounded-md bg-[linear-gradient(170deg,#9b3f25_0%,#bb563b_100%)] text-[14px] font-bold text-white shadow-[0_1px_2px_rgba(0,0,0,0.06)] transition-[filter] hover:brightness-105"
          >
            {t('viewPost')}
            <ArrowRight className="size-4 rtl:rotate-180" strokeWidth={2.25} />
          </Link>
          <button
            type="button"
            onClick={onReturn}
            className="text-[13px] font-bold text-[#30666f] transition-colors hover:text-[#1f4a52]"
          >
            {t('returnDashboard')}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
