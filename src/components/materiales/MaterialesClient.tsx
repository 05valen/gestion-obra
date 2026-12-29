"use client";

import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { createClient } from "@/lib/supabase/client";
import { Material, Obra, Proveedor } from "@/types";
import { materialSchema, parseForInsert } from "@/lib/schemas";
import { COP, formatFecha, hoyLocal, toCSV } from "@/lib/format";
import { MesSelector, mesKey, mesLabel, mesesDe } from "@/components/MesSelector";
import { toast } from "@/lib/toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { Download, Package, Pencil, Plus, Trash2 } from "lucide-react";

type FormInput = z.input<typeof materialSchema>;
type FormOutput = z.output<typeof materialSchema>;

export default function MaterialesClient({
  initialMateriales,
  proveedores,
  obras,
}: {
  initialMateriales: Material[];
  proveedores: Proveedor[];
  obras: Pick<Obra, "id" | "nombre">[];
}) {
  const [materiales, setMateriales] = useState<Material[]>(initialMateriales);
  const [mesFiltro, setMesFiltro] = useState(mesKey());
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Material | null>(null);
  const [saving, setSaving] = useState(false);
  const supabase = createClient();

  const form = useForm<FormInput, unknown, FormOutput>({ resolver: zodResolver(materialSchema) });

  function abrirEditar(m: Material) {
    setEditing(m);
    form.reset({
      nombre: m.nombre,
      cantidad: m.cantidad ?? undefined,
      precio_unitario: m.precio_unitario ?? undefined,
      obra_id: m.obra_id ?? "",
      proveedor_id: m.proveedor_id,
      fecha_compra: m.fecha_compra ?? hoyLocal(),
      factura_a: m.factura_a ?? "",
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
    const row = parseForInsert(materialSchema, data);
    const q = editing
      ? supabase.from("materiales").update(row).eq("id", editing.id).select("*, proveedores(nombre)").single()
      : supabase.from("materiales").insert(row).select("*, proveedores(nombre)").single();
    const { data: nuevo, error } = await q;
    setSaving(false);
    if (error) {
      toast.error("No se pudo guardar: " + error.message);
      return;
    }
    if (nuevo) {
      setMateriales((prev) =>
        editing ? prev.map((x) => (x.id === editing.id ? nuevo : x)) : [nuevo, ...prev]
      );
    }
    toast.success(editing ? "Compra actualizada" : "Material registrado");
    cerrarDialog(false);
  }

  async function eliminar(m: Material) {
    if (!confirm(`¿Eliminar "${m.nombre}"?`)) return;
    const { error } = await supabase.from("materiales").delete().eq("id", m.id);
    if (error) {
      toast.error("No se pudo eliminar: " + error.message);
      return;
    }
    setMateriales((prev) => prev.filter((x) => x.id !== m.id));
    toast.success("Material eliminado");
  }

  const mesesMateriales = mesesDe(materiales.map((m) => m.fecha_compra));
  const materialesFiltrados = mesFiltro ? materiales.filter((m) => mesKey(m.fecha_compra) === mesFiltro) : materiales;
  const total = materialesFiltrados.reduce((s, m) => s + (m.cantidad ?? 0) * (m.precio_unitario ?? 0), 0);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <MesSelector meses={mesesMateriales} value={mesFiltro} onChange={setMesFiltro} />
          <Button
            variant="outline" size="sm"
            className="border-zinc-700 text-zinc-300 hover:bg-zinc-800"
            disabled={materialesFiltrados.length === 0}
            onClick={() =>
              toCSV(
                ["Fecha", "Material", "Cantidad", "Precio unit.", "Total", "Proveedor", "Facturado a"],
                materialesFiltrados.map((m) => [
                  m.fecha_compra, m.nombre, m.cantidad, m.precio_unitario,
                  (m.cantidad ?? 0) * (m.precio_unitario ?? 0),
                  m.proveedores?.nombre ?? "", m.factura_a,
                ]),
                `materiales-${mesFiltro || hoyLocal()}.csv`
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
            <Plus size={16} className="mr-2" /> Registrar compra
          </DialogTrigger>
          <DialogContent className="bg-zinc-900 border-zinc-700 text-white">
            <DialogHeader>
              <DialogTitle>{editing ? "Editar compra" : "Nueva compra de material"}</DialogTitle>
            </DialogHeader>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 mt-2">
              <div className="space-y-1">
                <Label className="text-zinc-300">Material</Label>
                <Input
                  placeholder="Cemento 50kg"
                  {...form.register("nombre")}
                  className="bg-zinc-800 border-zinc-700 text-white"
                />
                {form.formState.errors.nombre && (
                  <p className="text-red-400 text-xs">{form.formState.errors.nombre.message}</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label className="text-zinc-300">Cantidad</Label>
                  <Input type="number" step="any" placeholder="10" {...form.register("cantidad")}
                    className="bg-zinc-800 border-zinc-700 text-white" />
                  {form.formState.errors.cantidad && (
                    <p className="text-red-400 text-xs">{form.formState.errors.cantidad.message}</p>
                  )}
                </div>
                <div className="space-y-1">
                  <Label className="text-zinc-300">Precio unitario ($)</Label>
                  <Input type="number" placeholder="32000" {...form.register("precio_unitario")}
                    className="bg-zinc-800 border-zinc-700 text-white" />
                  {form.formState.errors.precio_unitario && (
                    <p className="text-red-400 text-xs">{form.formState.errors.precio_unitario.message}</p>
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
                  <Label className="text-zinc-300">Proveedor (opcional)</Label>
                  <Select value={useWatch({ control: form.control, name: "proveedor_id" }) || null} onValueChange={(v) => form.setValue("proveedor_id", v as string)}>
                    <SelectTrigger className="bg-zinc-800 border-zinc-700 text-white">
                      <SelectValue placeholder="Seleccionar..." />
                    </SelectTrigger>
                    <SelectContent className="bg-zinc-800 border-zinc-700 text-white">
                      {proveedores.map((p) => (
                        <SelectItem key={p.id} value={p.id}>{p.nombre}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label className="text-zinc-300">Fecha de compra</Label>
                  <Input type="date" {...form.register("fecha_compra")}
                    className="bg-zinc-800 border-zinc-700 text-white" />
                </div>
                <div className="space-y-1">
                  <Label className="text-zinc-300">Facturado a</Label>
                  <Input placeholder="Natural / Empresa" {...form.register("factura_a")}
                    className="bg-zinc-800 border-zinc-700 text-white" />
                </div>
              </div>

              <Button type="submit" disabled={saving}
                className="w-full bg-yellow-500 hover:bg-yellow-400 text-black font-semibold">
                {saving ? "Guardando..." : editing ? "Guardar cambios" : "Guardar compra"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card className="bg-zinc-900 border-zinc-800">
        <CardHeader className="flex flex-row items-center justify-between">
          <div className="flex items-center gap-2">
            <Package size={18} className="text-yellow-400" />
            <CardTitle className="text-white text-base">
              {materialesFiltrados.length} compra{materialesFiltrados.length !== 1 ? "s" : ""}
              {mesFiltro ? ` de ${mesLabel(mesFiltro)}` : " registradas"}
            </CardTitle>
          </div>
          {materialesFiltrados.length > 0 && (
            <p className="text-sm text-zinc-400">
              Total: <span className="text-yellow-400 font-semibold">{COP(total)}</span>
            </p>
          )}
        </CardHeader>
        <CardContent className="p-0">
          {materialesFiltrados.length === 0 && (
            <div className="px-6 py-8 text-center space-y-3">
              <p className="text-zinc-500 text-sm">{mesFiltro ? `Sin compras en ${mesLabel(mesFiltro)}.` : "Aún no hay compras registradas."}</p>
              <Button variant="outline" size="sm" onClick={() => setOpen(true)}
                className="border-zinc-700 text-zinc-300 hover:bg-zinc-800">
                <Plus size={14} className="mr-1" /> Registrar la primera
              </Button>
            </div>
          )}
          {materialesFiltrados.length > 0 && (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-zinc-800 hover:bg-transparent">
                    <TableHead className="text-zinc-400">Fecha</TableHead>
                    <TableHead className="text-zinc-400">Material</TableHead>
                    <TableHead className="text-zinc-400">Cant.</TableHead>
                    <TableHead className="text-zinc-400">P. unitario</TableHead>
                    <TableHead className="text-zinc-400">Total</TableHead>
                    <TableHead className="text-zinc-400">Proveedor</TableHead>
                    <TableHead className="sticky right-0 bg-zinc-900" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {materialesFiltrados.map((m) => (
                    <TableRow key={m.id} className="border-zinc-800">
                      <TableCell className="text-zinc-400 whitespace-nowrap">{formatFecha(m.fecha_compra)}</TableCell>
                      <TableCell className="text-white font-medium">{m.nombre}</TableCell>
                      <TableCell className="text-zinc-300">{m.cantidad}</TableCell>
                      <TableCell className="text-zinc-300">{COP(m.precio_unitario ?? 0)}</TableCell>
                      <TableCell className="text-yellow-400 font-medium">
                        {COP((m.cantidad ?? 0) * (m.precio_unitario ?? 0))}
                      </TableCell>
                      <TableCell className="text-zinc-400">{m.proveedores?.nombre ?? "—"}</TableCell>
                      <TableCell className="sticky right-0 bg-zinc-900">
                        <div className="flex items-center gap-3">
                          <button onClick={() => abrirEditar(m)} className="text-zinc-600 hover:text-yellow-400 transition-colors">
                            <Pencil size={15} />
                          </button>
                          <button onClick={() => eliminar(m)} className="text-zinc-600 hover:text-red-400 transition-colors">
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
