"use client";

import { hoyLocal } from "@/lib/format";

const NOMBRES_MES = [
  "enero", "febrero", "marzo", "abril", "mayo", "junio",
  "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
];

/** "2026-12" — clave YYYY-MM de una fecha YYYY-MM-DD (hoy si se omite) */
export const mesKey = (fecha?: string | null) => (fecha || hoyLocal()).slice(0, 7);

/** "diciembre 2026" a partir de "2026-12" */
export const mesLabel = (ym: string) => {
  const [y, m] = ym.split("-").map(Number);
  return `${NOMBRES_MES[m - 1]} ${y}`;
};

/** Meses presentes en una lista de fechas, más recientes primero */
export const mesesDe = (fechas: (string | null)[]) =>
  [...new Set(fechas.filter((f): f is string => !!f).map(mesKey))].sort().reverse();

/** Selector de mes para filtrar tablas. value "" = todos */
export function MesSelector({
  meses,
  value,
  onChange,
}: {
  meses: string[];
  value: string;
  onChange: (m: string) => void;
}) {
  const opciones = meses.includes(mesKey()) ? meses : [mesKey(), ...meses];
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="bg-zinc-800 border border-zinc-700 text-zinc-300 text-sm rounded-md px-2 h-9"
    >
      <option value="">Todos</option>
      {opciones.map((m) => (
        <option key={m} value={m}>
          {mesLabel(m)}
        </option>
      ))}
    </select>
  );
}
