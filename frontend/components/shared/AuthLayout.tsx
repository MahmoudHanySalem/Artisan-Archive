"use client";

import * as React from "react";
import Image from "next/image";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

interface AuthLayoutProps {
  children: React.ReactNode;
  className?: string;
}

function pickBackground(pathname: string): string {
  const signupRoutes = ["/register", "/verify-email"];
  const isSignup = signupRoutes.some((r) => pathname.includes(r));
  return isSignup ? "/images/auth/create-account-bg.png" : "/images/auth/login-bg.png";
}

export default function AuthLayout({ children, className }: AuthLayoutProps) {
  const pathname = usePathname() ?? "";
  const bgSrc = pickBackground(pathname);

  return (
    <div
      className={cn(
        "relative flex min-h-screen items-center justify-center overflow-hidden bg-background px-6 py-16",
        className
      )}
    >
      <Image
        src={bgSrc}
        alt=""
        fill
        priority
        sizes="100vw"
        className="pointer-events-none select-none object-cover"
        aria-hidden
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[#fff8f5]/55"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage: [
            "radial-gradient(ellipse 80% 60% at 20% 10%, rgba(187, 86, 59, 0.12), transparent 60%)",
            "radial-gradient(ellipse 90% 55% at 50% 110%, rgba(48, 102, 111, 0.10), transparent 60%)",
          ].join(", "),
        }}
      />
      <div className="relative z-10 w-full max-w-md">{children}</div>
    </div>
  );
}

export function AuthCard({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "relative flex w-full flex-col gap-6 overflow-hidden rounded-lg bg-card p-10 shadow-card sm:p-12",
        className
      )}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute -top-24 -inset-e-24 size-48 rounded-full bg-primary/5 blur-3xl"
      />
      <div className="relative flex flex-col gap-6">{children}</div>
    </div>
  );
}

export function AuthHeading({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: string;
}) {
  return (
    <div className="flex flex-col items-center gap-2 text-center">
      <h1 className="heading-display text-3xl leading-9 text-primary">
        {title}
      </h1>
      {subtitle ? <p className="text-sm text-ink-muted">{subtitle}</p> : null}
    </div>
  );
}
