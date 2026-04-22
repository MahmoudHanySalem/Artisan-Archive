import * as React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { cn } from "@/lib/utils";

interface SectionHeaderProps {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  viewAll?: { href: string; label: string };
  actions?: React.ReactNode;
  align?: "start" | "center";
  className?: string;
}

export default function SectionHeader({
  eyebrow,
  title,
  subtitle,
  viewAll,
  actions,
  align = "start",
  className,
}: SectionHeaderProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between",
        align === "center" && "text-center sm:flex-col sm:items-center",
        className
      )}
    >
      <div className="flex flex-col gap-1">
        {eyebrow ? <span className="label-caps">{eyebrow}</span> : null}
        <h2 className="heading-display text-2xl text-ink sm:text-3xl">
          {title}
        </h2>
        {subtitle ? (
          <p className="max-w-2xl text-sm text-ink-muted">{subtitle}</p>
        ) : null}
      </div>

      {viewAll ? (
        <Link
          href={viewAll.href}
          className="group inline-flex items-center gap-1 text-sm font-semibold text-accent-teal transition-colors hover:text-primary"
        >
          {viewAll.label}
          <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5" />
        </Link>
      ) : actions ? (
        <div className="flex items-center gap-2">{actions}</div>
      ) : null}
    </div>
  );
}
