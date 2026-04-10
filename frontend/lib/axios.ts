import axios from 'axios';
import { useAuthStore } from '@/stores/authStore';

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000/api/v1',
  withCredentials: false,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

// Attach token from localStorage on every request
api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('auth_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

// On 401, clear auth state (both zustand store + persisted localStorage) and redirect to login
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && typeof window !== 'undefined') {
      // Clear the Zustand store which also clears auth-storage and auth_token from localStorage
      useAuthStore.getState().clearAuth();

      // Only redirect if not already on a login/register page
      const pathname = window.location.pathname;
      if (!pathname.includes('/login') && !pathname.includes('/register')) {
        const locale = document.documentElement.lang ?? 'ar';
        window.location.href = `/${locale}/login`;
      }
    }
    return Promise.reject(error);
  },
);

export default api;
