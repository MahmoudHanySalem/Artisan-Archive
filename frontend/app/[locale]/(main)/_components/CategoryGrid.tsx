'use client';

import { useQuery } from '@tanstack/react-query';
import { useLocale } from 'next-intl';
import { Link } from '@/i18n/navigation';
import api from '@/lib/axios';
import type { ApiResponse } from '@/types/api';
import type { Category } from '@/types/models';

export default function CategoryGrid() {
  const locale = useLocale();

  const { data: categories } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<Category[]>>('/categories');
      return data.data;
    },
    staleTime: 10 * 60 * 1000,
  });

  return (
    <div className="flex flex-wrap gap-2">
      {(categories ?? []).map((cat) => {
        const name = typeof cat.name === 'string' ? cat.name : (cat.name[locale] ?? cat.name.en);
        return (
          <Link
            key={cat.id}
            href={`/products?category=${cat.slug}`}
            className="flex items-center gap-1.5 rounded-full border bg-card px-4 py-2 text-sm font-medium hover:bg-muted transition-colors"
          >
            {cat.icon && <span>{cat.icon}</span>}
            {name}
          </Link>
        );
      })}
    </div>
  );
}
