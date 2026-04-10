import Navbar from '@/components/shared/Navbar';

export default function ArtistLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Navbar />
      <main className="flex-1">{children}</main>
    </>
  );
}
