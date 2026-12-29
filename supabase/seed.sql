-- Datos de ejemplo para demostración
-- ============================================================
-- 0. Resolver el dueño de las filas seed.
--    Usa el primer usuario registrado en auth.users; si no hay
--    ninguno (DB recién reseteada), crea admin@obra.com /
--    Obra2024* para que el login funcione de una.
-- ============================================================

DO $$
DECLARE v UUID := 'ca7a0001-0000-0000-0000-000000000001';
BEGIN
  SELECT id INTO v FROM auth.users ORDER BY created_at LIMIT 1;
  IF v IS NULL THEN
    v := 'ca7a0001-0000-0000-0000-000000000001';
    INSERT INTO auth.users (instance_id, id, aud, role, email, encrypted_password,
      email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data,
      confirmation_token, recovery_token, email_change_token_new, email_change,
      email_change_confirm_status, phone)
    VALUES ('00000000-0000-0000-0000-000000000000', v, 'authenticated', 'authenticated',
      'admin@obra.com', crypt('Obra2024*', gen_salt('bf')), now(), now(), now(),
      '{"provider":"email","providers":["email"]}', '{}', '', '', '', '', 0, '');
    INSERT INTO auth.identities (id, user_id, provider_id, identity_data, provider,
      last_sign_in_at, created_at, updated_at)
    VALUES (gen_random_uuid(), v, 'admin@obra.com',
      format('{"sub":"%s","email":"admin@obra.com"}', v)::jsonb, 'email', now(), now(), now());
  END IF;
END $$;

-- ============================================================
-- Obra
-- ============================================================
INSERT INTO obras (id, user_id, nombre, direccion, presupuesto_total, fecha_inicio) VALUES
  ('11111111-1111-1111-1111-111111111111', (SELECT id FROM auth.users ORDER BY created_at LIMIT 1), 'Construcción Casa Familia Restrepo', 'Cra 45 #23-10, Medellín', 85000000, '2024-01-15');

-- Proveedores
INSERT INTO proveedores (id, user_id, nombre, contacto, ciudad) VALUES
  ('aaaa0001-0000-0000-0000-000000000001', (SELECT id FROM auth.users ORDER BY created_at LIMIT 1), 'Ferretería El Constructor', '3104567890', 'Medellín'),
  ('aaaa0002-0000-0000-0000-000000000002', (SELECT id FROM auth.users ORDER BY created_at LIMIT 1), 'Homecenter Envigado', '3201234567', 'Envigado'),
  ('aaaa0003-0000-0000-0000-000000000003', (SELECT id FROM auth.users ORDER BY created_at LIMIT 1), 'Cementos del Valle', '6041234567', 'Medellín');

-- Materiales
INSERT INTO materiales (obra_id, user_id, proveedor_id, nombre, cantidad, precio_unitario, fecha_compra, factura_a) VALUES
  ('11111111-1111-1111-1111-111111111111', (SELECT id FROM auth.users ORDER BY created_at LIMIT 1), 'aaaa0001-0000-0000-0000-000000000001', 'Cemento 50kg', 80, 32000, '2024-01-20', 'Construcciones Restrepo SAS'),
  ('11111111-1111-1111-1111-111111111111', (SELECT id FROM auth.users ORDER BY created_at LIMIT 1), 'aaaa0001-0000-0000-0000-000000000001', 'Arena de peña (m3)', 12, 85000, '2024-01-20', 'Construcciones Restrepo SAS'),
  ('11111111-1111-1111-1111-111111111111', (SELECT id FROM auth.users ORDER BY created_at LIMIT 1), 'aaaa0002-0000-0000-0000-000000000002', 'Varilla 3/8 x 6m', 50, 28500, '2024-02-05', 'Natural'),
  ('11111111-1111-1111-1111-111111111111', (SELECT id FROM auth.users ORDER BY created_at LIMIT 1), 'aaaa0002-0000-0000-0000-000000000002', 'Bloque de concreto', 500, 1800, '2024-02-05', 'Natural'),
  ('11111111-1111-1111-1111-111111111111', (SELECT id FROM auth.users ORDER BY created_at LIMIT 1), 'aaaa0003-0000-0000-0000-000000000003', 'Gravilla (m3)', 8, 95000, '2024-02-18', 'Construcciones Restrepo SAS'),
  ('11111111-1111-1111-1111-111111111111', (SELECT id FROM auth.users ORDER BY created_at LIMIT 1), 'aaaa0001-0000-0000-0000-000000000001', 'Puntilla 2 pulgadas (kg)', 10, 8500, '2024-03-01', 'Natural'),
  ('11111111-1111-1111-1111-111111111111', (SELECT id FROM auth.users ORDER BY created_at LIMIT 1), 'aaaa0002-0000-0000-0000-000000000002', 'Tubería PVC 4"', 20, 35000, '2024-03-10', 'Natural');

