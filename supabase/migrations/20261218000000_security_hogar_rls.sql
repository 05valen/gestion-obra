-- ============================================================
-- MIGRATION: user_id + RLS + integridad financiera + módulo Hogar
-- DoD sección 1: arquitectura, seguridad y base de datos
-- ============================================================

-- ------------------------------------------------------------
-- 1. user_id en todas las tablas existentes
--    default auth.uid(): los inserts vía API con sesión quedan
--    asignados automáticamente al usuario autenticado.
-- ------------------------------------------------------------
ALTER TABLE obras          ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) DEFAULT auth.uid();
ALTER TABLE proveedores    ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) DEFAULT auth.uid();
ALTER TABLE materiales     ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) DEFAULT auth.uid();
ALTER TABLE gastos_admin   ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) DEFAULT auth.uid();
ALTER TABLE personal       ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) DEFAULT auth.uid();
ALTER TABLE nomina_pagos   ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) DEFAULT auth.uid();
ALTER TABLE avance_obra    ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) DEFAULT auth.uid();

-- Backfill: filas existentes quedan asignadas al primer usuario
-- registrado (admin). En un proyecto cloud nuevo no hay filas y
-- estos UPDATE no hacen nada.
UPDATE obras        SET user_id = (SELECT id FROM auth.users ORDER BY created_at LIMIT 1) WHERE user_id IS NULL;
UPDATE proveedores  SET user_id = (SELECT id FROM auth.users ORDER BY created_at LIMIT 1) WHERE user_id IS NULL;
UPDATE materiales   SET user_id = (SELECT id FROM auth.users ORDER BY created_at LIMIT 1) WHERE user_id IS NULL;
UPDATE gastos_admin SET user_id = (SELECT id FROM auth.users ORDER BY created_at LIMIT 1) WHERE user_id IS NULL;
UPDATE personal     SET user_id = (SELECT id FROM auth.users ORDER BY created_at LIMIT 1) WHERE user_id IS NULL;
UPDATE nomina_pagos SET user_id = (SELECT id FROM auth.users ORDER BY created_at LIMIT 1) WHERE user_id IS NULL;
UPDATE avance_obra  SET user_id = (SELECT id FROM auth.users ORDER BY created_at LIMIT 1) WHERE user_id IS NULL;

ALTER TABLE obras        ALTER COLUMN user_id SET NOT NULL;
ALTER TABLE proveedores  ALTER COLUMN user_id SET NOT NULL;
ALTER TABLE materiales   ALTER COLUMN user_id SET NOT NULL;
ALTER TABLE gastos_admin ALTER COLUMN user_id SET NOT NULL;
ALTER TABLE personal     ALTER COLUMN user_id SET NOT NULL;
ALTER TABLE nomina_pagos ALTER COLUMN user_id SET NOT NULL;
ALTER TABLE avance_obra  ALTER COLUMN user_id SET NOT NULL;

-- ------------------------------------------------------------
-- 2. Integridad financiera
--    NUMERIC(14,2) para todos los montos + CHECKs positivos.
-- ------------------------------------------------------------
ALTER TABLE obras        ALTER COLUMN presupuesto_total  TYPE NUMERIC(14,2);
ALTER TABLE materiales   ALTER COLUMN cantidad           TYPE NUMERIC(14,2);
ALTER TABLE materiales   ALTER COLUMN precio_unitario    TYPE NUMERIC(14,2);
ALTER TABLE gastos_admin ALTER COLUMN monto              TYPE NUMERIC(14,2);
ALTER TABLE personal     ALTER COLUMN presupuesto_inicial TYPE NUMERIC(14,2);
ALTER TABLE nomina_pagos ALTER COLUMN monto              TYPE NUMERIC(14,2);

ALTER TABLE obras        ADD CONSTRAINT obras_presupuesto_positivo   CHECK (presupuesto_total IS NULL OR presupuesto_total >= 0);
ALTER TABLE materiales   ADD CONSTRAINT materiales_cantidad_positiva CHECK (cantidad IS NULL OR cantidad > 0);
ALTER TABLE materiales   ADD CONSTRAINT materiales_precio_positivo   CHECK (precio_unitario IS NULL OR precio_unitario >= 0);
ALTER TABLE gastos_admin ADD CONSTRAINT gastos_admin_monto_positivo  CHECK (monto IS NULL OR monto > 0);
ALTER TABLE personal     ADD CONSTRAINT personal_presupuesto_positivo CHECK (presupuesto_inicial IS NULL OR presupuesto_inicial >= 0);
ALTER TABLE nomina_pagos ADD CONSTRAINT nomina_pagos_monto_positivo  CHECK (monto > 0);

