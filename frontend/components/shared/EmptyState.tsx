import * as React from "react";

import { cn } from "@/lib/utils";

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

export default function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-border/70 bg-muted/40 px-6 py-16 text-center",
        className
      )}
    >
      {icon ? (
        <div className="flex size-14 items-center justify-center rounded-full bg-[#fbf2ee] text-primary">
          {icon}
        </div>
      ) : null}
      <h3 className="heading-display text-lg text-ink">{title}</h3>
      {description ? (
        <p className="max-w-md text-sm text-ink-muted">{description}</p>
      ) : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}
