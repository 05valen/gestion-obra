import { createClient } from "@/lib/supabase/server";
import HogarClient from "@/components/hogar/HogarClient";

export default async function HogarPage() {
  const supabase = await createClient();
  const [gastos, recurrentes, ingresos, transferencias, presupuestos, obras] = await Promise.all([
    supabase.from("gastos_hogar").select("*").order("fecha", { ascending: false }),
    supabase.from("gastos_recurrentes").select("*").eq("activo", true).order("dia_pago"),
    supabase.from("ingresos").select("*").order("fecha", { ascending: false }),
    supabase.from("transferencias_internas").select("*").order("fecha", { ascending: false }),
    supabase.from("presupuestos_hogar").select("*"),
    supabase.from("obras").select("id, nombre").order("nombre"),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Hogar</h1>
        <p className="text-zinc-400 text-sm mt-1">
          Gastos de la casa, gastos fijos del mes y movimientos con la obra
        </p>
      </div>
      <HogarClient
        initialGastos={gastos.data ?? []}
        initialRecurrentes={recurrentes.data ?? []}
        initialIngresos={ingresos.data ?? []}
        initialTransferencias={transferencias.data ?? []}
        initialPresupuestos={presupuestos.data ?? []}
        obras={obras.data ?? []}
      />
    </div>
  );
}
