'use client';

import * as React from 'react';
import { useForm } from 'react-hook-form';
import { useTranslations, useLocale } from 'next-intl';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { useMutation, useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  CheckCircle2,
  ImagePlus,
  Landmark,
  ScrollText,
  UploadCloud,
  X,
} from 'lucide-react';

import { Link } from '@/i18n/navigation';
import api from '@/lib/axios';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { ApiResponse, ApiError } from '@/types/api';
import type { Category, Product } from '@/types/models';

interface FormData {
  title: string;
  description?: string;
  price: string;
  stock: string;
  category_id: string;
  status: 'draft' | 'active';
}

const MAX_PRODUCT_IMAGES = 4;

export default function NewProductPage() {
  const t = useTranslations();
  const locale = useLocale();
  const router = useRouter();
  const fileRef = React.useRef<HTMLInputElement>(null);
  const [files, setFiles] = React.useState<File[]>([]);
  const [dragActive, setDragActive] = React.useState(false);

  const { data: categories } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<Category[]>>('/categories');
      const flat: Category[] = [];
      for (const cat of data.data) {
        flat.push(cat);
        if (cat.children) flat.push(...cat.children);
      }
      return flat;
    },
    staleTime: 10 * 60 * 1000,
  });

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>({
    defaultValues: { status: 'active', category_id: '' },
  });

  const productMutation = useMutation({
    mutationFn: async (values: FormData) => {
      const payload = {
        ...values,
        price: Number(values.price),
        stock: Number(values.stock),
        category_id: Number(values.category_id),
      };
      const { data } = await api.post<ApiResponse<Product>>('/products', payload);
      const productId = data.data.id;

      if (files.length > 0) {
        const formData = new FormData();
        files.forEach((f) => formData.append('images[]', f));
        await api.post(`/products/${productId}/images`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      }

      return productId;
    },
    onSuccess: () => {
      toast.success(t('artist.productAdded'));
      router.push(`/${locale}/artist/products`);
    },
    onError: (e: ApiError) =>
      toast.error(e.response?.data?.message ?? t('errors.serverError')),
  });

  const handleFilesSelected = (picked: FileList | File[] | null) => {
    if (!picked) return;
    const next = Array.from(picked).filter((f) => /image\/(jpeg|png|webp)/.test(f.type));
    if (next.length === 0) return;
    setFiles((prev) => {
      const remaining = Math.max(0, MAX_PRODUCT_IMAGES - prev.length);
      const accepted = next.slice(0, remaining);
      const dropped = next.length - accepted.length;
      if (dropped > 0) {
        toast.error(t('artist.tooManyImages', { max: MAX_PRODUCT_IMAGES }));
      }
      return accepted.length > 0 ? [...prev, ...accepted] : prev;
    });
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
    <div className="mx-auto w-full max-w-[1280px] px-4 py-10 sm:px-6 lg:px-10">
      {/* Back link */}
      <Link
        href="/artist/products"
        className="mb-6 inline-flex items-center gap-1.5 text-[13px] font-semibold text-primary transition-colors hover:text-[#7a3220]"
      >
        <ArrowLeft className="size-4 rtl:rotate-180" strokeWidth={2} />
        {t('artist.backToProducts')}
      </Link>

      {/* Title */}
      <div className="mb-8 flex flex-col gap-2">
        <h1 className="font-(family-name:--font-display) text-[40px] font-extrabold leading-[1.1] tracking-[-0.02em] text-ink sm:text-[44px]">
          {t('artist.addProduct')}
        </h1>
        <p className="max-w-[640px] text-[14.5px] text-ink-muted">
          {t('artist.addProductSubtitle')}
        </p>
      </div>

      <form
        onSubmit={handleSubmit((v) => {
          if (files.length === 0) {
            toast.error(t('artist.imageRequired'));
            return;
          }
          productMutation.mutate(v);
        })}
        className="flex flex-col gap-6"
      >
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* LEFT column ------------------------------------------------ */}
          <div className="flex flex-col gap-6 lg:col-span-2">
            {/* Provenance & Details */}
            <SectionCard icon={ScrollText} title={t('artist.provenanceDetails')}>
              <div className="flex flex-col gap-5">
                <Field
                  label={t('artist.productTitle')}
                  required
                  error={errors.title ? t('common.required') : undefined}
                >
                  <Input
                    placeholder={t('artist.productTitlePlaceholder')}
                    {...register('title', { required: true, minLength: 3 })}
                  />
                </Field>

                <Field
                  label={t('commissions.description')}
                  required
                  hint={t('artist.productDescriptionHint')}
                >
                  <textarea
                    rows={6}
                    placeholder={t('artist.productDescriptionPlaceholder')}
                    className="w-full resize-y rounded-sm border border-transparent bg-input-fill px-4 py-3.5 text-sm leading-relaxed text-ink outline-none transition-colors placeholder:text-[#6b7280] focus-visible:border-primary/40 focus-visible:ring-3 focus-visible:ring-ring/40"
                    {...register('description')}
                  />
                </Field>

                <div className="grid gap-5 sm:grid-cols-2">
                  <Field
                    label={t('products.category')}
                    required
                    error={errors.category_id ? t('common.required') : undefined}
                  >
                    <SelectNative
                      defaultValue=""
                      {...register('category_id', { required: true })}
                    >
                      <option value="" disabled>
                        {t('products.selectCategory')}
                      </option>
                      {(categories ?? []).map((c) => {
                        const label =
                          typeof c.name === 'string'
                            ? c.name
                            : (c.name[locale as keyof typeof c.name] ?? c.name.en);
                        return (
                          <option key={c.id} value={String(c.id)}>
                            {label}
                          </option>
                        );
                      })}
                    </SelectNative>
                  </Field>
                  <Field label={t('commissions.status')} required>
                    <SelectNative {...register('status')}>
                      <option value="active">
                        {t('artist.activeVisibleInArchive')}
                      </option>
                      <option value="draft">{t('artist.draft')}</option>
                    </SelectNative>
                  </Field>
                </div>
              </div>
            </SectionCard>

            {/* Product Images */}
            <SectionCard
              icon={ImagePlus}
              title={`${t('artist.productImages')} (${files.length}/${MAX_PRODUCT_IMAGES})`}
            >
              {files.length < MAX_PRODUCT_IMAGES ? (
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragActive(true);
                  }}
                  onDragLeave={() => setDragActive(false)}
                  onDrop={onDrop}
                  onClick={() => fileRef.current?.click()}
                  className={cn(
                    'flex cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed bg-[#fbf2ee]/60 px-6 py-12 text-center transition-colors',
                    dragActive
                      ? 'border-primary bg-[#fbf2ee]'
                      : 'border-[rgba(155,63,37,0.28)] hover:border-primary/60',
                  )}
                >
                  <span className="flex size-14 items-center justify-center rounded-full bg-[#f3dcd2]">
                    <UploadCloud
                      className="size-6 text-primary"
                      strokeWidth={1.75}
                    />
                  </span>
                  <div className="flex flex-col gap-1">
                    <p className="text-[15px] font-bold text-ink">
                      {t('artist.uploadHighRes')}
                    </p>
                    <p className="text-[12.5px] text-ink-muted">
                      {t('artist.uploadImageRange', { max: MAX_PRODUCT_IMAGES })}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      fileRef.current?.click();
                    }}
                    className="mt-2 inline-flex items-center gap-1.5 rounded-md border border-[rgba(221,192,185,0.6)] bg-white px-4 py-2 text-[12px] font-bold uppercase tracking-[0.14em] text-primary shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-colors hover:bg-[#fbf2ee]"
                  >
                    {t('artist.browseFiles')}
                  </button>
                  <input
                    ref={fileRef}
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp"
                    className="sr-only"
                    onChange={(e) => handleFilesSelected(e.target.files)}
                  />
                </div>
              ) : null}

              {files.length > 0 ? (
                <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {files.map((file, i) => (
                    <li
                      key={`${file.name}-${i}`}
                      className="group relative overflow-hidden rounded-md border border-[rgba(221,192,185,0.4)] bg-[#fbf2ee]"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={URL.createObjectURL(file)}
                        alt={file.name}
                        className="h-24 w-full object-cover"
                      />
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
            </SectionCard>
          </div>

          {/* RIGHT column ----------------------------------------------- */}
          <div className="flex flex-col gap-6">
            <SectionCard icon={Landmark} title={t('artist.commerce')}>
              <div className="flex flex-col gap-5">
                <Field
                  label={`${t('products.price')} (${t('common.currency')})`}
                  required
                  error={errors.price ? t('common.required') : undefined}
                >
                  <Input
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    {...register('price', { required: true })}
                  />
                </Field>
                <Field
                  label={t('artist.stockQuantity')}
                  required
                  error={errors.stock ? t('common.required') : undefined}
                >
                  <Input
                    type="number"
                    placeholder="0"
                    {...register('stock', { required: true })}
                  />
                </Field>
              </div>
            </SectionCard>
          </div>
        </div>

        {/* Footer --------------------------------------------------------- */}
        <div className="mt-2 flex flex-wrap items-center justify-end gap-4 border-t border-[rgba(221,192,185,0.5)] pt-6">
          <button
            type="button"
            onClick={() => router.push(`/${locale}/artist/products`)}
            className="text-[13px] font-semibold text-ink-muted transition-colors hover:text-ink"
          >
            {t('common.cancel')}
          </button>
          <Button
            type="submit"
            disabled={productMutation.isPending}
            className="gap-2 px-6 text-[12px] font-bold uppercase tracking-[0.14em]"
          >
            <CheckCircle2 className="size-4" strokeWidth={2} />
            {productMutation.isPending ? t('common.loading') : t('artist.addProduct')}
          </Button>
        </div>
      </form>
    </div>
  );
}

/* ------------------------------------------------------------------ */

interface SectionCardProps {
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  title: string;
  children: React.ReactNode;
}

function SectionCard({ icon: Icon, title, children }: SectionCardProps) {
  return (
    <section className="rounded-xl border border-[rgba(221,192,185,0.3)] bg-white p-6 shadow-[0_1px_2px_rgba(30,27,25,0.04)] sm:p-7">
      <div className="mb-5 flex items-center gap-2.5">
        <span className="flex size-7 items-center justify-center rounded-[6px] bg-[#f3dcd2]">
          <Icon className="size-3.5 text-primary" strokeWidth={1.75} />
        </span>
        <h2 className="font-(family-name:--font-display) text-[17px] font-bold text-ink">
          {title}
        </h2>
      </div>
      {children}
    </section>
  );
}

interface FieldProps {
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}

function Field({ label, required, hint, error, children }: FieldProps) {
  return (
    <div className="flex flex-col gap-2">
      <label className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-muted">
        {label}
        {required ? <span className="ms-1 text-primary">*</span> : null}
      </label>
      {children}
      {hint && !error ? (
        <p className="text-[12px] text-ink-muted">{hint}</p>
      ) : null}
      {error ? <p className="text-[12px] text-destructive">{error}</p> : null}
    </div>
  );
}

const SelectNative = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(function SelectNative({ className, children, ...props }, ref) {
  return (
    <div className="relative">
      <select
        ref={ref}
        className={cn(
          'h-12 w-full appearance-none rounded-sm border border-transparent bg-input-fill px-4 pe-10 text-sm text-ink outline-none transition-colors focus-visible:border-primary/40 focus-visible:ring-3 focus-visible:ring-ring/40',
          className,
        )}
        {...props}
      >
        {children}
      </select>
      <svg
        aria-hidden
        viewBox="0 0 24 24"
        className="pointer-events-none absolute end-4 top-1/2 size-4 -translate-y-1/2 text-ink-muted"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="m6 9 6 6 6-6" />
      </svg>
    </div>
  );
});
