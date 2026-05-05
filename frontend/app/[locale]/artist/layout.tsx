'use client';

import Navbar from '@/components/shared/Navbar';
import Footer from '@/components/shared/Footer';
import ArtistSidebar from '@/components/shared/ArtistSidebar';
import { usePathname } from '@/i18n/navigation';

const STUDIO_PREFIXES = [
  '/artist/dashboard',
  '/artist/wallet',
  '/artist/products',
  '/artist/services',
  '/artist/posts',
];

// form pages render full-width without the studio sidebar
const FORM_PATTERNS: RegExp[] = [/\/new$/, /\/[^/]+\/edit$/];

export default function ArtistLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isStudio =
    STUDIO_PREFIXES.some((p) => pathname.startsWith(p)) &&
    !FORM_PATTERNS.some((re) => re.test(pathname));

  return (
    <>
      <Navbar />
      <div className="flex min-h-[calc(100vh-5rem)] bg-[#fff8f5]">
        {isStudio ? (
          <div className="hidden lg:block w-64 shrink-0 border-e border-[rgba(221,192,185,0.3)] bg-[#fff8f5]">
            <ArtistSidebar />
          </div>
        ) : null}
        <main className="min-w-0 flex-1">{children}</main>
      </div>
      <Footer />
    </>
  );
}
