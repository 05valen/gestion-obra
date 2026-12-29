"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { createClient } from "@/lib/supabase/client";
import { NominaEstado, NominaPago } from "@/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Download, Pencil, Plus, ChevronDown, ChevronRight, Banknote, Trash2 } from "lucide-react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { COP, formatFecha } from "@/lib/format";

const pagoSchema = z.object({
  fecha_pago: z.string().min(1, "Requerido"),
  monto: z.coerce.number().positive("Debe ser mayor a 0"),
  trabajo_realizado: z.string().min(1, "Describe qué avanzó"),
  periodo_desde: z.string().optional(),
  periodo_hasta: z.string().optional(),
});
type PagoFormInput = z.input<typeof pagoSchema>;
type PagoFormOutput = z.output<typeof pagoSchema>;

function estadoBadge(estado: NominaEstado) {
  if (!estado.presupuesto_inicial) return <Badge variant="outline" className="text-zinc-400">Sin presupuesto</Badge>;
  if (estado.saldo_pendiente <= 0) return <Badge className="bg-green-700 text-white">Saldado</Badge>;
  if (estado.total_pagado === 0) return <Badge className="bg-red-800 text-white">Sin pagos</Badge>;
  return <Badge className="bg-yellow-700 text-white">Parcial</Badge>;
}

