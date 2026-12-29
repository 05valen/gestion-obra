import { createClient } from "@/lib/supabase/server";
import AvanceClient from "@/components/avance/AvanceClient";

export default async function AvancePage() {
  const supabase = await createClient();
  const [avances, obras] = await Promise.all([
    supabase.from("avance_obra").select("*").order("fecha", { ascending: false }),
    supabase.from("obras").select("id, nombre").order("nombre"),
  ]);

  const paths = (avances.data ?? []).flatMap((a) => a.fotos ?? []);
  const { data: signed } = paths.length
    ? await supabase.storage.from("documentos").createSignedUrls(paths, 3600)
    : { data: [] };
  const urls: Record<string, string> = {};
  signed?.forEach((s) => {
    if (s.signedUrl && s.path) urls[s.path] = s.signedUrl;
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Avance de Obra</h1>
        <p className="text-zinc-400 text-sm mt-1">
          Registro fotográfico y porcentaje de avance físico
        </p>
      </div>
      <AvanceClient
        initialAvances={avances.data ?? []}
        initialUrls={urls}
        obras={obras.data ?? []}
      />
    </div>
  );
}
