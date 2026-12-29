"use client";

import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { createClient } from "@/lib/supabase/client";
import { GastoAdmin, Obra } from "@/types";
import { categoriaAdminEnum, categoriaAdminLabel, gastoAdminSchema, parseForInsert } from "@/lib/schemas";
import { COP, formatFecha, hoyLocal, toCSV } from "@/lib/format";
import { MesSelector, mesKey, mesLabel, mesesDe } from "@/components/MesSelector";
import { toast } from "@/lib/toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Download, Pencil, Plus, Receipt, Trash2 } from "lucide-react";

type FormInput = z.input<typeof gastoAdminSchema>;
type FormOutput = z.output<typeof gastoAdminSchema>;
const categoriaColor: Record<string, string> = {
  papeleria: "bg-blue-800 text-white",
  notaria: "bg-purple-800 text-white",
  transporte: "bg-cyan-800 text-white",
  alimentacion: "bg-orange-800 text-white",
  combustible: "bg-red-800 text-white",
  otro: "bg-zinc-700 text-white",
};

export default function GastosClient({
  initialGastos,
  obras,
}: {
  initialGastos: GastoAdmin[];
  obras: Pick<Obra, "id" | "nombre">[];
}) {
  const [gastos, setGastos] = useState<GastoAdmin[]>(initialGastos);
  const [mesGastos, setMesGastos] = useState(mesKey());
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<GastoAdmin | null>(null);
  const [saving, setSaving] = useState(false);
  const supabase = createClient();

  const form = useForm<FormInput, unknown, FormOutput>({ resolver: zodResolver(gastoAdminSchema) });

  function abrirEditar(g: GastoAdmin) {
    setEditing(g);
    form.reset({
      descripcion: g.descripcion,
      categoria: (g.categoria as FormOutput["categoria"]) ?? undefined,
      monto: g.monto ?? undefined,
      obra_id: g.obra_id ?? "",
      fecha: g.fecha ?? hoyLocal(),
    });
    setOpen(true);
  }

  function cerrarDialog(v: boolean) {
    setOpen(v);
    if (!v) {
      setEditing(null);
      form.reset();
    }
  }

  async function onSubmit(data: FormOutput) {
    setSaving(true);
    const row = parseForInsert(gastoAdminSchema, data);
    const q = editing
      ? supabase.from("gastos_admin").update(row).eq("id", editing.id).select().single()
      : supabase.from("gastos_admin").insert(row).select().single();
    const { data: nuevo, error } = await q;
    setSaving(false);
    if (error) {
      toast.error("No se pudo guardar: " + error.message);
      return;
    }
    if (nuevo) {
      setGastos((prev) =>
        editing ? prev.map((x) => (x.id === editing.id ? nuevo : x)) : [nuevo, ...prev]
      );
    }
    toast.success(editing ? "Gasto actualizado" : "Gasto registrado");
    cerrarDialog(false);
  }

  async function eliminar(g: GastoAdmin) {
    if (!confirm(`¿Eliminar "${g.descripcion}"?`)) return;
    const { error } = await supabase.from("gastos_admin").delete().eq("id", g.id);
    if (error) {
      toast.error("No se pudo eliminar: " + error.message);
      return;
    }
    setGastos((prev) => prev.filter((x) => x.id !== g.id));
    toast.success("Gasto eliminado");
  }

  const mesesGastos = mesesDe(gastos.map((g) => g.fecha));
  const gastosFiltrados = mesGastos ? gastos.filter((g) => mesKey(g.fecha) === mesGastos) : gastos;
  const total = gastosFiltrados.reduce((s, g) => s + (g.monto ?? 0), 0);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <MesSelector meses={mesesGastos} value={mesGastos} onChange={setMesGastos} />
          <Button
            variant="outline" size="sm"
            className="border-zinc-700 text-zinc-300 hover:bg-zinc-800"
            disabled={gastosFiltrados.length === 0}
            onClick={() =>
              toCSV(
                ["Fecha", "Descripción", "Categoría", "Monto"],
                gastosFiltrados.map((g) => [g.fecha, g.descripcion, categoriaAdminLabel[g.categoria ?? "otro"] ?? g.categoria, g.monto]),
                `gastos-admin-${mesGastos || hoyLocal()}.csv`
              )
            }
          >
            <Download size={14} className="mr-2" /> CSV
          </Button>
        </div>

        <Dialog open={open} onOpenChange={cerrarDialog}>
          <DialogTrigger
            render={<Button className="bg-yellow-500 hover:bg-yellow-400 text-black font-semibold" />}
          >
            <Plus size={16} className="mr-2" /> Registrar gasto
          </DialogTrigger>
          <DialogContent className="bg-zinc-900 border-zinc-700 text-white">
            <DialogHeader>
              <DialogTitle>{editing ? "Editar gasto" : "Nuevo gasto administrativo"}</DialogTitle>
            </DialogHeader>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 mt-2">
              <div className="space-y-1">
                <Label className="text-zinc-300">Descripción</Label>
                <Input placeholder="Transporte de materiales" {...form.register("descripcion")}
                  className="bg-zinc-800 border-zinc-700 text-white" />
                {form.formState.errors.descripcion && (
                  <p className="text-red-400 text-xs">{form.formState.errors.descripcion.message}</p>
                )}
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label className="text-zinc-300">Categoría</Label>
                  <Select value={useWatch({ control: form.control, name: "categoria" }) || null} onValueChange={(v) => form.setValue("categoria", v as z.infer<typeof categoriaAdminEnum>)}>
                    <SelectTrigger className="bg-zinc-800 border-zinc-700 text-white">
                      <SelectValue placeholder="Seleccionar..." />
                    </SelectTrigger>
                    <SelectContent className="bg-zinc-800 border-zinc-700 text-white">
                      {Object.entries(categoriaAdminLabel).map(([k, l]) => (
                        <SelectItem key={k} value={k}>{l}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {form.formState.errors.categoria && (
                    <p className="text-red-400 text-xs">{form.formState.errors.categoria.message}</p>
                  )}
                </div>
                <div className="space-y-1">
                  <Label className="text-zinc-300">Monto ($)</Label>
                  <Input type="number" placeholder="120000" {...form.register("monto")}
                    className="bg-zinc-800 border-zinc-700 text-white" />
                  {form.formState.errors.monto && (
                    <p className="text-red-400 text-xs">{form.formState.errors.monto.message}</p>
                  )}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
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
                  <Label className="text-zinc-300">Fecha</Label>
                  <Input type="date" {...form.register("fecha")}
                    className="bg-zinc-800 border-zinc-700 text-white" />
                </div>
              </div>
              <Button type="submit" disabled={saving}
                className="w-full bg-yellow-500 hover:bg-yellow-400 text-black font-semibold">
                {saving ? "Guardando..." : editing ? "Guardar cambios" : "Guardar gasto"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card className="bg-zinc-900 border-zinc-800">
        <CardHeader className="flex flex-row items-center justify-between">
          <div className="flex items-center gap-2">
            <Receipt size={18} className="text-yellow-400" />
            <CardTitle className="text-white text-base">
              {gastosFiltrados.length} gasto{gastosFiltrados.length !== 1 ? "s" : ""}
              {mesGastos ? ` de ${mesLabel(mesGastos)}` : " registrados"}
            </CardTitle>
          </div>
          {gastosFiltrados.length > 0 && (
            <p className="text-sm text-zinc-400">
              Total: <span className="text-blue-400 font-semibold">{COP(total)}</span>
            </p>
          )}
        </CardHeader>
        <CardContent className="p-0">
          {gastosFiltrados.length === 0 && (
            <div className="px-6 py-8 text-center space-y-3">
              <p className="text-zinc-500 text-sm">{mesGastos ? `Sin gastos en ${mesLabel(mesGastos)}.` : "Aún no hay gastos administrativos."}</p>
              <Button variant="outline" size="sm" onClick={() => setOpen(true)}
                className="border-zinc-700 text-zinc-300 hover:bg-zinc-800">
                <Plus size={14} className="mr-1" /> Registrar el primero
              </Button>
            </div>
          )}
          {gastosFiltrados.length > 0 && (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-zinc-800 hover:bg-transparent">
                    <TableHead className="text-zinc-400">Fecha</TableHead>
                    <TableHead className="text-zinc-400">Descripción</TableHead>
                    <TableHead className="text-zinc-400">Categoría</TableHead>
                    <TableHead className="text-zinc-400">Monto</TableHead>
                    <TableHead className="sticky right-0 bg-zinc-900" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {gastosFiltrados.map((g) => (
                    <TableRow key={g.id} className="border-zinc-800">
                      <TableCell className="text-zinc-400 whitespace-nowrap">{formatFecha(g.fecha)}</TableCell>
                      <TableCell className="text-white font-medium max-w-xs">{g.descripcion}</TableCell>
                      <TableCell>
                        <Badge className={categoriaColor[g.categoria ?? "otro"] ?? categoriaColor.otro}>
                          {categoriaAdminLabel[g.categoria ?? "otro"] ?? g.categoria}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-blue-400 font-medium">{COP(g.monto ?? 0)}</TableCell>
                      <TableCell className="sticky right-0 bg-zinc-900">
                        <div className="flex items-center gap-3">
                          <button onClick={() => abrirEditar(g)} className="text-zinc-600 hover:text-yellow-400 transition-colors">
                            <Pencil size={15} />
                          </button>
                          <button onClick={() => eliminar(g)} className="text-zinc-600 hover:text-red-400 transition-colors">
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
