import { createClient } from "@/lib/supabase/server";
import NominaClient from "@/components/nomina/NominaClient";
import { NominaEstado, NominaPago, Personal } from "@/types";

type PersonalConPagos = Personal & { nomina_pagos: NominaPago[] | null };

export default async function NominaPage() {
  const supabase = await createClient();

  const { data: personal } = await supabase
    .from("personal")
    .select("*, nomina_pagos(*)")
    .order("nombre");

  const estados: NominaEstado[] = ((personal ?? []) as PersonalConPagos[]).map((p) => {
    const pagos: NominaPago[] = (p.nomina_pagos ?? []).sort(
      (a: NominaPago, b: NominaPago) => a.fecha_pago.localeCompare(b.fecha_pago)
    );
    const total_pagado = pagos.reduce((s, x) => s + (x.monto ?? 0), 0);
    return {
      ...p,
      pagos,
      total_pagado,
      saldo_pendiente: (p.presupuesto_inicial ?? 0) - total_pagado,
    };
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Control de Nómina</h1>
        <p className="text-zinc-400 text-sm mt-1">
          Estado de cuenta por trabajador — presupuesto inicial vs. pagos realizados
        </p>
      </div>
      <NominaClient initialEstados={estados} />
    </div>
  );
}
