'use client';

import * as React from 'react';
import { useForm } from 'react-hook-form';
import { useTranslations, useLocale } from 'next-intl';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { useMutation, useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  CircleDollarSign,
  ImagePlus,
  Tag,
  UploadCloud,
  Wand2,
  X,
} from 'lucide-react';

import { Link } from '@/i18n/navigation';
import api from '@/lib/axios';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { ApiResponse, ApiError } from '@/types/api';
import type { Category, ArtistService } from '@/types/models';

interface FormData {
  title: string;
  description: string;
  price_min: string;
  price_max?: string;
  delivery_days: string;
  revision_limit?: string;
  category_id?: string;
  status: 'active' | 'paused';
}

export default function NewServicePage() {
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
    defaultValues: {
      status: 'active',
      revision_limit: '1',
      category_id: '',
    },
  });

  const mutation = useMutation({
    mutationFn: async (values: FormData) => {
      const payload = {
        title: values.title,
        description: values.description,
        price_min: Number(values.price_min),
        price_max: values.price_max ? Number(values.price_max) : undefined,
        delivery_days: Number(values.delivery_days),
        revision_limit: values.revision_limit ? Number(values.revision_limit) : 1,
        category_id: values.category_id ? Number(values.category_id) : undefined,
        status: values.status,
      };
      const { data } = await api.post<ApiResponse<ArtistService>>(
        '/services',
        payload,
      );
      const serviceId = data.data.id;

      if (files.length > 0) {
        const formData = new FormData();
        files.forEach((f) => formData.append('images[]', f));
        await api.post(`/services/${serviceId}/images`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      }

      return serviceId;
    },
    onSuccess: () => {
      toast.success(t('services.serviceAdded'));
      router.push(`/${locale}/artist/services`);
    },
    onError: (e: ApiError) =>
      toast.error(e.response?.data?.message ?? t('errors.serverError')),
  });

  const handleFilesSelected = (picked: FileList | File[] | null) => {
    if (!picked) return;
    const next = Array.from(picked).filter((f) =>
      /image\/(jpeg|png|webp)/.test(f.type),
    );
    if (next.length > 0) setFiles((prev) => [...prev, ...next]);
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
        href="/artist/services"
        className="mb-6 inline-flex items-center gap-1.5 text-[13px] font-semibold text-primary transition-colors hover:text-[#7a3220]"
      >
        <ArrowLeft className="size-4 rtl:rotate-180" strokeWidth={2} />
        {t('services.backToServices')}
      </Link>

      {/* Title */}
      <div className="mb-8 flex flex-col gap-2">
        <h1 className="font-(family-name:--font-display) text-[40px] font-extrabold leading-[1.1] tracking-[-0.02em] text-ink sm:text-[44px]">
          {t('services.addService')}
        </h1>
        <p className="max-w-[640px] text-[14.5px] text-ink-muted">
          {t('services.addServiceSubtitle')}
        </p>
      </div>

      <form
        onSubmit={handleSubmit((v) => mutation.mutate(v))}
        className="flex flex-col gap-6"
      >
        {/* Basic Information */}
        <SectionCard icon={Wand2} title={t('services.basicInformation')}>
          <div className="flex flex-col gap-5">
            <Field
              label={t('services.serviceTitle')}
              required
              error={errors.title ? t('common.required') : undefined}
            >
              <Input
                placeholder={t('services.serviceTitlePlaceholder')}
                {...register('title', { required: true, minLength: 3 })}
              />
            </Field>
            <Field
              label={t('commissions.description')}
              required
              error={errors.description ? t('common.required') : undefined}
            >
              <textarea
                rows={5}
                placeholder={t('services.serviceDescriptionPlaceholder')}
                className="w-full resize-y rounded-sm border border-transparent bg-input-fill px-4 py-3.5 text-sm leading-relaxed text-ink outline-none transition-colors placeholder:text-[#6b7280] focus-visible:border-primary/40 focus-visible:ring-3 focus-visible:ring-ring/40"
                {...register('description', { required: true })}
              />
            </Field>
          </div>
        </SectionCard>

        {/* Pricing & Delivery (2x2 with divider) */}
        <SectionCard icon={CircleDollarSign} title={t('services.pricingDelivery')}>
          <div className="grid gap-6 md:grid-cols-2 md:divide-x md:divide-[rgba(221,192,185,0.4)] rtl:md:divide-x-reverse">
            <div className="flex flex-col gap-5 md:pe-6">
              <Field
                label={t('services.priceMin')}
                required
                error={errors.price_min ? t('common.required') : undefined}
              >
                <InputWithPrefix
                  prefix={t('common.currency')}
                  type="number"
                  step="0.01"
                  min="1"
                  placeholder="0.00"
                  {...register('price_min', { required: true })}
                />
              </Field>
              <Field label={t('services.priceMax')}>
                <InputWithPrefix
                  prefix={t('common.currency')}
                  type="number"
                  step="0.01"
                  min="1"
                  placeholder="0.00"
                  {...register('price_max')}
                />
              </Field>
            </div>
            <div className="flex flex-col gap-5 md:ps-6">
              <Field
                label={t('services.deliveryTime')}
                required
                error={errors.delivery_days ? t('common.required') : undefined}
              >
                <Input
                  type="number"
                  min="1"
                  max="365"
                  placeholder={t('services.deliveryTimePlaceholder')}
                  {...register('delivery_days', { required: true })}
                />
              </Field>
              <Field label={t('services.revisionLimit')}>
                <Input
                  type="number"
                  min="0"
                  max="10"
                  placeholder="1"
                  {...register('revision_limit')}
                />
              </Field>
            </div>
          </div>
        </SectionCard>

        {/* Classification + Media */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="lg:col-span-1">
            <SectionCard icon={Tag} title={t('services.classification')}>
              <div className="flex flex-col gap-5">
                <Field label={t('products.category')}>
                  <SelectNative defaultValue="" {...register('category_id')}>
                    <option value="">{t('products.selectCategory')}</option>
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
                <Field label={t('commissions.status')}>
                  <SelectNative {...register('status')}>
                    <option value="active">{t('services.active')}</option>
                    <option value="paused">{t('services.paused')}</option>
                  </SelectNative>
                </Field>
              </div>
            </SectionCard>
          </div>

          <div className="lg:col-span-2">
            <SectionCard icon={ImagePlus} title={t('services.mediaGallery')}>
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={onDrop}
                onClick={() => fileRef.current?.click()}
                className={cn(
                  'flex cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed bg-[#fbf2ee]/60 px-6 py-10 text-center transition-colors',
                  dragActive
                    ? 'border-primary bg-[#fbf2ee]'
                    : 'border-[rgba(155,63,37,0.28)] hover:border-primary/60',
                )}
              >
                <span className="flex size-12 items-center justify-center rounded-full bg-[#f3dcd2]">
                  <UploadCloud className="size-5 text-primary" strokeWidth={1.75} />
                </span>
                <div className="flex flex-col gap-1">
                  <p className="text-[14px] font-semibold text-ink">
                    {t('services.uploadPrompt')}
                  </p>
                  <p className="text-[12.5px] text-ink-muted">
                    {t('services.uploadHint')}
                  </p>
                </div>
                <p className="mt-1 text-[12px] italic text-ink-muted">
                  {t('services.uploadSecondaryHint')}
                </p>
                <input
                  ref={fileRef}
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  onChange={(e) => handleFilesSelected(e.target.files)}
                />
              </div>

              {files.length > 0 ? (
                <ul className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-4">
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
        </div>

        {/* Footer */}
        <div className="mt-2 flex flex-wrap items-center justify-end gap-4 border-t border-[rgba(221,192,185,0.5)] pt-6">
          <button
            type="button"
            onClick={() => router.push(`/${locale}/artist/services`)}
            className="text-[13px] font-semibold text-ink-muted transition-colors hover:text-ink"
          >
            {t('services.discardDraft')}
          </button>
          <Button
            type="submit"
            disabled={mutation.isPending}
            className="gap-2 px-6 text-[12px] font-bold uppercase tracking-[0.14em]"
          >
            <UploadCloud className="size-4" strokeWidth={2} />
            {mutation.isPending ? t('common.loading') : t('services.publishService')}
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
      {hint && !error ? <p className="text-[12px] text-ink-muted">{hint}</p> : null}
      {error ? <p className="text-[12px] text-destructive">{error}</p> : null}
    </div>
  );
}

const InputWithPrefix = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement> & { prefix: string }
>(function InputWithPrefix({ prefix, className, ...props }, ref) {
  return (
    <div className="flex h-12 items-stretch overflow-hidden rounded-sm bg-input-fill focus-within:ring-3 focus-within:ring-ring/40">
      <span className="flex items-center border-e border-[rgba(221,192,185,0.5)] px-3 text-[11px] font-bold uppercase tracking-[0.14em] text-ink-muted">
        {prefix}
      </span>
      <input
        ref={ref}
        className={cn(
          'w-full bg-transparent px-4 text-sm text-ink outline-none placeholder:text-[#6b7280]',
          className,
        )}
        {...props}
      />
    </div>
  );
});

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