-- Catálogos críticos: RESTRICT (no borrar proveedor/trabajador con
-- registros asociados) + soft-delete con flag activo.
ALTER TABLE nomina_pagos DROP CONSTRAINT nomina_pagos_personal_id_fkey,
  ADD CONSTRAINT nomina_pagos_personal_id_fkey FOREIGN KEY (personal_id) REFERENCES personal(id) ON DELETE RESTRICT;
ALTER TABLE materiales DROP CONSTRAINT materiales_proveedor_id_fkey,
  ADD CONSTRAINT materiales_proveedor_id_fkey FOREIGN KEY (proveedor_id) REFERENCES proveedores(id) ON DELETE RESTRICT;

ALTER TABLE proveedores ADD COLUMN IF NOT EXISTS activo BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE personal    ADD COLUMN IF NOT EXISTS activo BOOLEAN NOT NULL DEFAULT TRUE;

-- ------------------------------------------------------------
-- 3. Módulo Hogar y finanzas
--    Separación estricta: gastos_hogar/ingresos hogar NUNCA llevan
--    obra_id; los cruces de plata van por transferencias_internas.
-- ------------------------------------------------------------
CREATE TABLE ingresos (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES auth.users(id) DEFAULT auth.uid(),
  contexto    TEXT NOT NULL CHECK (contexto IN ('obra','hogar')),
  obra_id     UUID REFERENCES obras(id) ON DELETE CASCADE,
  descripcion TEXT NOT NULL,
  monto       NUMERIC(14,2) NOT NULL CHECK (monto > 0),
  fecha       DATE NOT NULL,
  metodo_pago TEXT NOT NULL DEFAULT 'efectivo'
              CHECK (metodo_pago IN ('efectivo','transferencia','debito','credito','otro')),
  created_at  TIMESTAMPTZ DEFAULT now(),
  CHECK ((contexto = 'obra' AND obra_id IS NOT NULL)
      OR (contexto = 'hogar' AND obra_id IS NULL))
);

-- Retiros/abonos entre la plata de la obra y la del hogar.
CREATE TABLE transferencias_internas (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES auth.users(id) DEFAULT auth.uid(),
  obra_id     UUID NOT NULL REFERENCES obras(id) ON DELETE CASCADE,
  direccion   TEXT NOT NULL CHECK (direccion IN ('obra_a_hogar','hogar_a_obra')),
  monto       NUMERIC(14,2) NOT NULL CHECK (monto > 0),
  fecha       DATE NOT NULL,
  descripcion TEXT,
  created_at  TIMESTAMPTZ DEFAULT now()
);

