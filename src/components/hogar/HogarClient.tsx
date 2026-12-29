"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { createClient } from "@/lib/supabase/client";
import {
  GastoHogar, GastoRecurrente, Ingreso, Obra, PresupuestoHogar, Transferencia,
} from "@/types";
import {
  categoriaHogarEnum, categoriaHogarLabel, gastoHogarSchema, ingresoSchema,
  metodoPagoEnum, metodoPagoLabel, parseForInsert, presupuestoHogarSchema,
  recurrenteSchema, transferenciaSchema,
} from "@/lib/schemas";
import { COP, formatFecha, hoyLocal, mesActual, toCSV } from "@/lib/format";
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
  ArrowLeftRight, CalendarCheck, Check, Download, Home, Plus, Trash2, Wallet,
} from "lucide-react";


const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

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

  async function eliminarGasto(g: GastoHogar) {
    if (!confirm(`¿Eliminar "${g.descripcion}"?`)) return;
    const { error } = await supabase.from("gastos_hogar").delete().eq("id", g.id);
    if (error) {
      toast.error("No se pudo eliminar: " + error.message);
      return;
    }
    setGastos((prev) => prev.filter((x) => x.id !== g.id));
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
                  {gastos.length} gasto{gastos.length !== 1 ? "s" : ""} del hogar
                </CardTitle>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" disabled={gastos.length === 0}
                  className="border-zinc-700 text-zinc-300 hover:bg-zinc-800"
                  onClick={() =>
                    toCSV(
                      ["Fecha", "Descripción", "Categoría", "Método", "Monto"],
                      gastos.map((g) => [g.fecha, g.descripcion, categoriaHogarLabel[g.categoria], metodoPagoLabel[g.metodo_pago], g.monto]),
                      `gastos-hogar-${hoyLocal()}.csv`
                    )
                  }
                >
                  <Download size={14} className="mr-2" /> CSV
                </Button>
                <GastoHogarDialog onSaved={cargar} />
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {gastos.length === 0 ? (
                <p className="text-zinc-500 text-sm px-6 py-8 text-center">
                  Sin gastos del hogar aún. Usa el botón + o el flotante en el celular.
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
                        <TableHead className="text-zinc-400">Monto</TableHead>
                        <TableHead />
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {gastos.map((g) => (
                        <TableRow key={g.id} className="border-zinc-800">
                          <TableCell className="text-zinc-400 whitespace-nowrap">{formatFecha(g.fecha)}</TableCell>
                          <TableCell className="text-white font-medium max-w-xs">{g.descripcion}</TableCell>
                          <TableCell className="text-zinc-400">{categoriaHogarLabel[g.categoria] ?? g.categoria}</TableCell>
                          <TableCell className="text-zinc-500">{metodoPagoLabel[g.metodo_pago] ?? g.metodo_pago}</TableCell>
                          <TableCell className="text-blue-400 font-medium">{COP(g.monto)}</TableCell>
                          <TableCell>
                            <button onClick={() => eliminarGasto(g)} className="text-zinc-600 hover:text-red-400 transition-colors">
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
              <RecurrenteDialog onSaved={cargar} />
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
                      <TableHead />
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
                          <TableCell>
                            {!pago && (
                              <Button size="sm" variant="outline" onClick={() => marcarPagado(r)}
                                className="border-zinc-700 text-zinc-300 hover:bg-zinc-800">
                                <Check size={14} className="mr-1" /> Marcar pagado
                              </Button>
                            )}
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
                <IngresoDialog obras={obras} onSaved={cargar} />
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
                <TransferenciaDialog obras={obras} onSaved={cargar} />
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

function GastoHogarDialog({ onSaved }: { onSaved: () => void }) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const supabase = createClient();
  const form = useForm<z.input<typeof gastoHogarSchema>, unknown, z.output<typeof gastoHogarSchema>>({
    resolver: zodResolver(gastoHogarSchema),
    defaultValues: { fecha: hoyLocal() },
  });

  async function onSubmit(data: z.output<typeof gastoHogarSchema>) {
    setSaving(true);
    const row = parseForInsert(gastoHogarSchema, data);
    const { error } = await supabase.from("gastos_hogar").insert(row);
    setSaving(false);
    if (error) {
      toast.error("No se pudo guardar: " + error.message);
      return;
    }
    toast.success("Gasto registrado");
    setOpen(false);
    form.reset({ fecha: hoyLocal() });
    onSaved();
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={<Button size="sm" className="bg-yellow-500 hover:bg-yellow-400 text-black font-semibold" />}
      >
        <Plus size={14} className="mr-1" /> Gasto
      </DialogTrigger>
      <DialogContent className="bg-zinc-900 border-zinc-700 text-white">
        <DialogHeader>
          <DialogTitle>Gasto del hogar</DialogTitle>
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
              <Select onValueChange={(v) => form.setValue("categoria", v as z.infer<typeof categoriaHogarEnum>)}>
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
              <Select onValueChange={(v) => form.setValue("metodo_pago", v as z.infer<typeof metodoPagoEnum>)}>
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
          <Button type="submit" disabled={saving}
            className="w-full bg-yellow-500 hover:bg-yellow-400 text-black font-semibold">
            {saving ? "Guardando..." : "Guardar gasto"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function RecurrenteDialog({ onSaved }: { onSaved: () => void }) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const supabase = createClient();
  const form = useForm<z.input<typeof recurrenteSchema>, unknown, z.output<typeof recurrenteSchema>>({
    resolver: zodResolver(recurrenteSchema),
  });

  async function onSubmit(data: z.output<typeof recurrenteSchema>) {
    setSaving(true);
    const row = parseForInsert(recurrenteSchema, data);
    const { error } = await supabase.from("gastos_recurrentes").insert(row);
    setSaving(false);
    if (error) {
      toast.error("No se pudo guardar: " + error.message);
      return;
    }
    toast.success("Gasto fijo creado");
    setOpen(false);
    form.reset();
    onSaved();
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={<Button size="sm" variant="outline" className="border-zinc-700 text-zinc-300 hover:bg-zinc-800" />}
      >
        <Plus size={14} className="mr-1" /> Gasto fijo
      </DialogTrigger>
      <DialogContent className="bg-zinc-900 border-zinc-700 text-white">
        <DialogHeader>
          <DialogTitle>Nuevo gasto fijo mensual</DialogTitle>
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
            <Select onValueChange={(v) => form.setValue("categoria", v as z.infer<typeof categoriaHogarEnum>)}>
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
            {saving ? "Guardando..." : "Guardar"}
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

function IngresoDialog({ obras, onSaved }: { obras: Pick<Obra, "id" | "nombre">[]; onSaved: () => void }) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [contexto, setContexto] = useState<"obra" | "hogar">("obra");
  const supabase = createClient();
  const form = useForm<z.input<typeof ingresoSchema>, unknown, z.output<typeof ingresoSchema>>({
    resolver: zodResolver(ingresoSchema),
    defaultValues: { contexto: "obra", fecha: hoyLocal() },
  });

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
    const { error } = await supabase.from("ingresos").insert(row);
    setSaving(false);
    if (error) {
      toast.error("No se pudo guardar: " + error.message);
      return;
    }
    toast.success("Ingreso registrado");
    setOpen(false);
    form.reset({ contexto: "obra", fecha: hoyLocal() });
    onSaved();
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={<Button size="sm" className="bg-yellow-500 hover:bg-yellow-400 text-black font-semibold" />}
      >
        <Plus size={14} className="mr-1" /> Ingreso
      </DialogTrigger>
      <DialogContent className="bg-zinc-900 border-zinc-700 text-white">
        <DialogHeader>
          <DialogTitle>Registrar ingreso</DialogTitle>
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
            <Select onValueChange={(v) => form.setValue("metodo_pago", v as z.infer<typeof metodoPagoEnum>)}>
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
            {saving ? "Guardando..." : "Guardar ingreso"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function TransferenciaDialog({ obras, onSaved }: { obras: Pick<Obra, "id" | "nombre">[]; onSaved: () => void }) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const supabase = createClient();
  const form = useForm<z.input<typeof transferenciaSchema>, unknown, z.output<typeof transferenciaSchema>>({
    resolver: zodResolver(transferenciaSchema),
    defaultValues: { direccion: "obra_a_hogar", fecha: hoyLocal() },
  });

  async function onSubmit(data: z.output<typeof transferenciaSchema>) {
    setSaving(true);
    const row = parseForInsert(transferenciaSchema, data);
    const { error } = await supabase.from("transferencias_internas").insert(row);
    setSaving(false);
    if (error) {
      toast.error("No se pudo guardar: " + error.message);
      return;
    }
    toast.success("Movimiento registrado");
    setOpen(false);
    form.reset({ direccion: "obra_a_hogar", fecha: hoyLocal() });
    onSaved();
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={<Button size="sm" className="bg-yellow-500 hover:bg-yellow-400 text-black font-semibold" />}
      >
        <Plus size={14} className="mr-1" /> Movimiento
      </DialogTrigger>
      <DialogContent className="bg-zinc-900 border-zinc-700 text-white">
        <DialogHeader>
          <DialogTitle>Movimiento interno obra ↔ hogar</DialogTitle>
        </DialogHeader>
        <p className="text-xs text-zinc-500">
          Así la plata que sacas de la obra no aparece como gasto ni como ingreso nuevo.
        </p>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 mt-2">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label className="text-zinc-300">Dirección</Label>
              <Select onValueChange={(v) => form.setValue("direccion", v as "obra_a_hogar" | "hogar_a_obra")}>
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
            {saving ? "Guardando..." : "Guardar movimiento"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
