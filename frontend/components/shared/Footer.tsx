import * as React from "react";
import { useTranslations } from "next-intl";
import { Mail } from "lucide-react";

import { Link } from "@/i18n/navigation";

function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
    >
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

function FacebookIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
    >
      <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
    </svg>
  );
}

function YoutubeIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
    >
      <path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.33z" />
      <path d="m9.75 15.02 5.75-3.27-5.75-3.27z" fill="currentColor" stroke="none" />
    </svg>
  );
}

type Column = {
  title: string;
  links: { href: string; label: string }[];
};

export default function Footer() {
  const t = useTranslations("footer");
  const year = new Date().getFullYear();

  const columns: Column[] = [
    {
      title: t("marketplace"),
      links: [
        { href: "/products?sort=newest", label: t("newArrivals") },
        { href: "/products?sort=rating", label: t("bestsellers") },
        { href: "/products", label: t("limitedEdition") },
      ],
    },
    {
      title: t("legal"),
      links: [
        { href: "/", label: t("privacy") },
        { href: "/", label: t("termsOfCraft") },
        { href: "/", label: t("aboutGuidelines") },
      ],
    },
    {
      title: t("connect"),
      links: [
        { href: "/", label: t("contact") },
        { href: "/", label: t("instagram") },
        { href: "/", label: t("pinterest") },
      ],
    },
  ];

  return (
    <footer className="mt-24 bg-[#2a1d18] text-[#d9c9c2]">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-12 px-4 py-16 sm:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
          {/* Brand column */}
          <div className="flex flex-col gap-4">
            <h2 className="font-(family-name:--font-display) text-xl font-extrabold uppercase leading-tight tracking-[0.04em] text-primary sm:text-2xl">
              {t("brand")}
            </h2>
            <p className="max-w-xs text-sm leading-relaxed text-[#d9c9c2]/80">
              {t("brandTagline")}
            </p>
            <div className="mt-2 flex items-center gap-3">
              <a
                href="#"
                aria-label="Instagram"
                className="inline-flex size-9 items-center justify-center rounded-full bg-white/5 text-[#d9c9c2] transition hover:bg-white/10 hover:text-white"
              >
                <InstagramIcon className="size-4" />
              </a>
              <a
                href="#"
                aria-label="Facebook"
                className="inline-flex size-9 items-center justify-center rounded-full bg-white/5 text-[#d9c9c2] transition hover:bg-white/10 hover:text-white"
              >
                <FacebookIcon className="size-4" />
              </a>
              <a
                href="#"
                aria-label="YouTube"
                className="inline-flex size-9 items-center justify-center rounded-full bg-white/5 text-[#d9c9c2] transition hover:bg-white/10 hover:text-white"
              >
                <YoutubeIcon className="size-4" />
              </a>
              <a
                href="mailto:hello@handmadehub.eg"
                aria-label="Email"
                className="inline-flex size-9 items-center justify-center rounded-full bg-white/5 text-[#d9c9c2] transition hover:bg-white/10 hover:text-white"
              >
                <Mail className="size-4" strokeWidth={1.75} />
              </a>
            </div>
          </div>

          {columns.map((col) => (
            <div key={col.title} className="flex flex-col gap-4">
              <h3 className="label-caps text-white">{col.title}</h3>
              <ul className="flex flex-col gap-3">
                {col.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="text-sm text-[#d9c9c2]/80 transition-colors hover:text-white"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-8 text-xs text-[#d9c9c2]/70 sm:flex-row">
          <p>{t("copyright", { year })}</p>
          <p>{t("madeIn")}</p>
        </div>
      </div>
    </footer>
  );
}
