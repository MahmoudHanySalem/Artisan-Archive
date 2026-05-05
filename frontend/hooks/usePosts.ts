'use client';

import {
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';

import api from '@/lib/axios';
import type { ApiResponse } from '@/types/api';
import type { Product, ArtistService } from '@/types/models';

/* ====================================================================
 * API DTOs (mirrors PostController::resource on the backend)
 * ================================================================= */
export interface PostArtistDTO {
  id: number;
  name: string;
  username: string;
  role: string;
  avatar: string | null;
  verified: boolean;
  followers: number;
  following: boolean;
}

export interface PostLinkedProductDTO {
  id: number;
  title: string;
  price: number;
  status: string;
  thumb: string | null;
}

export interface PostCommentDTO {
  id: number;
  body: string;
  created_at: string;
  user: { id: number; name: string; avatar: string | null } | null;
}

export interface PostDTO {
  id: number;
  title: string | null;
  caption: string;
  type: 'image' | 'video' | 'text';
  category: 'finished_work' | 'work_in_progress' | 'educational';
  badge: 'finished' | 'in_progress' | 'learn' | null;
  status: 'draft' | 'published';
  hashtags: string[];
  media: string[];
  media_paths: string[];
  media_url: string | null;
  mediaType: 'image' | 'video';
  likes: number;
  comments: number;
  liked: boolean;
  created_at: string;
  artist: PostArtistDTO | null;
  product: PostLinkedProductDTO | null;
  comments_list?: PostCommentDTO[];
  featured_products?: {
    id: number;
    title: string;
    price: number;
    stock: number;
    thumb: string | null;
  }[];
}

export type FeedFilter = 'all' | 'finished' | 'in_progress' | 'learn';

/* ====================================================================
 * Queries
 * ================================================================= */

export function useFeed(filter: FeedFilter = 'all') {
  return useQuery({
    queryKey: ['feed', filter],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<PostDTO[]>>('/feed', {
        params: filter === 'all' ? {} : { category: filter },
      });
      return data.data;
    },
    staleTime: 30 * 1000,
  });
}

export function usePost(postId: number | string | null | undefined) {
  return useQuery({
    queryKey: ['post', postId],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<PostDTO>>(`/posts/${postId}`);
      return data.data;
    },
    enabled: !!postId,
  });
}

export function useArtistPosts(status?: 'draft' | 'published') {
  return useQuery({
    queryKey: ['artist-posts', status ?? 'all'],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<PostDTO[]>>('/artist/posts', {
        params: status ? { status } : {},
      });
      return data.data;
    },
  });
}

export function useArtistPostsStats() {
  return useQuery({
    queryKey: ['artist-posts-stats'],
    queryFn: async () => {
      const { data } = await api.get<
        ApiResponse<{ total: number; published: number; drafts: number }>
      >('/artist/posts/stats');
      return data.data;
    },
  });
}

export function useArtistFeed(artistId: number | null | undefined) {
  return useQuery({
    queryKey: ['feed', 'artist', artistId],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<PostDTO[]>>('/feed', {
        params: { artist_id: artistId, per_page: 20 },
      });
      return data.data;
    },
    enabled: !!artistId,
  });
}

/**
 * Posts the authenticated user has liked (their "Favorite Posts").
 * Backed by the post_likes table on the server, ordered by like recency.
 */
export function useLikedPosts() {
  return useQuery({
    queryKey: ['liked-posts'],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<PostDTO[]>>('/posts/liked');
      return data.data;
    },
  });
}

/**
 * Posts the user has bookmarked locally (the bookmark icon writes
 * `post_saved_<id>=1` to localStorage). Reads those IDs and hydrates them
 * via the public /posts/by-ids endpoint.
 */
export function useSavedPosts() {
  return useQuery({
    queryKey: ['saved-posts'],
    queryFn: async () => {
      if (typeof window === 'undefined') return [];
      const ids: number[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith('post_saved_')) {
          const id = Number(key.slice('post_saved_'.length));
          if (id) ids.push(id);
        }
      }
      if (ids.length === 0) return [];
      const { data } = await api.get<ApiResponse<PostDTO[]>>('/posts/by-ids', {
        params: { ids: ids.join(',') },
      });
      return data.data;
    },
  });
}

/* ====================================================================
 * Mutations
 * ================================================================= */