-- Gastos administrativos
INSERT INTO gastos_admin (obra_id, user_id, descripcion, categoria, monto, fecha) VALUES
  ('11111111-1111-1111-1111-111111111111', (SELECT id FROM auth.users ORDER BY created_at LIMIT 1), 'Escritura pública y registro', 'notaria', 850000, '2024-01-10'),
  ('11111111-1111-1111-1111-111111111111', (SELECT id FROM auth.users ORDER BY created_at LIMIT 1), 'Transporte de materiales Ferretería-Obra', 'transporte', 120000, '2024-01-20'),
  ('11111111-1111-1111-1111-111111111111', (SELECT id FROM auth.users ORDER BY created_at LIMIT 1), 'Almuerzo cuadrilla (5 personas)', 'alimentacion', 75000, '2024-02-15'),
  ('11111111-1111-1111-1111-111111111111', (SELECT id FROM auth.users ORDER BY created_at LIMIT 1), 'Combustible camión volqueta', 'combustible', 180000, '2024-02-18'),
  ('11111111-1111-1111-1111-111111111111', (SELECT id FROM auth.users ORDER BY created_at LIMIT 1), 'Papelería y planos impresos', 'papeleria', 45000, '2024-01-12'),
  ('11111111-1111-1111-1111-111111111111', (SELECT id FROM auth.users ORDER BY created_at LIMIT 1), 'Transporte varillas', 'transporte', 95000, '2024-02-05');

-- Personal
INSERT INTO personal (id, obra_id, user_id, nombre, rol, presupuesto_inicial) VALUES
  ('bbbb0001-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', (SELECT id FROM auth.users ORDER BY created_at LIMIT 1), 'Carlos Moreno', 'maestro_obra', 12000000),
  ('bbbb0002-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111', (SELECT id FROM auth.users ORDER BY created_at LIMIT 1), 'Juan Pérez', 'oficial', 6000000),
  ('bbbb0003-0000-0000-0000-000000000003', '11111111-1111-1111-1111-111111111111', (SELECT id FROM auth.users ORDER BY created_at LIMIT 1), 'Luis Ramírez', 'oficial', 6000000),
  ('bbbb0004-0000-0000-0000-000000000004', '11111111-1111-1111-1111-111111111111', (SELECT id FROM auth.users ORDER BY created_at LIMIT 1), 'Electricom SAS', 'contratista', 4500000);

-- Nómina pagos
INSERT INTO nomina_pagos (personal_id, obra_id, user_id, fecha_pago, monto, trabajo_realizado, periodo_desde, periodo_hasta) VALUES
  ('bbbb0001-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', (SELECT id FROM auth.users ORDER BY created_at LIMIT 1), '2024-01-31', 2000000, 'Excavación y trazado general, cimentación zona A', '2024-01-15', '2024-01-31'),
  ('bbbb0001-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', (SELECT id FROM auth.users ORDER BY created_at LIMIT 1), '2024-02-29', 2000000, 'Levantamiento muros primer piso, columnas estructurales', '2024-02-01', '2024-02-29'),
  ('bbbb0001-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', (SELECT id FROM auth.users ORDER BY created_at LIMIT 1), '2024-03-31', 2000000, 'Placa entre pisos y vigas, inicio segundo piso', '2024-03-01', '2024-03-31'),
  ('bbbb0002-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111', (SELECT id FROM auth.users ORDER BY created_at LIMIT 1), '2024-01-31', 1200000, 'Apoyo excavación y armado de cimientos', '2024-01-15', '2024-01-31'),
  ('bbbb0002-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111', (SELECT id FROM auth.users ORDER BY created_at LIMIT 1), '2024-02-29', 1200000, 'Levantamiento de muros y mezcla de concreto', '2024-02-01', '2024-02-29'),
  ('bbbb0003-0000-0000-0000-000000000003', '11111111-1111-1111-1111-111111111111', (SELECT id FROM auth.users ORDER BY created_at LIMIT 1), '2024-01-31', 1200000, 'Armado de hierro y encofrado cimentación', '2024-01-15', '2024-01-31'),
  ('bbbb0003-0000-0000-0000-000000000003', '11111111-1111-1111-1111-111111111111', (SELECT id FROM auth.users ORDER BY created_at LIMIT 1), '2024-02-29', 1200000, 'Fraguado y curado de muros, instalación de tuberías sanitarias', '2024-02-01', '2024-02-29'),
  ('bbbb0004-0000-0000-0000-000000000004', '11111111-1111-1111-1111-111111111111', (SELECT id FROM auth.users ORDER BY created_at LIMIT 1), '2024-03-15', 2000000, 'Instalación red eléctrica primer piso: tomas, interruptores y ductos', '2024-03-01', '2024-03-15');

