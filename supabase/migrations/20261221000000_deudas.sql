-- Módulo de deudas personales (papá u otras personas)
-- tipo: 'me_deben' = la persona me debe a mí | 'le_debo' = yo le debo a ella
create table public.deudas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  tipo text not null check (tipo in ('me_deben', 'le_debo')),
  persona text not null default 'Papá',
  descripcion text not null,
  monto numeric(14,2) not null check (monto > 0),
  fecha date not null default current_date,
  estado text not null default 'pendiente' check (estado in ('pendiente', 'pagada')),
  created_at timestamptz not null default now()
);

-- Abonos/pagos parciales contra una deuda
create table public.abonos_deuda (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  deuda_id uuid not null references public.deudas(id) on delete cascade,
  monto numeric(14,2) not null check (monto > 0),
  fecha date not null default current_date,
  nota text,
  created_at timestamptz not null default now()
);

alter table public.deudas enable row level security;
alter table public.abonos_deuda enable row level security;

create policy deudas_owner on public.deudas
  for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy abonos_deuda_owner on public.abonos_deuda
  for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

grant all on public.deudas to authenticated;
grant all on public.abonos_deuda to authenticated;

-- Saldo por deuda: monto original - total abonado
create view public.v_deudas_saldos
with (security_invoker = on) as
select
  d.*,
  coalesce(sum(a.monto), 0)::numeric(14,2) as total_abonado,
  (d.monto - coalesce(sum(a.monto), 0))::numeric(14,2) as saldo_pendiente
from public.deudas d
left join public.abonos_deuda a on a.deuda_id = d.id
group by d.id;

grant select on public.v_deudas_saldos to authenticated;
