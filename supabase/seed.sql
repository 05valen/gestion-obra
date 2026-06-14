-- Datos de ejemplo para demostración
-- Obra
INSERT INTO obras (id, nombre, direccion, presupuesto_total, fecha_inicio) VALUES
  ('11111111-1111-1111-1111-111111111111', 'Construcción Casa Familia Restrepo', 'Cra 45 #23-10, Medellín', 85000000, '2024-01-15');

-- Proveedores
INSERT INTO proveedores (id, nombre, contacto, ciudad) VALUES
  ('aaaa0001-0000-0000-0000-000000000001', 'Ferretería El Constructor', '3104567890', 'Medellín'),
  ('aaaa0002-0000-0000-0000-000000000002', 'Homecenter Envigado', '3201234567', 'Envigado'),
  ('aaaa0003-0000-0000-0000-000000000003', 'Cementos del Valle', '6041234567', 'Medellín');

-- Materiales
INSERT INTO materiales (obra_id, proveedor_id, nombre, cantidad, precio_unitario, fecha_compra, factura_a) VALUES
  ('11111111-1111-1111-1111-111111111111', 'aaaa0001-0000-0000-0000-000000000001', 'Cemento 50kg', 80, 32000, '2024-01-20', 'Construcciones Restrepo SAS'),
  ('11111111-1111-1111-1111-111111111111', 'aaaa0001-0000-0000-0000-000000000001', 'Arena de peña (m3)', 12, 85000, '2024-01-20', 'Construcciones Restrepo SAS'),
  ('11111111-1111-1111-1111-111111111111', 'aaaa0002-0000-0000-0000-000000000002', 'Varilla 3/8 x 6m', 50, 28500, '2024-02-05', 'Natural'),
  ('11111111-1111-1111-1111-111111111111', 'aaaa0002-0000-0000-0000-000000000002', 'Bloque de concreto', 500, 1800, '2024-02-05', 'Natural'),
  ('11111111-1111-1111-1111-111111111111', 'aaaa0003-0000-0000-0000-000000000003', 'Gravilla (m3)', 8, 95000, '2024-02-18', 'Construcciones Restrepo SAS'),
  ('11111111-1111-1111-1111-111111111111', 'aaaa0001-0000-0000-0000-000000000001', 'Puntilla 2 pulgadas (kg)', 10, 8500, '2024-03-01', 'Natural'),
  ('11111111-1111-1111-1111-111111111111', 'aaaa0002-0000-0000-0000-000000000002', 'Tubería PVC 4"', 20, 35000, '2024-03-10', 'Natural');

-- Gastos administrativos
INSERT INTO gastos_admin (obra_id, descripcion, categoria, monto, fecha) VALUES
  ('11111111-1111-1111-1111-111111111111', 'Escritura pública y registro', 'notaria', 850000, '2024-01-10'),
  ('11111111-1111-1111-1111-111111111111', 'Transporte de materiales Ferretería-Obra', 'transporte', 120000, '2024-01-20'),
  ('11111111-1111-1111-1111-111111111111', 'Almuerzo cuadrilla (5 personas)', 'alimentacion', 75000, '2024-02-15'),
  ('11111111-1111-1111-1111-111111111111', 'Combustible camión volqueta', 'combustible', 180000, '2024-02-18'),
  ('11111111-1111-1111-1111-111111111111', 'Papelería y planos impresos', 'papeleria', 45000, '2024-01-12'),
  ('11111111-1111-1111-1111-111111111111', 'Transporte varillas', 'transporte', 95000, '2024-02-05');

-- Personal
INSERT INTO personal (id, obra_id, nombre, rol, presupuesto_inicial) VALUES
  ('bbbb0001-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'Carlos Moreno', 'maestro_obra', 12000000),
  ('bbbb0002-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111', 'Juan Pérez', 'oficial', 6000000),
  ('bbbb0003-0000-0000-0000-000000000003', '11111111-1111-1111-1111-111111111111', 'Luis Ramírez', 'oficial', 6000000),
  ('bbbb0004-0000-0000-0000-000000000004', '11111111-1111-1111-1111-111111111111', 'Electricom SAS', 'contratista', 4500000);

-- Nómina pagos
INSERT INTO nomina_pagos (personal_id, obra_id, fecha_pago, monto, trabajo_realizado, periodo_desde, periodo_hasta) VALUES
  ('bbbb0001-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', '2024-01-31', 2000000, 'Excavación y trazado general, cimentación zona A', '2024-01-15', '2024-01-31'),
  ('bbbb0001-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', '2024-02-29', 2000000, 'Levantamiento muros primer piso, columnas estructurales', '2024-02-01', '2024-02-29'),
  ('bbbb0001-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', '2024-03-31', 2000000, 'Placa entre pisos y vigas, inicio segundo piso', '2024-03-01', '2024-03-31'),
  ('bbbb0002-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111', '2024-01-31', 1200000, 'Apoyo excavación y armado de cimientos', '2024-01-15', '2024-01-31'),
  ('bbbb0002-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111', '2024-02-29', 1200000, 'Levantamiento de muros y mezcla de concreto', '2024-02-01', '2024-02-29'),
  ('bbbb0003-0000-0000-0000-000000000003', '11111111-1111-1111-1111-111111111111', '2024-01-31', 1200000, 'Armado de hierro y encofrado cimentación', '2024-01-15', '2024-01-31'),
  ('bbbb0003-0000-0000-0000-000000000003', '11111111-1111-1111-1111-111111111111', '2024-02-29', 1200000, 'Fraguado y curado de muros, instalación de tuberías sanitarias', '2024-02-01', '2024-02-29'),
  ('bbbb0004-0000-0000-0000-000000000004', '11111111-1111-1111-1111-111111111111', '2024-03-15', 2000000, 'Instalación red eléctrica primer piso: tomas, interruptores y ductos', '2024-03-01', '2024-03-15');

-- Avance de obra
INSERT INTO avance_obra (obra_id, porcentaje_avance, descripcion, fotos, fecha) VALUES
  ('11111111-1111-1111-1111-111111111111', 10, 'Excavación y replanteo completados. Inicio de cimentación.', '{}', '2024-01-31'),
  ('11111111-1111-1111-1111-111111111111', 25, 'Cimentación terminada. Primer piso en proceso: muros levantados al 60%.', '{}', '2024-02-29'),
  ('11111111-1111-1111-1111-111111111111', 40, 'Primer piso terminado. Placa fundida. Inicio de estructura segundo piso.', '{}', '2024-03-31');
