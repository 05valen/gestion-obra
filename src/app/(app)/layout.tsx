import Sidebar from "@/components/layout/Sidebar";
import MobileNav from "@/components/layout/MobileNav";
import { Toaster } from "@/lib/toast";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex-1 p-4 pb-24 md:p-8 md:pb-8 overflow-auto">{children}</main>
      <MobileNav />
      <Toaster />
    </div>
  );
}
