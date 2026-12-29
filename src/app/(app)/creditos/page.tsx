import { createClient } from "@/lib/supabase/server";
import CreditosClient from "@/components/creditos/CreditosClient";

export default async function CreditosPage() {
  const supabase = await createClient();
  const [creditos, pagos] = await Promise.all([
    supabase.from("v_creditos_resumen").select("*").order("created_at", { ascending: false }),
    supabase.from("pagos_credito").select("*").order("fecha", { ascending: false }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Créditos</h1>
        <p className="text-zinc-400 text-sm mt-1">
          Créditos de la construcción — tuyos y de tu hermano, con capital vs intereses por cuota
        </p>
      </div>
      <CreditosClient
        initialCreditos={creditos.data ?? []}
        initialPagos={pagos.data ?? []}
      />
    </div>
  );
}
