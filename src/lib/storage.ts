"use client";

import { createClient } from "@/lib/supabase/client";

const BUCKET = "documentos";

async function compressImage(file: File, maxDim = 1600, quality = 0.72): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise((res, rej) =>
    canvas.toBlob((b) => (b ? res(b) : rej(new Error("No se pudo comprimir"))), "image/jpeg", quality)
  );
}

// Sube a {user_id}/{modulo}/{uuid}.ext — la política de Storage exige
// que el primer segmento sea el user_id del usuario autenticado.
export async function uploadDocumento(file: File, modulo: string): Promise<string> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Sin sesión activa");

  const isPdf = file.type === "application/pdf";
  let blob: Blob = file;
  let ext = file.name.split(".").pop()?.toLowerCase() ?? "bin";
  if (!isPdf && file.type.startsWith("image/")) {
    try {
      blob = await compressImage(file);
      ext = "jpg";
    } catch {
      // Si el formato no se puede decodificar (ej. HEIC viejo), sube el original.
    }
  }

  const path = `${user.id}/${modulo}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, blob, { contentType: isPdf ? "application/pdf" : blob.type || file.type });
  if (error) throw error;
  return path;
}

export async function signedUrls(paths: string[], expires = 3600): Promise<Record<string, string>> {
  if (paths.length === 0) return {};
  const supabase = createClient();
  const { data } = await supabase.storage.from(BUCKET).createSignedUrls(paths, expires);
  const out: Record<string, string> = {};
  data?.forEach((d) => {
    if (d.signedUrl && d.path) out[d.path] = d.signedUrl;
  });
  return out;
}

export async function removeDocumento(path: string) {
  const supabase = createClient();
  const { error } = await supabase.storage.from(BUCKET).remove([path]);
  if (error) throw error;
}
