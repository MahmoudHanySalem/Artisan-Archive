'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { useTranslations, useLocale } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { toast } from 'sonner';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  CircleUser,
  CreditCard,
  Eye,
  EyeOff,
  MapPin,
  Palette,
  Phone,
  Plus,
  ShieldCheck,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import Image from 'next/image';

import api from '@/lib/axios';
import { useAuthStore } from '@/stores/authStore';
import { useRouter, usePathname } from '@/i18n/navigation';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import Container from '@/components/shared/Container';
import AccountSidebar from '@/components/shared/AccountSidebar';
import { cn } from '@/lib/utils';
import type { ApiResponse, ApiError } from '@/types/api';
import type { User } from '@/types/models';

type Tab = 'personal' | 'security' | 'management' | 'addresses' | 'payments';

const SIDEBAR_KEY: Record<Tab, 'personal' | 'security' | 'account' | 'addresses' | 'payments'> = {
  personal: 'personal',
  security: 'security',
  management: 'account',
  addresses: 'addresses',
  payments: 'payments',
};

export default function ProfilePage() {
  return (
    <Suspense fallback={<ProfileSkeleton />}>
      <ProfileInner />
    </Suspense>
  );
}

function ProfileInner() {
  const search = useSearchParams();
  const tabParam = (search.get('tab') ?? 'personal') as Tab;
  const tab: Tab = (
    ['personal', 'security', 'management', 'addresses', 'payments'] as Tab[]
  ).includes(tabParam)
    ? tabParam
    : 'personal';

  return (
    <div className="bg-page">
      <Container className="py-10">
        <div className="flex flex-col gap-8 lg:flex-row lg:gap-12">
          <AccountSidebar active={SIDEBAR_KEY[tab]} />
          <main className="flex-1 min-w-0">
            {tab === 'personal' ? <PersonalInfoSection /> : null}
            {tab === 'security' ? <SecuritySection /> : null}
            {tab === 'management' ? <ManagementSection /> : null}
            {tab === 'addresses' ? <AddressesSection /> : null}
            {tab === 'payments' ? <PaymentsSection /> : null}
          </main>
        </div>
      </Container>
    </div>
  );
}

function ProfileSkeleton() {
  return (
    <Container className="py-10">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[18rem_1fr]">
        <div className="h-96 animate-pulse rounded-md bg-[#fbf2ee]/60" />
        <div className="h-[480px] animate-pulse rounded-xl bg-[#fbf2ee]/60" />
      </div>
    </Container>
  );
}

// ─── Shared bits ────────────────────────────────────────────────────────────

function SectionHeader({
  title,
  subtitle,
}: {
  title: string;
  subtitle: string;
}) {
  return (
    <header className="flex flex-col gap-2">
      <h1 className="font-(family-name:--font-display) text-[40px] font-bold leading-[1.05] tracking-[-1px] text-ink">
        {title}
      </h1>
      <p className="text-[15px] text-ink-muted">{subtitle}</p>
    </header>
  );
}

function AccentCard({
  children,
  className,
  toneAccent = 'primary',
}: {
  children: React.ReactNode;
  className?: string;
  toneAccent?: 'primary' | 'teal';
}) {
  return (
    <div
      className={cn(
        'relative overflow-visible rounded-xl border border-[rgba(221,192,185,0.35)] bg-white shadow-card',
        className,
      )}
    >
      <span
        aria-hidden
        className={cn(
          'pointer-events-none absolute inset-y-6 start-0 w-[3px] rounded-e-full',
          toneAccent === 'teal' ? 'bg-[#30666f]' : 'bg-primary',
        )}
      />
      {children}
    </div>
  );
}

function FieldLabel({ children }: { children: React.ReactNode }) {
  return (
    <label className="text-[13px] font-semibold text-ink">{children}</label>
  );
}

const inputClass =
  'h-12 w-full rounded-md border border-[rgba(221,192,185,0.45)] bg-[#fbf2ee] px-4 text-[14px] text-ink placeholder:text-[#9b8a85] outline-none transition-colors focus:border-primary/60 focus:ring-3 focus:ring-primary/15';

// ─── Personal Info ──────────────────────────────────────────────────────────

interface ArtistProfileData {
  display_name?: string | null;
  specialties?: string[] | null;
  craft_description?: string | null;
  commission_status: 'open' | 'closed';
}

interface ArtistProfileResponse extends User {
  profile?: ArtistProfileData | null;
}

const BIO_MAX = 500;

const GOVERNORATES = [
  'Alexandria',
  'Aswan',
  'Asyut',
  'Beheira',
  'Beni Suef',
  'Cairo',
  'Dakahlia',
  'Damietta',
  'Fayoum',
  'Gharbia',
  'Giza',
  'Ismailia',
  'Kafr El Sheikh',
  'Luxor',
  'Matruh',
  'Minya',
  'Monufia',
  'New Valley',
  'North Sinai',
  'Port Said',
  'Qalyubia',
  'Qena',
  'Red Sea',
  'Sharqia',
  'Sohag',
  'South Sinai',
  'Suez',
];

const CRAFT_OPTIONS = [
  'Hand-Woven Textiles',
  'Handmade Jewelry',
  'Pottery & Ceramics',
  'Wood Carving',
  'Calligraphy',
  'Leatherwork',
  'Glass & Mosaic',
  'Metalwork',
];

interface PersonalForm {
  name: string;
  display_name: string;
  phone: string;
  governorate: string;
  bio: string;
  primary_craft: string;
  secondary: string;
  commission_status: 'open' | 'closed';
}

