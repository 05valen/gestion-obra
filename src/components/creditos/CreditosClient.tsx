"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { createClient } from "@/lib/supabase/client";
import { CreditoResumen, PagoCredito } from "@/types";
import { amortizar, CreditoData, normCredito, PagoCalc, tasaMensual } from "@/lib/creditos";
import { creditoSchema, pagoCreditoSchema, parseForInsert } from "@/lib/schemas";
import { COP, formatFecha, hoyLocal } from "@/lib/format";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { toast } from "@/lib/toast";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  ChevronDown, ChevronRight, Download, Landmark, Pencil, Plus, Trash2,
} from "lucide-react";

type Props = {
  initialCreditos: CreditoResumen[];
  initialPagos: PagoCredito[];
};

/** Estado de cuenta del crédito: pagos reales con capital/interés + saldo */
function extractoCreditoPDF(c: CreditoData, calc: PagoCalc[]) {
  const doc = new jsPDF();
  const fecha = new Date().toLocaleDateString("es-CO");
  const reales = calc.filter((p) => !p.proyectado);
  const capitalPagado = reales.reduce((s, p) => s + p.capital, 0);
  const interesPagado = reales.reduce((s, p) => s + p.interes, 0);
  const interesProyectado = calc.filter((p) => p.proyectado).reduce((s, p) => s + p.interes, 0);
  const saldo = reales.length > 0 ? reales[reales.length - 1].saldo : c.monto;

  doc.setFontSize(16);
  doc.setTextColor(30, 30, 30);
  doc.text("ESTADO DE CUENTA — CRÉDITO", 14, 18);
  doc.setFontSize(9);
  doc.setTextColor(120, 120, 120);
  doc.text(`Generado: ${fecha}`, 14, 25);

  autoTable(doc, {
    startY: 32,
    head: [["Concepto", "Detalle"]],
    body: [
      ["Titular", c.titular],
      ["Entidad", c.entidad ?? "—"],
      ["Descripción", c.descripcion],
      ["Monto prestado", COP(c.monto)],
      ["Tasa", `${c.tasa_anual}% E.A. (${(tasaMensual(c.tasa_anual) * 100).toFixed(2)}% mensual)`],
      ["Cuota mensual", `${COP(c.cuota_mensual)} × ${c.total_cuotas} cuotas`],
      ["Fecha de inicio", formatFecha(c.fecha_inicio)],
    ],
    theme: "grid",
    styles: { fontSize: 9 },
    headStyles: { fillColor: [39, 39, 42], textColor: 255 },
    columnStyles: { 0: { fontStyle: "bold", cellWidth: 45 } },
    margin: { left: 14, right: 14 },
  });

  autoTable(doc, {
    startY: (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8,
    head: [["#", "Fecha", "Pagado", "Interés", "Capital", "Saldo"]],
    body: reales.length === 0
      ? [["—", "—", "Sin cuotas pagadas", "—", "—", COP(c.monto)]]
      : reales.map((p, i) => [
          String(i + 1), formatFecha(p.fecha), COP(p.monto),
          COP(Math.round(p.interes)), COP(Math.round(p.capital)), COP(Math.round(p.saldo)),
        ]),
    foot: [
      ["", "", "", "Intereses pagados", COP(Math.round(interesPagado)), ""],
      ["", "", "", "Capital pagado", COP(Math.round(capitalPagado)), ""],
      ["", "", "", "SALDO PENDIENTE", COP(Math.round(saldo)), ""],
      ["", "", "", "Interés por pagar (proy.)", COP(Math.round(interesProyectado)), ""],
    ],
    theme: "striped",
    styles: { fontSize: 8 },
    headStyles: { fillColor: [39, 39, 42], textColor: 255 },
    footStyles: { fillColor: [245, 245, 245], textColor: 30, fontStyle: "bold" },
    columnStyles: { 2: { halign: "right" }, 3: { halign: "right" }, 4: { halign: "right" }, 5: { halign: "right" } },
    margin: { left: 14, right: 14 },
  });

  doc.setFontSize(8);
  doc.setTextColor(150, 150, 150);
  doc.text("Documento generado por Gestión de Obra", 14, 290);
  doc.save(`credito-${c.titular.toLowerCase().replace(/\s+/g, "-")}-${new Date().toISOString().slice(0, 10)}.pdf`);
}

export default function CreditosClient({ initialCreditos, initialPagos }: Props) {
  const [creditos, setCreditos] = useState<CreditoData[]>(initialCreditos.map(normCredito));
  const [pagos, setPagos] = useState<PagoCredito[]>(initialPagos);
  const supabase = createClient();

  async function cargar() {
    const [c, p] = await Promise.all([
      supabase.from("v_creditos_resumen").select("*").order("created_at", { ascending: false }),
      supabase.from("pagos_credito").select("*").order("fecha", { ascending: false }),
    ]);
    if (c.error || p.error) {
      toast.error("No se pudo refrescar");
      return;
    }
    setCreditos((c.data ?? []).map(normCredito));
    setPagos(p.data ?? []);
  }

  async function eliminar(tabla: "creditos" | "pagos_credito", id: string, desc: string) {
    if (!confirm(`¿Eliminar "${desc}"?`)) return;
    const { error } = await supabase.from(tabla).delete().eq("id", id);
    if (error) {
      toast.error("No se pudo eliminar: " + error.message);
      return;
    }
    toast.success("Eliminado");
    cargar();
  }

  const detalle = creditos.map((c) => {
    const reales = amortizar(c, pagos.filter((p) => p.credito_id === c.id));
    const completo = amortizar(c, pagos.filter((p) => p.credito_id === c.id), true);
    return {
      credito: c,
      calc: completo,
      capitalPagado: reales.reduce((s, p) => s + p.capital, 0),
      interesPagado: reales.reduce((s, p) => s + p.interes, 0),
      interesRestante: completo.filter((p) => p.proyectado).reduce((s, p) => s + p.interes, 0),
      saldo: reales.length > 0 ? reales[reales.length - 1].saldo : c.monto,
    };
  });

  const tot = detalle.reduce(
    (s, d) => ({
      prestado: s.prestado + d.credito.monto,
      capital: s.capital + d.capitalPagado,
      interes: s.interes + d.interesPagado,
      saldo: s.saldo + d.saldo,
    }),
    { prestado: 0, capital: 0, interes: 0, saldo: 0 }
  );

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card className="bg-zinc-900 border-zinc-800">
          <CardContent className="py-3 px-4">
            <p className="text-xs text-zinc-500">Total prestado</p>
            <p className="text-white font-semibold">{COP(tot.prestado)}</p>
          </CardContent>
        </Card>
        <Card className="bg-zinc-900 border-zinc-800">
          <CardContent className="py-3 px-4">
            <p className="text-xs text-zinc-500">Capital pagado</p>
            <p className="text-green-400 font-semibold">{COP(tot.capital)}</p>
          </CardContent>
        </Card>
        <Card className="bg-zinc-900 border-zinc-800">
          <CardContent className="py-3 px-4">
            <p className="text-xs text-zinc-500">Intereses pagados</p>
            <p className="text-red-400 font-semibold">{COP(tot.interes)}</p>
          </CardContent>
        </Card>
        <Card className="bg-zinc-900 border-zinc-800">
          <CardContent className="py-3 px-4">
            <p className="text-xs text-zinc-500">Saldo total</p>
            <p className="text-yellow-400 font-semibold">{COP(tot.saldo)}</p>
          </CardContent>
        </Card>
      </div>

      <div className="flex justify-end">
        <CreditoDialog onSaved={cargar} />
      </div>

      {detalle.length === 0 ? (
        <Card className="bg-zinc-900 border-zinc-800">
          <CardContent className="py-8 text-center text-zinc-500 text-sm">
            Sin créditos registrados. Agrega el primero.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {detalle.map((d) => (
            <CreditoCard
              key={d.credito.id}
              detalle={d}
              onRefresh={cargar}
              onEliminar={eliminar}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function CreditoCard({
  detalle: { credito: c, calc, capitalPagado, interesPagado, interesRestante, saldo },
  onRefresh,
  onEliminar,
}: {
  detalle: { credito: CreditoData; calc: PagoCalc[]; capitalPagado: number; interesPagado: number; interesRestante: number; saldo: number };
  onRefresh: () => void;
  onEliminar: (tabla: "creditos" | "pagos_credito", id: string, desc: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const tm = tasaMensual(c.tasa_anual);
  const pagado = saldo <= 0.5;
  const pct = c.monto > 0 ? Math.min((capitalPagado / c.monto) * 100, 100) : 0;
  const cuotasPagadas = calc.filter((p) => !p.proyectado).length;

  return (
    <Card className="bg-zinc-900 border-zinc-800">
      <CardContent className="py-4 px-4 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <button onClick={() => setExpanded(!expanded)} className="flex items-start gap-2 text-left flex-1">
            {expanded ? <ChevronDown size={16} className="text-zinc-500 mt-1 shrink-0" /> : <ChevronRight size={16} className="text-zinc-500 mt-1 shrink-0" />}
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <Landmark size={15} className="text-yellow-400" />
                <span className="text-white font-medium">{c.descripcion}</span>
                <Badge variant="outline" className="text-zinc-400 border-zinc-700">{c.titular}</Badge>
                {c.entidad && <Badge variant="outline" className="text-zinc-500 border-zinc-700">{c.entidad}</Badge>}
                {pagado && <Badge className="bg-green-700 text-white">Pagado</Badge>}
              </div>
              <p className="text-xs text-zinc-500 mt-0.5">
                {formatFecha(c.fecha_inicio)} · {cuotasPagadas}/{c.total_cuotas} cuotas · cuota {COP(c.cuota_mensual)}
              </p>
            </div>
          </button>
          <div className="flex items-center gap-3 shrink-0">
            <button onClick={() => extractoCreditoPDF(c, calc)} className="text-zinc-600 hover:text-yellow-400 transition-colors" title="Extracto PDF">
              <Download size={15} />
            </button>
            {!pagado && <PagoCreditoDialog credito={c} onSaved={onRefresh} />}
            <CreditoDialog credito={c} onSaved={onRefresh} />
            <button onClick={() => onEliminar("creditos", c.id, c.descripcion)} className="text-zinc-600 hover:text-red-400 transition-colors">
              <Trash2 size={15} />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-sm">
          <div>
            <p className="text-xs text-zinc-500">Prestado</p>
            <p className="text-white font-medium">{COP(c.monto)}</p>
          </div>
          <div>
            <p className="text-xs text-zinc-500">Tasa</p>
            <p className="text-white font-medium">{c.tasa_anual}% E.A. <span className="text-zinc-500">({(tm * 100).toFixed(2)}% mes)</span></p>
          </div>
          <div>
            <p className="text-xs text-zinc-500">A capital / intereses</p>
            <p className="font-medium"><span className="text-green-400">{COP(capitalPagado)}</span> <span className="text-zinc-500">/</span> <span className="text-red-400">{COP(interesPagado)}</span></p>
          </div>
          <div>
            <p className="text-xs text-zinc-500">Interés por pagar</p>
            <p className="text-red-300 font-medium">{COP(Math.round(interesRestante))} <span className="text-zinc-500 text-[10px]">proy.</span></p>
          </div>
          <div>
            <p className="text-xs text-zinc-500">Saldo</p>
            <p className="text-yellow-400 font-medium">{COP(saldo)}</p>
          </div>
        </div>

        <div className="w-full bg-zinc-800 rounded-full h-2">
          <div className={`h-2 rounded-full ${pagado ? "bg-green-500" : "bg-yellow-500"}`} style={{ width: `${pct}%` }} />
        </div>

        {expanded && (
          <div className="border-t border-zinc-800 pt-3 overflow-x-auto">
            {calc.length === 0 ? (
              <p className="text-zinc-600 text-xs">Sin cuotas pagadas aún.</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="border-zinc-800 hover:bg-transparent">
                    <TableHead className="text-zinc-500">#</TableHead>
                    <TableHead className="text-zinc-500">Fecha</TableHead>
                    <TableHead className="text-zinc-500 text-right">Pagado</TableHead>
                    <TableHead className="text-zinc-500 text-right">Interés</TableHead>
                    <TableHead className="text-zinc-500 text-right">Capital</TableHead>
                    <TableHead className="text-zinc-500 text-right">Saldo</TableHead>
                    <TableHead className="w-16" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {calc.map((p, i) => (
                    <TableRow key={p.id} className={p.proyectado ? "border-zinc-800/50 opacity-50" : "border-zinc-800/50"}>
                      <TableCell className="text-zinc-500">{i + 1}</TableCell>
                      <TableCell className="text-zinc-400 whitespace-nowrap">
                        {formatFecha(p.fecha)}
                        {p.proyectado
                          ? <span className="text-zinc-600 text-xs block italic">proyección</span>
                          : p.nota && <span className="text-zinc-600 text-xs block">{p.nota}</span>}
                      </TableCell>
                      <TableCell className="text-white text-right">{COP(p.monto)}</TableCell>
                      <TableCell className="text-red-400 text-right">{COP(Math.round(p.interes))}</TableCell>
                      <TableCell className="text-green-400 text-right">{COP(Math.round(p.capital))}</TableCell>
                      <TableCell className="text-zinc-300 text-right">{COP(Math.round(p.saldo))}</TableCell>
                      <TableCell>
                        {!p.proyectado && (
                          <div className="flex items-center justify-end gap-3">
                            <PagoCreditoDialog credito={c} pago={p} onSaved={onRefresh} />
                            <button onClick={() => onEliminar("pagos_credito", p.id, `pago de ${COP(p.monto)}`)} className="text-zinc-600 hover:text-red-400 transition-colors">
                              <Trash2 size={13} />
                            </button>
                          </div>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function CreditoDialog({ credito, onSaved }: { credito?: CreditoData; onSaved: () => void }) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const supabase = createClient();
  const form = useForm<z.input<typeof creditoSchema>, unknown, z.output<typeof creditoSchema>>({
    resolver: zodResolver(creditoSchema),
    defaultValues: { titular: "Valentina", fecha_inicio: hoyLocal() },
  });

  function abrir(v: boolean) {
    setOpen(v);
    if (v) {
      form.reset(credito ? {
        titular: credito.titular,
        entidad: credito.entidad ?? "",
        descripcion: credito.descripcion,
        monto: credito.monto,
        tasa_anual: credito.tasa_anual,
        cuota_mensual: credito.cuota_mensual,
        total_cuotas: credito.total_cuotas,
        fecha_inicio: credito.fecha_inicio,
      } : { titular: "Valentina", fecha_inicio: hoyLocal() });
    }
  }

  async function onSubmit(data: z.output<typeof creditoSchema>) {
    setSaving(true);
    const row = parseForInsert(creditoSchema, data);
    const { error } = credito
      ? await supabase.from("creditos").update({ ...row, entidad: row.entidad || null }).eq("id", credito.id)
      : await supabase.from("creditos").insert({ ...row, entidad: row.entidad || null });
    setSaving(false);
    if (error) {
      toast.error("No se pudo guardar: " + error.message);
      return;
    }
    toast.success(credito ? "Crédito actualizado" : "Crédito registrado");
    setOpen(false);
    onSaved();
  }

  return (
    <Dialog open={open} onOpenChange={abrir}>
      <DialogTrigger
        render={credito
          ? <button className="text-zinc-600 hover:text-yellow-400 transition-colors" title="Editar" />
          : <Button size="sm" className="bg-yellow-500 hover:bg-yellow-400 text-black font-semibold" />
        }
      >
        {credito ? <Pencil size={15} /> : <><Plus size={14} className="mr-1" /> Nuevo crédito</>}
      </DialogTrigger>
      <DialogContent className="bg-zinc-900 border-zinc-700 text-white">
        <DialogHeader>
          <DialogTitle>{credito ? "Editar crédito" : "Nuevo crédito"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 mt-2">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label className="text-zinc-300">Titular</Label>
              <Input placeholder="Valentina / Hermano" {...form.register("titular")}
                className="bg-zinc-800 border-zinc-700 text-white" />
              {form.formState.errors.titular && (
                <p className="text-red-400 text-xs">{form.formState.errors.titular.message}</p>
              )}
            </div>
            <div className="space-y-1">
              <Label className="text-zinc-300">Entidad</Label>
              <Input placeholder="Bancolombia, Nu..." {...form.register("entidad")}
                className="bg-zinc-800 border-zinc-700 text-white" />
            </div>
          </div>
          <div className="space-y-1">
            <Label className="text-zinc-300">Descripción</Label>
            <Input placeholder="Crédito libre inversión construcción" {...form.register("descripcion")}
              className="bg-zinc-800 border-zinc-700 text-white" />
            {form.formState.errors.descripcion && (
              <p className="text-red-400 text-xs">{form.formState.errors.descripcion.message}</p>
            )}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label className="text-zinc-300">Monto prestado ($)</Label>
              <Input type="number" placeholder="30000000" {...form.register("monto")}
                className="bg-zinc-800 border-zinc-700 text-white" />
              {form.formState.errors.monto && (
                <p className="text-red-400 text-xs">{form.formState.errors.monto.message}</p>
              )}
            </div>
            <div className="space-y-1">
              <Label className="text-zinc-300">Tasa % E.A.</Label>
              <Input type="number" step="any" placeholder="24.5" {...form.register("tasa_anual")}
                className="bg-zinc-800 border-zinc-700 text-white" />
              {form.formState.errors.tasa_anual && (
                <p className="text-red-400 text-xs">{form.formState.errors.tasa_anual.message}</p>
              )}
            </div>
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-1">
              <Label className="text-zinc-300">Cuota mensual ($)</Label>
              <Input type="number" placeholder="1200000" {...form.register("cuota_mensual")}
                className="bg-zinc-800 border-zinc-700 text-white" />
              {form.formState.errors.cuota_mensual && (
                <p className="text-red-400 text-xs">{form.formState.errors.cuota_mensual.message}</p>
              )}
            </div>
            <div className="space-y-1">
              <Label className="text-zinc-300">N° cuotas</Label>
              <Input type="number" placeholder="36" {...form.register("total_cuotas")}
                className="bg-zinc-800 border-zinc-700 text-white" />
              {form.formState.errors.total_cuotas && (
                <p className="text-red-400 text-xs">{form.formState.errors.total_cuotas.message}</p>
              )}
            </div>
            <div className="space-y-1">
              <Label className="text-zinc-300">Fecha inicio</Label>
              <Input type="date" {...form.register("fecha_inicio")}
                className="bg-zinc-800 border-zinc-700 text-white" />
            </div>
          </div>
          <Button type="submit" disabled={saving}
            className="w-full bg-yellow-500 hover:bg-yellow-400 text-black font-semibold">
            {saving ? "Guardando..." : credito ? "Guardar cambios" : "Guardar crédito"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function PagoCreditoDialog({
  credito,
  pago,
  onSaved,
}: {
  credito: CreditoData;
  pago?: PagoCredito;
  onSaved: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const supabase = createClient();
  const form = useForm<z.input<typeof pagoCreditoSchema>, unknown, z.output<typeof pagoCreditoSchema>>({
    resolver: zodResolver(pagoCreditoSchema),
    defaultValues: { fecha: hoyLocal() },
  });

  function abrir(v: boolean) {
    setOpen(v);
    if (v) {
      form.reset(pago ? { monto: pago.monto, fecha: pago.fecha, nota: pago.nota ?? "" } : { monto: credito.cuota_mensual, fecha: hoyLocal() });
    }
  }

  async function onSubmit(data: z.output<typeof pagoCreditoSchema>) {
    setSaving(true);
    const row = parseForInsert(pagoCreditoSchema, data);
    const { error } = pago
      ? await supabase.from("pagos_credito").update(row).eq("id", pago.id)
      : await supabase.from("pagos_credito").insert({ ...row, credito_id: credito.id });
    setSaving(false);
    if (error) {
      toast.error("No se pudo guardar: " + error.message);
      return;
    }
    toast.success(pago ? "Pago actualizado" : "Cuota registrada");
    setOpen(false);
    onSaved();
  }

  return (
    <Dialog open={open} onOpenChange={abrir}>
      <DialogTrigger
        render={pago
          ? <button className="text-zinc-600 hover:text-yellow-400 transition-colors" title="Editar cuota" />
          : <Button size="sm" variant="outline" className="border-zinc-700 text-zinc-300 hover:bg-zinc-800" />
        }
      >
        {pago ? <Pencil size={13} /> : <><Plus size={14} className="mr-1" /> Pagar cuota</>}
      </DialogTrigger>
      <DialogContent className="bg-zinc-900 border-zinc-700 text-white">
        <DialogHeader>
          <DialogTitle>{pago ? "Editar pago" : `Pagar cuota — ${credito.descripcion}`}</DialogTitle>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 mt-2">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label className="text-zinc-300">Monto ($)</Label>
              <Input type="number" {...form.register("monto")}
                className="bg-zinc-800 border-zinc-700 text-white" />
              {form.formState.errors.monto && (
                <p className="text-red-400 text-xs">{form.formState.errors.monto.message}</p>
              )}
            </div>
            <div className="space-y-1">
              <Label className="text-zinc-300">Fecha</Label>
              <Input type="date" {...form.register("fecha")}
                className="bg-zinc-800 border-zinc-700 text-white" />
            </div>
          </div>
          <div className="space-y-1">
            <Label className="text-zinc-300">Nota (opcional)</Label>
            <Input placeholder="Cuota diciembre" {...form.register("nota")}
              className="bg-zinc-800 border-zinc-700 text-white" />
          </div>
          <Button type="submit" disabled={saving}
            className="w-full bg-yellow-500 hover:bg-yellow-400 text-black font-semibold">
            {saving ? "Guardando..." : pago ? "Guardar cambios" : "Registrar pago"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
