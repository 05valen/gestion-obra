import { createClient } from "@/lib/supabase/server";
import DeudasClient from "@/components/deudas/DeudasClient";

export default async function DeudasPage() {
  const supabase = await createClient();
  const [deudas, abonos] = await Promise.all([
    supabase.from("v_deudas_saldos").select("*").order("created_at", { ascending: false }),
    supabase.from("abonos_deuda").select("*").order("fecha", { ascending: false }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Deudas</h1>
        <p className="text-zinc-400 text-sm mt-1">
          Préstamos con papá u otras personas — abonos y saldo pendiente
        </p>
      </div>
      <DeudasClient
        initialDeudas={deudas.data ?? []}
        initialAbonos={abonos.data ?? []}
      />
    </div>
  );
}
