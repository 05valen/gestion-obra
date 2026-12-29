-- Los gastos del hogar se dividen a la mitad entre Valentina y Daniel.
-- pagado_por registra quién puso la plata de cada gasto para liquidar el mes.
alter table public.gastos_hogar
  add column pagado_por text not null default 'Valentina'
  check (pagado_por in ('Valentina', 'Daniel'));
