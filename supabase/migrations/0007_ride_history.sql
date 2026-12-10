-- =============================================================================
-- Aventón · Historial de compañeros de viaje + penalizaciones/reputación.
-- Ejecutar DESPUÉS de 0006_grants.sql.
-- =============================================================================

-- Relación: con quién me he subido, cuántas veces, y mi preferencia.
create table if not exists public.ride_partners (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles(id) on delete cascade,
  partner_id  uuid not null references public.profiles(id) on delete cascade,
  rides       int  not null default 0,          -- veces que han viajado juntos
  preference  int  not null default 0,          -- ajuste manual del usuario (favorito=+, bloquear=-)
  last_ride   timestamptz not null default now(),
  created_at  timestamptz not null default now(),
  unique (user_id, partner_id),
  check (user_id <> partner_id)
);
create index if not exists ride_partners_user_idx on public.ride_partners(user_id);

-- Penalizaciones / strikes de reputación (puntualidad)
create table if not exists public.penalties (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles(id) on delete cascade,
  trip_id     uuid references public.trips(id) on delete set null,
  kind        text not null check (kind in ('no_show','late')),
  amount_mxn  int  not null,                     -- 100 no_show, 50 late
  created_at  timestamptz not null default now()
);
create index if not exists penalties_user_idx on public.penalties(user_id);

-- Columnas de reputación en el perfil (derivadas, para ordenar rápido)
alter table public.profiles
  add column if not exists reliability int not null default 100,  -- 0..100
  add column if not exists debt_mxn    int not null default 0,
  add column if not exists strikes     int not null default 0;

-- RLS
alter table public.ride_partners enable row level security;
alter table public.penalties     enable row level security;

-- ride_partners: cada quien ve/gestiona su propia lista
drop policy if exists rp_select on public.ride_partners;
create policy rp_select on public.ride_partners
  for select to authenticated using (user_id = auth.uid() or public.is_admin());

drop policy if exists rp_write on public.ride_partners;
create policy rp_write on public.ride_partners
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- penalties: el afectado las ve; solo admin las crea
drop policy if exists pen_select on public.penalties;
create policy pen_select on public.penalties
  for select to authenticated using (user_id = auth.uid() or public.is_admin());

drop policy if exists pen_admin on public.penalties;
create policy pen_admin on public.penalties
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- GRANTs (llaves nuevas)
grant select, insert, update, delete on public.ride_partners to authenticated;
grant select, insert, update, delete on public.penalties to authenticated;
grant select on public.penalties to anon;

-- -----------------------------------------------------------------------------
-- RPC: registrar una penalización (solo admin) y actualizar reputación/adeudo.
-- -----------------------------------------------------------------------------
create or replace function public.apply_penalty(p_user uuid, p_trip uuid, p_kind text)
returns void language plpgsql security definer set search_path = public as $$
declare amt int;
begin
  if not public.is_admin() then raise exception 'Solo admin'; end if;
  amt := case p_kind when 'no_show' then 100 when 'late' then 50 else 0 end;
  insert into public.penalties(user_id, trip_id, kind, amount_mxn)
    values (p_user, p_trip, p_kind, amt);
  update public.profiles
     set debt_mxn = debt_mxn + amt,
         strikes  = strikes + 1,
         reliability = greatest(0, reliability - (case p_kind when 'no_show' then 15 else 7 end))
   where id = p_user;
end $$;

grant execute on function public.apply_penalty(uuid, uuid, text) to authenticated;

-- -----------------------------------------------------------------------------
-- RPC: registrar que dos usuarios viajaron juntos (suma al historial de ambos).
-- -----------------------------------------------------------------------------
create or replace function public.record_ride_partners(p_a uuid, p_b uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_a = p_b then return; end if;
  insert into public.ride_partners(user_id, partner_id, rides) values (p_a, p_b, 1)
    on conflict (user_id, partner_id)
    do update set rides = public.ride_partners.rides + 1, last_ride = now();
  insert into public.ride_partners(user_id, partner_id, rides) values (p_b, p_a, 1)
    on conflict (user_id, partner_id)
    do update set rides = public.ride_partners.rides + 1, last_ride = now();
end $$;

grant execute on function public.record_ride_partners(uuid, uuid) to authenticated;
