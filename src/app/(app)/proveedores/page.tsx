import { createClient } from "@/lib/supabase/server";
import ProveedoresClient, { ProvConSaldo } from "@/components/proveedores/ProveedoresClient";

export default async function ProveedoresPage() {
  const supabase = await createClient();
  const [proveedores, saldos, obras] = await Promise.all([
    supabase.from("proveedores").select("*").order("nombre"),
    supabase.from("v_proveedor_saldos").select("*"),
    supabase.from("obras").select("id, nombre").order("nombre"),
  ]);

  const porId = new Map((saldos.data ?? []).map((s) => [s.proveedor_id, s]));
  const lista: ProvConSaldo[] = (proveedores.data ?? []).map((p) => ({
    ...p,
    total_comprado: porId.get(p.id)?.total_comprado ?? 0,
    total_pagado: porId.get(p.id)?.total_pagado ?? 0,
    saldo_pendiente: porId.get(p.id)?.saldo_pendiente ?? 0,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Proveedores</h1>
        <p className="text-zinc-400 text-sm mt-1">
          Cuentas por pagar — comprado vs. pagado por proveedor
        </p>
      </div>
      <ProveedoresClient initialProveedores={lista} obras={obras.data ?? []} />
    </div>
  );
}