function downloadPDF(estados: NominaEstado[]) {
  const doc = new jsPDF();
  const fecha = new Date().toLocaleDateString("es-CO");
  const totalPresupuesto = estados.reduce((s, e) => s + (e.presupuesto_inicial ?? 0), 0);
  const totalPagado = estados.reduce((s, e) => s + e.total_pagado, 0);
  const totalSaldo = estados.reduce((s, e) => s + e.saldo_pendiente, 0);

  // Header
  doc.setFontSize(16);
  doc.setTextColor(30, 30, 30);
  doc.text("ESTADO DE CUENTA — NÓMINA DE OBRA", 14, 18);
  doc.setFontSize(9);
  doc.setTextColor(120, 120, 120);
  doc.text(`Generado: ${fecha}`, 14, 25);

  // Resumen totales
  doc.setFontSize(11);
  doc.setTextColor(30, 30, 30);
  doc.text("Resumen General", 14, 35);

  autoTable(doc, {
    startY: 39,
    head: [["Concepto", "Valor"]],
    body: [
      ["Presupuesto total nómina", COP(totalPresupuesto)],
      ["Total pagado", COP(totalPagado)],
      ["Saldo pendiente", COP(totalSaldo)],
    ],
    theme: "grid",
    styles: { fontSize: 9 },
    headStyles: { fillColor: [39, 39, 42], textColor: 255 },
    columnStyles: { 1: { halign: "right" } },
    margin: { left: 14, right: 14 },
  });

  // Estado por trabajador
  const afterSummary = (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10;
  doc.setFontSize(11);
  doc.text("Estado de cuenta por trabajador", 14, afterSummary);

  autoTable(doc, {
    startY: afterSummary + 4,
    head: [["Nombre", "Rol", "Presupuesto", "Pagado", "Saldo", "Estado"]],
    body: estados.map((e) => {
      const estado =
        !e.presupuesto_inicial ? "Sin presupuesto"
        : e.saldo_pendiente <= 0 ? "Saldado"
        : e.total_pagado === 0 ? "Sin pagos"
        : "Parcial";
      return [
        e.nombre,
        (e.rol ?? "").replace("_", " "),
        COP(e.presupuesto_inicial ?? 0),
        COP(e.total_pagado),
        COP(e.saldo_pendiente),
        estado,
      ];
    }),
    theme: "striped",
    styles: { fontSize: 8 },
    headStyles: { fillColor: [39, 39, 42], textColor: 255 },
    columnStyles: {
      2: { halign: "right" },
      3: { halign: "right" },
      4: { halign: "right" },
    },
    margin: { left: 14, right: 14 },
  });

  // Detalle de pagos por trabajador
  for (const e of estados) {
    if (e.pagos.length === 0) continue;

    doc.addPage();
    doc.setFontSize(12);
    doc.setTextColor(30, 30, 30);
    doc.text(`Detalle de pagos — ${e.nombre}`, 14, 18);
    doc.setFontSize(9);
    doc.setTextColor(120, 120, 120);
    doc.text(`${(e.rol ?? "").replace("_", " ")} · Presupuesto: ${COP(e.presupuesto_inicial ?? 0)} · Saldo: ${COP(e.saldo_pendiente)}`, 14, 25);

    autoTable(doc, {
      startY: 30,
      head: [["Fecha", "Trabajo realizado", "Periodo", "Monto"]],
      body: e.pagos.map((p) => [
        formatFecha(p.fecha_pago),
        p.trabajo_realizado ?? "—",
        p.periodo_desde && p.periodo_hasta ? `${p.periodo_desde} → ${p.periodo_hasta}` : "—",
        COP(p.monto),
      ]),
      foot: [["", "", "TOTAL PAGADO", COP(e.total_pagado)]],
      theme: "striped",
      styles: { fontSize: 8 },
      headStyles: { fillColor: [39, 39, 42], textColor: 255 },
      footStyles: { fillColor: [245, 245, 245], textColor: 30, fontStyle: "bold" },
      columnStyles: { 3: { halign: "right" } },
      margin: { left: 14, right: 14 },
    });
  }

  doc.save(`nomina-${new Date().toISOString().slice(0, 10)}.pdf`);
}

/** Estado de cuenta individual del trabajador — para entregarle */
function pdfTrabajador(e: NominaEstado) {
  const doc = new jsPDF();
  const fecha = new Date().toLocaleDateString("es-CO");

  doc.setFontSize(16);
  doc.setTextColor(30, 30, 30);
  doc.text("ESTADO DE CUENTA — PAGO DE NÓMINA", 14, 18);
  doc.setFontSize(9);
  doc.setTextColor(120, 120, 120);
  doc.text(`Generado: ${fecha}`, 14, 25);

  autoTable(doc, {
    startY: 32,
    head: [["Trabajador", "Rol", "Presupuesto", "Total pagado", "Saldo"]],
    body: [[
      e.nombre,
      (e.rol ?? "").replace("_", " "),
      COP(e.presupuesto_inicial ?? 0),
      COP(e.total_pagado),
      COP(e.saldo_pendiente),
    ]],
    theme: "grid",
    styles: { fontSize: 9 },
    headStyles: { fillColor: [39, 39, 42], textColor: 255 },
    columnStyles: { 2: { halign: "right" }, 3: { halign: "right" }, 4: { halign: "right" } },
    margin: { left: 14, right: 14 },
  });

  autoTable(doc, {
    startY: (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8,
    head: [["Fecha", "Trabajo realizado", "Periodo", "Monto"]],
    body: e.pagos.length === 0
      ? [["—", "Sin pagos registrados", "—", COP(0)]]
      : e.pagos.map((p) => [
          formatFecha(p.fecha_pago),
          p.trabajo_realizado ?? "—",
          p.periodo_desde && p.periodo_hasta ? `${p.periodo_desde} → ${p.periodo_hasta}` : "—",
          COP(p.monto),
        ]),
    foot: [["", "", "TOTAL PAGADO", COP(e.total_pagado)]],
    theme: "striped",
    styles: { fontSize: 8 },
    headStyles: { fillColor: [39, 39, 42], textColor: 255 },
    footStyles: { fillColor: [245, 245, 245], textColor: 30, fontStyle: "bold" },
    columnStyles: { 3: { halign: "right" } },
    margin: { left: 14, right: 14 },
  });

  doc.save(`nomina-${e.nombre.toLowerCase().replace(/\s+/g, "-")}-${new Date().toISOString().slice(0, 10)}.pdf`);
}

function PagoFormDialog({
  personalId,
  obraId,
  nombre,
  pago,
  onSuccess,
}: {
  personalId: string;
  obraId: string;
  nombre: string;
  pago?: NominaPago;
  onSuccess: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const supabase = createClient();

  const form = useForm<PagoFormInput, unknown, PagoFormOutput>({ resolver: zodResolver(pagoSchema) });

  function abrir(v: boolean) {
    setOpen(v);
    if (v) {
      form.reset(pago ? {
        fecha_pago: pago.fecha_pago ?? "",
        monto: pago.monto,
        trabajo_realizado: pago.trabajo_realizado ?? "",
        periodo_desde: pago.periodo_desde ?? "",
        periodo_hasta: pago.periodo_hasta ?? "",
      } : {});
    }
  }

  async function onSubmit(data: PagoFormOutput) {
    setLoading(true);
    if (pago) {
      await supabase.from("nomina_pagos").update(data).eq("id", pago.id);
    } else {
      await supabase.from("nomina_pagos").insert({
        personal_id: personalId,
        obra_id: obraId,
        ...data,
      });
    }
    setLoading(false);
    setOpen(false);
    form.reset();
    onSuccess();
  }

  return (
    <Dialog open={open} onOpenChange={abrir}>
      <DialogTrigger
        render={pago
          ? <button className="text-zinc-600 hover:text-yellow-400 transition-colors" title="Editar pago" />
          : <Button size="sm" variant="outline" className="border-zinc-700 text-zinc-300 hover:bg-zinc-800" />
        }
      >
        {pago ? <Pencil size={13} /> : <><Plus size={14} className="mr-1" /> Registrar pago</>}
      </DialogTrigger>
      <DialogContent className="bg-zinc-900 border-zinc-700 text-white">
        <DialogHeader>
          <DialogTitle>{pago ? "Editar pago" : `Pago a ${nombre}`}</DialogTitle>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 mt-2">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label className="text-zinc-300">Fecha de pago</Label>
              <Input type="date" {...form.register("fecha_pago")} className="bg-zinc-800 border-zinc-700 text-white" />
              {form.formState.errors.fecha_pago && (
                <p className="text-red-400 text-xs">{form.formState.errors.fecha_pago.message}</p>
              )}
            </div>
            <div className="space-y-1">
              <Label className="text-zinc-300">Monto ($)</Label>
              <Input type="number" placeholder="500000" {...form.register("monto")} className="bg-zinc-800 border-zinc-700 text-white" />
              {form.formState.errors.monto && (
                <p className="text-red-400 text-xs">{form.formState.errors.monto.message}</p>
              )}
            </div>
          </div>
          <div className="space-y-1">
            <Label className="text-zinc-300">¿Qué avanzó? (trabajo realizado)</Label>
            <Textarea
              placeholder="Ej: Pañete fachada norte, instalación tuberías piso 2..."
              {...form.register("trabajo_realizado")}
              className="bg-zinc-800 border-zinc-700 text-white resize-none"
              rows={3}
            />
            {form.formState.errors.trabajo_realizado && (
              <p className="text-red-400 text-xs">{form.formState.errors.trabajo_realizado.message}</p>
            )}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label className="text-zinc-300">Periodo desde</Label>
              <Input type="date" {...form.register("periodo_desde")} className="bg-zinc-800 border-zinc-700 text-white" />
            </div>
            <div className="space-y-1">
              <Label className="text-zinc-300">Periodo hasta</Label>
              <Input type="date" {...form.register("periodo_hasta")} className="bg-zinc-800 border-zinc-700 text-white" />
            </div>
          </div>
          <Button type="submit" disabled={loading} className="w-full bg-yellow-500 hover:bg-yellow-400 text-black font-semibold">
            {loading ? "Guardando..." : pago ? "Guardar cambios" : "Guardar pago"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function TrabajadorRow({ estado, onRefresh }: { estado: NominaEstado; onRefresh: () => void }) {
  const [expanded, setExpanded] = useState(false);
  const supabase = createClient();

  async function eliminarPago(p: NominaPago) {
    if (!confirm(`¿Eliminar el pago de ${COP(p.monto)} del ${formatFecha(p.fecha_pago)}?`)) return;
    const { error } = await supabase.from("nomina_pagos").delete().eq("id", p.id);
    if (error) return;
    onRefresh();
  }
  const porcentaje = estado.presupuesto_inicial
    ? Math.min((estado.total_pagado / estado.presupuesto_inicial) * 100, 100)
    : 0;

  return (
    <>
      <TableRow
        className="border-zinc-800 cursor-pointer hover:bg-zinc-800/50"
        onClick={() => setExpanded(!expanded)}
      >
        <TableCell className="w-4">
          {expanded ? <ChevronDown size={14} className="text-zinc-500" /> : <ChevronRight size={14} className="text-zinc-500" />}
        </TableCell>
        <TableCell className="font-medium text-white">{estado.nombre}</TableCell>
        <TableCell className="text-zinc-400 capitalize">{(estado.rol ?? "").replace("_", " ")}</TableCell>
        <TableCell className="text-zinc-300">{COP(estado.presupuesto_inicial ?? 0)}</TableCell>
        <TableCell className="text-green-400">{COP(estado.total_pagado)}</TableCell>
        <TableCell className={estado.saldo_pendiente > 0 ? "text-yellow-400 font-semibold" : "text-zinc-500"}>
          {COP(estado.saldo_pendiente)}
        </TableCell>
        <TableCell>{estadoBadge(estado)}</TableCell>
        <TableCell onClick={(e) => e.stopPropagation()}>
          <div className="flex items-center justify-end gap-3">
            <button
              onClick={() => pdfTrabajador(estado)}
              className="text-zinc-600 hover:text-yellow-400 transition-colors"
              title="Descargar estado de cuenta"
            >
              <Download size={15} />
            </button>
            <PagoFormDialog
              personalId={estado.id}
              obraId={estado.obra_id ?? ""}
              nombre={estado.nombre}
              onSuccess={onRefresh}
            />
          </div>
        </TableCell>
      </TableRow>

      {/* Barra de progreso de pago */}
      {expanded && (
        <TableRow className="border-zinc-800 bg-zinc-900/50">
          <TableCell colSpan={8} className="py-0 pb-4">
            <div className="px-4 pt-3 space-y-3">
              <div className="space-y-1">
                <div className="flex justify-between text-xs text-zinc-500 mb-1">
                  <span>Pagado {porcentaje.toFixed(0)}%</span>
                  <span>Saldo {(100 - porcentaje).toFixed(0)}%</span>
                </div>
                <div className="w-full bg-zinc-700 rounded-full h-2">
                  <div
                    className="bg-yellow-500 h-2 rounded-full transition-all"
                    style={{ width: `${porcentaje}%` }}
                  />
                </div>
              </div>

              {estado.pagos.length === 0 ? (
                <p className="text-zinc-500 text-sm">Sin pagos registrados.</p>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-zinc-500 border-b border-zinc-800">
                      <th className="text-left pb-2 font-normal">Fecha</th>
                      <th className="text-left pb-2 font-normal">Trabajo realizado</th>
                      <th className="text-left pb-2 font-normal">Periodo</th>
                      <th className="text-right pb-2 font-normal">Monto</th>
                      <th className="w-16 pb-2" />
                    </tr>
                  </thead>
                  <tbody>
                    {estado.pagos.map((p) => (
                      <tr key={p.id} className="border-b border-zinc-800/50">
                        <td className="py-2 text-zinc-400">{formatFecha(p.fecha_pago)}</td>
                        <td className="py-2 text-zinc-300 max-w-xs">{p.trabajo_realizado ?? "—"}</td>
                        <td className="py-2 text-zinc-500 text-xs">
                          {p.periodo_desde && p.periodo_hasta
                            ? `${p.periodo_desde} → ${p.periodo_hasta}`
                            : "—"}
                        </td>
                        <td className="py-2 text-green-400 text-right font-medium">{COP(p.monto)}</td>
                        <td className="py-2">
                          <div className="flex items-center justify-end gap-3">
                            <PagoFormDialog
                              personalId={estado.id}
                              obraId={estado.obra_id ?? ""}
                              nombre={estado.nombre}
                              pago={p}
                              onSuccess={onRefresh}
                            />
                            <button onClick={() => eliminarPago(p)} className="text-zinc-600 hover:text-red-400 transition-colors">
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </TableCell>
        </TableRow>
      )}
    </>
  );
}

export default function NominaClient({
  initialEstados,
}: {
  initialEstados: NominaEstado[];
}) {
  const [estados, setEstados] = useState<NominaEstado[]>(initialEstados);
  const supabase = createClient();

  async function refresh() {
    const { data: personal } = await supabase
      .from("personal")
      .select("*, nomina_pagos(*)");

    if (!personal) return;

    const updated: NominaEstado[] = (personal as (NominaEstado & { nomina_pagos?: NominaPago[] })[]).map((p) => {
      const pagos: NominaPago[] = p.nomina_pagos ?? [];
      const total_pagado = pagos.reduce((s, x) => s + (x.monto ?? 0), 0);
      return {
        ...p,
        pagos,
        total_pagado,
        saldo_pendiente: (p.presupuesto_inicial ?? 0) - total_pagado,
      };
    });
    setEstados(updated);
  }

  const totalPresupuesto = estados.reduce((s, e) => s + (e.presupuesto_inicial ?? 0), 0);
  const totalPagado = estados.reduce((s, e) => s + e.total_pagado, 0);
  const totalSaldo = estados.reduce((s, e) => s + e.saldo_pendiente, 0);

  return (
    <div className="space-y-6">
      {/* Totales */}
      <div className="grid grid-cols-3 gap-4">
        <Card className="bg-zinc-900 border-zinc-800">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs text-zinc-400">Presupuesto total nómina</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xl font-bold text-white">{COP(totalPresupuesto)}</p>
          </CardContent>
        </Card>
        <Card className="bg-zinc-900 border-zinc-800">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs text-zinc-400">Total pagado</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xl font-bold text-green-400">{COP(totalPagado)}</p>
          </CardContent>
        </Card>
        <Card className="bg-zinc-900 border-zinc-800">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs text-zinc-400">Saldo pendiente</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xl font-bold text-yellow-400">{COP(totalSaldo)}</p>
          </CardContent>
        </Card>
      </div>

      {/* Tabla */}
      <Card className="bg-zinc-900 border-zinc-800">
        <CardHeader className="flex flex-row items-center justify-between">
          <div className="flex items-center gap-2">
            <Banknote size={18} className="text-yellow-400" />
            <CardTitle className="text-white text-base">Estado de cuenta por trabajador</CardTitle>
          </div>
          <Button
            onClick={() => downloadPDF(estados)}
            variant="outline"
            size="sm"
            className="border-zinc-700 text-zinc-300 hover:bg-zinc-800"
            disabled={estados.length === 0}
          >
            <Download size={14} className="mr-2" /> Descargar PDF
          </Button>
        </CardHeader>
        <CardContent className="p-0">
          {estados.length === 0 ? (
            <p className="text-zinc-500 text-sm px-6 py-8 text-center">
              No hay personal registrado. Agrega trabajadores en el módulo de Personal.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="border-zinc-800 hover:bg-transparent">
                  <TableHead className="w-4" />
                  <TableHead className="text-zinc-400">Nombre</TableHead>
                  <TableHead className="text-zinc-400">Rol</TableHead>
                  <TableHead className="text-zinc-400">Presupuesto</TableHead>
                  <TableHead className="text-zinc-400">Pagado</TableHead>
                  <TableHead className="text-zinc-400">Saldo</TableHead>
                  <TableHead className="text-zinc-400">Estado</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {estados.map((e) => (
                  <TrabajadorRow key={e.id} estado={e} onRefresh={refresh} />
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
