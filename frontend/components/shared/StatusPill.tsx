import * as React from "react";

import { cn } from "@/lib/utils";

export type StatusTone =
  | "pending"
  | "active"
  | "success"
  | "warning"
  | "danger"
  | "info"
  | "neutral";

interface StatusPillProps {
  tone: StatusTone;
  children: React.ReactNode;
  className?: string;
}

const toneStyles: Record<StatusTone, string> = {
  pending: "bg-warning/12 text-warning border-warning/25",
  active: "bg-accent-teal/12 text-accent-teal border-accent-teal/25",
  success: "bg-success/12 text-success border-success/25",
  warning: "bg-warning/15 text-warning border-warning/25",
  danger: "bg-destructive/12 text-destructive border-destructive/25",
  info: "bg-info/12 text-info border-info/25",
  neutral: "bg-muted text-ink-muted border-border/70",
};

export default function StatusPill({
  tone,
  children,
  className,
}: StatusPillProps) {
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center gap-1.5 rounded-full border px-2.5 text-[11px] font-semibold uppercase tracking-[0.6px]",
        toneStyles[tone],
        className
      )}
    >
      <span
        aria-hidden
        className="size-1.5 rounded-full bg-current opacity-80"
      />
      {children}
    </span>
  );
}
