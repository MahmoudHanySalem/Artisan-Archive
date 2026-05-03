'use client';

import * as React from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { useRouter } from 'next/navigation';
import { AlertTriangle, Hash, Tag, Trash2, UploadCloud, X } from 'lucide-react';

import { cn } from '@/lib/utils';
import { Dialog, DialogContent } from '@/components/ui/dialog';

const MAX_CAPTION = 1000;

/**
 * Demo seed data — matches the design screenshot. Will be replaced
 * by `useQuery(['post', id])` once Release-2 backend is wired up.
 */
const DEMO_THUMBS = [
  '/images/artist-profile/product-1.png',
  '/images/artist-profile/product-2.png',
  '/images/artist-profile/product-3.png',
  '/images/artist-profile/product-4.png',
];
const DEMO_CAPTION =
  'The ancient techniques of Delta clay firing are a core part of my heritage. This batch is firing at a steady 900 degrees, bringing out the deep terracotta hues that define our signature aesthetic. Each piece tells a story of the Nile.';
const DEMO_HASHTAGS = '#NileClay #HandmadeHeritage #PotteryJourney';
const DEMO_STORE_ITEM = 'Traditional Terracotta Pot v2';

export default function EditPostPage() {
  const t = useTranslations('posts.edit');
  const locale = useLocale();
  const router = useRouter();
  const fileRef = React.useRef<HTMLInputElement>(null);

  const [existingThumbs, setExistingThumbs] =
    React.useState<string[]>(DEMO_THUMBS);
  const [files, setFiles] = React.useState<File[]>([]);
  const [dragActive, setDragActive] = React.useState(false);
  const [caption, setCaption] = React.useState(DEMO_CAPTION);
  const [hashtags, setHashtags] = React.useState(DEMO_HASHTAGS);
  const [storeItem, setStoreItem] = React.useState(DEMO_STORE_ITEM);
  const [confirmDelete, setConfirmDelete] = React.useState(false);
  const [deleted, setDeleted] = React.useState(false);

  const handleFilesSelected = (picked: FileList | File[] | null) => {
    if (!picked) return;
    const next = Array.from(picked).filter((f) =>
      /image\/(jpeg|png|webp)|video\/mp4/.test(f.type),
    );
    if (next.length > 0) setFiles((prev) => [...prev, ...next]);
  };

  const removeFile = (index: number) =>
    setFiles((prev) => prev.filter((_, i) => i !== index));
  const removeExisting = (index: number) =>
    setExistingThumbs((prev) => prev.filter((_, i) => i !== index));

  const onDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    handleFilesSelected(e.dataTransfer.files);
  };

  const totalThumbs = existingThumbs.length + files.length;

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
              multiple
              accept="image/jpeg,image/png,image/webp,video/mp4"
              className="sr-only"
              onChange={(e) => handleFilesSelected(e.target.files)}
            />
          </div>

          {totalThumbs > 0 ? (
            <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {existingThumbs.map((src, i) => (
                <li
                  key={`existing-${i}`}
                  className="group relative overflow-hidden rounded-md border border-[rgba(221,192,185,0.4)] bg-[#fbf2ee]"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={src}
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
              value={hashtags}
              onChange={(e) => setHashtags(e.target.value)}
              placeholder={t('hashtagsPlaceholder')}
              className="h-12 w-full rounded-md border border-transparent bg-[#fbf2ee]/70 ps-11 pe-4 text-[14px] text-ink outline-none transition-colors placeholder:text-ink-muted/80 focus-visible:border-primary/40 focus-visible:ring-3 focus-visible:ring-ring/40"
            />
          </div>
          <p className="mt-2 text-[12.5px] text-ink-muted">
            {t('hashtagsHint')}
          </p>
        </div>

        {/* Link to Store Item ---------------------------------------- */}
        <div>
          <p className="mb-3 text-[14px] font-semibold text-ink">
            {t('storeItemLabel')}
          </p>
          <div className="relative">
            <Tag
              className="pointer-events-none absolute start-4 top-1/2 size-4 -translate-y-1/2 text-ink-muted"
              strokeWidth={1.75}
              aria-hidden
            />
            <input
              type="text"
              value={storeItem}
              onChange={(e) => setStoreItem(e.target.value)}
              placeholder={t('storeItemPlaceholder')}
              className="h-12 w-full rounded-md border border-transparent bg-[#fbf2ee]/70 ps-11 pe-4 text-[14px] text-ink outline-none transition-colors placeholder:text-ink-muted/80 focus-visible:border-primary/40 focus-visible:ring-3 focus-visible:ring-ring/40"
            />
          </div>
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
              onClick={() => router.push(`/${locale}/artist/dashboard`)}
              className="inline-flex items-center justify-center rounded-md border border-[rgba(221,192,185,0.55)] bg-white px-5 py-2.5 text-[13.5px] font-bold text-ink shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-colors hover:bg-[#fbf2ee]"
            >
              {t('saveAsDraft')}
            </button>
            <button
              type="button"
              className="inline-flex items-center justify-center rounded-md bg-[linear-gradient(170deg,#9b3f25_0%,#bb563b_100%)] px-6 py-2.5 text-[13.5px] font-bold text-white shadow-[0_1px_2px_rgba(0,0,0,0.06)] transition-[filter] hover:brightness-105 active:brightness-95"
            >
              {t('saveChanges')}
            </button>
          </div>
        </div>
      </section>

      <DeleteConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        onConfirm={() => {
          setConfirmDelete(false);
          setDeleted(true);
        }}
      />
      <PostDeletedDialog
        open={deleted}
        onOpenChange={(v) => {
          setDeleted(v);
          if (!v) router.push(`/${locale}/artist/dashboard`);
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
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onConfirm: () => void;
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
              className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-md bg-destructive px-5 text-[13px] font-bold text-white shadow-[0_1px_2px_rgba(0,0,0,0.06)] transition-[filter] hover:brightness-105"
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