export function useToggleLike(postId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (liked: boolean) => {
      if (liked) {
        await api.post(`/posts/${postId}/like`);
      } else {
        await api.delete(`/posts/${postId}/like`);
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['feed'] });
      qc.invalidateQueries({ queryKey: ['post', postId] });
      qc.invalidateQueries({ queryKey: ['liked-posts'] });
      qc.invalidateQueries({ queryKey: ['buyer-profile'] });
    },
  });
}

export function useToggleFollow(username: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (follow: boolean) => {
      if (follow) {
        await api.post(`/artists/${username}/follow`);
      } else {
        await api.delete(`/artists/${username}/follow`);
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['artist-public', username] });
      qc.invalidateQueries({ queryKey: ['feed'] });
      qc.invalidateQueries({ queryKey: ['post'] });
    },
  });
}

export function usePostComment(postId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: string) => {
      const { data } = await api.post<ApiResponse<PostCommentDTO>>(
        `/posts/${postId}/comments`,
        { body },
      );
      return data.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['post', postId] });
      qc.invalidateQueries({ queryKey: ['feed'] });
    },
  });
}

export interface CreatePostPayload {
  caption: string;
  title?: string;
  category?: 'finished_work' | 'work_in_progress' | 'educational';
  status?: 'draft' | 'published';
  hashtags?: string[];
  linked_product_id?: number | null;
  media?: File[];
}

function buildPostFormData(payload: CreatePostPayload): FormData {
  const fd = new FormData();
  fd.append('caption', payload.caption);
  if (payload.title) fd.append('title', payload.title);
  if (payload.category) fd.append('category', payload.category);
  if (payload.status) fd.append('status', payload.status);
  if (payload.linked_product_id != null)
    fd.append('linked_product_id', String(payload.linked_product_id));
  (payload.hashtags ?? []).forEach((h) => fd.append('hashtags[]', h));
  (payload.media ?? []).forEach((file) => fd.append('media[]', file));
  return fd;
}

export function useCreatePost() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: CreatePostPayload) => {
      const fd = buildPostFormData(payload);
      const { data } = await api.post<ApiResponse<PostDTO>>('/posts', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return data.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['feed'] });
      qc.invalidateQueries({ queryKey: ['artist-posts'] });
      qc.invalidateQueries({ queryKey: ['artist-posts-stats'] });
    },
  });
}

export interface UpdatePostPayload extends Partial<CreatePostPayload> {
  remove_media?: string[];
}

export function useUpdatePost(postId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: UpdatePostPayload) => {
      const fd = new FormData();
      if (payload.caption != null) fd.append('caption', payload.caption);
      if (payload.title != null) fd.append('title', payload.title);
      if (payload.category) fd.append('category', payload.category);
      if (payload.status) fd.append('status', payload.status);
      if (payload.linked_product_id != null)
        fd.append('linked_product_id', String(payload.linked_product_id));
      (payload.hashtags ?? []).forEach((h) => fd.append('hashtags[]', h));
      (payload.remove_media ?? []).forEach((p) => fd.append('remove_media[]', p));
      (payload.media ?? []).forEach((file) => fd.append('media[]', file));

      // Use POST with method spoofing because PHP doesn't parse multipart on PUT
      fd.append('_method', 'PUT');

      const { data } = await api.post<ApiResponse<PostDTO>>(
        `/posts/${postId}`,
        fd,
        { headers: { 'Content-Type': 'multipart/form-data' } },
      );
      return data.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['feed'] });
      qc.invalidateQueries({ queryKey: ['post', postId] });
      qc.invalidateQueries({ queryKey: ['artist-posts'] });
    },
  });
}

export function useMyProducts() {
  return useQuery({
    queryKey: ['my-products'],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<Product[]>>('/artist/products');
      return data.data;
    },
    staleTime: 5 * 60 * 1000,
  });
}

export function useMyServices() {
  return useQuery({
    queryKey: ['my-services'],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<ArtistService[]>>('/artist/services');
      return data.data;
    },
    staleTime: 5 * 60 * 1000,
  });
}

export function useDeletePost() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (postId: number) => {
      await api.delete(`/posts/${postId}`);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['feed'] });
      qc.invalidateQueries({ queryKey: ['artist-posts'] });
      qc.invalidateQueries({ queryKey: ['artist-posts-stats'] });
    },
  });
}
