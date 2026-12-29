"use client";

import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { createClient } from "@/lib/supabase/client";
import { AbonoDeuda, DeudaSaldo } from "@/types";
import {
  abonoDeudaSchema, deudaSchema, deudaTipoEnum, parseForInsert,
} from "@/lib/schemas";
import { COP, formatFecha, hoyLocal } from "@/lib/format";
import { toast } from "@/lib/toast";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import {
  ChevronDown, ChevronRight, Download, HandCoins, Pencil, Plus, Trash2,
} from "lucide-react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

type Props = {
  initialDeudas: DeudaSaldo[];
  initialAbonos: AbonoDeuda[];
};

/** La vista devuelve columnas anulables; se normalizan una sola vez */
type DeudaData = {
  id: string;
  tipo: string;
  persona: string;
  descripcion: string;
  monto: number;
  fecha: string;
  estado: string;
  total_abonado: number;
  saldo_pendiente: number;
};

const direccionTexto = (d: DeudaData) =>
  d.tipo === "le_debo" ? `Yo le debo a ${d.persona}` : `${d.persona} me debe a mí`;

/** Extracto de una deuda: cuánto se debe y los abonos hechos */
function extractoDeudaPDF(d: DeudaData, abonos: AbonoDeuda[]) {
  const doc = new jsPDF();
  const fecha = new Date().toLocaleDateString("es-CO");
  const abonado = d.total_abonado;
  const saldo = Math.max(0, d.saldo_pendiente);

  doc.setFontSize(16);
  doc.setTextColor(30, 30, 30);
  doc.text("EXTRACTO DE DEUDA", 14, 18);
  doc.setFontSize(9);
  doc.setTextColor(120, 120, 120);
  doc.text(`Generado: ${fecha}`, 14, 25);

  autoTable(doc, {
    startY: 32,
    head: [["Concepto", "Detalle"]],
    body: [
      ["Dirección", direccionTexto(d)],
      ["Descripción", d.descripcion],
      ["Fecha", formatFecha(d.fecha)],
      ["Monto original", COP(d.monto)],
    ],
    theme: "grid",
    styles: { fontSize: 9 },
    headStyles: { fillColor: [39, 39, 42], textColor: 255 },
    columnStyles: { 0: { fontStyle: "bold", cellWidth: 45 } },
    margin: { left: 14, right: 14 },
  });

  autoTable(doc, {
    startY: (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8,
    head: [["#", "Fecha", "Nota", "Abono"]],
    body: abonos.length === 0
      ? [["—", "—", "Sin abonos registrados", COP(0)]]
      : abonos.map((a, i) => [String(i + 1), formatFecha(a.fecha), a.nota ?? "—", COP(a.monto)]),
    foot: [
      ["", "", "TOTAL ABONADO", COP(abonado)],
      ["", "", "SALDO PENDIENTE", COP(saldo)],
    ],
    theme: "striped",
    styles: { fontSize: 9 },
    headStyles: { fillColor: [39, 39, 42], textColor: 255 },
    footStyles: { fillColor: [245, 245, 245], textColor: 30, fontStyle: "bold" },
    columnStyles: { 3: { halign: "right" } },
    margin: { left: 14, right: 14 },
  });

  doc.setFontSize(8);
  doc.setTextColor(150, 150, 150);
  doc.text("Documento generado por Gestión de Obra", 14, 290);
  doc.save(`extracto-deuda-${d.persona.toLowerCase().replace(/\s+/g, "-")}-${new Date().toISOString().slice(0, 10)}.pdf`);
}

/** Extracto consolidado de una dirección (ej: todo lo que le debo a papá) */
function extractoConsolidadoPDF(tipo: "me_deben" | "le_debo", deudas: DeudaData[], abonos: AbonoDeuda[]) {
  const doc = new jsPDF();
  const fecha = new Date().toLocaleDateString("es-CO");
  const lista = deudas.filter((d) => d.tipo === tipo);
  const titulo = tipo === "le_debo" ? "DEUDAS QUE DEBO" : "DEUDAS QUE ME DEBEN";

  doc.setFontSize(16);
  doc.setTextColor(30, 30, 30);
  doc.text(`EXTRACTO — ${titulo}`, 14, 18);
  doc.setFontSize(9);
  doc.setTextColor(120, 120, 120);
  doc.text(`Generado: ${fecha}`, 14, 25);

  autoTable(doc, {
    startY: 32,
    head: [["Descripción", "Persona", "Fecha", "Monto", "Abonado", "Saldo"]],
    body: lista.map((d) => [
      d.descripcion,
      d.persona,
      formatFecha(d.fecha),
      COP(d.monto),
      COP(d.total_abonado),
      COP(Math.max(0, d.saldo_pendiente)),
    ]),
    foot: [[
      "TOTALES", "", "",
      COP(lista.reduce((s, d) => s + d.monto, 0)),
      COP(lista.reduce((s, d) => s + d.total_abonado, 0)),
      COP(lista.reduce((s, d) => s + Math.max(0, d.saldo_pendiente), 0)),
    ]],
    theme: "striped",
    styles: { fontSize: 8 },
    headStyles: { fillColor: [39, 39, 42], textColor: 255 },
    footStyles: { fillColor: [245, 245, 245], textColor: 30, fontStyle: "bold" },
    columnStyles: { 3: { halign: "right" }, 4: { halign: "right" }, 5: { halign: "right" } },
    margin: { left: 14, right: 14 },
  });

  // Detalle de abonos por deuda
  for (const d of lista) {
    const sus = abonos.filter((a) => a.deuda_id === d.id);
    if (sus.length === 0) continue;
    doc.addPage();
    doc.setFontSize(12);
    doc.setTextColor(30, 30, 30);
    doc.text(`Abonos — ${d.descripcion}`, 14, 18);
    doc.setFontSize(9);
    doc.setTextColor(120, 120, 120);
    doc.text(`${direccionTexto(d)} · Monto: ${COP(d.monto)} · Saldo: ${COP(Math.max(0, d.saldo_pendiente))}`, 14, 25);
    autoTable(doc, {
      startY: 30,
      head: [["#", "Fecha", "Nota", "Abono"]],
      body: sus.map((a, i) => [String(i + 1), formatFecha(a.fecha), a.nota ?? "—", COP(a.monto)]),
      foot: [["", "", "TOTAL ABONADO", COP(d.total_abonado)]],
      theme: "striped",
      styles: { fontSize: 9 },
      headStyles: { fillColor: [39, 39, 42], textColor: 255 },
      footStyles: { fillColor: [245, 245, 245], textColor: 30, fontStyle: "bold" },
      columnStyles: { 3: { halign: "right" } },
      margin: { left: 14, right: 14 },
    });
  }

  doc.save(`extracto-deudas-${tipo}-${new Date().toISOString().slice(0, 10)}.pdf`);
}

const normDeuda = (d: DeudaSaldo): DeudaData => ({
  id: d.id ?? "",
  tipo: d.tipo ?? "me_deben",
  persona: d.persona ?? "",
  descripcion: d.descripcion ?? "",
  monto: d.monto ?? 0,
  fecha: d.fecha ?? "",
  estado: d.estado ?? "pendiente",
  total_abonado: d.total_abonado ?? 0,
  saldo_pendiente: d.saldo_pendiente ?? 0,
});

export default function DeudasClient({ initialDeudas, initialAbonos }: Props) {
  const [deudas, setDeudas] = useState<DeudaData[]>(initialDeudas.map(normDeuda));
  const [abonos, setAbonos] = useState<AbonoDeuda[]>(initialAbonos);
  const supabase = createClient();

  async function cargar() {
    const [d, a] = await Promise.all([
      supabase.from("v_deudas_saldos").select("*").order("created_at", { ascending: false }),
      supabase.from("abonos_deuda").select("*").order("fecha", { ascending: false }),
    ]);
    if (d.error || a.error) {
      toast.error("No se pudo refrescar");
      return;
    }
    setDeudas((d.data ?? []).map(normDeuda));
    setAbonos(a.data ?? []);
  }

  async function eliminar(tabla: "deudas" | "abonos_deuda", id: string, desc: string) {
    if (!confirm(`¿Eliminar "${desc}"?`)) return;
    const { error } = await supabase.from(tabla).delete().eq("id", id);
    if (error) {
      toast.error("No se pudo eliminar: " + error.message);
      return;
    }
    toast.success("Eliminado");
    cargar();
  }

  const totales = (tipo: "me_deben" | "le_debo") => {
    const list = deudas.filter((d) => d.tipo === tipo);
    return {
      pendiente: list.reduce((s, d) => s + Math.max(0, d.saldo_pendiente ?? 0), 0),
      abonado: list.reduce((s, d) => s + (d.total_abonado ?? 0), 0),
      total: list.reduce((s, d) => s + d.monto, 0),
    };
  };

  return (
    <Tabs defaultValue="me_deben" className="space-y-4">
      <TabsList className="bg-zinc-900 border border-zinc-800">
        <TabsTrigger value="me_deben" className="data-active:bg-zinc-800 data-active:text-yellow-400 text-zinc-400 px-4 min-h-[40px]">
          Papá me debe
        </TabsTrigger>
        <TabsTrigger value="le_debo" className="data-active:bg-zinc-800 data-active:text-yellow-400 text-zinc-400 px-4 min-h-[40px]">
          Le debo a papá
        </TabsTrigger>
      </TabsList>

      {(["me_deben", "le_debo"] as const).map((tipo) => {
        const t = totales(tipo);
        const lista = deudas.filter((d) => d.tipo === tipo);
        return (
          <TabsContent key={tipo} value={tipo} className="space-y-4">
            <div className="grid grid-cols-3 gap-3">
              <Card className="bg-zinc-900 border-zinc-800">
                <CardContent className="py-3 px-4">
                  <p className="text-xs text-zinc-500">Total prestado</p>
                  <p className="text-white font-semibold">{COP(t.total)}</p>
                </CardContent>
              </Card>
              <Card className="bg-zinc-900 border-zinc-800">
                <CardContent className="py-3 px-4">
                  <p className="text-xs text-zinc-500">Abonado</p>
                  <p className="text-green-400 font-semibold">{COP(t.abonado)}</p>
                </CardContent>
              </Card>
              <Card className="bg-zinc-900 border-zinc-800">
                <CardContent className="py-3 px-4">
                  <p className="text-xs text-zinc-500">Saldo pendiente</p>
                  <p className="text-yellow-400 font-semibold">{COP(t.pendiente)}</p>
                </CardContent>
              </Card>
            </div>

            <div className="flex justify-end gap-2">
              <Button
                variant="outline" size="sm" disabled={lista.length === 0}
                className="border-zinc-700 text-zinc-300 hover:bg-zinc-800"
                onClick={() => extractoConsolidadoPDF(tipo, deudas, abonos)}
              >
                <Download size={14} className="mr-1" /> Extracto PDF
              </Button>
              <DeudaDialog tipo={tipo} onSaved={cargar} />
            </div>

            {lista.length === 0 ? (
              <Card className="bg-zinc-900 border-zinc-800">
                <CardContent className="py-8 text-center text-zinc-500 text-sm">
                  {tipo === "me_deben" ? "Nadie te debe plata registrada." : "No le debes nada registrado."}
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-3">
                {lista.map((d) => (
                  <DeudaCard
                    key={d.id}
                    deuda={d}
                    abonos={abonos.filter((a) => a.deuda_id === d.id)}
                    onRefresh={cargar}
                    onEliminar={eliminar}
                  />
                ))}
              </div>
            )}
          </TabsContent>
        );
      })}
    </Tabs>
  );
}

function DeudaCard({
  deuda: d,
  abonos,
  onRefresh,
  onEliminar,
}: {
  deuda: DeudaData;
  abonos: AbonoDeuda[];
  onRefresh: () => void;
  onEliminar: (tabla: "deudas" | "abonos_deuda", id: string, desc: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const saldo = Math.max(0, d.saldo_pendiente ?? d.monto);
  const abonado = d.total_abonado ?? 0;
  const pct = d.monto > 0 ? Math.min((abonado / d.monto) * 100, 100) : 0;
  const pagada = saldo <= 0;

  return (
    <Card className="bg-zinc-900 border-zinc-800">
      <CardContent className="py-4 px-4 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <button onClick={() => setExpanded(!expanded)} className="flex items-start gap-2 text-left flex-1">
            {expanded ? <ChevronDown size={16} className="text-zinc-500 mt-1 shrink-0" /> : <ChevronRight size={16} className="text-zinc-500 mt-1 shrink-0" />}
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-white font-medium">{d.descripcion}</span>
                <Badge variant="outline" className="text-zinc-400 border-zinc-700">{d.persona}</Badge>
                {pagada && <Badge className="bg-green-700 text-white">Pagada</Badge>}
              </div>
              <p className="text-xs text-zinc-500 mt-0.5">{formatFecha(d.fecha)} · {abonos.length} abono{abonos.length !== 1 ? "s" : ""}</p>
            </div>
          </button>
          <div className="flex items-center gap-3 shrink-0">
            <button onClick={() => extractoDeudaPDF(d, abonos)} className="text-zinc-600 hover:text-yellow-400 transition-colors" title="Extracto PDF">
              <Download size={15} />
            </button>
            {!pagada && <AbonoDialog deuda={d} onSaved={onRefresh} />}
            <DeudaDialog deuda={d} onSaved={onRefresh} />
            <button onClick={() => onEliminar("deudas", d.id, d.descripcion)} className="text-zinc-600 hover:text-red-400 transition-colors">
              <Trash2 size={15} />
            </button>
          </div>
        </div>

        <div>
          <div className="flex justify-between text-sm mb-1">
            <span className="text-zinc-400">
              Abonado <span className="text-green-400 font-medium">{COP(abonado)}</span> de {COP(d.monto)}
            </span>
            <span className={pagada ? "text-green-400" : "text-yellow-400 font-medium"}>
              {pagada ? "Saldada" : `Debe ${COP(saldo)}`}
            </span>
          </div>
          <div className="w-full bg-zinc-800 rounded-full h-2">
            <div className={`h-2 rounded-full ${pagada ? "bg-green-500" : "bg-yellow-500"}`} style={{ width: `${pct}%` }} />
          </div>
        </div>

        {expanded && (
          <div className="border-t border-zinc-800 pt-3 space-y-2">
            {abonos.length === 0 && <p className="text-zinc-600 text-xs">Sin abonos aún.</p>}
            {abonos.map((a) => (
              <div key={a.id} className="flex items-center justify-between text-sm">
                <span className="text-zinc-400">
                  {formatFecha(a.fecha)}{a.nota ? ` — ${a.nota}` : ""}
                </span>
                <div className="flex items-center gap-3">
                  <span className="text-green-400 font-medium">{COP(a.monto)}</span>
                  <AbonoDialog deuda={d} abono={a} onSaved={onRefresh} />
                  <button onClick={() => onEliminar("abonos_deuda", a.id, `abono de ${COP(a.monto)}`)} className="text-zinc-600 hover:text-red-400 transition-colors">
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function DeudaDialog({
  tipo,
  deuda,
  onSaved,
}: {
  tipo?: "me_deben" | "le_debo";
  deuda?: DeudaData;
  onSaved: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const supabase = createClient();
  const form = useForm<z.input<typeof deudaSchema>, unknown, z.output<typeof deudaSchema>>({
    resolver: zodResolver(deudaSchema),
    defaultValues: { persona: "Papá", fecha: hoyLocal() },
  });
  const tipoSel = useWatch({ control: form.control, name: "tipo" });

  function abrir(v: boolean) {
    setOpen(v);
    if (v) {
      form.reset(deuda ? {
        tipo: deuda.tipo as z.infer<typeof deudaTipoEnum>,
        persona: deuda.persona,
        descripcion: deuda.descripcion,
        monto: deuda.monto,
        fecha: deuda.fecha,
      } : { tipo: tipo ?? "me_deben", persona: "Papá", fecha: hoyLocal() });
    }
  }

  async function onSubmit(data: z.output<typeof deudaSchema>) {
    setSaving(true);
    const row = parseForInsert(deudaSchema, data);
    const { error } = deuda
      ? await supabase.from("deudas").update(row).eq("id", deuda.id)
      : await supabase.from("deudas").insert(row);
    setSaving(false);
    if (error) {
      toast.error("No se pudo guardar: " + error.message);
      return;
    }
    toast.success(deuda ? "Deuda actualizada" : "Deuda registrada");
    setOpen(false);
    onSaved();
  }

  return (
    <Dialog open={open} onOpenChange={abrir}>
      <DialogTrigger
        render={deuda
          ? <button className="text-zinc-600 hover:text-yellow-400 transition-colors" title="Editar" />
          : <Button size="sm" className="bg-yellow-500 hover:bg-yellow-400 text-black font-semibold" />
        }
      >
        {deuda ? <Pencil size={15} /> : <><Plus size={14} className="mr-1" /> Nueva deuda</>}
      </DialogTrigger>
      <DialogContent className="bg-zinc-900 border-zinc-700 text-white">
        <DialogHeader>
          <DialogTitle>{deuda ? "Editar deuda" : "Nueva deuda"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 mt-2">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label className="text-zinc-300">Dirección</Label>
              <select
                {...form.register("tipo")}
                className="w-full bg-zinc-800 border border-zinc-700 text-white rounded-md px-3 h-10 text-sm"
              >
                <option value="me_deben">Me debe a mí</option>
                <option value="le_debo">Yo le debo</option>
              </select>
            </div>
            <div className="space-y-1">
              <Label className="text-zinc-300">Persona</Label>
              <Input placeholder="Papá" {...form.register("persona")}
                className="bg-zinc-800 border-zinc-700 text-white" />
              {form.formState.errors.persona && (
                <p className="text-red-400 text-xs">{form.formState.errors.persona.message}</p>
              )}
            </div>
          </div>
          <div className="space-y-1">
            <Label className="text-zinc-300">Descripción</Label>
            <Input placeholder={tipoSel === "le_debo" ? "Préstamo para el lote" : "Le presté para el carro"} {...form.register("descripcion")}
              className="bg-zinc-800 border-zinc-700 text-white" />
            {form.formState.errors.descripcion && (
              <p className="text-red-400 text-xs">{form.formState.errors.descripcion.message}</p>
            )}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label className="text-zinc-300">Monto ($)</Label>
              <Input type="number" placeholder="2000000" {...form.register("monto")}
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
          <Button type="submit" disabled={saving}
            className="w-full bg-yellow-500 hover:bg-yellow-400 text-black font-semibold">
            {saving ? "Guardando..." : deuda ? "Guardar cambios" : "Guardar deuda"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function AbonoDialog({
  deuda,
  abono,
  onSaved,
}: {
  deuda: DeudaData;
  abono?: AbonoDeuda;
  onSaved: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const supabase = createClient();
  const form = useForm<z.input<typeof abonoDeudaSchema>, unknown, z.output<typeof abonoDeudaSchema>>({
    resolver: zodResolver(abonoDeudaSchema),
    defaultValues: { fecha: hoyLocal() },
  });

  function abrir(v: boolean) {
    setOpen(v);
    if (v) {
      form.reset(abono ? { monto: abono.monto, fecha: abono.fecha, nota: abono.nota ?? "" } : { fecha: hoyLocal() });
    }
  }

  async function onSubmit(data: z.output<typeof abonoDeudaSchema>) {
    setSaving(true);
    const row = parseForInsert(abonoDeudaSchema, data);
    const { error } = abono
      ? await supabase.from("abonos_deuda").update(row).eq("id", abono.id)
      : await supabase.from("abonos_deuda").insert({ ...row, deuda_id: deuda.id });
    setSaving(false);
    if (error) {
      toast.error("No se pudo guardar: " + error.message);
      return;
    }
    toast.success(abono ? "Abono actualizado" : "Abono registrado");
    setOpen(false);
    onSaved();
  }

  return (
    <Dialog open={open} onOpenChange={abrir}>
      <DialogTrigger
        render={abono
          ? <button className="text-zinc-600 hover:text-yellow-400 transition-colors" title="Editar abono" />
          : <Button size="sm" variant="outline" className="border-zinc-700 text-zinc-300 hover:bg-zinc-800" />
        }
      >
        {abono ? <Pencil size={13} /> : <><HandCoins size={14} className="mr-1" /> Abonar</>}
      </DialogTrigger>
      <DialogContent className="bg-zinc-900 border-zinc-700 text-white">
        <DialogHeader>
          <DialogTitle>{abono ? "Editar abono" : `Abono — ${deuda.descripcion}`}</DialogTitle>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 mt-2">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label className="text-zinc-300">Monto ($)</Label>
              <Input type="number" placeholder={String(Math.max(0, deuda.saldo_pendiente ?? deuda.monto))} {...form.register("monto")}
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
            <Input placeholder="Transferencia" {...form.register("nota")}
              className="bg-zinc-800 border-zinc-700 text-white" />
          </div>
          <Button type="submit" disabled={saving}
            className="w-full bg-yellow-500 hover:bg-yellow-400 text-black font-semibold">
            {saving ? "Guardando..." : abono ? "Guardar cambios" : "Guardar abono"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
