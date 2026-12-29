"use client";

import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { createClient } from "@/lib/supabase/client";
import {
  GastoHogar, GastoRecurrente, Ingreso, Obra, PresupuestoHogar, Transferencia,
} from "@/types";
import {
  categoriaHogarEnum, categoriaHogarLabel, gastoHogarSchema, ingresoSchema,
  metodoPagoEnum, metodoPagoLabel, pagadorHogarEnum, parseForInsert,
  presupuestoHogarSchema, recurrenteSchema, transferenciaSchema,
} from "@/lib/schemas";
import { COP, formatFecha, hoyLocal, mesActual, toCSV } from "@/lib/format";
import { MesSelector, mesKey, mesLabel, mesesDe } from "@/components/MesSelector";
import { toast } from "@/lib/toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  ArrowLeftRight, CalendarCheck, Check, Download, Home, Pencil, Plus, Trash2, Wallet,
} from "lucide-react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

/** Liquidación del mes para repartir a medias entre Valentina y Daniel */
function liquidacionHogarPDF(mes: string, gastos: GastoHogar[], pagoVal: number, pagoDan: number) {
  const doc = new jsPDF();
  const fecha = new Date().toLocaleDateString("es-CO");
  const total = gastos.reduce((s, g) => s + g.monto, 0);
  const saldoMedias = total / 2 - pagoDan;

  doc.setFontSize(16);
  doc.setTextColor(30, 30, 30);
  doc.text(`LIQUIDACIÓN GASTOS DEL HOGAR — ${mes.toUpperCase()}`, 14, 18);
  doc.setFontSize(9);
  doc.setTextColor(120, 120, 120);
  doc.text(`Generado: ${fecha}`, 14, 25);

  autoTable(doc, {
    startY: 32,
    head: [["Fecha", "Descripción", "Categoría", "Pagó", "Monto"]],
    body: gastos.map((g) => [
      formatFecha(g.fecha),
      g.descripcion,
      categoriaHogarLabel[g.categoria] ?? g.categoria,
      g.pagado_por,
      COP(g.monto),
    ]),
    foot: [
      ["", "", "", "TOTAL", COP(total)],
      ["", "", "", "Pagó Valentina", COP(pagoVal)],
      ["", "", "", "Pagó Daniel", COP(pagoDan)],
      ["", "", "", "Mitad de cada uno", COP(total / 2)],
      ["", "", "",
        Math.abs(saldoMedias) < 1 ? "A paz y salvo" : saldoMedias > 0 ? "Daniel debe a Valentina" : "Valentina debe a Daniel",
        Math.abs(saldoMedias) < 1 ? "—" : COP(Math.abs(saldoMedias))],
    ],
    theme: "striped",
    styles: { fontSize: 8 },
    headStyles: { fillColor: [39, 39, 42], textColor: 255 },
    footStyles: { fillColor: [245, 245, 245], textColor: 30, fontStyle: "bold" },
    columnStyles: { 4: { halign: "right" } },
    margin: { left: 14, right: 14 },
  });

  doc.setFontSize(8);
  doc.setTextColor(150, 150, 150);
  doc.text("Documento generado por Gestión de Obra", 14, 290);
  doc.save(`liquidacion-hogar-${mes.replace(/\s+/g, "-")}.pdf`);
}

