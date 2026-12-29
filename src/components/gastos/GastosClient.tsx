"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { createClient } from "@/lib/supabase/client";
import { GastoAdmin, Obra } from "@/types";
import { categoriaAdminEnum, categoriaAdminLabel, gastoAdminSchema, parseForInsert } from "@/lib/schemas";
import { COP, formatFecha, hoyLocal, toCSV } from "@/lib/format";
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
import { Download, Plus, Receipt, Trash2 } from "lucide-react";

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
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const supabase = createClient();

  const form = useForm<FormInput, unknown, FormOutput>({ resolver: zodResolver(gastoAdminSchema) });

  async function onSubmit(data: FormOutput) {
    setSaving(true);
    const row = parseForInsert(gastoAdminSchema, data);
    const { data: nuevo, error } = await supabase.from("gastos_admin").insert(row).select().single();
    setSaving(false);
    if (error) {
      toast.error("No se pudo guardar: " + error.message);
      return;
    }
    if (nuevo) setGastos((prev) => [nuevo, ...prev]);
    toast.success("Gasto registrado");
    setOpen(false);
    form.reset();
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

  const total = gastos.reduce((s, g) => s + (g.monto ?? 0), 0);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <Button
          variant="outline" size="sm"
          className="border-zinc-700 text-zinc-300 hover:bg-zinc-800"
          disabled={gastos.length === 0}
          onClick={() =>
            toCSV(
              ["Fecha", "Descripción", "Categoría", "Monto"],
              gastos.map((g) => [g.fecha, g.descripcion, categoriaAdminLabel[g.categoria ?? "otro"] ?? g.categoria, g.monto]),
              `gastos-admin-${hoyLocal()}.csv`
            )
          }
        >
          <Download size={14} className="mr-2" /> CSV
        </Button>

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger
            render={<Button className="bg-yellow-500 hover:bg-yellow-400 text-black font-semibold" />}
          >
            <Plus size={16} className="mr-2" /> Registrar gasto
          </DialogTrigger>
          <DialogContent className="bg-zinc-900 border-zinc-700 text-white">
            <DialogHeader>
              <DialogTitle>Nuevo gasto administrativo</DialogTitle>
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
                  <Select onValueChange={(v) => form.setValue("categoria", v as z.infer<typeof categoriaAdminEnum>)}>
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
                  <Select onValueChange={(v) => form.setValue("obra_id", v as string)}>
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
                  <Input type="date" defaultValue={hoyLocal()} {...form.register("fecha")}
                    className="bg-zinc-800 border-zinc-700 text-white" />
                </div>
              </div>
              <Button type="submit" disabled={saving}
                className="w-full bg-yellow-500 hover:bg-yellow-400 text-black font-semibold">
                {saving ? "Guardando..." : "Guardar gasto"}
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
              {gastos.length} gasto{gastos.length !== 1 ? "s" : ""} registrado{gastos.length !== 1 ? "s" : ""}
            </CardTitle>
          </div>
          {gastos.length > 0 && (
            <p className="text-sm text-zinc-400">
              Total: <span className="text-blue-400 font-semibold">{COP(total)}</span>
            </p>
          )}
        </CardHeader>
        <CardContent className="p-0">
          {gastos.length === 0 && (
            <div className="px-6 py-8 text-center space-y-3">
              <p className="text-zinc-500 text-sm">Aún no hay gastos administrativos.</p>
              <Button variant="outline" size="sm" onClick={() => setOpen(true)}
                className="border-zinc-700 text-zinc-300 hover:bg-zinc-800">
                <Plus size={14} className="mr-1" /> Registrar el primero
              </Button>
            </div>
          )}
          {gastos.length > 0 && (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-zinc-800 hover:bg-transparent">
                    <TableHead className="text-zinc-400">Fecha</TableHead>
                    <TableHead className="text-zinc-400">Descripción</TableHead>
                    <TableHead className="text-zinc-400">Categoría</TableHead>
                    <TableHead className="text-zinc-400">Monto</TableHead>
                    <TableHead />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {gastos.map((g) => (
                    <TableRow key={g.id} className="border-zinc-800">
                      <TableCell className="text-zinc-400 whitespace-nowrap">{formatFecha(g.fecha)}</TableCell>
                      <TableCell className="text-white font-medium max-w-xs">{g.descripcion}</TableCell>
                      <TableCell>
                        <Badge className={categoriaColor[g.categoria ?? "otro"] ?? categoriaColor.otro}>
                          {categoriaAdminLabel[g.categoria ?? "otro"] ?? g.categoria}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-blue-400 font-medium">{COP(g.monto ?? 0)}</TableCell>
                      <TableCell>
                        <button onClick={() => eliminar(g)} className="text-zinc-600 hover:text-red-400 transition-colors">
                          <Trash2 size={15} />
                        </button>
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
