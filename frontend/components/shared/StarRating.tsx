'use client';

import { Star } from 'lucide-react';
import { cn } from '@/lib/utils';

interface StarRatingProps {
  value: number;       // 0–5
  onChange?: (v: number) => void;
  size?: number;
  className?: string;
}

export default function StarRating({ value, onChange, size = 16, className }: StarRatingProps) {
  const stars = [1, 2, 3, 4, 5];

  return (
    <div className={cn('flex gap-0.5', className)}>
      {stars.map((s) => (
        <Star
          key={s}
          size={size}
          className={cn(
            'transition-colors',
            s <= value ? 'fill-yellow-400 text-yellow-400' : 'text-muted-foreground',
            onChange && 'cursor-pointer hover:fill-yellow-300 hover:text-yellow-300',
          )}
          onClick={() => onChange?.(s)}
        />
      ))}
    </div>
  );
}
