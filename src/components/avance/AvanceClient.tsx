"use client";

import { useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { createClient } from "@/lib/supabase/client";
import { AvanceObra, Obra } from "@/types";
import { avanceSchema, parseForInsert } from "@/lib/schemas";
import { formatFecha, hoyLocal } from "@/lib/format";
import { removeDocumento, signedUrls, uploadDocumento } from "@/lib/storage";
import { toast } from "@/lib/toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import { Camera, Pencil, Plus, Trash2, X } from "lucide-react";

type FormInput = z.input<typeof avanceSchema>;
type FormOutput = z.output<typeof avanceSchema>;

export default function AvanceClient({
  initialAvances,
  initialUrls,
  obras,
}: {
  initialAvances: AvanceObra[];
  initialUrls: Record<string, string>;
  obras: Pick<Obra, "id" | "nombre">[];
}) {
  const [avances, setAvances] = useState<AvanceObra[]>(initialAvances);
  const [urls, setUrls] = useState<Record<string, string>>(initialUrls);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<AvanceObra | null>(null);
  const [saving, setSaving] = useState(false);
  const [fotos, setFotos] = useState<File[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);
  const supabase = createClient();

  const form = useForm<FormInput, unknown, FormOutput>({ resolver: zodResolver(avanceSchema) });

  function abrirEditar(a: AvanceObra) {
    setEditing(a);
    form.reset({
      fecha: a.fecha ?? hoyLocal(),
      porcentaje_avance: a.porcentaje_avance ?? undefined,
      obra_id: a.obra_id ?? "",
      descripcion: a.descripcion ?? "",
    });
    setFotos([]);
    setOpen(true);
  }

  function cerrarDialog(v: boolean) {
    setOpen(v);
    if (!v) {
      setEditing(null);
      setFotos([]);
      form.reset();
    }
  }

  async function cargar() {
    const { data, error } = await supabase
      .from("avance_obra")
      .select("*")
      .order("fecha", { ascending: false });
    if (error) {
      toast.error("No se pudo refrescar el avance");
      return;
    }
    const rows = data ?? [];
    setAvances(rows);
    const paths = rows.flatMap((a) => a.fotos ?? []);
    setUrls(await signedUrls(paths));
  }

  async function onSubmit(data: FormOutput) {
    setSaving(true);
    try {
      const row = parseForInsert(avanceSchema, data);
      if (editing) {
        const { error } = await supabase.from("avance_obra").update(row).eq("id", editing.id);
        if (error) throw error;
        toast.success("Avance actualizado");
      } else {
        const paths: string[] = [];
        for (const f of fotos) paths.push(await uploadDocumento(f, "avance"));
        const { error } = await supabase
          .from("avance_obra")
          .insert({ ...row, fotos: paths });
        if (error) throw error;
        toast.success("Avance registrado");
      }
      cerrarDialog(false);
      cargar();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "No se pudo guardar");
    } finally {
      setSaving(false);
    }
  }

  async function quitarFoto(avance: AvanceObra, path: string) {
    const nuevas = (avance.fotos ?? []).filter((f) => f !== path);
    const { error } = await supabase.from("avance_obra").update({ fotos: nuevas }).eq("id", avance.id);
    if (error) {
      toast.error("No se pudo quitar la foto");
      return;
    }
    try {
      await removeDocumento(path);
    } catch {
      toast.info("La foto salió del registro; no se pudo borrar del storage.");
    }
    setAvances((prev) => prev.map((a) => (a.id === avance.id ? { ...a, fotos: nuevas } : a)));
  }

  async function eliminar(avance: AvanceObra) {
    if (!confirm(`¿Eliminar el avance del ${formatFecha(avance.fecha)} y sus fotos?`)) return;
    const { error } = await supabase.from("avance_obra").delete().eq("id", avance.id);
    if (error) {
      toast.error("No se pudo eliminar: " + error.message);
      return;
    }
    for (const f of avance.fotos ?? []) {
      try {
        await removeDocumento(f);
      } catch { /* basura en storage no bloquea */ }
    }
    setAvances((prev) => prev.filter((a) => a.id !== avance.id));
    toast.success("Avance eliminado");
  }

  const ultimo = avances[0];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        {ultimo ? (
          <div className="flex items-center gap-3 flex-1">
            <div className="flex-1 bg-zinc-800 rounded-full h-2 max-w-xs">
              <div className="bg-purple-500 h-2 rounded-full" style={{ width: `${ultimo.porcentaje_avance}%` }} />
            </div>
            <span className="text-sm text-zinc-400 whitespace-nowrap">
              Avance actual: <span className="text-purple-400 font-semibold">{ultimo.porcentaje_avance}%</span>
            </span>
          </div>
        ) : (
          <span />
        )}
        <Dialog open={open} onOpenChange={cerrarDialog}>
          <DialogTrigger
            render={<Button className="bg-yellow-500 hover:bg-yellow-400 text-black font-semibold" />}
          >
            <Plus size={16} className="mr-2" /> Registrar avance
          </DialogTrigger>
          <DialogContent className="bg-zinc-900 border-zinc-700 text-white">
            <DialogHeader>
              <DialogTitle>{editing ? "Editar registro de avance" : "Nuevo registro de avance"}</DialogTitle>
            </DialogHeader>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 mt-2">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label className="text-zinc-300">Fecha</Label>
                  <Input type="date" {...form.register("fecha")}
                    className="bg-zinc-800 border-zinc-700 text-white" />
                </div>
                <div className="space-y-1">
                  <Label className="text-zinc-300">% de avance</Label>
                  <Input type="number" min={0} max={100} step="any" placeholder="45" {...form.register("porcentaje_avance")}
                    className="bg-zinc-800 border-zinc-700 text-white" />
                  {form.formState.errors.porcentaje_avance && (
                    <p className="text-red-400 text-xs">{form.formState.errors.porcentaje_avance.message}</p>
                  )}
                </div>
              </div>
              <div className="space-y-1">
                <Label className="text-zinc-300">Obra</Label>
                <Select value={useWatch({ control: form.control, name: "obra_id" }) || null} onValueChange={(v) => form.setValue("obra_id", v as string)}>
                  <SelectTrigger className="bg-zinc-800 border-zinc-700 text-white">
                    <SelectValue placeholder="Seleccionar..." />
                  </SelectTrigger>
                  <SelectContent className="bg-zinc-800 border-zinc-700 text-white">
                    {obras.map((o) => (
                      <SelectItem key={o.id} value={o.id}>{o.nombre}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {form.formState.errors.obra_id && (
                  <p className="text-red-400 text-xs">{form.formState.errors.obra_id.message}</p>
                )}
              </div>
              <div className="space-y-1">
                <Label className="text-zinc-300">Descripción</Label>
                <Textarea
                  placeholder="Placa del segundo piso fundida, muros al 80%..."
                  {...form.register("descripcion")}
                  className="bg-zinc-800 border-zinc-700 text-white resize-none"
                  rows={3}
                />
              </div>
              {!editing && (
                <div className="space-y-2">
                  <input
                    ref={fileRef} type="file" accept="image/*" multiple capture="environment"
                    className="hidden"
                    onChange={(e) => setFotos((prev) => [...prev, ...Array.from(e.target.files ?? [])])}
                  />
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="flex items-center gap-2 text-sm text-zinc-400 hover:text-yellow-400 transition-colors"
                  >
                    <Camera size={16} /> Agregar fotos ({fotos.length})
                  </button>
                  {fotos.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {fotos.map((f, i) => (
                        <div key={i} className="relative">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={URL.createObjectURL(f)} alt={f.name}
                            className="w-16 h-16 object-cover rounded-md border border-zinc-700"
                          />
                          <button
                            type="button"
                            onClick={() => setFotos((prev) => prev.filter((_, j) => j !== i))}
                            className="absolute -top-1 -right-1 bg-red-700 rounded-full p-0.5"
                          >
                            <X size={10} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                  <p className="text-xs text-zinc-600">Las fotos se comprimen antes de subir.</p>
                </div>
              )}
              <Button type="submit" disabled={saving}
                className="w-full bg-yellow-500 hover:bg-yellow-400 text-black font-semibold">
                {saving ? "Subiendo..." : editing ? "Guardar cambios" : "Guardar avance"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {avances.length === 0 && (
        <Card className="bg-zinc-900 border-zinc-800">
          <CardContent className="py-8 text-center space-y-3">
            <p className="text-zinc-500 text-sm">Aún no hay registros de avance.</p>
            <Button variant="outline" size="sm" onClick={() => setOpen(true)}
              className="border-zinc-700 text-zinc-300 hover:bg-zinc-800">
              <Plus size={14} className="mr-1" /> Registrar el primero
            </Button>
          </CardContent>
        </Card>
      )}

      {avances.map((a) => (
        <Card key={a.id} className="bg-zinc-900 border-zinc-800">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <div className="flex items-center gap-3">
              <Camera size={18} className="text-purple-400" />
              <CardTitle className="text-white text-base">
                {formatFecha(a.fecha)} — {a.porcentaje_avance}%
              </CardTitle>
            </div>
            <div className="flex items-center gap-3">
              <button onClick={() => abrirEditar(a)} className="text-zinc-600 hover:text-yellow-400 transition-colors">
                <Pencil size={15} />
              </button>
              <button onClick={() => eliminar(a)} className="text-zinc-600 hover:text-red-400 transition-colors">
                <Trash2 size={15} />
              </button>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="w-full bg-zinc-800 rounded-full h-2">
              <div className="bg-purple-500 h-2 rounded-full" style={{ width: `${a.porcentaje_avance}%` }} />
            </div>
            {a.descripcion && <p className="text-zinc-300 text-sm">{a.descripcion}</p>}
            {(a.fotos ?? []).length > 0 && (
              <div className="flex flex-wrap gap-2">
                {(a.fotos ?? []).map((path) => (
                  <div key={path} className="relative group">
                    {urls[path] ? (
                      <a href={urls[path]} target="_blank" rel="noreferrer">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={urls[path]} alt="Foto de avance"
                          className="w-20 h-20 object-cover rounded-md border border-zinc-700" />
                      </a>
                    ) : (
                      <Skeleton className="w-20 h-20" />
                    )}
                    <button
                      onClick={() => quitarFoto(a, path)}
                      className="absolute -top-1 -right-1 bg-red-700 rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <X size={10} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
