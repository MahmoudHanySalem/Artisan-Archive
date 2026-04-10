'use client';

import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/axios';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { ApiResponse } from '@/types/api';
import type { ArtistProfile } from '@/types/models';
import type { ApiError } from '@/types/api';

interface FormData {
  craft_description: string;
  commission_status: 'open' | 'closed';
}

export default function ArtistProfileEditPage() {
  const t = useTranslations();
  const queryClient = useQueryClient();

  const { data: profile } = useQuery({
    queryKey: ['artist-profile'],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<ArtistProfile>>('/artist/profile');
      return data.data;
    },
  });

  const { register, handleSubmit, setValue, reset, formState: { errors } } = useForm<FormData>({
    defaultValues: { commission_status: 'open' },
  });

  useEffect(() => {
    if (profile) {
      reset({
        craft_description: profile.craft_description ?? '',
        commission_status: profile.commission_status,
      });
    }
  }, [profile, reset]);

  const mutation = useMutation({
    mutationFn: (values: FormData) => api.put('/artist/profile', values),
    onSuccess: () => {
      toast.success(t('artist.saveSuccess'));
      queryClient.invalidateQueries({ queryKey: ['artist-profile'] });
    },
    onError: (e: ApiError) => toast.error(e.response?.data?.message ?? t('errors.serverError')),
  });

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <h1 className="text-2xl font-bold mb-6">{t('artist.editProfile')}</h1>

      <form onSubmit={handleSubmit((v) => mutation.mutate(v))}>
        <Card>
          <CardHeader><CardTitle>{t('artist.craftInfo')}</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1">
              <Label>{t('artist.craftDescription')}</Label>
              <Textarea {...register('craft_description', { required: true, minLength: 10 })} rows={5} />
              {errors.craft_description && <p className="text-sm text-destructive">{t('common.required')}</p>}
            </div>
            <div className="space-y-1">
              <Label>{t('artist.commissionStatusLabel')}</Label>
              <Select
                defaultValue={profile?.commission_status ?? 'open'}
                onValueChange={(v: unknown) => { if (v === 'open' || v === 'closed') setValue('commission_status', v); }}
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
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? t('common.loading') : t('common.save')}
            </Button>
          </CardContent>
        </Card>
      </form>
    </div>
  );
}
