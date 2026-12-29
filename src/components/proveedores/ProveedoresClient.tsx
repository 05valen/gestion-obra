"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { createClient } from "@/lib/supabase/client";
import { Obra, Proveedor } from "@/types";
import { pagoProveedorSchema, parseForInsert, proveedorSchema, metodoPagoLabel } from "@/lib/schemas";
import { COP, hoyLocal } from "@/lib/format";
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
import { Pencil, Plus, Store, Power } from "lucide-react";

export type ProvConSaldo = Proveedor & {
  total_comprado: number;
  total_pagado: number;
  saldo_pendiente: number;
};

type ProvInput = z.input<typeof proveedorSchema>;
type ProvOutput = z.output<typeof proveedorSchema>;
type PagoInput = z.input<typeof pagoProveedorSchema>;
type PagoOutput = z.output<typeof pagoProveedorSchema>;
function saldoBadge(saldo: number) {
  if (saldo <= 0) return <Badge className="bg-green-700 text-white">Al día</Badge>;
  return <Badge className="bg-yellow-700 text-white">Debe {COP(saldo)}</Badge>;
}

function PagoDialog({
  proveedor, obras, onSaved,
}: {
  proveedor: ProvConSaldo;
  obras: Pick<Obra, "id" | "nombre">[];
  onSaved: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const supabase = createClient();
  const form = useForm<PagoInput, unknown, PagoOutput>({ resolver: zodResolver(pagoProveedorSchema) });

  async function onSubmit(data: PagoOutput) {
    setSaving(true);
    const row = parseForInsert(pagoProveedorSchema, data);
    const { error } = await supabase.from("pagos_proveedor").insert({ ...row, proveedor_id: proveedor.id });
    setSaving(false);
    if (error) {
      toast.error("No se pudo guardar: " + error.message);
      return;
    }
    toast.success("Pago registrado");
    setOpen(false);
    form.reset();
    onSaved();
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={<Button size="sm" variant="outline" className="border-zinc-700 text-zinc-300 hover:bg-zinc-800" />}
      >
        <Plus size={14} className="mr-1" /> Pago
      </DialogTrigger>
      <DialogContent className="bg-zinc-900 border-zinc-700 text-white">
        <DialogHeader>
          <DialogTitle>Pago a {proveedor.nombre}</DialogTitle>
        </DialogHeader>
        <p className="text-xs text-zinc-500">Saldo actual: {COP(proveedor.saldo_pendiente)}</p>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 mt-2">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label className="text-zinc-300">Fecha</Label>
              <Input type="date" defaultValue={hoyLocal()} {...form.register("fecha_pago")}
                className="bg-zinc-800 border-zinc-700 text-white" />
            </div>
            <div className="space-y-1">
              <Label className="text-zinc-300">Monto ($)</Label>
              <Input type="number" placeholder="500000" {...form.register("monto")}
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
              <Label className="text-zinc-300">Método</Label>
              <Select onValueChange={(v) => form.setValue("metodo_pago", v as PagoOutput["metodo_pago"])}>
                <SelectTrigger className="bg-zinc-800 border-zinc-700 text-white">
                  <SelectValue placeholder="Seleccionar..." />
                </SelectTrigger>
                <SelectContent className="bg-zinc-800 border-zinc-700 text-white">
                  {Object.entries(metodoPagoLabel).map(([k, l]) => (
                    <SelectItem key={k} value={k}>{l}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1">
            <Label className="text-zinc-300">Notas (opcional)</Label>
            <Input placeholder="Abono factura 123" {...form.register("notas")}
              className="bg-zinc-800 border-zinc-700 text-white" />
          </div>
          <Button type="submit" disabled={saving}
            className="w-full bg-yellow-500 hover:bg-yellow-400 text-black font-semibold">
            {saving ? "Guardando..." : "Guardar pago"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function ProveedoresClient({
  initialProveedores,
  obras,
}: {
  initialProveedores: ProvConSaldo[];
  obras: Pick<Obra, "id" | "nombre">[];
}) {
  const [proveedores, setProveedores] = useState<ProvConSaldo[]>(initialProveedores);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<ProvConSaldo | null>(null);
  const [saving, setSaving] = useState(false);
  const supabase = createClient();

  const form = useForm<ProvInput, unknown, ProvOutput>({ resolver: zodResolver(proveedorSchema) });

  function abrirEditar(p: ProvConSaldo) {
    setEditing(p);
    form.reset({ nombre: p.nombre, contacto: p.contacto ?? "", ciudad: p.ciudad ?? "" });
    setOpen(true);
  }

  function cerrarDialog(v: boolean) {
    setOpen(v);
    if (!v) {
      setEditing(null);
      form.reset();
    }
  }

  async function cargar() {
    const [p, s] = await Promise.all([
      supabase.from("proveedores").select("*").order("nombre"),
      supabase.from("v_proveedor_saldos").select("*"),
    ]);
    if (p.error || s.error) {
      toast.error("No se pudo refrescar la lista");
      return;
    }
    const saldos = new Map((s.data ?? []).map((x) => [x.proveedor_id, x]));
    setProveedores(
      (p.data ?? []).map((prov) => ({
        ...prov,
        total_comprado: saldos.get(prov.id)?.total_comprado ?? 0,
        total_pagado: saldos.get(prov.id)?.total_pagado ?? 0,
        saldo_pendiente: saldos.get(prov.id)?.saldo_pendiente ?? 0,
      }))
    );
  }

  async function onSubmit(data: ProvOutput) {
    setSaving(true);
    const row = parseForInsert(proveedorSchema, data);
    const { error } = editing
      ? await supabase.from("proveedores").update(row).eq("id", editing.id)
      : await supabase.from("proveedores").insert(row);
    setSaving(false);
    if (error) {
      toast.error("No se pudo guardar: " + error.message);
      return;
    }
    toast.success(editing ? "Proveedor actualizado" : "Proveedor creado");
    cerrarDialog(false);
    cargar();
  }

  async function toggleActivo(p: ProvConSaldo) {
    const { error } = await supabase.from("proveedores").update({ activo: !p.activo }).eq("id", p.id);
    if (error) {
      toast.error("No se pudo actualizar: " + error.message);
      return;
    }
    setProveedores((prev) => prev.map((x) => (x.id === p.id ? { ...x, activo: !p.activo } : x)));
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Dialog open={open} onOpenChange={cerrarDialog}>
          <DialogTrigger
            render={<Button className="bg-yellow-500 hover:bg-yellow-400 text-black font-semibold" />}
          >
            <Plus size={16} className="mr-2" /> Nuevo proveedor
          </DialogTrigger>
          <DialogContent className="bg-zinc-900 border-zinc-700 text-white">
            <DialogHeader>
              <DialogTitle>{editing ? "Editar proveedor" : "Nuevo proveedor"}</DialogTitle>
            </DialogHeader>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 mt-2">
              <div className="space-y-1">
                <Label className="text-zinc-300">Nombre</Label>
                <Input placeholder="Ferretería El Constructor" {...form.register("nombre")}
                  className="bg-zinc-800 border-zinc-700 text-white" />
                {form.formState.errors.nombre && (
                  <p className="text-red-400 text-xs">{form.formState.errors.nombre.message}</p>
                )}
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label className="text-zinc-300">Contacto</Label>
                  <Input placeholder="3104567890" {...form.register("contacto")}
                    className="bg-zinc-800 border-zinc-700 text-white" />
                </div>
                <div className="space-y-1">
                  <Label className="text-zinc-300">Ciudad</Label>
                  <Input placeholder="Medellín" {...form.register("ciudad")}
                    className="bg-zinc-800 border-zinc-700 text-white" />
                </div>
              </div>
              <Button type="submit" disabled={saving}
                className="w-full bg-yellow-500 hover:bg-yellow-400 text-black font-semibold">
                {saving ? "Guardando..." : editing ? "Guardar cambios" : "Guardar proveedor"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card className="bg-zinc-900 border-zinc-800">
        <CardHeader className="flex flex-row items-center gap-2">
          <Store size={18} className="text-yellow-400" />
          <CardTitle className="text-white text-base">
            Cuentas por pagar — {proveedores.filter((p) => p.saldo_pendiente > 0).length} con saldo
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {proveedores.length === 0 && (
            <div className="px-6 py-8 text-center space-y-3">
              <p className="text-zinc-500 text-sm">Aún no hay proveedores.</p>
              <Button variant="outline" size="sm" onClick={() => setOpen(true)}
                className="border-zinc-700 text-zinc-300 hover:bg-zinc-800">
                <Plus size={14} className="mr-1" /> Crear el primero
              </Button>
            </div>
          )}
          {proveedores.length > 0 && (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-zinc-800 hover:bg-transparent">
                    <TableHead className="text-zinc-400">Proveedor</TableHead>
                    <TableHead className="text-zinc-400">Contacto</TableHead>
                    <TableHead className="text-zinc-400">Comprado</TableHead>
                    <TableHead className="text-zinc-400">Pagado</TableHead>
                    <TableHead className="text-zinc-400">Saldo</TableHead>
                    <TableHead className="text-zinc-400">Estado</TableHead>
                    <TableHead className="sticky right-0 bg-zinc-900" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {proveedores.map((p) => (
                    <TableRow key={p.id} className={`border-zinc-800 ${!p.activo ? "opacity-40" : ""}`}>
                      <TableCell className="text-white font-medium">{p.nombre}</TableCell>
                      <TableCell className="text-zinc-400">
                        {[p.contacto, p.ciudad].filter(Boolean).join(" · ") || "—"}
                      </TableCell>
                      <TableCell className="text-zinc-300">{COP(p.total_comprado)}</TableCell>
                      <TableCell className="text-green-400">{COP(p.total_pagado)}</TableCell>
                      <TableCell className={p.saldo_pendiente > 0 ? "text-yellow-400 font-semibold" : "text-zinc-500"}>
                        {COP(p.saldo_pendiente)}
                      </TableCell>
                      <TableCell>{saldoBadge(p.saldo_pendiente)}</TableCell>
                      <TableCell className="sticky right-0 bg-zinc-900">
                        <div className="flex items-center gap-2">
                          <PagoDialog proveedor={p} obras={obras} onSaved={cargar} />
                          <button
                            onClick={() => abrirEditar(p)}
                            title="Editar"
                            className="text-zinc-600 hover:text-yellow-400 transition-colors"
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            onClick={() => toggleActivo(p)}
                            title={p.activo ? "Desactivar" : "Reactivar"}
                            className={`transition-colors ${p.activo ? "text-zinc-600 hover:text-red-400" : "text-zinc-600 hover:text-green-400"}`}
                          >
                            <Power size={15} />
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
      <p className="text-xs text-zinc-600">
        Los proveedores con compras o pagos asociados no se pueden borrar; se desactivan.
      </p>
    </div>
  );
}
