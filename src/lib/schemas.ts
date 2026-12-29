import { z } from "zod";

// Segunda capa de validación: todo lo que llega a un .insert() pasa
// primero por su schema (los formularios ya lo validan con zodResolver).
export function parseForInsert<S extends z.ZodType>(schema: S, data: unknown): z.output<S> {
  return schema.parse(data);
}

export const metodoPagoEnum = z.enum(["efectivo", "transferencia", "debito", "credito", "otro"]);

export const metodoPagoLabel: Record<string, string> = {
  efectivo: "Efectivo",
  transferencia: "Transferencia",
  debito: "Débito",
  credito: "Crédito",
  otro: "Otro",
};

export const categoriaHogarEnum = z.enum([
  "arriendo",
  "servicios",
  "internet",
  "mercado",
  "transporte",
  "salud",
  "educacion",
  "suscripciones",
  "otro",
]);

export const categoriaHogarLabel: Record<string, string> = {
  arriendo: "Arriendo",
  servicios: "Servicios",
  internet: "Internet",
  mercado: "Mercado",
  transporte: "Transporte",
  salud: "Salud",
  educacion: "Educación",
  suscripciones: "Suscripciones",
  otro: "Otro",
};

export const categoriaAdminEnum = z.enum([
  "papeleria",
  "notaria",
  "transporte",
  "alimentacion",
  "combustible",
  "otro",
]);

export const categoriaAdminLabel: Record<string, string> = {
  papeleria: "Papelería",
  notaria: "Notaría",
  transporte: "Transporte",
  alimentacion: "Alimentación",
  combustible: "Combustible",
  otro: "Otro",
};

export const pagadorHogarEnum = z.enum(["Valentina", "Daniel"]);

export const gastoHogarSchema = z.object({
  descripcion: z.string().min(2, "Describe el gasto"),
  categoria: categoriaHogarEnum,
  monto: z.coerce.number().positive("Debe ser mayor a 0"),
  fecha: z.string().min(1, "Requerido"),
  metodo_pago: metodoPagoEnum,
  pagado_por: pagadorHogarEnum.optional(),
  recurrente_id: z.string().uuid().nullable().optional(),
  comprobante_url: z.string().nullable().optional(),
});

export const materialSchema = z.object({
  obra_id: z.string().min(1, "Selecciona una obra"),
  proveedor_id: z.string().uuid().nullable().optional(),
  nombre: z.string().min(2, "Mínimo 2 caracteres"),
  cantidad: z.coerce.number().positive("Debe ser mayor a 0"),
  precio_unitario: z.coerce.number().min(0, "No puede ser negativo"),
  fecha_compra: z.string().optional(),
  factura_a: z.string().optional(),
});

export const proveedorSchema = z.object({
  nombre: z.string().min(2, "Mínimo 2 caracteres"),
  contacto: z.string().optional(),
  ciudad: z.string().optional(),
});

export const pagoProveedorSchema = z.object({
  obra_id: z.string().min(1, "Selecciona una obra"),
  fecha_pago: z.string().min(1, "Requerido"),
  monto: z.coerce.number().positive("Debe ser mayor a 0"),
  metodo_pago: metodoPagoEnum,
  notas: z.string().optional(),
});

export const gastoAdminSchema = z.object({
  obra_id: z.string().min(1, "Selecciona una obra"),
  descripcion: z.string().min(2, "Describe el gasto"),
  categoria: categoriaAdminEnum,
  monto: z.coerce.number().positive("Debe ser mayor a 0"),
  fecha: z.string().optional(),
});

export const avanceSchema = z.object({
  obra_id: z.string().min(1, "Selecciona una obra"),
  porcentaje_avance: z.coerce.number().min(0).max(100, "Máximo 100%"),
  descripcion: z.string().optional(),
  fecha: z.string().min(1, "Requerido"),
});

export const ingresoSchema = z.object({
  contexto: z.enum(["obra", "hogar"]),
  obra_id: z.string().nullable().optional(),
  descripcion: z.string().min(2, "Describe el ingreso"),
  monto: z.coerce.number().positive("Debe ser mayor a 0"),
  fecha: z.string().min(1, "Requerido"),
  metodo_pago: metodoPagoEnum,
});

export const transferenciaSchema = z.object({
  obra_id: z.string().min(1, "Selecciona una obra"),
  direccion: z.enum(["obra_a_hogar", "hogar_a_obra"]),
  monto: z.coerce.number().positive("Debe ser mayor a 0"),
  fecha: z.string().min(1, "Requerido"),
  descripcion: z.string().optional(),
});

export const recurrenteSchema = z.object({
  nombre: z.string().min(2, "Mínimo 2 caracteres"),
  categoria: categoriaHogarEnum,
  monto_estimado: z.coerce.number().positive("Debe ser mayor a 0").optional(),
  dia_pago: z.coerce.number().int().min(1).max(31).optional(),
});

export const presupuestoHogarSchema = z.object({
  monto: z.coerce.number().positive("Debe ser mayor a 0"),
  categoria: categoriaHogarEnum.nullable().optional(),
});

export const deudaTipoEnum = z.enum(["me_deben", "le_debo"]);

export const deudaTipoLabel: Record<string, string> = {
  me_deben: "Me debe",
  le_debo: "Le debo",
};

export const deudaSchema = z.object({
  tipo: deudaTipoEnum,
  persona: z.string().min(2, "¿A quién?"),
  descripcion: z.string().min(2, "Describe la deuda"),
  monto: z.coerce.number().positive("Debe ser mayor a 0"),
  fecha: z.string().min(1, "Requerido"),
});

export const abonoDeudaSchema = z.object({
  monto: z.coerce.number().positive("Debe ser mayor a 0"),
  fecha: z.string().min(1, "Requerido"),
  nota: z.string().optional(),
});

export const creditoSchema = z.object({
  titular: z.string().min(2, "¿De quién es el crédito?"),
  entidad: z.string().optional(),
  descripcion: z.string().min(2, "Describe el crédito"),
  monto: z.coerce.number().positive("Debe ser mayor a 0"),
  tasa_anual: z.coerce.number().min(0, "No puede ser negativa").max(200, "Revisa la tasa"),
  cuota_mensual: z.coerce.number().positive("Debe ser mayor a 0"),
  total_cuotas: z.coerce.number().int().positive("Mínimo 1 cuota"),
  fecha_inicio: z.string().min(1, "Requerido"),
});

export const pagoCreditoSchema = z.object({
  monto: z.coerce.number().positive("Debe ser mayor a 0"),
  fecha: z.string().min(1, "Requerido"),
  nota: z.string().optional(),
});
