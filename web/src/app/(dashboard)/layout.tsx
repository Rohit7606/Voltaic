import Navbar from '@/components/Navbar';
export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-[#000000] text-zinc-100">
      <Navbar />
      <main>{children}</main>
    </div>
  );
}
