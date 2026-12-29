import type { Database } from "./database.types";

type Tables = Database["public"]["Tables"];
type Views = Database["public"]["Views"];

export type Obra = Tables["obras"]["Row"];
export type Proveedor = Tables["proveedores"]["Row"];
export type GastoAdmin = Tables["gastos_admin"]["Row"];
export type Personal = Tables["personal"]["Row"];
export type NominaPago = Tables["nomina_pagos"]["Row"];
export type AvanceObra = Tables["avance_obra"]["Row"];
export type Ingreso = Tables["ingresos"]["Row"];
export type Transferencia = Tables["transferencias_internas"]["Row"];
export type GastoHogar = Tables["gastos_hogar"]["Row"];
export type GastoRecurrente = Tables["gastos_recurrentes"]["Row"];
export type PresupuestoHogar = Tables["presupuestos_hogar"]["Row"];
export type PagoProveedor = Tables["pagos_proveedor"]["Row"];
export type Deuda = Tables["deudas"]["Row"];
export type AbonoDeuda = Tables["abonos_deuda"]["Row"];
export type Credito = Tables["creditos"]["Row"];
export type PagoCredito = Tables["pagos_credito"]["Row"];

export type ResumenObra = Views["v_resumen_obra"]["Row"];
export type ProveedorSaldo = Views["v_proveedor_saldos"]["Row"];
export type PersonalSaldo = Views["v_personal_saldos"]["Row"];
export type DeudaSaldo = Views["v_deudas_saldos"]["Row"];
export type CreditoResumen = Views["v_creditos_resumen"]["Row"];

export type Material = Tables["materiales"]["Row"] & {
  proveedores?: Pick<Proveedor, "nombre"> | null;
};

export type NominaEstado = Personal & {
  total_pagado: number;
  saldo_pendiente: number;
  pagos: NominaPago[];
};
