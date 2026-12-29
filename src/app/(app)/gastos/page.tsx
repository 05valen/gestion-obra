import { createClient } from "@/lib/supabase/server";
import GastosClient from "@/components/gastos/GastosClient";

export default async function GastosPage() {
  const supabase = await createClient();
  const [gastos, obras] = await Promise.all([
    supabase.from("gastos_admin").select("*").order("fecha", { ascending: false }),
    supabase.from("obras").select("id, nombre").order("nombre"),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Gastos Administrativos</h1>
        <p className="text-zinc-400 text-sm mt-1">
          Papelería, notaría, transporte y otros gastos de la obra
        </p>
      </div>
      <GastosClient initialGastos={gastos.data ?? []} obras={obras.data ?? []} />
    </div>
  );
}
