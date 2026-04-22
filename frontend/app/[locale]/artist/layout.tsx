import Navbar from '@/components/shared/Navbar';
import Footer from '@/components/shared/Footer';
import ArtistSidebar from '@/components/shared/ArtistSidebar';

export default function ArtistLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <Navbar />
      <div className="flex min-h-[calc(100vh-5rem)] bg-[#fff8f5]">
        <ArtistSidebar />
        <main className="min-w-0 flex-1">{children}</main>
      </div>
      <Footer />
    </>
  );
}
