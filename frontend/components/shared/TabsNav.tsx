"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

export interface TabItem {
  href?: string;
  value?: string;
  label: React.ReactNode;
  count?: number;
}

interface TabsNavProps {
  items: TabItem[];
  active?: string;
  onChange?: (value: string) => void;
  className?: string;
}

export default function TabsNav({
  items,
  active,
  onChange,
  className,
}: TabsNavProps) {
  const pathname = usePathname();

  return (
    <div
      role="tablist"
      className={cn(
        "flex items-center gap-6 overflow-x-auto border-b border-border/70",
        className
      )}
    >
      {items.map((item) => {
        const isActive = item.href
          ? pathname === item.href ||
            (item.href !== "/" && pathname?.startsWith(item.href))
          : active === item.value;

        const content = (
          <span className="inline-flex items-center gap-1.5">
            {item.label}
            {typeof item.count === "number" ? (
              <span
                className={cn(
                  "inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10px] font-semibold",
                  isActive
                    ? "bg-primary text-white"
                    : "bg-muted text-ink-muted"
                )}
              >
                {item.count}
              </span>
            ) : null}
          </span>
        );

        const base = cn(
          "relative shrink-0 pb-3 text-sm font-semibold transition-colors",
          isActive ? "text-primary" : "text-ink-muted hover:text-ink"
        );

        const underline = isActive ? (
          <span
            aria-hidden
            className="absolute inset-x-0 -bottom-px h-[2px] rounded-full bg-primary"
          />
        ) : null;

        if (item.href) {
          return (
            <Link key={item.href} href={item.href} role="tab" className={base}>
              {content}
              {underline}
            </Link>
          );
        }

        return (
          <button
            key={item.value ?? String(item.label)}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() =>
              item.value !== undefined && onChange?.(item.value)
            }
            className={base}
          >
            {content}
            {underline}
          </button>
        );
      })}
    </div>
  );
}
