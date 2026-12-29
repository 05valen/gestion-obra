import { createClient } from "@/lib/supabase/server";
import DashboardClient, { Movimiento } from "@/components/dashboard/DashboardClient";
import { categoriaHogarLabel } from "@/lib/schemas";

export default async function DashboardPage() {
  const supabase = await createClient();

  const [resumen, obras, materiales, gastosAdmin, nomina, pagosProv, ingresos, transf, gastosHogar] =
    await Promise.all([
      supabase.from("v_resumen_obra").select("*"),
      supabase.from("obras").select("id, nombre").order("nombre"),
      supabase.from("materiales").select("obra_id, fecha_compra, cantidad, precio_unitario"),
      supabase.from("gastos_admin").select("obra_id, fecha, monto"),
      supabase.from("nomina_pagos").select("obra_id, fecha_pago, monto"),
      supabase.from("pagos_proveedor").select("obra_id, fecha_pago, monto"),
      supabase.from("ingresos").select("obra_id, contexto, fecha, monto"),
      supabase.from("transferencias_internas").select("obra_id, direccion, fecha, monto"),
      supabase.from("gastos_hogar").select("fecha, monto, categoria"),
    ]);

  const movimientos: Movimiento[] = [];

  for (const m of materiales.data ?? [])
    movimientos.push({
      fecha: m.fecha_compra ?? "", monto: (m.cantidad ?? 0) * (m.precio_unitario ?? 0),
      tipo: "egreso", contexto: "obra", categoria: "Materiales", obra_id: m.obra_id,
    });
  for (const g of gastosAdmin.data ?? [])
    movimientos.push({
      fecha: g.fecha ?? "", monto: g.monto ?? 0,
      tipo: "egreso", contexto: "obra", categoria: "Gastos admin.", obra_id: g.obra_id,
    });
  for (const n of nomina.data ?? [])
    movimientos.push({
      fecha: n.fecha_pago, monto: n.monto,
      tipo: "egreso", contexto: "obra", categoria: "Nómina", obra_id: n.obra_id,
    });
  for (const p of pagosProv.data ?? [])
    movimientos.push({
      fecha: p.fecha_pago, monto: p.monto,
      tipo: "egreso", contexto: "obra", categoria: "Pagos proveedores", obra_id: p.obra_id,
    });
  for (const i of ingresos.data ?? [])
    movimientos.push({
      fecha: i.fecha, monto: i.monto,
      tipo: "ingreso", contexto: i.contexto as "obra" | "hogar", categoria: "Ingresos", obra_id: i.obra_id,
    });
  for (const t of transf.data ?? []) {
    // Un retiro = egreso en la obra + ingreso en el hogar (se excluyen del consolidado).
    const [eg, ing] = t.direccion === "obra_a_hogar"
      ? [{ tipo: "egreso" as const, contexto: "obra" as const, cat: "Retiro a hogar" },
         { tipo: "ingreso" as const, contexto: "hogar" as const, cat: "Retiro de obra" }]
      : [{ tipo: "egreso" as const, contexto: "hogar" as const, cat: "Aporte a obra" },
         { tipo: "ingreso" as const, contexto: "obra" as const, cat: "Aporte del hogar" }];
    movimientos.push(
      { fecha: t.fecha, monto: t.monto, tipo: eg.tipo, contexto: eg.contexto, categoria: eg.cat, obra_id: t.obra_id, interno: true },
      { fecha: t.fecha, monto: t.monto, tipo: ing.tipo, contexto: ing.contexto, categoria: ing.cat, obra_id: t.obra_id, interno: true },
    );
  }
  for (const g of gastosHogar.data ?? [])
    movimientos.push({
      fecha: g.fecha, monto: g.monto,
      tipo: "egreso", contexto: "hogar",
      categoria: categoriaHogarLabel[g.categoria] ?? g.categoria, obra_id: null,
    });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Dashboard</h1>
        <p className="text-zinc-400 text-sm mt-1">Obra, hogar y flujo de caja consolidado</p>
      </div>
      <DashboardClient
        resumen={resumen.data ?? []}
        obras={obras.data ?? []}
        movimientos={movimientos}
      />
    </div>
  );
}
