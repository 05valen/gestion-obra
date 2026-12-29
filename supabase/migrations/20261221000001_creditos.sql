-- Módulo de créditos de la construcción (titular propio, hermano u otro)
-- Amortización francesa: la app calcula por cada pago cuánto va a interés
-- (saldo * tasa mensual derivada de la EA) y cuánto a capital.
create table public.creditos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  titular text not null default 'Valentina',
  entidad text,
  descripcion text not null,
  monto numeric(14,2) not null check (monto > 0),
  tasa_anual numeric(8,4) not null check (tasa_anual >= 0),
  cuota_mensual numeric(14,2) not null check (cuota_mensual > 0),
  total_cuotas integer not null check (total_cuotas > 0),
  fecha_inicio date not null default current_date,
  estado text not null default 'vigente' check (estado in ('vigente', 'pagado')),
  created_at timestamptz not null default now()
);

create table public.pagos_credito (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  credito_id uuid not null references public.creditos(id) on delete cascade,
  monto numeric(14,2) not null check (monto > 0),
  fecha date not null default current_date,
  nota text,
  created_at timestamptz not null default now()
);

alter table public.creditos enable row level security;
alter table public.pagos_credito enable row level security;

create policy creditos_owner on public.creditos
  for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy pagos_credito_owner on public.pagos_credito
  for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

grant all on public.creditos to authenticated;
grant all on public.pagos_credito to authenticated;

create view public.v_creditos_resumen
with (security_invoker = on) as
select
  c.*,
  count(p.id)::integer as cuotas_pagadas,
  coalesce(sum(p.monto), 0)::numeric(14,2) as total_pagado
from public.creditos c
left join public.pagos_credito p on p.credito_id = c.id
group by c.id;

grant select on public.v_creditos_resumen to authenticated;
