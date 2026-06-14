import { createClient } from "@/lib/supabase/server";
import PersonalClient from "@/components/personal/PersonalClient";

export default async function PersonalPage() {
  const supabase = await createClient();
  const { data: personal } = await supabase
    .from("personal")
    .select("*")
    .order("nombre");

  const { data: obras } = await supabase
    .from("obras")
    .select("id, nombre")
    .order("nombre");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Personal</h1>
        <p className="text-zinc-400 text-sm mt-1">
          Oficiales, maestros de obra y contratistas — incluye presupuesto acordado
        </p>
      </div>
      <PersonalClient personal={personal ?? []} obras={obras ?? []} />
    </div>
  );
}