-- Gastos fijos del hogar (arriendo, servicios, internet...) para el
-- checklist mensual Pagado/Pendiente.
CREATE TABLE gastos_recurrentes (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id        UUID NOT NULL REFERENCES auth.users(id) DEFAULT auth.uid(),
  nombre         TEXT NOT NULL,
  categoria      TEXT NOT NULL CHECK (categoria IN
                 ('arriendo','servicios','internet','mercado','transporte','salud','educacion','suscripciones','otro')),
  monto_estimado NUMERIC(14,2) CHECK (monto_estimado IS NULL OR monto_estimado > 0),
  dia_pago       SMALLINT CHECK (dia_pago BETWEEN 1 AND 31),
  activo         BOOLEAN NOT NULL DEFAULT TRUE,
  created_at     TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE gastos_hogar (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES auth.users(id) DEFAULT auth.uid(),
  recurrente_id   UUID REFERENCES gastos_recurrentes(id) ON DELETE SET NULL,
  descripcion     TEXT NOT NULL,
  categoria       TEXT NOT NULL CHECK (categoria IN
                  ('arriendo','servicios','internet','mercado','transporte','salud','educacion','suscripciones','otro')),
  monto           NUMERIC(14,2) NOT NULL CHECK (monto > 0),
  fecha           DATE NOT NULL DEFAULT CURRENT_DATE,
  metodo_pago     TEXT NOT NULL DEFAULT 'efectivo'
                  CHECK (metodo_pago IN ('efectivo','transferencia','debito','credito','otro')),
  comprobante_url TEXT,
  created_at      TIMESTAMPTZ DEFAULT now()
);

-- Tope mensual del hogar: categoria NULL = presupuesto global del mes.
CREATE TABLE presupuestos_hogar (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID NOT NULL REFERENCES auth.users(id) DEFAULT auth.uid(),
  anio       SMALLINT NOT NULL,
  mes        SMALLINT NOT NULL CHECK (mes BETWEEN 1 AND 12),
  categoria  TEXT CHECK (categoria IS NULL OR categoria IN
             ('arriendo','servicios','internet','mercado','transporte','salud','educacion','suscripciones','otro')),
  monto      NUMERIC(14,2) NOT NULL CHECK (monto > 0),
  created_at TIMESTAMPTZ DEFAULT now()
);
CREATE UNIQUE INDEX presupuestos_hogar_uq
  ON presupuestos_hogar (user_id, anio, mes, categoria) NULLS NOT DISTINCT;

-- Pagos a proveedores → cuentas por pagar (Total comprado - pagado).
CREATE TABLE pagos_proveedor (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID NOT NULL REFERENCES auth.users(id) DEFAULT auth.uid(),
  proveedor_id UUID NOT NULL REFERENCES proveedores(id) ON DELETE RESTRICT,
  obra_id      UUID NOT NULL REFERENCES obras(id) ON DELETE CASCADE,
  fecha_pago   DATE NOT NULL,
  monto        NUMERIC(14,2) NOT NULL CHECK (monto > 0),
  metodo_pago  TEXT NOT NULL DEFAULT 'transferencia'
               CHECK (metodo_pago IN ('efectivo','transferencia','debito','credito','otro')),
  notas        TEXT,
  created_at   TIMESTAMPTZ DEFAULT now()
);

-- Índices para los filtros de RLS y los joins por obra.
CREATE INDEX idx_obras_user           ON obras(user_id);
CREATE INDEX idx_proveedores_user     ON proveedores(user_id);
CREATE INDEX idx_materiales_user      ON materiales(user_id);
CREATE INDEX idx_materiales_obra      ON materiales(obra_id);
CREATE INDEX idx_gastos_admin_user    ON gastos_admin(user_id);
CREATE INDEX idx_personal_user        ON personal(user_id);
CREATE INDEX idx_nomina_pagos_user    ON nomina_pagos(user_id);
CREATE INDEX idx_nomina_obra          ON nomina_pagos(obra_id);
CREATE INDEX idx_avance_obra_user     ON avance_obra(user_id);
CREATE INDEX idx_ingresos_user        ON ingresos(user_id);
CREATE INDEX idx_transferencias_user  ON transferencias_internas(user_id);
CREATE INDEX idx_recurrentes_user     ON gastos_recurrentes(user_id);
CREATE INDEX idx_gastos_hogar_user    ON gastos_hogar(user_id, fecha);
CREATE INDEX idx_presupuestos_user    ON presupuestos_hogar(user_id);
CREATE INDEX idx_pagos_prov_user      ON pagos_proveedor(user_id);

-- ------------------------------------------------------------
-- 4. Vistas agregadas (security_invoker = respetan RLS del caller)
--    KPIs se calculan en Postgres, no con .reduce() en el cliente.
-- ------------------------------------------------------------
CREATE OR REPLACE VIEW v_resumen_obra
WITH (security_invoker = on) AS
SELECT
  o.id                AS obra_id,
  o.user_id,
  o.nombre,
  o.presupuesto_total,
  COALESCE(m.total, 0) AS total_materiales,
  COALESCE(g.total, 0) AS total_gastos_admin,
  COALESCE(n.total, 0) AS total_nomina,
  COALESCE(i.total, 0) AS total_ingresos,
  COALESCE(t.total, 0) AS total_retiros_a_hogar,
  COALESCE(m.total, 0) + COALESCE(g.total, 0) + COALESCE(n.total, 0) AS total_gastado,
  CASE WHEN o.presupuesto_total > 0
       THEN ROUND((COALESCE(m.total,0)+COALESCE(g.total,0)+COALESCE(n.total,0)) * 100.0 / o.presupuesto_total, 2)
  END AS pct_ejecucion,
  (SELECT MAX(a.porcentaje_avance) FROM avance_obra a WHERE a.obra_id = o.id) AS avance_fisico
FROM obras o
LEFT JOIN (SELECT obra_id, SUM(cantidad * precio_unitario) AS total FROM materiales GROUP BY obra_id) m ON m.obra_id = o.id
LEFT JOIN (SELECT obra_id, SUM(monto) AS total FROM gastos_admin GROUP BY obra_id) g ON g.obra_id = o.id
LEFT JOIN (SELECT obra_id, SUM(monto) AS total FROM nomina_pagos GROUP BY obra_id) n ON n.obra_id = o.id
LEFT JOIN (SELECT obra_id, SUM(monto) AS total FROM ingresos WHERE contexto = 'obra' GROUP BY obra_id) i ON i.obra_id = o.id
LEFT JOIN (SELECT obra_id, SUM(monto) AS total FROM transferencias_internas WHERE direccion = 'obra_a_hogar' GROUP BY obra_id) t ON t.obra_id = o.id;

CREATE OR REPLACE VIEW v_proveedor_saldos
WITH (security_invoker = on) AS
SELECT
  p.id    AS proveedor_id,
  p.user_id,
  p.nombre,
  p.activo,
  COALESCE(m.total, 0)  AS total_comprado,
  COALESCE(pg.total, 0) AS total_pagado,
  COALESCE(m.total, 0) - COALESCE(pg.total, 0) AS saldo_pendiente
FROM proveedores p
LEFT JOIN (SELECT proveedor_id, SUM(cantidad * precio_unitario) AS total FROM materiales GROUP BY proveedor_id) m ON m.proveedor_id = p.id
LEFT JOIN (SELECT proveedor_id, SUM(monto) AS total FROM pagos_proveedor GROUP BY proveedor_id) pg ON pg.proveedor_id = p.id;

CREATE OR REPLACE VIEW v_personal_saldos
WITH (security_invoker = on) AS
SELECT
  p.id   AS personal_id,
  p.user_id,
  p.obra_id,
  p.nombre,
  p.rol,
  p.activo,
  p.presupuesto_inicial,
  COALESCE(n.total, 0) AS total_pagado,
  COALESCE(p.presupuesto_inicial, 0) - COALESCE(n.total, 0) AS saldo_pendiente
FROM personal p
LEFT JOIN (SELECT personal_id, SUM(monto) AS total FROM nomina_pagos GROUP BY personal_id) n ON n.personal_id = p.id;

-- ------------------------------------------------------------
-- 5. Grants de API + Row Level Security en TODAS las tablas
--    authenticated puede hacer CRUD (RLS filtra a sus filas);
--    anon solo SELECT (RLS le devuelve cero filas igual).
--    Ninguna query devuelve datos de otro usuario.
-- ------------------------------------------------------------
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO anon;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO authenticated;

ALTER TABLE obras                   ENABLE ROW LEVEL SECURITY;
ALTER TABLE proveedores             ENABLE ROW LEVEL SECURITY;
ALTER TABLE materiales              ENABLE ROW LEVEL SECURITY;
ALTER TABLE gastos_admin            ENABLE ROW LEVEL SECURITY;
ALTER TABLE personal                ENABLE ROW LEVEL SECURITY;
ALTER TABLE nomina_pagos            ENABLE ROW LEVEL SECURITY;
ALTER TABLE avance_obra             ENABLE ROW LEVEL SECURITY;
ALTER TABLE ingresos                ENABLE ROW LEVEL SECURITY;
ALTER TABLE transferencias_internas ENABLE ROW LEVEL SECURITY;
ALTER TABLE gastos_recurrentes      ENABLE ROW LEVEL SECURITY;
ALTER TABLE gastos_hogar            ENABLE ROW LEVEL SECURITY;
ALTER TABLE presupuestos_hogar      ENABLE ROW LEVEL SECURITY;
ALTER TABLE pagos_proveedor         ENABLE ROW LEVEL SECURITY;

CREATE POLICY "solo_filas_propias" ON obras                   FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "solo_filas_propias" ON proveedores             FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "solo_filas_propias" ON materiales              FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "solo_filas_propias" ON gastos_admin            FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "solo_filas_propias" ON personal                FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "solo_filas_propias" ON nomina_pagos            FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "solo_filas_propias" ON avance_obra             FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "solo_filas_propias" ON ingresos                FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "solo_filas_propias" ON transferencias_internas FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "solo_filas_propias" ON gastos_recurrentes      FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "solo_filas_propias" ON gastos_hogar            FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "solo_filas_propias" ON presupuestos_hogar      FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "solo_filas_propias" ON pagos_proveedor         FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- ------------------------------------------------------------
-- 6. Storage: bucket privado "documentos" (fotos avance, facturas,
--    comprobantes). Ruta obligatoria: {user_id}/{modulo}/{archivo}
--    Máx 5 MB, solo imágenes y PDF.
-- ------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'documentos', 'documentos', FALSE, 5242880,
  ARRAY['image/jpeg','image/png','image/webp','image/heic','image/heif','application/pdf']
)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "documentos_select_propio" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'documentos' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "documentos_insert_propio" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'documentos' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "documentos_update_propio" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'documentos' AND (storage.foldername(name))[1] = auth.uid()::text)
  WITH CHECK (bucket_id = 'documentos' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "documentos_delete_propio" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'documentos' AND (storage.foldername(name))[1] = auth.uid()::text);
