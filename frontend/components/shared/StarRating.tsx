'use client';

import { Star } from 'lucide-react';
import { cn } from '@/lib/utils';

interface StarRatingProps {
  value: number;
  onChange?: (v: number) => void;
  size?: number;
  className?: string;
}

export default function StarRating({
  value,
  onChange,
  size = 16,
  className,
}: StarRatingProps) {
  const stars = [1, 2, 3, 4, 5];
  const interactive = Boolean(onChange);

  return (
    <div className={cn('inline-flex items-center gap-0.5', className)}>
      {stars.map((s) => (
        <button
          key={s}
          type="button"
          disabled={!interactive}
          onClick={() => onChange?.(s)}
          className={cn(
            'inline-flex shrink-0 items-center justify-center transition-colors',
            interactive
              ? 'cursor-pointer hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 rounded-sm'
              : 'cursor-default'
          )}
          aria-label={`${s} / 5`}
        >
          <Star
            size={size}
            strokeWidth={1.5}
            className={cn(
              s <= Math.round(value)
                ? 'fill-[#e8a83b] text-[#e8a83b]'
                : 'fill-transparent text-[#d8c9c0]'
            )}
          />
        </button>
      ))}
    </div>
  );
}
