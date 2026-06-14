-- ============================================================
-- SCHEMA: Gestión de Obra
-- Pegar en: Supabase > SQL Editor > New query
-- ============================================================

CREATE TABLE obras (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre TEXT NOT NULL,
  direccion TEXT,
  presupuesto_total NUMERIC(12,2),
  fecha_inicio DATE,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE proveedores (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre TEXT NOT NULL,
  contacto TEXT,
  ciudad TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE materiales (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  obra_id UUID REFERENCES obras(id) ON DELETE CASCADE,
  proveedor_id UUID REFERENCES proveedores(id),
  nombre TEXT NOT NULL,
  cantidad NUMERIC(10,2),
  precio_unitario NUMERIC(10,2),
  fecha_compra DATE,
  factura_a TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE gastos_admin (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  obra_id UUID REFERENCES obras(id) ON DELETE CASCADE,
  descripcion TEXT NOT NULL,
  categoria TEXT CHECK (categoria IN ('papeleria','notaria','transporte','alimentacion','combustible','otro')),
  monto NUMERIC(10,2),
  fecha DATE,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE personal (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  obra_id UUID REFERENCES obras(id) ON DELETE CASCADE,
  nombre TEXT NOT NULL,
  rol TEXT CHECK (rol IN ('oficial','maestro_obra','contratista','otro')),
  presupuesto_inicial NUMERIC(12,2),
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE nomina_pagos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  personal_id UUID REFERENCES personal(id) ON DELETE CASCADE,
  obra_id UUID REFERENCES obras(id) ON DELETE CASCADE,
  fecha_pago DATE NOT NULL,
  monto NUMERIC(10,2) NOT NULL,
  trabajo_realizado TEXT,
  periodo_desde DATE,
  periodo_hasta DATE,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE avance_obra (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  obra_id UUID REFERENCES obras(id) ON DELETE CASCADE,
  porcentaje_avance NUMERIC(5,2) CHECK (porcentaje_avance BETWEEN 0 AND 100),
  descripcion TEXT,
  fotos TEXT[],
  fecha DATE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);
