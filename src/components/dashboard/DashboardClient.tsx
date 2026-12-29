"use client";

import { useMemo, useState } from "react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from "recharts";
import {
  Banknote, HandCoins, Home, Package, TrendingUp, Wallet, ArrowLeftRight,
} from "lucide-react";
import { Obra, ResumenObra } from "@/types";
import { COP } from "@/lib/format";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

export type Movimiento = {
  fecha: string;
  monto: number;
  tipo: "ingreso" | "egreso";
  contexto: "obra" | "hogar";
  categoria: string;
  obra_id: string | null;
  interno?: boolean;
};

type Contexto = "obra" | "hogar" | "consolidado";

export type Obligaciones = {
  meDeben: number;
  leDebo: number;
  creditosSaldo: number;
  creditosIntereses: number;
  /** >0: Daniel le debe a Valentina · <0: Valentina le debe a Daniel */
  daniel: number;
};

const PIE_COLORS = ["#eab308", "#3b82f6", "#22c55e", "#a855f7", "#f97316", "#ef4444", "#14b8a6", "#e879f9", "#94a3b8", "#facc15"];
const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

function BarraPresupuesto({ pct, gastado, total }: { pct: number; gastado: number; total: number }) {
  const w = Math.min(pct, 100);
  const color = pct >= 100 ? "bg-red-500" : pct >= 80 ? "bg-yellow-500" : "bg-green-500";
  const txt = pct >= 100 ? "text-red-400" : pct >= 80 ? "text-yellow-400" : "text-green-400";
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-sm">
        <span className="text-zinc-400">
          Ejecutado <span className="text-white font-medium">{COP(gastado)}</span> de {COP(total)}
        </span>
        <span className={`${txt} font-semibold`}>{pct.toFixed(1)}%</span>
      </div>
      <div className="w-full bg-zinc-800 rounded-full h-2.5">
        <div className={`${color} h-2.5 rounded-full transition-all`} style={{ width: `${w}%` }} />
      </div>
      {pct >= 100 && <p className="text-xs text-red-400">Presupuesto superado</p>}
      {pct >= 80 && pct < 100 && <p className="text-xs text-yellow-500">Ya usaste más del 80% del presupuesto</p>}
    </div>
  );
}