function PersonalInfoSection() {
  const t = useTranslations();
  const queryClient = useQueryClient();
  const { user, setUser } = useAuthStore();
  const isArtist = user?.role === 'artist';
  const avatarRef = useRef<HTMLInputElement>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);

  const { data: basic, isLoading: loadingBasic } = useQuery({
    queryKey: ['profile'],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<User>>('/profile');
      return data.data;
    },
  });

  const { data: artistProfile, isLoading: loadingArtist } = useQuery({
    enabled: isArtist,
    queryKey: ['artist-profile-own'],
    queryFn: async () => {
      const { data } =
        await api.get<ApiResponse<ArtistProfileResponse>>('/artist/profile');
      return data.data;
    },
  });

  const form = useForm<PersonalForm>({
    defaultValues: {
      name: '',
      display_name: '',
      phone: '',
      governorate: '',
      bio: '',
      primary_craft: '',
      secondary: '',
      commission_status: 'open',
    },
  });

  useEffect(() => {
    if (basic) {
      form.reset({
        name: basic.name ?? '',
        display_name:
          (artistProfile?.profile?.display_name as string | null) ?? '',
        phone: basic.phone ?? '',
        governorate: basic.governorate ?? '',
        bio: basic.bio ?? '',
        primary_craft: artistProfile?.profile?.specialties?.[0] ?? '',
        secondary: (artistProfile?.profile?.specialties ?? [])
          .slice(1)
          .join(', '),
        commission_status:
          artistProfile?.profile?.commission_status ?? 'open',
      });
    }
  }, [basic, artistProfile, form]);

  const bio = form.watch('bio');
  const commissionStatus = form.watch('commission_status');

  const saveMutation = useMutation({
    mutationFn: async (values: PersonalForm) => {
      const fd = new FormData();
      fd.append('name', values.name);
      if (values.phone) fd.append('phone', values.phone);
      fd.append('bio', values.bio ?? '');
      fd.append('governorate', values.governorate ?? '');
      const file = avatarRef.current?.files?.[0];
      if (file) fd.append('avatar', file);

      if (isArtist) {
        const specialties = [values.primary_craft, ...values.secondary
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)].filter(Boolean);
        if (values.display_name) fd.append('display_name', values.display_name);
        specialties.forEach((s, i) => fd.append(`specialties[${i}]`, s));
        fd.append('commission_status', values.commission_status);
        fd.append('_method', 'PUT');
        const { data } = await api.post<ApiResponse<ArtistProfileResponse>>(
          '/artist/profile',
          fd,
          { headers: { 'Content-Type': 'multipart/form-data' } },
        );
        return data.data;
      }

      const { data } = await api.post<ApiResponse<User>>('/profile', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return data.data;
    },
    onSuccess: (u) => {
      if (user) {
        setUser({ ...user, ...u, role: user.role } as User);
      }
      queryClient.invalidateQueries({ queryKey: ['profile'] });
      queryClient.invalidateQueries({ queryKey: ['artist-profile-own'] });
      setAvatarPreview(null);
      setLastSaved(new Date());
      toast.success(t('artistSettings.saved'));
    },
    onError: (e: ApiError) =>
      toast.error(e.response?.data?.message ?? t('errors.serverError')),
  });

  const onAvatarChange = () => {
    const f = avatarRef.current?.files?.[0];
    if (f) setAvatarPreview(URL.createObjectURL(f));
  };

  const avatarSrc = avatarPreview ?? basic?.avatar ?? null;
  const isLoading = loadingBasic || (isArtist && loadingArtist);

  return (
    <section className="flex flex-col gap-8">
      <header className="flex flex-col gap-2">
        <h1 className="font-(family-name:--font-display) text-[38px] font-extrabold leading-[1.05] tracking-[-0.01em] text-ink">
          {t('artistSettings.sectionTitle')}
        </h1>
        <p className="max-w-2xl text-[14px] leading-relaxed text-ink-muted">
          {t('artistSettings.sectionSubtitle')}
        </p>
      </header>

      <form
        onSubmit={form.handleSubmit((v) => saveMutation.mutate(v))}
        className={cn(
          'flex flex-col gap-8',
          isLoading ? 'pointer-events-none opacity-60' : '',
        )}
      >
        {/* Basic Details */}
        <AccentCard>
          <div className="flex flex-col gap-7 p-7 sm:p-8">
            <SectionTitle
              icon={<CircleUser className="size-4" strokeWidth={1.75} />}
              tone="terracotta"
            >
              {t('artistSettings.basicDetails')}
            </SectionTitle>

            {/* Portrait */}
            <div className="flex items-center gap-5">
              <button
                type="button"
                onClick={() => avatarRef.current?.click()}
                className="relative size-16 shrink-0 overflow-hidden rounded-md border border-[rgba(221,192,185,0.5)] bg-[#fbf2ee]"
                aria-label={t('artistSettings.changePortrait')}
              >
                {avatarSrc ? (
                  <Image
                    src={avatarSrc}
                    alt={basic?.name ?? ''}
                    fill
                    className="object-cover"
                    sizes="64px"
                  />
                ) : (
                  <span className="flex size-full items-center justify-center font-(family-name:--font-display) text-2xl font-bold text-primary">
                    {(basic?.name?.[0] ?? '?').toUpperCase()}
                  </span>
                )}
              </button>
              <input
                ref={avatarRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                onChange={onAvatarChange}
              />
              <div className="flex flex-col gap-1">
                <button
                  type="button"
                  onClick={() => avatarRef.current?.click()}
                  className="inline-flex h-9 w-fit items-center rounded-md border border-[rgba(221,192,185,0.6)] bg-white px-4 text-[12px] font-semibold text-ink transition-colors hover:border-primary hover:text-primary"
                >
                  {t('artistSettings.changePortrait')}
                </button>
                <p className="text-[11px] text-ink-muted">
                  {t('artistSettings.portraitHint')}
                </p>
              </div>
            </div>

            {/* Name row */}
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <FieldCol label={t('artistSettings.fullNameEn')}>
                <input
                  type="text"
                  className={inputClass}
                  dir="ltr"
                  {...form.register('name', { required: true })}
                />
              </FieldCol>
              {isArtist ? (
                <FieldCol label={t('artistSettings.fullNameAr')} alignEnd>
                  <input
                    type="text"
                    className={cn(inputClass, 'text-end')}
                    dir="rtl"
                    {...form.register('display_name')}
                  />
                </FieldCol>
              ) : (
                <div />
              )}
            </div>

            {/* Phone + Governorate */}
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <FieldCol label={t('artistSettings.phoneNumber')}>
                <input
                  type="tel"
                  className={inputClass}
                  placeholder="+20 10 1234 5678"
                  {...form.register('phone')}
                />
              </FieldCol>
              <FieldCol label={t('artistSettings.governorateLabel')}>
                <SelectNative {...form.register('governorate')}>
                  <option value="">—</option>
                  {GOVERNORATES.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </SelectNative>
              </FieldCol>
            </div>

            {/* Bio */}
            <FieldCol label={t('artistSettings.artisanBio')}>
              <div className="relative">
                <textarea
                  rows={5}
                  maxLength={BIO_MAX}
                  placeholder={t('artistSettings.bioPlaceholder')}
                  className={cn(
                    inputClass,
                    'h-auto resize-none py-3 pe-3 leading-relaxed',
                  )}
                  {...form.register('bio')}
                />
                <span className="pointer-events-none absolute bottom-3 end-4 text-[11px] text-ink-muted">
                  {t('artistSettings.bioCounter', {
                    used: (bio ?? '').length,
                    max: BIO_MAX,
                  })}
                </span>
              </div>
            </FieldCol>
          </div>
        </AccentCard>

        {/* Craftsmanship Profile — artist only */}
        {isArtist ? (
          <AccentCard toneAccent="teal">
            <div className="flex flex-col gap-7 p-7 sm:p-8">
              <SectionTitle
                icon={<Palette className="size-4" strokeWidth={1.75} />}
                tone="teal"
              >
                {t('artistSettings.craftsmanshipProfile')}
              </SectionTitle>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <FieldCol label={t('artistSettings.primaryCraft')}>
                  <SelectNative {...form.register('primary_craft')}>
                    <option value="">—</option>
                    {CRAFT_OPTIONS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </SelectNative>
                </FieldCol>
                <FieldCol label={t('artistSettings.secondaryCategories')}>
                  <Controller
                    name="secondary"
                    control={form.control}
                    render={({ field }) => (
                      <MultiSelectDropdown
                        value={field.value}
                        onChange={field.onChange}
                      />
                    )}
                  />
                </FieldCol>
              </div>

              <div className="flex flex-col gap-3 rounded-lg border border-[rgba(221,192,185,0.4)] bg-[#fbf2ee]/40 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-col gap-1">
                  <span className="text-[14px] font-bold text-ink">
                    {t('artistSettings.customCommissions')}
                  </span>
                  <span className="text-[12px] text-ink-muted">
                    {t('artistSettings.customCommissionsHelp')}
                  </span>
                </div>
                <ToggleSwitch
                  on={commissionStatus === 'open'}
                  labelOn={t('artistSettings.open')}
                  labelOff={t('artistSettings.closed')}
                  onChange={(next) =>
                    form.setValue('commission_status', next ? 'open' : 'closed', {
                      shouldDirty: true,
                    })
                  }
                />
              </div>
            </div>
          </AccentCard>
        ) : null}

        {/* Footer */}
        <div className="flex flex-col items-start justify-between gap-4 rounded-xl border border-[rgba(221,192,185,0.35)] bg-[#fbf2ee]/60 px-6 py-4 sm:flex-row sm:items-center">
          <span className="text-[12.5px] text-ink-muted">
            {lastSaved
              ? t('artistSettings.lastSaved', {
                  when: new Intl.DateTimeFormat(undefined, {
                    hour: 'numeric',
                    minute: '2-digit',
                  }).format(lastSaved),
                })
              : t('artistSettings.neverSaved')}
          </span>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => form.reset()}
              className="text-[13px] font-semibold text-ink-muted transition-colors hover:text-ink"
            >
              {t('artistSettings.cancel')}
            </button>
            <Button
              type="submit"
              size="lg"
              disabled={saveMutation.isPending}
              className="h-11 rounded-md"
            >
              {saveMutation.isPending
                ? t('common.loading')
                : t('artistSettings.saveChanges')}
            </Button>
          </div>
        </div>
      </form>
    </section>
  );
}

function FieldCol({
  label,
  children,
  alignEnd,
}: {
  label: string;
  children: React.ReactNode;
  alignEnd?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label
        className={cn(
          'text-[13px] font-semibold text-ink',
          alignEnd ? 'text-end' : '',
        )}
      >
        {label}
      </label>
      {children}
    </div>
  );
}

function SectionTitle({
  icon,
  tone,
  children,
}: {
  icon: React.ReactNode;
  tone: 'terracotta' | 'teal';
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-2">
      <span
        className={cn(
          'flex size-7 items-center justify-center rounded-full',
          tone === 'teal'
            ? 'bg-[#e3eceb] text-[#30666f]'
            : 'bg-[#f3dcd2] text-primary',
        )}
      >
        {icon}
      </span>
      <h2 className="font-(family-name:--font-display) text-[18px] font-bold text-ink">
        {children}
      </h2>
    </div>
  );
}

function SelectNative(
  props: React.SelectHTMLAttributes<HTMLSelectElement> &
    Record<string, unknown>,
) {
  const { className, ...rest } = props;
  return (
    <div className="relative">
      <select
        {...rest}
        className={cn(
          inputClass,
          'appearance-none pe-10',
          (className as string) ?? '',
        )}
      />
      <ChevronDown
        aria-hidden
        className="pointer-events-none absolute inset-y-0 end-3 my-auto size-4 text-ink-muted"
      />
    </div>
  );
}

function ToggleSwitch({
  on,
  labelOn,
  labelOff,
  onChange,
}: {
  on: boolean;
  labelOn: string;
  labelOff: string;
  onChange: (next: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={() => onChange(!on)}
      className={cn(
        'inline-flex items-center gap-3 rounded-full border border-transparent px-1 py-1 transition-colors',
      )}
    >
      <span className="text-[12px] font-semibold text-ink-muted">
        {on ? labelOn : labelOff}
      </span>
      <span
        className={cn(
          'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors',
          on ? 'bg-[#30666f]' : 'bg-[#d7c8c3]',
        )}
      >
        <span
          className={cn(
            'inline-block size-5 transform rounded-full bg-white shadow-[0_1px_2px_rgba(0,0,0,0.15)] transition-transform',
            on ? 'translate-x-[22px]' : 'translate-x-0.5',
          )}
        />
      </span>
    </button>
  );
}

function MultiSelectDropdown({
  value,
  onChange,
}: {
  value: string;
  onChange: (val: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const selected = value
    ? value
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

  const toggleOption = (opt: string) => {
    if (selected.includes(opt)) {
      onChange(selected.filter((s) => s !== opt).join(', '));
    } else {
      onChange([...selected, opt].join(', '));
    }
  };

  const removeOption = (e: React.MouseEvent, opt: string) => {
    e.stopPropagation();
    onChange(selected.filter((s) => s !== opt).join(', '));
  };

  return (
    <div className="relative">
      <div
        className={cn(
          inputClass,
          'flex min-h-12 h-auto flex-wrap items-center gap-2 py-2 cursor-pointer pe-10',
          open && 'border-primary/60 ring-3 ring-primary/15'
        )}
        onClick={() => setOpen(!open)}
      >
        {selected.length === 0 ? (
          <span className="text-[#9b8a85]">Select secondary crafts...</span>
        ) : (
          selected.map((s) => (
            <span
              key={s}
              className="inline-flex items-center gap-1 rounded bg-primary/10 px-2 py-1 text-xs font-semibold text-primary"
            >
              {s}
              <button
                type="button"
                onClick={(e) => removeOption(e, s)}
                className="inline-flex items-center justify-center rounded-full hover:bg-primary/20 p-0.5 transition-colors"
                aria-label={`Remove ${s}`}
              >
                <X className="size-3" strokeWidth={2.5} />
              </button>
            </span>
          ))
        )}
        <ChevronDown
          aria-hidden
          className="absolute inset-y-0 end-3 my-auto size-4 text-ink-muted"
        />
      </div>
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute top-full z-50 mt-1 max-h-60 w-full overflow-auto rounded-md border border-[rgba(221,192,185,0.45)] bg-white p-1 shadow-lg">
            {CRAFT_OPTIONS.map((opt) => {
              const isSelected = selected.includes(opt);
              return (
                <div
                  key={opt}
                  className={cn(
                    'flex cursor-pointer items-center justify-between rounded-sm px-3 py-2 text-sm transition-colors hover:bg-[#fbf2ee]',
                    isSelected ? 'bg-[#fbf2ee]/50 font-semibold text-primary' : 'text-ink'
                  )}
                  onClick={() => toggleOption(opt)}
                >
                  {opt}
                  {isSelected && <Check className="size-4" strokeWidth={2.5} />}
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

// ─── Security ───────────────────────────────────────────────────────────────

interface PasswordForm {
  current_password: string;
  password: string;
  password_confirmation: string;
}

function SecuritySection() {
  const t = useTranslations();
  const form = useForm<PasswordForm>({
    defaultValues: {
      current_password: '',
      password: '',
      password_confirmation: '',
    },
  });

  const change = useMutation({
    mutationFn: (values: PasswordForm) =>
      api.post('/profile/change-password', values),
    onSuccess: () => {
      toast.success(t('profile.passwordChanged'));
      form.reset();
    },
    onError: (e: ApiError) =>
      toast.error(e.response?.data?.message ?? t('errors.serverError')),
  });

  return (
    <section className="flex flex-col gap-8">
      <SectionHeader
        title={t('profile.securityTitle')}
        subtitle={t('profile.securitySubtitle')}
      />

      <form onSubmit={form.handleSubmit((v) => change.mutate(v))}>
        <AccentCard>
          <div className="flex flex-col gap-7 p-8 sm:p-10">
            <div className="flex flex-col gap-1">
              <h2 className="font-(family-name:--font-display) text-[22px] font-bold text-primary">
                {t('profile.changePassword')}
              </h2>
              <p className="text-[13px] text-ink-muted">
                {t('profile.changePasswordHint')}
              </p>
            </div>

            <div className="flex flex-col gap-5">
              <PasswordField
                label={t('profile.currentPassword')}
                placeholder={t('profile.enterCurrentPassword')}
                {...form.register('current_password', { required: true })}
              />

              <div className="flex flex-col gap-1.5">
                <PasswordField
                  label={t('profile.newPassword')}
                  placeholder={t('profile.createNewPassword')}
                  {...form.register('password', {
                    required: true,
                    minLength: 8,
                  })}
                />
                <p className="text-[12px] text-ink-muted">
                  {t('profile.passwordRule')}
                </p>
              </div>

              <PasswordField
                label={t('profile.passwordConfirmation')}
                placeholder={t('profile.confirmNewPasswordPlaceholder')}
                {...form.register('password_confirmation', { required: true })}
              />
            </div>

            <div className="flex items-center justify-end gap-4 pt-2">
              <button
                type="button"
                onClick={() => form.reset()}
                className="text-[14px] font-semibold text-ink-muted transition-colors hover:text-ink"
              >
                {t('profile.cancel')}
              </button>
              <Button type="submit" size="lg" disabled={change.isPending}>
                {change.isPending
                  ? t('common.loading')
                  : t('profile.savePassword')}
              </Button>
            </div>
          </div>
        </AccentCard>
      </form>
    </section>
  );
}

const PasswordField = ({
  label,
  placeholder,
  ...rest
}: {
  label: string;
  placeholder?: string;
} & React.InputHTMLAttributes<HTMLInputElement> &
  Record<string, unknown>) => {
  const [show, setShow] = useState(false);
  return (
    <div className="flex flex-col gap-1.5">
      <FieldLabel>{label}</FieldLabel>
      <div className="relative">
        <input
          type={show ? 'text' : 'password'}
          placeholder={placeholder}
          className={cn(inputClass, 'pe-12')}
          {...rest}
        />
        <button
          type="button"
          onClick={() => setShow((v) => !v)}
          className="absolute inset-y-0 inset-e-0 flex w-12 items-center justify-center text-ink-muted hover:text-ink"
          aria-label={show ? 'Hide password' : 'Show password'}
        >
          {show ? (
            <Eye className="size-4" strokeWidth={1.75} />
          ) : (
            <EyeOff className="size-4" strokeWidth={1.75} />
          )}
        </button>
      </div>
    </div>
  );
};

// ─── Management ─────────────────────────────────────────────────────────────

function ManagementSection() {
  const t = useTranslations();
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const { clearAuth } = useAuthStore();
  const [showDelete, setShowDelete] = useState(false);

  const onLanguageChange = (next: string | null) => {
    if (next && next !== locale) {
      router.replace(pathname, { locale: next as 'ar' | 'en' });
    }
  };

  const deleteAccount = useMutation({
    mutationFn: () => api.delete('/profile'),
    onSuccess: () => {
      clearAuth();
      queryClient.clear();
      toast.success(t('profile.deleteAccountSuccess'));
      router.push('/');
    },
    onError: (e: ApiError) =>
      toast.error(e.response?.data?.message ?? t('errors.serverError')),
  });

  return (
    <section className="flex flex-col gap-10">
      <SectionHeader
        title={t('profile.managementTitle')}
        subtitle={t('profile.managementSubtitle')}
      />

      {/* Regional Preferences */}
      <div className="flex flex-col gap-4">
        <h2 className="font-(family-name:--font-display) text-[20px] font-bold text-ink">
          {t('profile.regionalPreferences')}
        </h2>
        <div className="rounded-xl border border-[rgba(221,192,185,0.35)] bg-white p-6 shadow-card">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex flex-col gap-1">
              <p className="text-[14px] font-bold text-ink">
                {t('profile.language')}
              </p>
              <p className="text-[13px] text-ink-muted">
                {t('profile.languageDesc')}
              </p>
            </div>
            <Select value={locale} onValueChange={onLanguageChange}>
              <SelectTrigger className="h-11 w-[200px] rounded-md border-[rgba(221,192,185,0.6)] bg-white text-[14px] font-medium text-ink">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="en">{t('profile.english')}</SelectItem>
                <SelectItem value="ar">{t('profile.arabic')}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* Danger zone */}
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-2">
          <AlertTriangle className="size-5 text-[#c0392b]" strokeWidth={2} />
          <h2 className="font-(family-name:--font-display) text-[20px] font-bold text-[#c0392b]">
            {t('profile.dangerZone')}
          </h2>
        </div>

        <div className="rounded-xl border border-[#e8b8b1] bg-[#fdebe7] p-6 shadow-card">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-start">
            <div className="flex flex-col gap-2">
              <h3 className="font-(family-name:--font-display) text-[16px] font-bold text-[#a8281b]">
                {t('profile.deleteAccount')}
              </h3>
              <p className="max-w-xl text-[13px] leading-relaxed text-[#9d3a2e]">
                {t('profile.deleteAccountWarning')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowDelete(true)}
              className="inline-flex h-11 shrink-0 items-center gap-2 rounded-md bg-[#d33a26] px-5 text-[13px] font-bold text-white shadow-button transition-colors hover:bg-[#b8311e]"
            >
              <Trash2 className="size-4" strokeWidth={1.75} />
              {t('profile.deleteAccount')}
            </button>
          </div>
        </div>
      </div>

      <Dialog open={showDelete} onOpenChange={setShowDelete}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {t('profile.deleteAccountConfirmTitle')}
            </DialogTitle>
            <DialogDescription>
              {t('profile.deleteAccountConfirmDesc')}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setShowDelete(false)}>
              {t('common.cancel')}
            </Button>
            <Button
              variant="destructive"
              disabled={deleteAccount.isPending}
              onClick={() => deleteAccount.mutate()}
            >
              {deleteAccount.isPending
                ? t('common.loading')
                : t('profile.deleteAccount')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}

// ─── Addresses ──────────────────────────────────────────────────────────────

interface Address {
  id: number;
  label: string;
  recipient_name: string;
  line1: string;
  city: string;
  governorate: string;
  phone: string;
  is_default: boolean;
}

interface AddressForm {
  label: string;
  recipient_name: string;
  line1: string;
  city: string;
  governorate: string;
  phone: string;
}

const whiteInputClass =
  'h-12 w-full rounded-md border border-[rgba(221,192,185,0.5)] bg-white px-4 text-[14px] text-ink placeholder:text-[#9b8a85] outline-none transition-colors focus:border-primary/60 focus:ring-3 focus:ring-primary/15';

function AddressesSection() {
  const t = useTranslations();
  const queryClient = useQueryClient();
  const [editingId, setEditingId] = useState<number | null>(null);

  const { data: addresses = [] } = useQuery({
    queryKey: ['addresses'],
    queryFn: async () => {
      const { data } =
        await api.get<ApiResponse<Address[]>>('/addresses');
      return data.data;
    },
  });

  const form = useForm<AddressForm>({
    defaultValues: {
      label: '',
      recipient_name: '',
      line1: '',
      city: '',
      governorate: '',
      phone: '',
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (values: AddressForm) => {
      if (editingId) {
        const { data } = await api.put<ApiResponse<Address>>(
          `/addresses/${editingId}`,
          values,
        );
        return data.data;
      }
      const { data } = await api.post<ApiResponse<Address>>(
        '/addresses',
        values,
      );
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['addresses'] });
      toast.success(t('addresses.saved'));
      form.reset();
      setEditingId(null);
    },
    onError: (e: ApiError) =>
      toast.error(e.response?.data?.message ?? t('errors.serverError')),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.delete(`/addresses/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['addresses'] });
      toast.success(t('addresses.deleted'));
    },
    onError: (e: ApiError) =>
      toast.error(e.response?.data?.message ?? t('errors.serverError')),
  });

  const setDefaultMutation = useMutation({
    mutationFn: (id: number) => api.post(`/addresses/${id}/default`),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ['addresses'] }),
  });

  const onEdit = (a: Address) => {
    setEditingId(a.id);
    form.reset({
      label: a.label,
      recipient_name: a.recipient_name,
      line1: a.line1,
      city: a.city,
      governorate: a.governorate,
      phone: a.phone,
    });
    window.scrollTo({ top: 600, behavior: 'smooth' });
  };

  const onDelete = (id: number) => {
    if (confirm(t('addresses.deleteConfirm'))) deleteMutation.mutate(id);
  };

  return (
    <section className="flex flex-col gap-10">
      <SectionHeader
        title={t('addresses.title')}
        subtitle={t('addresses.subtitle')}
      />

      {addresses.length > 0 ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          {addresses.map((a) => (
            <AddressCard
              key={a.id}
              address={a}
              onEdit={() => onEdit(a)}
              onDelete={() => onDelete(a.id)}
              onSetDefault={() => setDefaultMutation.mutate(a.id)}
            />
          ))}
        </div>
      ) : null}

      <div className="flex flex-col gap-4">
        <h2 className="font-(family-name:--font-display) text-[22px] font-bold text-ink">
          {editingId ? t('addresses.edit') : t('addresses.addNew')}
        </h2>

        <form
          onSubmit={form.handleSubmit((v) => saveMutation.mutate(v))}
          className="flex flex-col gap-5"
        >
          <div className="flex flex-col gap-1.5">
            <CapsLabel>{t('addresses.fullName')}</CapsLabel>
            <input
              type="text"
              className={whiteInputClass}
              placeholder="Mahmoud Hany"
              {...form.register('recipient_name', { required: true })}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <CapsLabel>{t('addresses.fullAddress')}</CapsLabel>
            <input
              type="text"
              className={whiteInputClass}
              placeholder="15 Maadi Degla, St. 200"
              {...form.register('line1', { required: true })}
            />
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <CapsLabel>{t('addresses.city')}</CapsLabel>
              <input
                type="text"
                className={whiteInputClass}
                placeholder="Cairo"
                {...form.register('city', { required: true })}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <CapsLabel>{t('addresses.governorate')}</CapsLabel>
              <Controller
                name="governorate"
                control={form.control}
                rules={{ required: true }}
                render={({ field }) => (
                  <Select
                    value={field.value ?? ''}
                    onValueChange={field.onChange}
                  >
                    <SelectTrigger className="!h-12 w-full rounded-md border border-[rgba(221,192,185,0.5)] bg-white text-[14px] text-ink">
                      <SelectValue
                        placeholder={t('addresses.selectGovernorate')}
                      />
                    </SelectTrigger>
                    <SelectContent className="max-h-60">
                      {GOVERNORATES.map((g) => (
                        <SelectItem key={g} value={g}>
                          {g}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <CapsLabel>{t('addresses.phoneNumber')}</CapsLabel>
            <input
              type="tel"
              className={whiteInputClass}
              placeholder="+20 100 123 4567"
              {...form.register('phone', { required: true })}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <CapsLabel>{t('addresses.label')}</CapsLabel>
            <input
              type="text"
              className={whiteInputClass}
              placeholder={t('addresses.labelPlaceholder')}
              {...form.register('label', { required: true })}
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            {editingId ? (
              <button
                type="button"
                onClick={() => {
                  setEditingId(null);
                  form.reset();
                }}
                className="text-[14px] font-semibold text-ink-muted transition-colors hover:text-ink"
              >
                {t('profile.cancel')}
              </button>
            ) : null}
            <Button type="submit" size="lg" disabled={saveMutation.isPending}>
              <Plus className="size-4" strokeWidth={2} />
              {editingId ? t('addresses.saveAddress') : t('addresses.addNew')}
            </Button>
          </div>
        </form>
      </div>
    </section>
  );
}

function AddressCard({
  address,
  onEdit,
  onDelete,
  onSetDefault,
}: {
  address: Address;
  onEdit: () => void;
  onDelete: () => void;
  onSetDefault: () => void;
}) {
  const t = useTranslations();
  return (
    <div className="relative flex flex-col gap-4 rounded-xl border border-[rgba(221,192,185,0.4)] bg-white p-6 shadow-card">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-md bg-[#e6f2f4] text-accent-teal">
            <MapPin className="size-5" strokeWidth={1.75} />
          </div>
          <h3 className="font-(family-name:--font-display) text-[17px] font-bold text-ink">
            {address.label}
          </h3>
        </div>
        {address.is_default ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-[#e6f2f4] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-accent-teal">
            <Check className="size-3" strokeWidth={2.5} />
            {t('addresses.default')}
          </span>
        ) : null}
      </div>

      <div className="flex flex-col gap-1 text-[13.5px] leading-relaxed text-ink">
        <p className="font-bold">{address.recipient_name}</p>
        <p>{address.line1}</p>
        <p>
          {address.city}, {address.governorate}
        </p>
      </div>

      <div className="flex items-center gap-2 text-[12.5px] text-ink-muted">
        <Phone className="size-3.5" strokeWidth={1.75} />
        <span>{address.phone}</span>
      </div>

      <div className="mt-2 flex items-center gap-5 border-t border-[rgba(221,192,185,0.35)] pt-3 text-[12.5px] font-semibold text-ink">
        {!address.is_default ? (
          <button
            type="button"
            onClick={onSetDefault}
            className="transition-colors hover:text-primary"
          >
            {t('addresses.setAsDefault')}
          </button>
        ) : null}
        <button
          type="button"
          onClick={onEdit}
          className="transition-colors hover:text-primary"
        >
          {t('addresses.edit')}
        </button>
        <button
          type="button"
          onClick={onDelete}
          className="transition-colors hover:text-[#c0392b]"
        >
          {t('addresses.delete')}
        </button>
      </div>
    </div>
  );
}

function CapsLabel({ children }: { children: React.ReactNode }) {
  return (
    <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink">
      {children}
    </span>
  );
}

// ─── Payment Methods ────────────────────────────────────────────────────────

interface PaymentMethodModel {
  id: number;
  type: 'card' | 'paypal';
  brand: string | null;
  last4: string | null;
  exp_month: number | null;
  exp_year: number | null;
  holder_name: string | null;
  paypal_email: string | null;
  is_default: boolean;
}

function PaymentsSection() {
  const t = useTranslations();
  const queryClient = useQueryClient();
  const [pickedType, setPickedType] = useState<'card' | 'paypal' | null>(null);
  const [cardForm, setCardForm] = useState({
    number: '',
    exp: '',
    cvc: '',
    name: '',
  });
  const [paypalEmail, setPaypalEmail] = useState('');

  const { data: methods = [] } = useQuery({
    queryKey: ['payment-methods'],
    queryFn: async () => {
      const { data } =
        await api.get<ApiResponse<PaymentMethodModel[]>>('/payment-methods');
      return data.data;
    },
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (pickedType === 'card') {
        const digits = cardForm.number.replace(/\s+/g, '');
        const last4 = digits.slice(-4);
        const brand =
          digits.startsWith('4')
            ? 'Visa'
            : digits.startsWith('5') || digits.startsWith('2')
            ? 'Mastercard'
            : digits.startsWith('3')
            ? 'Amex'
            : 'Card';
        const [monthStr, yearStr] = cardForm.exp.split('/').map((s) => s.trim());
        const month = Number(monthStr);
        let year = Number(yearStr);
        if (year < 100) year += 2000;

        return api.post('/payment-methods', {
          type: 'card',
          brand,
          last4,
          exp_month: month,
          exp_year: year,
          holder_name: cardForm.name,
        });
      }
      return api.post('/payment-methods', {
        type: 'paypal',
        paypal_email: paypalEmail,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payment-methods'] });
      toast.success(t('payments.saved'));
      setPickedType(null);
      setCardForm({ number: '', exp: '', cvc: '', name: '' });
      setPaypalEmail('');
    },
    onError: (e: ApiError) =>
      toast.error(e.response?.data?.message ?? t('errors.serverError')),
  });

  const removeMutation = useMutation({
    mutationFn: (id: number) => api.delete(`/payment-methods/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payment-methods'] });
      toast.success(t('payments.removed'));
    },
    onError: (e: ApiError) =>
      toast.error(e.response?.data?.message ?? t('errors.serverError')),
  });

  const setDefaultMutation = useMutation({
    mutationFn: (id: number) => api.post(`/payment-methods/${id}/default`),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ['payment-methods'] }),
  });

  return (
    <section className="flex flex-col gap-10">
      <header className="flex flex-col gap-2">
        <h1 className="font-(family-name:--font-display) text-[40px] font-bold leading-[1.05] tracking-[-1px] text-primary">
          {t('payments.title')}
        </h1>
        <p className="max-w-3xl text-[15px] leading-relaxed text-ink-muted">
          {t('payments.subtitle')}
        </p>
      </header>

      {/* Saved cards */}
      <div className="flex flex-col gap-4">
        <h2 className="flex items-center gap-2 font-(family-name:--font-display) text-[20px] font-bold text-ink">
          <CreditCard className="size-5 text-primary" strokeWidth={1.75} />
          {t('payments.savedCards')}
        </h2>

        {methods.length === 0 ? (
          <div className="rounded-xl border border-[rgba(221,192,185,0.35)] bg-white p-10 text-center shadow-card">
            <p className="text-[13px] text-ink-muted">{t('payments.empty')}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            {methods.map((m) => (
              <SavedCardTile
                key={m.id}
                method={m}
                onRemove={() => removeMutation.mutate(m.id)}
                onSetDefault={() => setDefaultMutation.mutate(m.id)}
              />
            ))}
          </div>
        )}
      </div>

      {/* Add new */}
      <div className="flex flex-col gap-4">
        <h2 className="flex items-center gap-2 font-(family-name:--font-display) text-[20px] font-bold text-ink">
          <Wallet className="size-5 text-primary" strokeWidth={1.75} />
          {t('payments.addNew')}
        </h2>

        <div className="flex flex-col gap-4 rounded-xl border border-[rgba(221,192,185,0.4)] bg-white p-6 shadow-card">
          <PaymentTypeRow
            value="card"
            picked={pickedType === 'card'}
            label={t('payments.creditOrDebitCard')}
            onPick={() => setPickedType('card')}
            rightChips={<CardBrandChips />}
          >
            <div className="flex flex-col gap-4 border-t border-[rgba(221,192,185,0.35)] pt-5">
              <div className="flex items-center gap-2 text-[12px] text-ink-muted">
                <ShieldCheck className="size-4" strokeWidth={1.75} />
                {t('payments.stripeNote')}
              </div>
              <div className="flex flex-col gap-1.5">
                <CapsLabel>{t('payments.cardNumber')}</CapsLabel>
                <input
                  type="text"
                  inputMode="numeric"
                  placeholder="0000 0000 0000 0000"
                  className={whiteInputClass}
                  value={cardForm.number}
                  onChange={(e) =>
                    setCardForm({ ...cardForm, number: e.target.value })
                  }
                />
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <CapsLabel>{t('payments.expirationDate')}</CapsLabel>
                  <input
                    type="text"
                    placeholder="MM / YY"
                    className={whiteInputClass}
                    value={cardForm.exp}
                    onChange={(e) =>
                      setCardForm({ ...cardForm, exp: e.target.value })
                    }
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <CapsLabel>{t('payments.securityCode')}</CapsLabel>
                  <input
                    type="text"
                    placeholder="123"
                    className={whiteInputClass}
                    value={cardForm.cvc}
                    onChange={(e) =>
                      setCardForm({ ...cardForm, cvc: e.target.value })
                    }
                  />
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <CapsLabel>{t('payments.nameOnCard')}</CapsLabel>
                <input
                  type="text"
                  placeholder="Amina El-Sayed"
                  className={whiteInputClass}
                  value={cardForm.name}
                  onChange={(e) =>
                    setCardForm({ ...cardForm, name: e.target.value })
                  }
                />
              </div>
            </div>
          </PaymentTypeRow>

          <PaymentTypeRow
            value="paypal"
            picked={pickedType === 'paypal'}
            label={t('payments.paypal')}
            onPick={() => setPickedType('paypal')}
            rightChips={<PayPalChip />}
          >
            <div className="flex flex-col items-center gap-4 rounded-md bg-[#fbf2ee]/50 p-6 text-center">
              <div className="flex size-10 items-center justify-center rounded-full bg-white text-accent-teal">
                <ShieldCheck className="size-5" strokeWidth={1.75} />
              </div>
              <p className="max-w-md text-[12.5px] leading-relaxed text-ink-muted">
                {t('payments.paypalRedirect')}
              </p>
              <div className="flex w-full max-w-sm flex-col gap-1.5 text-left">
                <CapsLabel>{t('payments.paypalEmail')}</CapsLabel>
                <input
                  type="email"
                  placeholder="you@example.com"
                  className={whiteInputClass}
                  value={paypalEmail}
                  onChange={(e) => setPaypalEmail(e.target.value)}
                />
              </div>
              <button
                type="button"
                disabled
                className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-[#ffc439] px-6 text-[14px] font-bold text-[#003087]"
              >
                {t('payments.payWith')} <span className="font-black italic">PayPal</span>
              </button>
            </div>
          </PaymentTypeRow>
        </div>

        <div className="flex justify-end">
          <Button
            type="button"
            size="lg"
            disabled={
              !pickedType ||
              saveMutation.isPending ||
              (pickedType === 'card' &&
                (!cardForm.number || !cardForm.exp || !cardForm.name)) ||
              (pickedType === 'paypal' && !paypalEmail)
            }
            onClick={() => saveMutation.mutate()}
          >
            <Plus className="size-4" strokeWidth={2} />
            {t('payments.addMethod')}
          </Button>
        </div>
      </div>
    </section>
  );
}

function PaymentTypeRow({
  value,
  picked,
  label,
  onPick,
  rightChips,
  children,
}: {
  value: 'card' | 'paypal';
  picked: boolean;
  label: string;
  onPick: () => void;
  rightChips: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        'flex flex-col rounded-md border transition-all duration-300',
        picked
          ? 'border-primary/60 bg-[#fbf2ee]/40 p-5'
          : 'border-transparent p-3',
      )}
    >
      <button
        type="button"
        onClick={onPick}
        className="flex w-full items-center justify-between gap-3 text-start"
      >
        <span className="flex items-center gap-3">
          <span
            className={cn(
              'flex size-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors',
              picked
                ? 'border-primary bg-primary'
                : 'border-[rgba(221,192,185,0.8)] bg-white',
            )}
          >
            {picked ? (
              <span className="size-2 rounded-full bg-white" />
            ) : null}
          </span>
          <span className="text-[14px] font-semibold text-ink">{label}</span>
        </span>
        {rightChips}
      </button>
      <div
        className={cn(
          'grid transition-all duration-300 ease-in-out',
          picked ? 'grid-rows-[1fr] opacity-100 mt-4' : 'grid-rows-[0fr] opacity-0 mt-0'
        )}
      >
        <div className="overflow-hidden">
          {children}
        </div>
      </div>
    </div>
  );
}

function CardBrandChips() {
  return (
    <span className="flex items-center gap-1.5">
      <span className="inline-flex h-6 items-center rounded-md bg-[#fbf2ee] px-2 text-[10px] font-bold tracking-[0.08em] text-[#1a1f71]">
        VISA
      </span>
      <span className="inline-flex h-6 items-center rounded-md bg-[#fbf2ee] px-2 text-[10px] font-bold tracking-[0.08em] text-[#cf4a1b]">
        MC
      </span>
    </span>
  );
}

function PayPalChip() {
  return (
    <span className="inline-flex h-6 items-center rounded-md bg-[#fbf2ee] px-2 text-[10px] font-bold italic tracking-[0.04em] text-[#003087]">
      PayPal
    </span>
  );
}

function SavedCardTile({
  method,
  onRemove,
  onSetDefault,
}: {
  method: PaymentMethodModel;
  onRemove: () => void;
  onSetDefault: () => void;
}) {
  const t = useTranslations();
  const isCard = method.type === 'card';
  const brandAccent =
    method.brand?.toLowerCase() === 'visa'
      ? 'text-[#1a1f71]'
      : method.brand?.toLowerCase() === 'mastercard'
      ? 'text-[#cf4a1b]'
      : 'text-primary';

  const maskedDots = (
    <span className="flex items-center gap-1.5 text-ink-muted">
      {Array.from({ length: 12 }).map((_, i) => (
        <span key={i} className="size-1.5 rounded-full bg-current" />
      ))}
    </span>
  );

  return (
    <div className="flex flex-col gap-5 rounded-xl border border-[rgba(221,192,185,0.4)] bg-white p-6 shadow-card">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <CreditCard
            className={cn('size-6', brandAccent)}
            strokeWidth={1.5}
          />
          <span className="font-(family-name:--font-display) text-[17px] font-bold text-ink">
            {isCard ? method.brand ?? 'Card' : 'PayPal'}
          </span>
        </div>
        {method.is_default ? (
          <span className="inline-flex items-center rounded-full bg-[#e6f2f4] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-accent-teal">
            {t('payments.default')}
          </span>
        ) : null}
      </div>

      {isCard ? (
        <div className="flex items-baseline gap-3">
          {maskedDots}
          <span className="font-(family-name:--font-display) text-[18px] font-bold tracking-[0.12em] text-ink-muted">
            {method.last4}
          </span>
        </div>
      ) : (
        <p className="text-[13px] text-ink-muted">{method.paypal_email}</p>
      )}

      {isCard ? (
        <div className="flex items-end justify-between gap-3 border-t border-[rgba(221,192,185,0.35)] pt-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink-muted">
              {t('payments.expires')}
            </p>
            <p className="mt-1 font-(family-name:--font-display) text-[16px] font-bold text-ink">
              {String(method.exp_month).padStart(2, '0')}/
              {String(method.exp_year).slice(-2)}
            </p>
          </div>
          <div className="flex items-center gap-4 text-[12.5px] font-semibold">
            {!method.is_default ? (
              <button
                type="button"
                onClick={onSetDefault}
                className="text-ink transition-colors hover:text-primary"
              >
                {t('payments.setAsDefault')}
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => {
                if (confirm(t('payments.removeConfirm'))) onRemove();
              }}
              className="text-[#c0392b] transition-colors hover:underline"
            >
              {method.is_default ? t('payments.edit') : t('payments.remove')}
            </button>
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-end gap-4 border-t border-[rgba(221,192,185,0.35)] pt-4 text-[12.5px] font-semibold">
          {!method.is_default ? (
            <button
              type="button"
              onClick={onSetDefault}
              className="text-ink transition-colors hover:text-primary"
            >
              {t('payments.setAsDefault')}
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => {
              if (confirm(t('payments.removeConfirm'))) onRemove();
            }}
            className="text-[#c0392b] transition-colors hover:underline"
          >
            {t('payments.remove')}
          </button>
        </div>
      )}
    </div>
  );
}
