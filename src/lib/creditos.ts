import type { CreditoResumen, PagoCredito } from "@/types";

/** La vista devuelve columnas anulables; se normalizan una sola vez */
export type CreditoData = {
  id: string;
  titular: string;
  entidad: string | null;
  descripcion: string;
  monto: number;
  tasa_anual: number;
  cuota_mensual: number;
  total_cuotas: number;
  fecha_inicio: string;
  cuotas_pagadas: number;
  total_pagado: number;
};

export const normCredito = (c: CreditoResumen): CreditoData => ({
  id: c.id ?? "",
  titular: c.titular ?? "",
  entidad: c.entidad,
  descripcion: c.descripcion ?? "",
  monto: c.monto ?? 0,
  tasa_anual: c.tasa_anual ?? 0,
  cuota_mensual: c.cuota_mensual ?? 0,
  total_cuotas: c.total_cuotas ?? 0,
  fecha_inicio: c.fecha_inicio ?? "",
  cuotas_pagadas: c.cuotas_pagadas ?? 0,
  total_pagado: c.total_pagado ?? 0,
});

export type PagoCalc = PagoCredito & {
  interes: number;
  capital: number;
  saldo: number;
  proyectado?: boolean;
};

/** Tasa mensual equivalente a la tasa efectiva anual */
export const tasaMensual = (tasaAnual: number) => Math.pow(1 + tasaAnual / 100, 1 / 12) - 1;

/** Suma N meses a una fecha YYYY-MM-DD */
const sumarMeses = (fecha: string, meses: number) => {
  const [y, m, d] = fecha.split("-").map(Number);
  const dt = new Date(y, m - 1 + meses, d);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
};

/**
 * Amortización francesa: cada pago cubre primero interés del saldo y el resto
 * va a capital. Con `incluirProyeccion` sigue simulando cuotas futuras
 * (cuota_mensual) hasta agotar total_cuotas o saldar el crédito.
 */
export function amortizar(credito: CreditoData, pagos: PagoCredito[], incluirProyeccion = false): PagoCalc[] {
  const tm = tasaMensual(credito.tasa_anual);
  let saldo = credito.monto;
  const reales = [...pagos]
    .sort((a, b) => (a.fecha ?? "").localeCompare(b.fecha ?? "") || a.created_at.localeCompare(b.created_at))
    .map((p) => {
      const interes = saldo * tm;
      const capital = Math.min(Math.max(0, p.monto - interes), saldo);
      saldo = Math.max(0, saldo - capital);
      return { ...p, interes, capital, saldo };
    });

  if (!incluirProyeccion) return reales;

  const proyectados: PagoCalc[] = [];
  let cuota = reales.length + 1;
  while (saldo > 0.5 && cuota <= credito.total_cuotas) {
    const interes = saldo * tm;
    const capital = Math.min(Math.max(0, credito.cuota_mensual - interes), saldo);
    saldo = Math.max(0, saldo - capital);
    proyectados.push({
      id: `proy-${cuota}`,
      credito_id: credito.id,
      user_id: "",
      monto: Math.round(credito.cuota_mensual),
      fecha: sumarMeses(credito.fecha_inicio, cuota - 1),
      nota: "Proyección",
      created_at: "",
      interes,
      capital,
      saldo,
      proyectado: true,
    });
    cuota++;
  }
  return [...reales, ...proyectados];
}
