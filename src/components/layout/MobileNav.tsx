"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard, Package, Store, Receipt, Users, Banknote, Camera, Home,
  HandCoins, Landmark,
} from "lucide-react";
import { cn } from "@/lib/utils";
import QuickGastoDialog from "./QuickGastoDialog";

const navItems = [
  { href: "/dashboard", label: "Inicio", icon: LayoutDashboard },
  { href: "/materiales", label: "Materiales", icon: Package },
  { href: "/proveedores", label: "Proveedores", icon: Store },
  { href: "/gastos", label: "Gastos", icon: Receipt },
  { href: "/personal", label: "Personal", icon: Users },
  { href: "/nomina", label: "Nómina", icon: Banknote },
  { href: "/avance", label: "Avance", icon: Camera },
  { href: "/hogar", label: "Hogar", icon: Home },
  { href: "/deudas", label: "Deudas", icon: HandCoins },
  { href: "/creditos", label: "Créditos", icon: Landmark },
];

export default function MobileNav() {
  const pathname = usePathname();

  return (
    <>
      {/* FAB quick-add gasto hogar */}
      <div className="fixed bottom-20 right-4 z-40 md:hidden">
        <QuickGastoDialog />
      </div>

      <nav className="fixed bottom-0 inset-x-0 z-40 md:hidden bg-zinc-900 border-t border-zinc-800">
        <div className="flex overflow-x-auto">
          {navItems.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex flex-col items-center justify-center gap-1 min-w-[64px] min-h-[56px] px-2 text-[10px] transition-colors",
                pathname === href ? "text-yellow-400" : "text-zinc-500"
              )}
            >
              <Icon size={20} />
              {label}
            </Link>
          ))}
        </div>
      </nav>
    </>
  );
}