export default function DashboardClient({
  resumen,
  obras,
  movimientos,
  obligaciones,
}: {
  resumen: ResumenObra[];
  obras: Pick<Obra, "id" | "nombre">[];
  movimientos: Movimiento[];
  obligaciones: Obligaciones;
}) {
  const [contexto, setContexto] = useState<Contexto>("obra");
  const [obraId, setObraId] = useState<string>(obras[0]?.id ?? "todas");
  const [desde, setDesde] = useState("");
  const [hasta, setHasta] = useState("");

  const filtrados = useMemo(() => {
    return movimientos.filter((m) => {
      if (contexto !== "consolidado" && m.contexto !== contexto) return false;
      if (contexto === "consolidado" && m.interno) return false;
      if (contexto === "obra" && obraId !== "todas" && m.obra_id && m.obra_id !== obraId) return false;
      if (desde && m.fecha < desde) return false;
      if (hasta && m.fecha > hasta) return false;
      return true;
    });
  }, [movimientos, contexto, obraId, desde, hasta]);

  const ingresos = filtrados.filter((m) => m.tipo === "ingreso").reduce((s, m) => s + m.monto, 0);
  const egresos = filtrados.filter((m) => m.tipo === "egreso").reduce((s, m) => s + m.monto, 0);

  const resumenObra = resumen.find((r) => r.obra_id === obraId) ?? resumen[0];

  const mensual = useMemo(() => {
    const map = new Map<string, { mes: string; Ingresos: number; Egresos: number }>();
    for (const m of filtrados) {
      const key = m.fecha.slice(0, 7);
      const row = map.get(key) ?? { mes: key, Ingresos: 0, Egresos: 0 };
      if (m.tipo === "ingreso") row.Ingresos += m.monto;
      else row.Egresos += m.monto;
      map.set(key, row);
    }
    return [...map.values()]
      .sort((a, b) => a.mes.localeCompare(b.mes))
      .map((r) => ({ ...r, mes: `${MESES[Number(r.mes.slice(5)) - 1]} ${r.mes.slice(2, 4)}` }));
  }, [filtrados]);

  const porCategoria = useMemo(() => {
    const map = new Map<string, number>();
    for (const m of filtrados) {
      if (m.tipo !== "egreso") continue;
      map.set(m.categoria, (map.get(m.categoria) ?? 0) + m.monto);
    }
    return [...map.entries()]
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [filtrados]);

  const contextos: { key: Contexto; label: string; icon: typeof Home }[] = [
    { key: "obra", label: "Obra", icon: Package },
    { key: "hogar", label: "Hogar", icon: Home },
    { key: "consolidado", label: "Consolidado", icon: ArrowLeftRight },
  ];

  return (
    <div className="space-y-6">
      {/* Controles */}
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex rounded-lg border border-zinc-800 overflow-hidden">
          {contextos.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => setContexto(key)}
              className={cn(
                "flex items-center gap-2 px-4 min-h-[44px] text-sm transition-colors",
                contexto === key ? "bg-yellow-500 text-black font-semibold" : "bg-zinc-900 text-zinc-400 hover:bg-zinc-800"
              )}
            >
              <Icon size={15} /> {label}
            </button>
          ))}
        </div>

        {contexto === "obra" && obras.length > 1 && (
          <div className="space-y-1">
            <Label className="text-zinc-500 text-xs">Obra</Label>
            <Select value={obraId} onValueChange={(v) => setObraId(v ?? "todas")}>
              <SelectTrigger className="bg-zinc-900 border-zinc-800 text-white w-52">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-zinc-800 border-zinc-700 text-white">
                <SelectItem value="todas">Todas</SelectItem>
                {obras.map((o) => (
                  <SelectItem key={o.id} value={o.id}>{o.nombre}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        <div className="space-y-1">
          <Label className="text-zinc-500 text-xs">Desde</Label>
          <Input type="date" value={desde} onChange={(e) => setDesde(e.target.value)}
            className="bg-zinc-900 border-zinc-800 text-white w-40" />
        </div>
        <div className="space-y-1">
          <Label className="text-zinc-500 text-xs">Hasta</Label>
          <Input type="date" value={hasta} onChange={(e) => setHasta(e.target.value)}
            className="bg-zinc-900 border-zinc-800 text-white w-40" />
        </div>
        {(desde || hasta) && (
          <button onClick={() => { setDesde(""); setHasta(""); }} className="text-xs text-zinc-500 hover:text-yellow-400 pb-2">
            Limpiar
          </button>
        )}
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Card className="bg-zinc-900 border-zinc-800">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm text-zinc-400">Ingresos</CardTitle>
            <HandCoins size={18} className="text-green-400" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-green-400">{COP(ingresos)}</p>
          </CardContent>
        </Card>
        <Card className="bg-zinc-900 border-zinc-800">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm text-zinc-400">Egresos</CardTitle>
            <Banknote size={18} className="text-red-400" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-red-400">{COP(egresos)}</p>
          </CardContent>
        </Card>
        <Card className="bg-zinc-900 border-zinc-800">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm text-zinc-400">Balance</CardTitle>
            <Wallet size={18} className="text-yellow-400" />
          </CardHeader>
          <CardContent>
            <p className={`text-2xl font-bold ${ingresos - egresos >= 0 ? "text-white" : "text-red-400"}`}>
              {COP(ingresos - egresos)}
            </p>
          </CardContent>
        </Card>
        {contexto === "obra" && resumenObra && (
          <Card className="bg-zinc-900 border-zinc-800">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm text-zinc-400">Avance físico</CardTitle>
              <TrendingUp size={18} className="text-purple-400" />
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-purple-400">{resumenObra.avance_fisico ?? 0}%</p>
              <p className="text-xs text-zinc-500 mt-1 truncate">{resumenObra.nombre}</p>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Obligaciones */}
      {(obligaciones.meDeben > 0 || obligaciones.leDebo > 0 || obligaciones.creditosSaldo > 0 || obligaciones.daniel !== 0) && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {obligaciones.creditosSaldo > 0 && (
            <Card className="bg-zinc-900 border-zinc-800">
              <CardContent className="py-3 px-4">
                <p className="text-xs text-zinc-500">Saldo créditos</p>
                <p className="text-lg font-bold text-yellow-400">{COP(Math.round(obligaciones.creditosSaldo))}</p>
                <p className="text-[10px] text-zinc-600">intereses pagados: {COP(Math.round(obligaciones.creditosIntereses))}</p>
              </CardContent>
            </Card>
          )}
          {obligaciones.meDeben > 0 && (
            <Card className="bg-zinc-900 border-zinc-800">
              <CardContent className="py-3 px-4">
                <p className="text-xs text-zinc-500">Me deben</p>
                <p className="text-lg font-bold text-green-400">{COP(obligaciones.meDeben)}</p>
              </CardContent>
            </Card>
          )}
          {obligaciones.leDebo > 0 && (
            <Card className="bg-zinc-900 border-zinc-800">
              <CardContent className="py-3 px-4">
                <p className="text-xs text-zinc-500">Le debo</p>
                <p className="text-lg font-bold text-red-400">{COP(obligaciones.leDebo)}</p>
              </CardContent>
            </Card>
          )}
          {obligaciones.daniel !== 0 && (
            <Card className="bg-zinc-900 border-zinc-800">
              <CardContent className="py-3 px-4">
                <p className="text-xs text-zinc-500">Hogar a medias (mes)</p>
                <p className={`text-lg font-bold ${obligaciones.daniel > 0 ? "text-yellow-400" : "text-blue-400"}`}>
                  {COP(Math.abs(obligaciones.daniel))}
                </p>
                <p className="text-[10px] text-zinc-600">{obligaciones.daniel > 0 ? "Daniel me debe" : "Le debo a Daniel"}</p>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* Barra de presupuesto */}
      {contexto === "obra" && resumenObra?.presupuesto_total ? (
        <Card className="bg-zinc-900 border-zinc-800">
          <CardContent className="py-4">
            <BarraPresupuesto
              pct={resumenObra.pct_ejecucion ?? 0}
              gastado={resumenObra.total_gastado ?? 0}
              total={resumenObra.presupuesto_total}
            />
          </CardContent>
        </Card>
      ) : null}

      {/* Gráficas */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="bg-zinc-900 border-zinc-800">
          <CardHeader>
            <CardTitle className="text-white text-base">Flujo de caja mensual</CardTitle>
          </CardHeader>
          <CardContent className="h-72">
            {mensual.length === 0 ? (
              <p className="text-zinc-500 text-sm text-center pt-20">Sin movimientos en el rango.</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={mensual}>
                  <XAxis dataKey="mes" stroke="#71717a" fontSize={12} />
                  <YAxis
                    stroke="#71717a" fontSize={11}
                    tickFormatter={(v: number) => `$${(v / 1_000_000).toFixed(0)}M`}
                  />
                  <Tooltip
                    formatter={(value) => COP(Number(value))}
                    contentStyle={{ backgroundColor: "#18181b", border: "1px solid #3f3f46", borderRadius: 8 }}
                    labelStyle={{ color: "#a1a1aa" }}
                  />
                  <Legend />
                  <Bar dataKey="Ingresos" fill="#22c55e" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="Egresos" fill="#eab308" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card className="bg-zinc-900 border-zinc-800">
          <CardHeader>
            <CardTitle className="text-white text-base">Egresos por categoría</CardTitle>
          </CardHeader>
          <CardContent className="h-72">
            {porCategoria.length === 0 ? (
              <p className="text-zinc-500 text-sm text-center pt-20">Sin egresos en el rango.</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={porCategoria} dataKey="value" nameKey="name"
                    cx="50%" cy="50%" outerRadius={90}
                    label={(p) => `${((Number(p.percent) || 0) * 100).toFixed(0)}%`}
                    labelLine={false}
                  >
                    {porCategoria.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value) => COP(Number(value))}
                    contentStyle={{ backgroundColor: "#18181b", border: "1px solid #3f3f46", borderRadius: 8 }}
                  />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
