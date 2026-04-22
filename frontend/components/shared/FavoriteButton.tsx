"use client";

import * as React from "react";
import { Heart } from "lucide-react";

import { cn } from "@/lib/utils";

interface FavoriteButtonProps {
  active: boolean;
  onToggle: () => void;
  disabled?: boolean;
  label?: string;
  size?: "sm" | "md" | "lg";
  variant?: "floating" | "inline";
  className?: string;
}

const sizeMap = {
  sm: { wrap: "size-8", icon: "size-4" },
  md: { wrap: "size-9", icon: "size-[18px]" },
  lg: { wrap: "size-11", icon: "size-5" },
} as const;

export default function FavoriteButton({
  active,
  onToggle,
  disabled,
  label,
  size = "md",
  variant = "floating",
  className,
}: FavoriteButtonProps) {
  const sizes = sizeMap[size];
  const ariaLabel = label ?? (active ? "Remove from favorites" : "Add to favorites");

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!disabled) onToggle();
      }}
      aria-label={ariaLabel}
      aria-pressed={active}
      className={cn(
        "inline-flex items-center justify-center rounded-full transition-all",
        variant === "floating" &&
          "border border-border/60 bg-white/90 backdrop-blur-sm shadow-[0_1px_2px_rgba(0,0,0,0.05)] hover:bg-white",
        variant === "inline" && "hover:bg-muted",
        sizes.wrap,
        disabled && "cursor-not-allowed opacity-60",
        className
      )}
    >
      <Heart
        className={cn(
          sizes.icon,
          "transition-colors",
          active ? "fill-primary stroke-primary" : "stroke-ink-muted"
        )}
        strokeWidth={1.5}
      />
    </button>
  );
}
