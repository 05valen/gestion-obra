"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  Store,
  Receipt,
  Users,
  Banknote,
  Camera,
  Home,
  HandCoins,
  Landmark,
  HardHat,
  LogOut,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/materiales", label: "Materiales", icon: Package },
  { href: "/proveedores", label: "Proveedores", icon: Store },
  { href: "/gastos", label: "Gastos Admin.", icon: Receipt },
  { href: "/personal", label: "Personal", icon: Users },
  { href: "/nomina", label: "Nómina", icon: Banknote },
  { href: "/avance", label: "Avance de Obra", icon: Camera },
  { href: "/hogar", label: "Hogar", icon: Home },
  { href: "/deudas", label: "Deudas", icon: HandCoins },
  { href: "/creditos", label: "Créditos", icon: Landmark },
];

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = createClient();

  async function handleLogout() {
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <aside className="hidden md:flex w-64 min-h-screen bg-zinc-900 text-white flex-col sticky top-0 h-screen">
      <div className="p-6 flex items-center gap-3 border-b border-zinc-700">
        <HardHat className="text-yellow-400" size={28} />
        <span className="font-bold text-lg leading-tight">Gestión<br />de Obra</span>
      </div>
      <nav className="flex-1 py-4">
        {navItems.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className={cn(
              "flex items-center gap-3 px-6 py-3 text-sm transition-colors hover:bg-zinc-800",
              pathname === href
                ? "bg-zinc-800 text-yellow-400 font-medium border-r-2 border-yellow-400"
                : "text-zinc-400"
            )}
          >
            <Icon size={18} />
            {label}
          </Link>
        ))}
      </nav>
      <div className="border-t border-zinc-700 p-4">
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 w-full px-2 py-2 text-sm text-zinc-400 hover:text-red-400 transition-colors rounded-md hover:bg-zinc-800"
        >
          <LogOut size={16} />
          Cerrar sesión
        </button>
      </div>
    </aside>
  );
}