-- Avance de obra
INSERT INTO avance_obra (obra_id, user_id, porcentaje_avance, descripcion, fotos, fecha) VALUES
  ('11111111-1111-1111-1111-111111111111', (SELECT id FROM auth.users ORDER BY created_at LIMIT 1), 10, 'Excavación y replanteo completados. Inicio de cimentación.', '{}', '2024-01-31'),
  ('11111111-1111-1111-1111-111111111111', (SELECT id FROM auth.users ORDER BY created_at LIMIT 1), 25, 'Cimentación terminada. Primer piso en proceso: muros levantados al 60%.', '{}', '2024-02-29'),
  ('11111111-1111-1111-1111-111111111111', (SELECT id FROM auth.users ORDER BY created_at LIMIT 1), 40, 'Primer piso terminado. Placa fundida. Inicio de estructura segundo piso.', '{}', '2024-03-31');

-- ============================================================
-- Módulo Hogar y finanzas
-- ============================================================
-- Ingresos de la obra (desembolsos/abonos que entran a la obra)
INSERT INTO ingresos (user_id, contexto, obra_id, descripcion, monto, fecha, metodo_pago) VALUES
  ((SELECT id FROM auth.users ORDER BY created_at LIMIT 1), 'obra', '11111111-1111-1111-1111-111111111111', 'Desembolso inicial crédito constructor', 50000000, '2024-01-15', 'transferencia'),
  ((SELECT id FROM auth.users ORDER BY created_at LIMIT 1), 'obra', '11111111-1111-1111-1111-111111111111', 'Desembolso segundo tramo', 20000000, '2024-02-15', 'transferencia'),
  ((SELECT id FROM auth.users ORDER BY created_at LIMIT 1), 'hogar', NULL, 'Sueldo', 4500000, '2024-03-01', 'transferencia');

-- Retiro de la obra hacia el hogar (movimiento interno explícito)
INSERT INTO transferencias_internas (user_id, obra_id, direccion, monto, fecha, descripcion) VALUES
  ((SELECT id FROM auth.users ORDER BY created_at LIMIT 1), '11111111-1111-1111-1111-111111111111', 'obra_a_hogar', 1500000, '2024-03-05', 'Retiro para cuota arriendo de marzo');

-- Pagos parciales a proveedores (cuentas por pagar)
INSERT INTO pagos_proveedor (user_id, proveedor_id, obra_id, fecha_pago, monto, metodo_pago, notas) VALUES
  ((SELECT id FROM auth.users ORDER BY created_at LIMIT 1), 'aaaa0001-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', '2024-02-01', 3000000, 'transferencia', 'Abono compras de enero'),
  ((SELECT id FROM auth.users ORDER BY created_at LIMIT 1), 'aaaa0002-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111', '2024-03-01', 1500000, 'transferencia', 'Abono varilla y bloques');

-- Gastos fijos del hogar (checklist mensual)
INSERT INTO gastos_recurrentes (id, user_id, nombre, categoria, monto_estimado, dia_pago) VALUES
  ('dddd0001-0000-0000-0000-000000000001', (SELECT id FROM auth.users ORDER BY created_at LIMIT 1), 'Arriendo', 'arriendo', 1800000, 5),
  ('dddd0002-0000-0000-0000-000000000002', (SELECT id FROM auth.users ORDER BY created_at LIMIT 1), 'Servicios públicos', 'servicios', 450000, 12),
  ('dddd0003-0000-0000-0000-000000000003', (SELECT id FROM auth.users ORDER BY created_at LIMIT 1), 'Internet', 'internet', 120000, 15);

-- Gastos del hogar
INSERT INTO gastos_hogar (user_id, recurrente_id, descripcion, categoria, monto, fecha, metodo_pago) VALUES
  ((SELECT id FROM auth.users ORDER BY created_at LIMIT 1), 'dddd0001-0000-0000-0000-000000000001', 'Arriendo marzo', 'arriendo', 1800000, '2024-03-05', 'transferencia'),
  ((SELECT id FROM auth.users ORDER BY created_at LIMIT 1), 'dddd0002-0000-0000-0000-000000000002', 'Servicios marzo', 'servicios', 432000, '2024-03-12', 'debito'),
  ((SELECT id FROM auth.users ORDER BY created_at LIMIT 1), NULL, 'Mercado semanal', 'mercado', 380000, '2024-03-16', 'debito'),
  ((SELECT id FROM auth.users ORDER BY created_at LIMIT 1), NULL, 'Gasolina', 'transporte', 150000, '2024-03-18', 'credito');

-- Tope mensual del hogar: global (categoria NULL) + por categoría
INSERT INTO presupuestos_hogar (user_id, anio, mes, categoria, monto) VALUES
  ((SELECT id FROM auth.users ORDER BY created_at LIMIT 1), 2024, 3, NULL, 4000000),
  ((SELECT id FROM auth.users ORDER BY created_at LIMIT 1), 2024, 3, 'mercado', 1200000);
