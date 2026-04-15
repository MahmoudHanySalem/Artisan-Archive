'use client';

import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Camera } from 'lucide-react';
import api from '@/lib/axios';
import { useAuthStore } from '@/stores/authStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import type { ApiResponse } from '@/types/api';
import type { User } from '@/types/models';
import type { ApiError } from '@/types/api';

interface ProfileForm {
  name: string;
  phone: string;
  governorate: string;
  bio: string;
}

interface PasswordForm {
  current_password: string;
  password: string;
  password_confirmation: string;
}

interface CraftForm {
  craft_description: string;
  commission_status: 'open' | 'closed';
}

interface BankForm {
  bank_name: string;
  account_number: string;
  account_holder_name: string;
}

interface ArtistProfileResponse {
  profile?: {
    craft_description?: string;
    commission_status?: 'open' | 'closed';
    bank_name?: string;
    account_number?: string;
    account_holder_name?: string;
  };
}

export default function ProfilePage() {
  const t = useTranslations();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user, setUser, clearAuth } = useAuthStore();
  const avatarRef = useRef<HTMLInputElement>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  const isArtist = user?.role === 'artist';

  const { data: profile, isLoading } = useQuery({
    queryKey: ['profile'],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<User>>('/profile');
      return data.data;
    },
  });

  const { data: artistData } = useQuery({
    queryKey: ['artist-profile'],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<ArtistProfileResponse>>('/artist/profile');
      return data.data;
    },
    enabled: isArtist,
  });

  const profileForm = useForm<ProfileForm>();
  const passwordForm = useForm<PasswordForm>();
  const craftForm = useForm<CraftForm>({ defaultValues: { commission_status: 'open', craft_description: '' } });
  const bankForm = useForm<BankForm>({ defaultValues: { bank_name: '', account_number: '', account_holder_name: '' } });

  useEffect(() => {
    if (profile) {
      profileForm.reset({
        name: profile.name,
        phone: profile.phone ?? '',
        governorate: profile.governorate ?? '',
        bio: profile.bio ?? '',
      });
    }
  }, [profile, profileForm]);

  useEffect(() => {
    if (artistData) {
      craftForm.reset({
        craft_description: artistData.profile?.craft_description ?? '',
        commission_status: artistData.profile?.commission_status ?? 'open',
      });
      bankForm.reset({
        bank_name: artistData.profile?.bank_name ?? '',
        account_number: artistData.profile?.account_number ?? '',
        account_holder_name: artistData.profile?.account_holder_name ?? '',
      });
    }
  }, [artistData]); // eslint-disable-line react-hooks/exhaustive-deps

  const updateProfile = useMutation({
    mutationFn: async (values: ProfileForm) => {
      const formData = new FormData();
      formData.append('name', values.name);
      if (values.phone) formData.append('phone', values.phone);
      if (values.governorate) formData.append('governorate', values.governorate);
      if (values.bio) formData.append('bio', values.bio);
      const avatarFile = avatarRef.current?.files?.[0];
      if (avatarFile) formData.append('avatar', avatarFile);
      const { data } = await api.post<ApiResponse<User>>('/profile', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return data.data;
    },
    onSuccess: (updatedUser) => {
      setUser(updatedUser);
      queryClient.invalidateQueries({ queryKey: ['profile'] });
      toast.success(t('profile.profileUpdated'));
      setAvatarPreview(null);
    },
    onError: (e: ApiError) => toast.error(e.response?.data?.message ?? t('errors.serverError')),
  });

  const changePassword = useMutation({
    mutationFn: (values: PasswordForm) => api.post('/profile/change-password', values),
    onSuccess: () => {
      toast.success(t('profile.passwordChanged'));
      passwordForm.reset();
    },
    onError: (e: ApiError) => toast.error(e.response?.data?.message ?? t('errors.serverError')),
  });

  const updateCraft = useMutation({
    mutationFn: (values: CraftForm) => api.put('/artist/profile', values),
    onSuccess: () => {
      toast.success(t('artist.saveSuccess'));
      queryClient.invalidateQueries({ queryKey: ['artist-profile'] });
    },
    onError: (e: ApiError) => toast.error(e.response?.data?.message ?? t('errors.serverError')),
  });

  const updateBank = useMutation({
    mutationFn: (values: BankForm) => api.put('/artist/profile', values),
    onSuccess: () => {
      toast.success(t('artist.bankInfoSaved'));
      queryClient.invalidateQueries({ queryKey: ['artist-profile'] });
    },
    onError: (e: ApiError) => toast.error(e.response?.data?.message ?? t('errors.serverError')),
  });

  const deleteAccount = useMutation({
    mutationFn: () => api.delete('/profile'),
    onSuccess: () => {
      clearAuth();
      queryClient.clear();
      toast.success(t('profile.deleteAccountSuccess'));
      router.push('/');
    },
    onError: (e: ApiError) => toast.error(e.response?.data?.message ?? t('errors.serverError')),
  });

  const handleAvatarChange = () => {
    const file = avatarRef.current?.files?.[0];
    if (file) setAvatarPreview(URL.createObjectURL(file));
  };

  if (isLoading) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-8">
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-24 bg-muted rounded-xl animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 space-y-8">
      <h1 className="text-2xl font-bold">{t('profile.title')}</h1>

      {/* Avatar */}
      <div className="flex items-center gap-4">
        <div className="relative">
          <Avatar className="h-20 w-20">
            <AvatarImage src={avatarPreview ?? profile?.avatar ?? undefined} />
            <AvatarFallback className="text-2xl">{profile?.name?.[0] ?? '?'}</AvatarFallback>
          </Avatar>
          <button
            type="button"
            onClick={() => avatarRef.current?.click()}
            className="absolute bottom-0 end-0 h-7 w-7 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-md"
          >
            <Camera size={14} />
          </button>
          <input ref={avatarRef} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={handleAvatarChange} />
        </div>
        <div>
          <p className="font-semibold text-lg">{profile?.name}</p>
          <p className="text-sm text-muted-foreground">{profile?.email}</p>
          <p className="text-xs text-muted-foreground capitalize">{profile?.role}</p>
        </div>
      </div>

      {/* Basic info */}
      <form onSubmit={profileForm.handleSubmit((v) => updateProfile.mutate(v))}>
        <Card>
          <CardHeader><CardTitle>{t('profile.editProfile')}</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1">
              <Label>{t('profile.name')} *</Label>
              <Input {...profileForm.register('name', { required: true })} />
              {profileForm.formState.errors.name && <p className="text-sm text-destructive">{t('common.required')}</p>}
            </div>
            <div className="space-y-1">
              <Label>{t('profile.phone')}</Label>
              <Input {...profileForm.register('phone')} type="tel" />
            </div>
            <div className="space-y-1">
              <Label>{t('profile.governorate')}</Label>
              <Input {...profileForm.register('governorate')} />
            </div>
            <div className="space-y-1">
              <Label>{t('profile.bio')}</Label>
              <Textarea {...profileForm.register('bio')} rows={3} />
            </div>
            <Button type="submit" disabled={updateProfile.isPending}>
              {updateProfile.isPending ? t('common.loading') : t('common.save')}
            </Button>
          </CardContent>
        </Card>
      </form>

      {/* Artist: craft info */}
      {isArtist && (
        <form onSubmit={craftForm.handleSubmit((v) => updateCraft.mutate(v))}>
          <Card>
            <CardHeader><CardTitle>{t('artist.craftInfo')}</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1">
                <Label>{t('artist.craftDescription')}</Label>
                <Textarea {...craftForm.register('craft_description', { required: true, minLength: 10 })} rows={5} />
                {craftForm.formState.errors.craft_description && <p className="text-sm text-destructive">{t('common.required')}</p>}
              </div>
              <div className="space-y-1">
                <Label>{t('artist.commissionStatusLabel')}</Label>
                <Select
                  defaultValue={artistData?.profile?.commission_status ?? 'open'}
                  onValueChange={(v: unknown) => {
                    if (v === 'open' || v === 'closed') craftForm.setValue('commission_status', v);
                  }}
                >
                  <SelectTrigger className="w-48">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="open">{t('artist.open')}</SelectItem>
                    <SelectItem value="closed">{t('artist.closed')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button type="submit" disabled={updateCraft.isPending}>
                {updateCraft.isPending ? t('common.loading') : t('common.save')}
              </Button>
            </CardContent>
          </Card>
        </form>
      )}

      {/* Artist: bank info */}
      {isArtist && (
        <form onSubmit={bankForm.handleSubmit((v) => updateBank.mutate(v))}>
          <Card>
            <CardHeader>
              <CardTitle>{t('artist.bankInfo')}</CardTitle>
              <CardDescription>{t('artist.bankInfoHint')}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1">
                <Label>{t('artist.bankName')}</Label>
                <Input {...bankForm.register('bank_name')} placeholder="e.g. CIB, Banque Misr" />
              </div>
              <div className="space-y-1">
                <Label>{t('artist.accountNumber')}</Label>
                <Input {...bankForm.register('account_number')} placeholder="IBAN or account number" />
              </div>
              <div className="space-y-1">
                <Label>{t('artist.accountHolderName')}</Label>
                <Input {...bankForm.register('account_holder_name')} placeholder="Full name as on account" />
              </div>
              <Button type="submit" disabled={updateBank.isPending}>
                {updateBank.isPending ? t('common.loading') : t('common.save')}
              </Button>
            </CardContent>
          </Card>
        </form>
      )}

      <Separator />

      {/* Change password */}

      <form onSubmit={passwordForm.handleSubmit((v) => changePassword.mutate(v))}>
        <Card>
          <CardHeader><CardTitle>{t('profile.changePassword')}</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1">
              <Label>{t('profile.currentPassword')} *</Label>
              <Input type="password" {...passwordForm.register('current_password', { required: true })} />
            </div>
            <div className="space-y-1">
              <Label>{t('profile.newPassword')} *</Label>
              <Input type="password" {...passwordForm.register('password', { required: true, minLength: 8 })} />
              {passwordForm.formState.errors.password && <p className="text-sm text-destructive">{t('errors.minLength', { min: 8 })}</p>}
            </div>
            <div className="space-y-1">
              <Label>{t('profile.passwordConfirmation')} *</Label>
              <Input type="password" {...passwordForm.register('password_confirmation', { required: true })} />
            </div>
            <Button type="submit" disabled={changePassword.isPending}>
              {changePassword.isPending ? t('common.loading') : t('profile.changePassword')}
            </Button>
          </CardContent>
        </Card>
      </form>

      <Separator />

      {/* Danger zone */}
      <Card className="border-destructive">
        <CardHeader>
          <CardTitle className="text-destructive">{t('profile.dangerZone')}</CardTitle>
          <CardDescription>{t('profile.deleteAccountDesc')}</CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="destructive" onClick={() => setShowDeleteDialog(true)}>
            {t('profile.deleteAccount')}
          </Button>
        </CardContent>
      </Card>

      {/* Confirm delete dialog */}
      <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('profile.deleteAccountConfirmTitle')}</DialogTitle>
            <DialogDescription>{t('profile.deleteAccountConfirmDesc')}</DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setShowDeleteDialog(false)}>
              {t('common.cancel')}
            </Button>
            <Button
              variant="destructive"
              disabled={deleteAccount.isPending}
              onClick={() => deleteAccount.mutate()}
            >
              {deleteAccount.isPending ? t('common.loading') : t('profile.deleteAccount')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