export default function HogarClient({
  initialGastos,
  initialRecurrentes,
  initialIngresos,
  initialTransferencias,
  initialPresupuestos,
  obras,
}: {
  initialGastos: GastoHogar[];
  initialRecurrentes: GastoRecurrente[];
  initialIngresos: Ingreso[];
  initialTransferencias: Transferencia[];
  initialPresupuestos: PresupuestoHogar[];
  obras: Pick<Obra, "id" | "nombre">[];
}) {
  const [gastos, setGastos] = useState<GastoHogar[]>(initialGastos);
  const [recurrentes, setRecurrentes] = useState<GastoRecurrente[]>(initialRecurrentes);
  const [ingresos, setIngresos] = useState<Ingreso[]>(initialIngresos);
  const [transferencias, setTransferencias] = useState<Transferencia[]>(initialTransferencias);
  const [presupuestos, setPresupuestos] = useState<PresupuestoHogar[]>(initialPresupuestos);
  const [mesGastos, setMesGastos] = useState(mesKey());
  const [pagadorFiltro, setPagadorFiltro] = useState("");
  const supabase = createClient();
  const { anio, mes } = mesActual();

  async function cargar() {
    const [g, r, i, t, p] = await Promise.all([
      supabase.from("gastos_hogar").select("*").order("fecha", { ascending: false }),
      supabase.from("gastos_recurrentes").select("*").eq("activo", true).order("dia_pago"),
      supabase.from("ingresos").select("*").order("fecha", { ascending: false }),
      supabase.from("transferencias_internas").select("*").order("fecha", { ascending: false }),
      supabase.from("presupuestos_hogar").select("*"),
    ]);
    if (g.error || r.error || i.error || t.error || p.error) {
      toast.error("No se pudo refrescar el módulo");
      return;
    }
    setGastos(g.data ?? []);
    setRecurrentes(r.data ?? []);
    setIngresos(i.data ?? []);
    setTransferencias(t.data ?? []);
    setPresupuestos(p.data ?? []);
  }

  const esDelMes = (fecha: string | null) => {
    if (!fecha) return false;
    const [y, m] = fecha.split("-").map(Number);
    return y === anio && m === mes;
  };

  const gastosMes = gastos.filter((g) => esDelMes(g.fecha));
  const consumoMes = gastosMes.reduce((s, g) => s + g.monto, 0);
  const mesesGastos = mesesDe(gastos.map((g) => g.fecha));
  // La liquidación a medias se calcula sobre el mes completo (sin filtro de persona)
  const gastosDelMes = mesGastos ? gastos.filter((g) => mesKey(g.fecha) === mesGastos) : gastos;
  const gastosFiltrados = pagadorFiltro ? gastosDelMes.filter((g) => g.pagado_por === pagadorFiltro) : gastosDelMes;
  const totalMes = gastosDelMes.reduce((s, g) => s + g.monto, 0);
  const pagoVal = gastosDelMes.filter((g) => g.pagado_por === "Valentina").reduce((s, g) => s + g.monto, 0);
  const pagoDan = gastosDelMes.filter((g) => g.pagado_por === "Daniel").reduce((s, g) => s + g.monto, 0);
  // Positivo: Daniel debe a Valentina. Negativo: Valentina debe a Daniel.
  const saldoMedias = totalMes / 2 - pagoDan;
  const tope = presupuestos.find((p) => p.anio === anio && p.mes === mes && p.categoria === null);
  const pctTope = tope ? Math.min((consumoMes / tope.monto) * 100, 100) : 0;

  async function marcarPagado(r: GastoRecurrente) {
    const row = parseForInsert(gastoHogarSchema, {
      descripcion: `${r.nombre} ${MESES[mes - 1]}`,
      categoria: r.categoria,
      monto: r.monto_estimado ?? 0,
      fecha: hoyLocal(),
      metodo_pago: "transferencia",
      recurrente_id: r.id,
    });
    const { data, error } = await supabase.from("gastos_hogar").insert(row).select().single();
    if (error) {
      toast.error("No se pudo registrar: " + error.message);
      return;
    }
    if (data) setGastos((prev) => [data, ...prev]);
    toast.success(`${r.nombre} marcado como pagado`);
  }

  async function eliminar(tabla: "gastos_hogar" | "gastos_recurrentes" | "ingresos" | "transferencias_internas", id: string, desc: string) {
    if (!confirm(`¿Eliminar "${desc}"?`)) return;
    const { error } = await supabase.from(tabla).delete().eq("id", id);
    if (error) {
      toast.error("No se pudo eliminar: " + error.message);
      return;
    }
    if (tabla === "gastos_hogar") setGastos((prev) => prev.filter((x) => x.id !== id));
    if (tabla === "gastos_recurrentes") setRecurrentes((prev) => prev.filter((x) => x.id !== id));
    if (tabla === "ingresos") setIngresos((prev) => prev.filter((x) => x.id !== id));
    if (tabla === "transferencias_internas") setTransferencias((prev) => prev.filter((x) => x.id !== id));
    toast.success("Eliminado");
  }

  return (
    <div className="space-y-4">
      {/* Presupuesto del mes */}
      <Card className="bg-zinc-900 border-zinc-800">
        <CardContent className="py-4 flex items-center gap-4">
          <Wallet size={20} className="text-yellow-400 shrink-0" />
          <div className="flex-1 space-y-1">
            <div className="flex justify-between text-sm">
              <span className="text-zinc-400">
                Hogar {MESES[mes - 1]} {anio}: <span className="text-white font-medium">{COP(consumoMes)}</span>
                {tope ? ` de ${COP(tope.monto)}` : ""}
              </span>
              <span className={tope && pctTope >= 100 ? "text-red-400 font-semibold" : tope && pctTope >= 80 ? "text-yellow-400" : "text-zinc-500"}>
                {tope ? `${pctTope.toFixed(0)}% del tope` : "Sin tope definido"}
              </span>
            </div>
            <div className="w-full bg-zinc-800 rounded-full h-2">
              <div
                className={`h-2 rounded-full ${pctTope >= 100 ? "bg-red-500" : pctTope >= 80 ? "bg-yellow-500" : "bg-green-500"}`}
                style={{ width: `${tope ? pctTope : 0}%` }}
              />
            </div>
          </div>
          <PresupuestoDialog tope={tope} anio={anio} mes={mes} onSaved={cargar} />
        </CardContent>
      </Card>

      <Tabs defaultValue="gastos" className="space-y-4">
        <TabsList className="bg-zinc-900 border border-zinc-800">
          <TabsTrigger value="gastos" className="data-active:bg-zinc-800 data-active:text-yellow-400 text-zinc-400 px-4 min-h-[40px]">
            Gastos
          </TabsTrigger>
          <TabsTrigger value="recurrentes" className="data-active:bg-zinc-800 data-active:text-yellow-400 text-zinc-400 px-4 min-h-[40px]">
            Recurrentes
          </TabsTrigger>
          <TabsTrigger value="ingresos" className="data-active:bg-zinc-800 data-active:text-yellow-400 text-zinc-400 px-4 min-h-[40px]">
            Ingresos y retiros
          </TabsTrigger>
        </TabsList>

        {/* ================= GASTOS ================= */}
        <TabsContent value="gastos">
          <Card className="bg-zinc-900 border-zinc-800">
            <CardHeader className="flex flex-row items-center justify-between">
              <div className="flex items-center gap-2">
                <Home size={18} className="text-yellow-400" />
                <CardTitle className="text-white text-base">
                  {gastosFiltrados.length} gasto{gastosFiltrados.length !== 1 ? "s" : ""}
                  {mesGastos ? ` de ${mesLabel(mesGastos)}` : " del hogar"}
                </CardTitle>
              </div>
              <div className="flex gap-2">
                <MesSelector meses={mesesGastos} value={mesGastos} onChange={setMesGastos} />
                <select
                  value={pagadorFiltro}
                  onChange={(e) => setPagadorFiltro(e.target.value)}
                  className="bg-zinc-800 border border-zinc-700 text-zinc-300 text-sm rounded-md px-2 h-9"
                >
                  <option value="">Los dos</option>
                  <option value="Valentina">Valentina</option>
                  <option value="Daniel">Daniel</option>
                </select>
                <Button variant="outline" size="sm" disabled={gastosDelMes.length === 0}
                  className="border-zinc-700 text-zinc-300 hover:bg-zinc-800"
                  onClick={() => liquidacionHogarPDF(mesGastos ? mesLabel(mesGastos) : "todos", gastosDelMes, pagoVal, pagoDan)}
                >
                  <Download size={14} className="mr-2" /> Liquidación
                </Button>
                <Button variant="outline" size="sm" disabled={gastosFiltrados.length === 0}
                  className="border-zinc-700 text-zinc-300 hover:bg-zinc-800"
                  onClick={() =>
                    toCSV(
                      ["Fecha", "Descripción", "Categoría", "Método", "Pagó", "Monto"],
                      gastosFiltrados.map((g) => [g.fecha, g.descripcion, categoriaHogarLabel[g.categoria], metodoPagoLabel[g.metodo_pago], g.pagado_por, g.monto]),
                      `gastos-hogar-${mesGastos || hoyLocal()}.csv`
                    )
                  }
                >
                  <Download size={14} className="mr-2" /> CSV
                </Button>
                <GastoHogarDialog key="nuevo" onSaved={cargar} />
              </div>
            </CardHeader>
            {gastosDelMes.length > 0 && (
              <div className="flex flex-wrap items-center gap-x-6 gap-y-1 px-6 py-3 border-t border-zinc-800 text-sm">
                <span className="text-zinc-400">
                  Total{mesGastos ? ` ${mesLabel(mesGastos)}` : ""}:{" "}
                  <span className="text-white font-semibold">{COP(totalMes)}</span>
                </span>
                <span className="text-zinc-400">
                  Pagaste: <span className="text-zinc-200">{COP(pagoVal)}</span>
                </span>
                <span className="text-zinc-400">
                  Pagó Daniel: <span className="text-zinc-200">{COP(pagoDan)}</span>
                </span>
                <span className="text-zinc-400">
                  {Math.abs(saldoMedias) < 1
                    ? "A paz y salvo"
                    : saldoMedias > 0
                      ? <>Daniel me debe: <span className="text-yellow-400 font-semibold">{COP(saldoMedias)}</span></>
                      : <>Le debes a Daniel: <span className="text-blue-400 font-semibold">{COP(-saldoMedias)}</span></>}
                </span>
              </div>
            )}
            <CardContent className="p-0">
              {gastosFiltrados.length === 0 ? (
                <p className="text-zinc-500 text-sm px-6 py-8 text-center">
                  Sin gastos{mesGastos ? ` en ${mesLabel(mesGastos)}` : " del hogar aún"}. Usa el botón + o el flotante en el celular.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-zinc-800 hover:bg-transparent">
                        <TableHead className="text-zinc-400">Fecha</TableHead>
                        <TableHead className="text-zinc-400">Descripción</TableHead>
                        <TableHead className="text-zinc-400">Categoría</TableHead>
                        <TableHead className="text-zinc-400">Método</TableHead>
                        <TableHead className="text-zinc-400">Pagó</TableHead>
                        <TableHead className="text-zinc-400">Monto</TableHead>
                        <TableHead className="text-zinc-400">Daniel debe</TableHead>
                        <TableHead className="sticky right-0 bg-zinc-900" />
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {gastosFiltrados.map((g) => (
                        <TableRow key={g.id} className="border-zinc-800">
                          <TableCell className="text-zinc-400 whitespace-nowrap">{formatFecha(g.fecha)}</TableCell>
                          <TableCell className="text-white font-medium max-w-xs">{g.descripcion}</TableCell>
                          <TableCell className="text-zinc-400">{categoriaHogarLabel[g.categoria] ?? g.categoria}</TableCell>
                          <TableCell className="text-zinc-500">{metodoPagoLabel[g.metodo_pago] ?? g.metodo_pago}</TableCell>
                          <TableCell>
                            <Badge className={g.pagado_por === "Daniel" ? "bg-purple-800 text-white" : "bg-zinc-700 text-white"}>
                              {g.pagado_por}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-blue-400 font-medium">{COP(g.monto)}</TableCell>
                          <TableCell className="text-yellow-400 font-medium">
                            {g.pagado_por === "Valentina" ? COP(g.monto / 2) : "—"}
                          </TableCell>
                          <TableCell className="sticky right-0 bg-zinc-900">
                            <div className="flex items-center gap-3">
                              <GastoHogarDialog gasto={g} onSaved={cargar} />
                              <button onClick={() => eliminar("gastos_hogar", g.id, g.descripcion)} className="text-zinc-600 hover:text-red-400 transition-colors">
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
        </TabsContent>

        {/* ================= RECURRENTES ================= */}
        <TabsContent value="recurrentes">
          <Card className="bg-zinc-900 border-zinc-800">
            <CardHeader className="flex flex-row items-center justify-between">
              <div className="flex items-center gap-2">
                <CalendarCheck size={18} className="text-yellow-400" />
                <CardTitle className="text-white text-base">
                  Checklist {MESES[mes - 1]} {anio}
                </CardTitle>
              </div>
              <RecurrenteDialog key="nuevo" onSaved={cargar} />
            </CardHeader>
            <CardContent className="p-0">
              {recurrentes.length === 0 ? (
                <p className="text-zinc-500 text-sm px-6 py-8 text-center">
                  Sin gastos fijos configurados. Agrega arriendo, servicios, internet...
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow className="border-zinc-800 hover:bg-transparent">
                      <TableHead className="text-zinc-400">Gasto fijo</TableHead>
                      <TableHead className="text-zinc-400">Categoría</TableHead>
                      <TableHead className="text-zinc-400">Día de pago</TableHead>
                      <TableHead className="text-zinc-400">Estimado</TableHead>
                      <TableHead className="text-zinc-400">Este mes</TableHead>
                      <TableHead className="sticky right-0 bg-zinc-900" />
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {recurrentes.map((r) => {
                      const pago = gastosMes.find((g) => g.recurrente_id === r.id);
                      return (
                        <TableRow key={r.id} className="border-zinc-800">
                          <TableCell className="text-white font-medium">{r.nombre}</TableCell>
                          <TableCell className="text-zinc-400">{categoriaHogarLabel[r.categoria] ?? r.categoria}</TableCell>
                          <TableCell className="text-zinc-400">{r.dia_pago ?? "—"}</TableCell>
                          <TableCell className="text-zinc-300">{r.monto_estimado ? COP(r.monto_estimado) : "—"}</TableCell>
                          <TableCell>
                            {pago ? (
                              <Badge className="bg-green-700 text-white">
                                <Check size={12} className="mr-1" /> Pagado {COP(pago.monto)}
                              </Badge>
                            ) : (
                              <Badge variant="outline" className="text-yellow-400 border-yellow-800">Pendiente</Badge>
                            )}
                          </TableCell>
                          <TableCell className="sticky right-0 bg-zinc-900">
                            <div className="flex items-center gap-3">
                              {!pago && (
                                <Button size="sm" variant="outline" onClick={() => marcarPagado(r)}
                                  className="border-zinc-700 text-zinc-300 hover:bg-zinc-800">
                                  <Check size={14} className="mr-1" /> Pagado
                                </Button>
                              )}
                              <RecurrenteDialog recurrente={r} onSaved={cargar} />
                              <button onClick={() => eliminar("gastos_recurrentes", r.id, r.nombre)} className="text-zinc-600 hover:text-red-400 transition-colors">
                                <Trash2 size={15} />
                              </button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ================= INGRESOS Y RETIROS ================= */}
        <TabsContent value="ingresos">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card className="bg-zinc-900 border-zinc-800">
              <CardHeader className="flex flex-row items-center justify-between">
                <div className="flex items-center gap-2">
                  <Wallet size={18} className="text-green-400" />
                  <CardTitle className="text-white text-base">Ingresos</CardTitle>
                </div>
                <IngresoDialog key="nuevo" obras={obras} onSaved={cargar} />
              </CardHeader>
              <CardContent className="p-0">
                {ingresos.length === 0 ? (
                  <p className="text-zinc-500 text-sm px-6 py-8 text-center">Sin ingresos registrados.</p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow className="border-zinc-800 hover:bg-transparent">
                        <TableHead className="text-zinc-400">Fecha</TableHead>
                        <TableHead className="text-zinc-400">Descripción</TableHead>
                        <TableHead className="text-zinc-400">Origen</TableHead>
                        <TableHead className="text-zinc-400">Monto</TableHead>
                        <TableHead className="sticky right-0 bg-zinc-900" />
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {ingresos.map((i) => (
                        <TableRow key={i.id} className="border-zinc-800">
                          <TableCell className="text-zinc-400 whitespace-nowrap">{formatFecha(i.fecha)}</TableCell>
                          <TableCell className="text-white">{i.descripcion}</TableCell>
                          <TableCell>
                            <Badge className={i.contexto === "obra" ? "bg-yellow-700 text-white" : "bg-blue-800 text-white"}>
                              {i.contexto === "obra" ? "Obra" : "Hogar"}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-green-400 font-medium">{COP(i.monto)}</TableCell>
                          <TableCell className="sticky right-0 bg-zinc-900">
                            <div className="flex items-center gap-3">
                              <IngresoDialog ingreso={i} obras={obras} onSaved={cargar} />
                              <button onClick={() => eliminar("ingresos", i.id, i.descripcion)} className="text-zinc-600 hover:text-red-400 transition-colors">
                                <Trash2 size={15} />
                              </button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>

            <Card className="bg-zinc-900 border-zinc-800">
              <CardHeader className="flex flex-row items-center justify-between">
                <div className="flex items-center gap-2">
                  <ArrowLeftRight size={18} className="text-purple-400" />
                  <CardTitle className="text-white text-base">Retiros obra ↔ hogar</CardTitle>
                </div>
                <TransferenciaDialog key="nuevo" obras={obras} onSaved={cargar} />
              </CardHeader>
              <CardContent className="p-0">
                {transferencias.length === 0 ? (
                  <p className="text-zinc-500 text-sm px-6 py-8 text-center">Sin movimientos internos.</p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow className="border-zinc-800 hover:bg-transparent">
                        <TableHead className="text-zinc-400">Fecha</TableHead>
                        <TableHead className="text-zinc-400">Dirección</TableHead>
                        <TableHead className="text-zinc-400">Monto</TableHead>
                        <TableHead className="sticky right-0 bg-zinc-900" />
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {transferencias.map((t) => (
                        <TableRow key={t.id} className="border-zinc-800">
                          <TableCell className="text-zinc-400 whitespace-nowrap">{formatFecha(t.fecha)}</TableCell>
                          <TableCell className="text-white">
                            {t.direccion === "obra_a_hogar" ? "Obra → Hogar" : "Hogar → Obra"}
                            {t.descripcion && <span className="text-zinc-500 text-xs block">{t.descripcion}</span>}
                          </TableCell>
                          <TableCell className="text-purple-400 font-medium">{COP(t.monto)}</TableCell>
                          <TableCell className="sticky right-0 bg-zinc-900">
                            <div className="flex items-center gap-3">
                              <TransferenciaDialog transferencia={t} obras={obras} onSaved={cargar} />
                              <button onClick={() => eliminar("transferencias_internas", t.id, t.descripcion ?? "movimiento")} className="text-zinc-600 hover:text-red-400 transition-colors">
                                <Trash2 size={15} />
                              </button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

/* ---------------- Diálogos ---------------- */

function GastoHogarDialog({ onSaved, gasto }: { onSaved: () => void; gasto?: GastoHogar }) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const supabase = createClient();
  const form = useForm<z.input<typeof gastoHogarSchema>, unknown, z.output<typeof gastoHogarSchema>>({
    resolver: zodResolver(gastoHogarSchema),
    defaultValues: { fecha: hoyLocal() },
  });

  function abrir(v: boolean) {
    setOpen(v);
    if (v) {
      form.reset(gasto ? {
        descripcion: gasto.descripcion,
        categoria: gasto.categoria as z.infer<typeof categoriaHogarEnum>,
        monto: gasto.monto,
        fecha: gasto.fecha,
        metodo_pago: gasto.metodo_pago as z.infer<typeof metodoPagoEnum>,
        pagado_por: gasto.pagado_por as z.infer<typeof pagadorHogarEnum>,
      } : { fecha: hoyLocal(), pagado_por: "Valentina" });
    }
  }

  async function onSubmit(data: z.output<typeof gastoHogarSchema>) {
    setSaving(true);
    const row = parseForInsert(gastoHogarSchema, data);
    const { error } = gasto
      ? await supabase.from("gastos_hogar").update(row).eq("id", gasto.id)
      : await supabase.from("gastos_hogar").insert(row);
    setSaving(false);
    if (error) {
      toast.error("No se pudo guardar: " + error.message);
      return;
    }
    toast.success(gasto ? "Gasto actualizado" : "Gasto registrado");
    setOpen(false);
    form.reset({ fecha: hoyLocal() });
    onSaved();
  }

  return (
    <Dialog open={open} onOpenChange={abrir}>
      <DialogTrigger
        render={gasto
          ? <button className="text-zinc-600 hover:text-yellow-400 transition-colors" title="Editar" />
          : <Button size="sm" className="bg-yellow-500 hover:bg-yellow-400 text-black font-semibold" />
        }
      >
        {gasto ? <Pencil size={15} /> : <><Plus size={14} className="mr-1" /> Gasto</>}
      </DialogTrigger>
      <DialogContent className="bg-zinc-900 border-zinc-700 text-white">
        <DialogHeader>
          <DialogTitle>{gasto ? "Editar gasto" : "Gasto del hogar"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 mt-2">
          <div className="space-y-1">
            <Label className="text-zinc-300">Descripción</Label>
            <Input placeholder="Mercado semanal" {...form.register("descripcion")}
              className="bg-zinc-800 border-zinc-700 text-white" />
            {form.formState.errors.descripcion && (
              <p className="text-red-400 text-xs">{form.formState.errors.descripcion.message}</p>
            )}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label className="text-zinc-300">Categoría</Label>
              <Select value={useWatch({ control: form.control, name: "categoria" }) || null} onValueChange={(v) => form.setValue("categoria", v as z.infer<typeof categoriaHogarEnum>)}>
                <SelectTrigger className="bg-zinc-800 border-zinc-700 text-white">
                  <SelectValue placeholder="Seleccionar..." />
                </SelectTrigger>
                <SelectContent className="bg-zinc-800 border-zinc-700 text-white">
                  {Object.entries(categoriaHogarLabel).map(([k, l]) => (
                    <SelectItem key={k} value={k}>{l}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-zinc-300">Monto ($)</Label>
              <Input type="number" placeholder="150000" {...form.register("monto")}
                className="bg-zinc-800 border-zinc-700 text-white" />
              {form.formState.errors.monto && (
                <p className="text-red-400 text-xs">{form.formState.errors.monto.message}</p>
              )}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label className="text-zinc-300">Método de pago</Label>
              <Select value={useWatch({ control: form.control, name: "metodo_pago" }) || null} onValueChange={(v) => form.setValue("metodo_pago", v as z.infer<typeof metodoPagoEnum>)}>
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
            <div className="space-y-1">
              <Label className="text-zinc-300">Fecha</Label>
              <Input type="date" {...form.register("fecha")}
                className="bg-zinc-800 border-zinc-700 text-white" />
            </div>
          </div>
          <div className="space-y-1">
            <Label className="text-zinc-300">¿Quién pagó?</Label>
            <Select value={useWatch({ control: form.control, name: "pagado_por" }) || null} onValueChange={(v) => form.setValue("pagado_por", v as z.infer<typeof pagadorHogarEnum>)}>
              <SelectTrigger className="bg-zinc-800 border-zinc-700 text-white">
                <SelectValue placeholder="Seleccionar..." />
              </SelectTrigger>
              <SelectContent className="bg-zinc-800 border-zinc-700 text-white">
                <SelectItem value="Valentina">Valentina</SelectItem>
                <SelectItem value="Daniel">Daniel</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button type="submit" disabled={saving}
            className="w-full bg-yellow-500 hover:bg-yellow-400 text-black font-semibold">
            {saving ? "Guardando..." : gasto ? "Guardar cambios" : "Guardar gasto"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function RecurrenteDialog({ onSaved, recurrente }: { onSaved: () => void; recurrente?: GastoRecurrente }) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const supabase = createClient();
  const form = useForm<z.input<typeof recurrenteSchema>, unknown, z.output<typeof recurrenteSchema>>({
    resolver: zodResolver(recurrenteSchema),
  });

  function abrir(v: boolean) {
    setOpen(v);
    if (v) {
      form.reset(recurrente ? {
        nombre: recurrente.nombre,
        categoria: recurrente.categoria as z.infer<typeof categoriaHogarEnum>,
        monto_estimado: recurrente.monto_estimado ?? undefined,
        dia_pago: recurrente.dia_pago ?? undefined,
      } : {});
    }
  }

  async function onSubmit(data: z.output<typeof recurrenteSchema>) {
    setSaving(true);
    const row = parseForInsert(recurrenteSchema, data);
    const { error } = recurrente
      ? await supabase.from("gastos_recurrentes").update(row).eq("id", recurrente.id)
      : await supabase.from("gastos_recurrentes").insert(row);
    setSaving(false);
    if (error) {
      toast.error("No se pudo guardar: " + error.message);
      return;
    }
    toast.success(recurrente ? "Gasto fijo actualizado" : "Gasto fijo creado");
    setOpen(false);
    form.reset();
    onSaved();
  }

  return (
    <Dialog open={open} onOpenChange={abrir}>
      <DialogTrigger
        render={recurrente
          ? <button className="text-zinc-600 hover:text-yellow-400 transition-colors" title="Editar" />
          : <Button size="sm" variant="outline" className="border-zinc-700 text-zinc-300 hover:bg-zinc-800" />
        }
      >
        {recurrente ? <Pencil size={15} /> : <><Plus size={14} className="mr-1" /> Gasto fijo</>}
      </DialogTrigger>
      <DialogContent className="bg-zinc-900 border-zinc-700 text-white">
        <DialogHeader>
          <DialogTitle>{recurrente ? "Editar gasto fijo" : "Nuevo gasto fijo mensual"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 mt-2">
          <div className="space-y-1">
            <Label className="text-zinc-300">Nombre</Label>
            <Input placeholder="Arriendo" {...form.register("nombre")}
              className="bg-zinc-800 border-zinc-700 text-white" />
            {form.formState.errors.nombre && (
              <p className="text-red-400 text-xs">{form.formState.errors.nombre.message}</p>
            )}
          </div>
          <div className="space-y-1">
            <Label className="text-zinc-300">Categoría</Label>
            <Select value={useWatch({ control: form.control, name: "categoria" }) || null} onValueChange={(v) => form.setValue("categoria", v as z.infer<typeof categoriaHogarEnum>)}>
              <SelectTrigger className="bg-zinc-800 border-zinc-700 text-white">
                <SelectValue placeholder="Seleccionar..." />
              </SelectTrigger>
              <SelectContent className="bg-zinc-800 border-zinc-700 text-white">
                {Object.entries(categoriaHogarLabel).map(([k, l]) => (
                  <SelectItem key={k} value={k}>{l}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label className="text-zinc-300">Monto estimado ($)</Label>
              <Input type="number" placeholder="1800000" {...form.register("monto_estimado")}
                className="bg-zinc-800 border-zinc-700 text-white" />
            </div>
            <div className="space-y-1">
              <Label className="text-zinc-300">Día de pago</Label>
              <Input type="number" min={1} max={31} placeholder="5" {...form.register("dia_pago")}
                className="bg-zinc-800 border-zinc-700 text-white" />
            </div>
          </div>
          <Button type="submit" disabled={saving}
            className="w-full bg-yellow-500 hover:bg-yellow-400 text-black font-semibold">
            {saving ? "Guardando..." : recurrente ? "Guardar cambios" : "Guardar"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function PresupuestoDialog({
  tope, anio, mes, onSaved,
}: {
  tope: PresupuestoHogar | undefined;
  anio: number;
  mes: number;
  onSaved: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const supabase = createClient();
  const form = useForm<z.input<typeof presupuestoHogarSchema>, unknown, z.output<typeof presupuestoHogarSchema>>({
    resolver: zodResolver(presupuestoHogarSchema),
  });

  async function onSubmit(data: z.output<typeof presupuestoHogarSchema>) {
    setSaving(true);
    const row = parseForInsert(presupuestoHogarSchema, data);
    const { error } = await supabase.from("presupuestos_hogar").upsert(
      { ...row, anio, mes, categoria: null },
      { onConflict: "user_id,anio,mes,categoria" }
    );
    setSaving(false);
    if (error) {
      toast.error("No se pudo guardar: " + error.message);
      return;
    }
    toast.success("Tope mensual actualizado");
    setOpen(false);
    form.reset();
    onSaved();
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={<Button size="sm" variant="outline" className="border-zinc-700 text-zinc-300 hover:bg-zinc-800 shrink-0" />}
      >
        {tope ? "Editar tope" : "Definir tope"}
      </DialogTrigger>
      <DialogContent className="bg-zinc-900 border-zinc-700 text-white max-w-sm">
        <DialogHeader>
          <DialogTitle>Tope mensual del hogar</DialogTitle>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 mt-2">
          <div className="space-y-1">
            <Label className="text-zinc-300">Monto máximo del mes ($)</Label>
            <Input type="number" defaultValue={tope?.monto} placeholder="4000000" {...form.register("monto")}
              className="bg-zinc-800 border-zinc-700 text-white" />
            {form.formState.errors.monto && (
              <p className="text-red-400 text-xs">{form.formState.errors.monto.message}</p>
            )}
          </div>
          <Button type="submit" disabled={saving}
            className="w-full bg-yellow-500 hover:bg-yellow-400 text-black font-semibold">
            {saving ? "Guardando..." : "Guardar"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function IngresoDialog({ obras, onSaved, ingreso }: { obras: Pick<Obra, "id" | "nombre">[]; onSaved: () => void; ingreso?: Ingreso }) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [contexto, setContexto] = useState<"obra" | "hogar">("obra");
  const supabase = createClient();
  const form = useForm<z.input<typeof ingresoSchema>, unknown, z.output<typeof ingresoSchema>>({
    resolver: zodResolver(ingresoSchema),
    defaultValues: { contexto: "obra", fecha: hoyLocal() },
  });
  const obraIdSel = useWatch({ control: form.control, name: "obra_id" });
  const metodoSel = useWatch({ control: form.control, name: "metodo_pago" });

  function abrir(v: boolean) {
    setOpen(v);
    if (v) {
      const ctx = (ingreso?.contexto ?? "obra") as "obra" | "hogar";
      setContexto(ctx);
      form.reset(ingreso ? {
        descripcion: ingreso.descripcion,
        monto: ingreso.monto,
        fecha: ingreso.fecha,
        metodo_pago: ingreso.metodo_pago as z.infer<typeof metodoPagoEnum>,
        contexto: ctx,
        obra_id: ingreso.obra_id,
      } : { contexto: "obra", fecha: hoyLocal() });
    }
  }

  async function onSubmit(data: z.output<typeof ingresoSchema>) {
    setSaving(true);
    const row = parseForInsert(ingresoSchema, {
      ...data,
      contexto,
      obra_id: contexto === "obra" ? data.obra_id : null,
    });
    if (row.contexto === "obra" && !row.obra_id) {
      toast.error("Selecciona la obra del ingreso");
      setSaving(false);
      return;
    }
    const { error } = ingreso
      ? await supabase.from("ingresos").update(row).eq("id", ingreso.id)
      : await supabase.from("ingresos").insert(row);
    setSaving(false);
    if (error) {
      toast.error("No se pudo guardar: " + error.message);
      return;
    }
    toast.success(ingreso ? "Ingreso actualizado" : "Ingreso registrado");
    setOpen(false);
    form.reset({ contexto: "obra", fecha: hoyLocal() });
    onSaved();
  }

  return (
    <Dialog open={open} onOpenChange={abrir}>
      <DialogTrigger
        render={ingreso
          ? <button className="text-zinc-600 hover:text-yellow-400 transition-colors" title="Editar" />
          : <Button size="sm" className="bg-yellow-500 hover:bg-yellow-400 text-black font-semibold" />
        }
      >
        {ingreso ? <Pencil size={15} /> : <><Plus size={14} className="mr-1" /> Ingreso</>}
      </DialogTrigger>
      <DialogContent className="bg-zinc-900 border-zinc-700 text-white">
        <DialogHeader>
          <DialogTitle>{ingreso ? "Editar ingreso" : "Registrar ingreso"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 mt-2">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label className="text-zinc-300">Destino</Label>
              <Select value={contexto} onValueChange={(v) => setContexto(v as "obra" | "hogar")}>
                <SelectTrigger className="bg-zinc-800 border-zinc-700 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-zinc-800 border-zinc-700 text-white">
                  <SelectItem value="obra">Plata de la obra</SelectItem>
                  <SelectItem value="hogar">Plata del hogar</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {contexto === "obra" && (
              <div className="space-y-1">
                <Label className="text-zinc-300">Obra</Label>
                <Select value={obraIdSel || null} onValueChange={(v) => form.setValue("obra_id", v as string)}>
                  <SelectTrigger className="bg-zinc-800 border-zinc-700 text-white">
                    <SelectValue placeholder="Seleccionar..." />
                  </SelectTrigger>
                  <SelectContent className="bg-zinc-800 border-zinc-700 text-white">
                    {obras.map((o) => (
                      <SelectItem key={o.id} value={o.id}>{o.nombre}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
          <div className="space-y-1">
            <Label className="text-zinc-300">Descripción</Label>
            <Input placeholder="Desembolso crédito / Sueldo" {...form.register("descripcion")}
              className="bg-zinc-800 border-zinc-700 text-white" />
            {form.formState.errors.descripcion && (
              <p className="text-red-400 text-xs">{form.formState.errors.descripcion.message}</p>
            )}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label className="text-zinc-300">Monto ($)</Label>
              <Input type="number" placeholder="5000000" {...form.register("monto")}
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
            <Label className="text-zinc-300">Método</Label>
            <Select value={metodoSel || null} onValueChange={(v) => form.setValue("metodo_pago", v as z.infer<typeof metodoPagoEnum>)}>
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
          <Button type="submit" disabled={saving}
            className="w-full bg-yellow-500 hover:bg-yellow-400 text-black font-semibold">
            {saving ? "Guardando..." : ingreso ? "Guardar cambios" : "Guardar ingreso"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function TransferenciaDialog({ obras, onSaved, transferencia }: { obras: Pick<Obra, "id" | "nombre">[]; onSaved: () => void; transferencia?: Transferencia }) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const supabase = createClient();
  const form = useForm<z.input<typeof transferenciaSchema>, unknown, z.output<typeof transferenciaSchema>>({
    resolver: zodResolver(transferenciaSchema),
    defaultValues: { direccion: "obra_a_hogar", fecha: hoyLocal() },
  });

  function abrir(v: boolean) {
    setOpen(v);
    if (v) {
      form.reset(transferencia ? {
        direccion: transferencia.direccion as "obra_a_hogar" | "hogar_a_obra",
        obra_id: transferencia.obra_id ?? "",
        monto: transferencia.monto,
        fecha: transferencia.fecha,
        descripcion: transferencia.descripcion ?? "",
      } : { direccion: "obra_a_hogar", fecha: hoyLocal() });
    }
  }

  async function onSubmit(data: z.output<typeof transferenciaSchema>) {
    setSaving(true);
    const row = parseForInsert(transferenciaSchema, data);
    const { error } = transferencia
      ? await supabase.from("transferencias_internas").update(row).eq("id", transferencia.id)
      : await supabase.from("transferencias_internas").insert(row);
    setSaving(false);
    if (error) {
      toast.error("No se pudo guardar: " + error.message);
      return;
    }
    toast.success(transferencia ? "Movimiento actualizado" : "Movimiento registrado");
    setOpen(false);
    form.reset({ direccion: "obra_a_hogar", fecha: hoyLocal() });
    onSaved();
  }

  return (
    <Dialog open={open} onOpenChange={abrir}>
      <DialogTrigger
        render={transferencia
          ? <button className="text-zinc-600 hover:text-yellow-400 transition-colors" title="Editar" />
          : <Button size="sm" className="bg-yellow-500 hover:bg-yellow-400 text-black font-semibold" />
        }
      >
        {transferencia ? <Pencil size={15} /> : <><Plus size={14} className="mr-1" /> Movimiento</>}
      </DialogTrigger>
      <DialogContent className="bg-zinc-900 border-zinc-700 text-white">
        <DialogHeader>
          <DialogTitle>{transferencia ? "Editar movimiento" : "Movimiento interno obra ↔ hogar"}</DialogTitle>
        </DialogHeader>
        <p className="text-xs text-zinc-500">
          Así la plata que sacas de la obra no aparece como gasto ni como ingreso nuevo.
        </p>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 mt-2">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label className="text-zinc-300">Dirección</Label>
              <Select value={useWatch({ control: form.control, name: "direccion" }) || null} onValueChange={(v) => form.setValue("direccion", v as "obra_a_hogar" | "hogar_a_obra")}>
                <SelectTrigger className="bg-zinc-800 border-zinc-700 text-white">
                  <SelectValue placeholder="Seleccionar..." />
                </SelectTrigger>
                <SelectContent className="bg-zinc-800 border-zinc-700 text-white">
                  <SelectItem value="obra_a_hogar">Obra → Hogar (retiro)</SelectItem>
                  <SelectItem value="hogar_a_obra">Hogar → Obra (aporte)</SelectItem>
                </SelectContent>
              </Select>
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
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label className="text-zinc-300">Monto ($)</Label>
              <Input type="number" placeholder="1000000" {...form.register("monto")}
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
            <Label className="text-zinc-300">Descripción (opcional)</Label>
            <Input placeholder="Para el arriendo de abril" {...form.register("descripcion")}
              className="bg-zinc-800 border-zinc-700 text-white" />
          </div>
          <Button type="submit" disabled={saving}
            className="w-full bg-yellow-500 hover:bg-yellow-400 text-black font-semibold">
            {saving ? "Guardando..." : transferencia ? "Guardar cambios" : "Guardar movimiento"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
