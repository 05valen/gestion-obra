export type Obra = {
  id: string;
  nombre: string;
  direccion: string | null;
  presupuesto_total: number | null;
  fecha_inicio: string | null;
  created_at: string;
};

export type Proveedor = {
  id: string;
  nombre: string;
  contacto: string | null;
  ciudad: string | null;
  created_at: string;
};

export type Material = {
  id: string;
  obra_id: string;
  proveedor_id: string | null;
  nombre: string;
  cantidad: number;
  precio_unitario: number;
  fecha_compra: string | null;
  factura_a: string | null;
  created_at: string;
  proveedores?: Proveedor;
};

export type GastoAdmin = {
  id: string;
  obra_id: string;
  descripcion: string;
  categoria: "papeleria" | "notaria" | "transporte" | "alimentacion" | "combustible" | "otro";
  monto: number;
  fecha: string | null;
  created_at: string;
};

export type Personal = {
  id: string;
  obra_id: string;
  nombre: string;
  rol: "oficial" | "maestro_obra" | "contratista" | "otro";
  presupuesto_inicial: number | null;
  created_at: string;
};

export type NominaEstado = Personal & {
  total_pagado: number;
  saldo_pendiente: number;
  pagos: NominaPago[];
};

export type NominaPago = {
  id: string;
  personal_id: string;
  obra_id: string;
  fecha_pago: string;
  monto: number;
  trabajo_realizado: string | null;
  periodo_desde: string | null;
  periodo_hasta: string | null;
  created_at: string;
  personal?: Personal;
};

export type AvanceObra = {
  id: string;
  obra_id: string;
  porcentaje_avance: number;
  descripcion: string | null;
  fotos: string[] | null;
  fecha: string;
  created_at: string;
};
