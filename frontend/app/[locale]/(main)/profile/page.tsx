'use client';

import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Camera } from 'lucide-react';
import api from '@/lib/axios';
import { useAuthStore } from '@/stores/authStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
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

export default function ProfilePage() {
  const t = useTranslations();
  const queryClient = useQueryClient();
  const { setUser } = useAuthStore();
  const avatarRef = useRef<HTMLInputElement>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);

  const { data: profile, isLoading } = useQuery({
    queryKey: ['profile'],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<User>>('/profile');
      return data.data;
    },
  });

  const profileForm = useForm<ProfileForm>();
  const passwordForm = useForm<PasswordForm>();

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
    onSuccess: (user) => {
      setUser(user);
      queryClient.invalidateQueries({ queryKey: ['profile'] });
      toast.success(t('profile.profileUpdated'));
      setAvatarPreview(null);
    },
    onError: (e: ApiError) => toast.error(e.response?.data?.message ?? t('errors.serverError')),
  });

  const changePassword = useMutation({
    mutationFn: (values: PasswordForm) =>
      api.post('/profile/change-password', values),
    onSuccess: () => {
      toast.success(t('profile.passwordChanged'));
      passwordForm.reset();
    },
    onError: (e: ApiError) => toast.error(e.response?.data?.message ?? t('errors.serverError')),
  });

  const handleAvatarChange = () => {
    const file = avatarRef.current?.files?.[0];
    if (file) {
      setAvatarPreview(URL.createObjectURL(file));
    }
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
    <div className="mx-auto max-w-2xl px-4 py-8">
      <h1 className="text-2xl font-bold mb-6">{t('profile.title')}</h1>

      {/* Avatar Section */}
      <div className="flex items-center gap-4 mb-6">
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
          <input
            ref={avatarRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            onChange={handleAvatarChange}
          />
        </div>
        <div>
          <p className="font-semibold text-lg">{profile?.name}</p>
          <p className="text-sm text-muted-foreground">{profile?.email}</p>
          <p className="text-xs text-muted-foreground capitalize">{profile?.role}</p>
        </div>
      </div>

      {/* Profile Edit Form */}
      <form onSubmit={profileForm.handleSubmit((v) => updateProfile.mutate(v))} className="space-y-6">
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

      <Separator className="my-8" />

      {/* Change Password Form */}
      <form onSubmit={passwordForm.handleSubmit((v) => changePassword.mutate(v))} className="space-y-6">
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
    </div>
  );
}
