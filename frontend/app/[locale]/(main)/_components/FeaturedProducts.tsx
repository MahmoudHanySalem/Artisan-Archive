'use client';

import { useQuery } from '@tanstack/react-query';
import api from '@/lib/axios';
import ProductCard from '@/components/shared/ProductCard';
import type { ApiResponse } from '@/types/api';
import type { Product } from '@/types/models';

export default function FeaturedProducts() {
  const { data, isLoading } = useQuery({
    queryKey: ['products', 'featured'],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<Product[]>>('/products?per_page=8&sort=newest');
      return data.data;
    },
  });

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="aspect-square rounded-xl bg-muted animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      {(data ?? []).map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}
