import { createClient } from "@/lib/supabase/server";
import MaterialesClient from "@/components/materiales/MaterialesClient";

export default async function MaterialesPage() {
  const supabase = await createClient();
  const [materiales, proveedores, obras] = await Promise.all([
    supabase
      .from("materiales")
      .select("*, proveedores(nombre)")
      .order("fecha_compra", { ascending: false }),
    supabase.from("proveedores").select("*").eq("activo", true).order("nombre"),
    supabase.from("obras").select("id, nombre").order("nombre"),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Materiales y Compras</h1>
        <p className="text-zinc-400 text-sm mt-1">Registro de materiales comprados para la obra</p>
      </div>
      <MaterialesClient
        initialMateriales={materiales.data ?? []}
        proveedores={proveedores.data ?? []}
        obras={obras.data ?? []}
      />
    </div>
  );
}
