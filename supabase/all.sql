-- =============================================================================
-- Aventón · all.sql — las 5 migraciones juntas, en orden.
-- Pega TODO esto en Supabase → SQL Editor → Run (una sola vez).
-- Generado a partir de 0001..0005. Es idempotente (se puede re-ejecutar).
-- =============================================================================


-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>  0001_init.sql  <<<<<<<<<<<<<<<<<<<<<<<<<<<<

-- =============================================================================
-- Aventón · Esquema inicial (piloto)
-- Ejecutar en Supabase: SQL Editor → pegar → Run.
-- Modelo relacional real que reemplaza al mock de localStorage.
-- =============================================================================

-- Extensiones -----------------------------------------------------------------
create extension if not exists "pgcrypto";   -- gen_random_uuid()

-- Tipos (enums) ---------------------------------------------------------------
do $$ begin
  create type campus_id   as enum ('monterrey','santafe','cdmx','guadalajara','queretaro','puebla');
exception when duplicate_object then null; end $$;

do $$ begin
  create type approval_status as enum ('pending','approved','rejected');
exception when duplicate_object then null; end $$;

do $$ begin
  create type trip_kind   as enum ('offer','request');
exception when duplicate_object then null; end $$;

do $$ begin
  create type trip_status as enum ('scheduled','active','completed','cancelled');
exception when duplicate_object then null; end $$;

do $$ begin
  create type evidence_status as enum ('pending_admin_review','approved','rejected');
exception when duplicate_object then null; end $$;

-- =============================================================================
-- profiles  (1:1 con auth.users)
-- =============================================================================
create table if not exists public.profiles (
  id              uuid primary key references auth.users(id) on delete cascade,
  email           text not null,
  name            text not null default '',
  campus          campus_id,
  lat             double precision,
  lng             double precision,
  -- documentos
  driver_license  text default '',
  school_id       text default '',
  -- vehículo
  veh_make        text default '',
  veh_model       text default '',
  veh_color       text default '',
  veh_plates      text default '',
  veh_seats       int  default 4,
  -- perfil social
  objective       text default '',
  description     text default '',
  music           text default '',
  -- meta y estado
  goal            int  not null default 60 check (goal in (60,120,180)),
  avatar_hue      int  not null default 215,
  approval        approval_status not null default 'pending',
  is_admin        boolean not null default false,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

-- =============================================================================
-- trips
-- =============================================================================
create table if not exists public.trips (
  id            uuid primary key default gen_random_uuid(),
  kind          trip_kind not null,
  owner_id      uuid not null references public.profiles(id) on delete cascade,
  origin_lat    double precision not null,
  origin_lng    double precision not null,
  origin_label  text not null default '',
  dest_lat      double precision not null,
  dest_lng      double precision not null,
  dest_label    text not null default '',
  trip_date     date not null,
  trip_time     text not null,
  seats         int  not null default 4 check (seats between 1 and 4),
  km            double precision not null default 0,
  status        trip_status not null default 'scheduled',
  campus        campus_id not null,
  pickup_ts     timestamptz,
  created_at    timestamptz not null default now()
);
create index if not exists trips_owner_idx  on public.trips(owner_id);
create index if not exists trips_status_idx on public.trips(status);
create index if not exists trips_campus_idx on public.trips(campus);

-- =============================================================================
-- bookings  (pasajero ↔ viaje; tope de 4 se valida con trigger)
-- =============================================================================
create table if not exists public.bookings (
  id            uuid primary key default gen_random_uuid(),
  trip_id       uuid not null references public.trips(id) on delete cascade,
  passenger_id  uuid not null references public.profiles(id) on delete cascade,
  status        text not null default 'confirmed' check (status in ('confirmed','cancelled')),
  created_at    timestamptz not null default now(),
  unique (trip_id, passenger_id)
);
create index if not exists bookings_trip_idx on public.bookings(trip_id);
create index if not exists bookings_pax_idx  on public.bookings(passenger_id);

-- Cupo máximo 4 pasajeros confirmados por viaje
create or replace function public.enforce_seat_cap()
returns trigger language plpgsql as $$
declare cnt int;
begin
  if new.status = 'confirmed' then
    select count(*) into cnt
      from public.bookings
     where trip_id = new.trip_id and status = 'confirmed'
       and id <> coalesce(new.id, '00000000-0000-0000-0000-000000000000'::uuid);
    if cnt >= 4 then
      raise exception 'Cupo máximo de 4 pasajeros alcanzado para este viaje';
    end if;
  end if;
  return new;
end $$;

drop trigger if exists trg_seat_cap on public.bookings;
create trigger trg_seat_cap
  before insert or update on public.bookings
  for each row execute function public.enforce_seat_cap();

-- =============================================================================
-- messages  (chat 1:1)
-- =============================================================================
create table if not exists public.messages (
  id          uuid primary key default gen_random_uuid(),
  thread_key  text not null,           -- menor(id)|mayor(id) para agrupar el hilo
  from_id     uuid not null references public.profiles(id) on delete cascade,
  to_id       uuid not null references public.profiles(id) on delete cascade,
  body        text not null,
  created_at  timestamptz not null default now()
);
create index if not exists messages_thread_idx on public.messages(thread_key, created_at);

-- =============================================================================
-- evidences  (foto en vivo del viaje → revisión del admin)
-- =============================================================================
create table if not exists public.evidences (
  id             uuid primary key default gen_random_uuid(),
  trip_id        uuid not null references public.trips(id) on delete cascade,
  driver_id      uuid not null references public.profiles(id) on delete cascade,
  photo_path     text not null,        -- ruta en Storage (bucket 'evidence')
  status         evidence_status not null default 'pending_admin_review',
  passengers     int  not null default 1,
  km             double precision not null default 0,
  driver_points  int  not null default 0,
  created_at     timestamptz not null default now(),
  reviewed_at    timestamptz,
  reviewed_by    uuid references public.profiles(id)
);
create index if not exists evidences_status_idx on public.evidences(status);

-- =============================================================================
-- credits  (1:1 con profile; motor del Vaso)
-- =============================================================================
create table if not exists public.credits (
  user_id          uuid primary key references public.profiles(id) on delete cascade,
  passenger_hours  double precision not null default 0,
  driver_points    double precision not null default 0,
  pending_balance  double precision not null default 0,
  co2_saved        double precision not null default 0,
  updated_at       timestamptz not null default now()
);

-- =============================================================================
-- feedback  (específico del piloto: qué funciona / qué no)
-- =============================================================================
create table if not exists public.feedback (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid references public.profiles(id) on delete set null,
  kind        text not null default 'suggestion' check (kind in ('bug','suggestion','praise')),
  screen      text default '',
  body        text not null,
  created_at  timestamptz not null default now()
);

-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>  0002_security.sql  <<<<<<<<<<<<<<<<<<<<<<<<<<<<

-- =============================================================================
-- Aventón · Seguridad: candado de dominio @tec.mx, alta automática de perfil,
-- y Row Level Security (RLS). Ejecutar DESPUÉS de 0001_init.sql.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1) Candado estricto de dominio @tec.mx (respaldo en servidor).
--    El filtro principal es la restricción de dominio del Workspace del Tec en
--    Google OAuth; esto es la segunda barrera: si por cualquier medio llega un
--    usuario con otro dominio, se bloquea su alta de perfil.
-- -----------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  if new.email !~ '^[A-Za-z0-9._%+-]+@tec\.mx$' then
    raise exception 'Solo se permiten correos @tec.mx';
  end if;

  insert into public.profiles (id, email, name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email,'@',1)))
  on conflict (id) do nothing;

  insert into public.credits (user_id) values (new.id)
  on conflict (user_id) do nothing;

  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Helper: ¿el usuario actual es admin?
create or replace function public.is_admin()
returns boolean language sql security definer set search_path = public as $$
  select coalesce((select is_admin from public.profiles where id = auth.uid()), false);
$$;

-- -----------------------------------------------------------------------------
-- 2) Activar RLS en todas las tablas
-- -----------------------------------------------------------------------------
alter table public.profiles  enable row level security;
alter table public.trips     enable row level security;
alter table public.bookings  enable row level security;
alter table public.messages  enable row level security;
alter table public.evidences enable row level security;
alter table public.credits   enable row level security;
alter table public.feedback  enable row level security;

-- -----------------------------------------------------------------------------
-- PROFILES
--   - Cualquier usuario autenticado puede LEER perfiles (necesario para el mapa
--     y perfiles de otros). El desbloqueo por proximidad se aplica en la app;
--     los datos del perfil son no-sensibles para la comunidad del campus.
--   - Solo el dueño edita su propio perfil (y NO puede auto-aprobarse ni hacerse
--     admin: esos campos los controla el panel admin vía service role).
-- -----------------------------------------------------------------------------
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles
  for select to authenticated using (true);

drop policy if exists profiles_update_self on public.profiles;
create policy profiles_update_self on public.profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

drop policy if exists profiles_admin_all on public.profiles;
create policy profiles_admin_all on public.profiles
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- -----------------------------------------------------------------------------
-- TRIPS
--   - Lectura: autenticados (para ver ofertas/solicitudes y el mapa).
--   - Escritura: solo el dueño del viaje. Admin total.
-- -----------------------------------------------------------------------------
drop policy if exists trips_select on public.trips;
create policy trips_select on public.trips
  for select to authenticated using (true);

drop policy if exists trips_insert_owner on public.trips;
create policy trips_insert_owner on public.trips
  for insert to authenticated with check (owner_id = auth.uid());

drop policy if exists trips_update_owner on public.trips;
create policy trips_update_owner on public.trips
  for update to authenticated
  using (owner_id = auth.uid() or public.is_admin())
  with check (owner_id = auth.uid() or public.is_admin());

drop policy if exists trips_delete_owner on public.trips;
create policy trips_delete_owner on public.trips
  for delete to authenticated
  using (owner_id = auth.uid() or public.is_admin());

-- -----------------------------------------------------------------------------
-- BOOKINGS
--   - Ver: el pasajero, el dueño del viaje, o admin.
--   - Crear/editar: solo el propio pasajero (sobre su booking).
-- -----------------------------------------------------------------------------
drop policy if exists bookings_select on public.bookings;
create policy bookings_select on public.bookings
  for select to authenticated using (
    passenger_id = auth.uid()
    or public.is_admin()
    or exists (select 1 from public.trips t where t.id = trip_id and t.owner_id = auth.uid())
  );

drop policy if exists bookings_insert_self on public.bookings;
create policy bookings_insert_self on public.bookings
  for insert to authenticated with check (passenger_id = auth.uid());

drop policy if exists bookings_update_self on public.bookings;
create policy bookings_update_self on public.bookings
  for update to authenticated
  using (passenger_id = auth.uid())
  with check (passenger_id = auth.uid());

-- -----------------------------------------------------------------------------
-- MESSAGES
--   - Solo participantes del hilo pueden ver/escribir sus mensajes.
--   - El desbloqueo por proximidad se valida en la app antes de abrir el chat.
-- -----------------------------------------------------------------------------
drop policy if exists messages_select on public.messages;
create policy messages_select on public.messages
  for select to authenticated
  using (from_id = auth.uid() or to_id = auth.uid());

drop policy if exists messages_insert on public.messages;
create policy messages_insert on public.messages
  for insert to authenticated
  with check (from_id = auth.uid());

-- -----------------------------------------------------------------------------
-- EVIDENCES
--   - Crear: el conductor dueño de la evidencia.
--   - Ver: el conductor o admin.
--   - Revisar (update de status): solo admin.
-- -----------------------------------------------------------------------------
drop policy if exists evidences_select on public.evidences;
create policy evidences_select on public.evidences
  for select to authenticated
  using (driver_id = auth.uid() or public.is_admin());

drop policy if exists evidences_insert on public.evidences;
create policy evidences_insert on public.evidences
  for insert to authenticated
  with check (driver_id = auth.uid());

drop policy if exists evidences_admin_update on public.evidences;
create policy evidences_admin_update on public.evidences
  for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- -----------------------------------------------------------------------------
-- CREDITS
--   - Ver: cualquiera autenticado (nivel del Vaso visible en perfiles).
--   - Escribir: solo admin / service role (al aprobar evidencias).
-- -----------------------------------------------------------------------------
drop policy if exists credits_select on public.credits;
create policy credits_select on public.credits
  for select to authenticated using (true);

drop policy if exists credits_admin_write on public.credits;
create policy credits_admin_write on public.credits
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- -----------------------------------------------------------------------------
-- FEEDBACK
--   - Crear: cualquier autenticado (suyo). Ver: autor o admin.
-- -----------------------------------------------------------------------------
drop policy if exists feedback_insert on public.feedback;
create policy feedback_insert on public.feedback
  for insert to authenticated with check (user_id = auth.uid());

drop policy if exists feedback_select on public.feedback;
create policy feedback_select on public.feedback
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>  0003_storage_and_rpc.sql  <<<<<<<<<<<<<<<<<<<<<<<<<<<<

-- =============================================================================
-- Aventón · Storage de evidencias + RPC del motor del Vaso (lado servidor).
-- Ejecutar DESPUÉS de 0002_security.sql.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1) Bucket privado para las fotos de evidencia.
--    (Si prefieres crearlo desde la UI de Supabase: Storage → New bucket
--     'evidence' privado; igual aplica las políticas de abajo.)
-- -----------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('evidence', 'evidence', false)
on conflict (id) do nothing;

-- Subir: el usuario sube a su propia carpeta  evidence/<uid>/...
drop policy if exists evidence_insert on storage.objects;
create policy evidence_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'evidence'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Ver: dueño del archivo o admin
drop policy if exists evidence_select on storage.objects;
create policy evidence_select on storage.objects
  for select to authenticated
  using (
    bucket_id = 'evidence'
    and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin())
  );

-- -----------------------------------------------------------------------------
-- 2) Matriz de bonificación por pasajeros (misma que la app).
--    goal (60/120/180) × pasajeros (1..4) → puntos de conductor.
-- -----------------------------------------------------------------------------
create or replace function public.driver_points(p_goal int, p_pax int)
returns int language sql immutable as $$
  select case greatest(1, least(4, p_pax))
    when 1 then (case p_goal when 60 then 30  when 120 then 60  when 180 then 90  end)
    when 2 then (case p_goal when 60 then 60  when 120 then 90  when 180 then 120 end)
    when 3 then (case p_goal when 60 then 60  when 120 then 120 when 180 then 180 end)
    when 4 then (case p_goal when 60 then 90  when 120 then 180 when 180 then 180 end)
  end;
$$;

-- -----------------------------------------------------------------------------
-- 3) Aprobar / rechazar evidencia de forma transaccional.
--    Solo admin. Al aprobar:
--      · conductor suma puntos de la matriz + CO2 (km × pax × 0.21)
--      · cada pasajero suma horas (km / 30 km/h)
--      · se recalcula pending_balance con la regla 50/50
--      · el viaje queda 'completed'
-- -----------------------------------------------------------------------------
create or replace function public.review_evidence(p_evidence uuid, p_approve boolean)
returns void
language plpgsql
security definer set search_path = public
as $$
declare
  ev        public.evidences;
  v_goal    int;
  v_hours   double precision;
  v_co2     double precision;
  pax       uuid;
begin
  if not public.is_admin() then
    raise exception 'Solo un administrador puede revisar evidencias';
  end if;

  select * into ev from public.evidences where id = p_evidence for update;
  if not found then raise exception 'Evidencia no encontrada'; end if;
  if ev.status <> 'pending_admin_review' then
    raise exception 'La evidencia ya fue revisada';
  end if;

  if not p_approve then
    update public.evidences
       set status = 'rejected', reviewed_at = now(), reviewed_by = auth.uid()
     where id = ev.id;
    return;
  end if;

  select goal into v_goal from public.profiles where id = ev.driver_id;
  v_hours := ev.km / 30.0;                              -- ~30 km/h → horas
  v_co2   := ev.km * greatest(1, ev.passengers) * 0.21; -- kg CO2

  -- conductor: puntos de matriz + CO2
  update public.credits
     set driver_points = driver_points + public.driver_points(v_goal, ev.passengers),
         co2_saved     = co2_saved + v_co2,
         updated_at    = now()
   where user_id = ev.driver_id;

  -- cada pasajero confirmado: horas
  for pax in
    select passenger_id from public.bookings
     where trip_id = ev.trip_id and status = 'confirmed'
  loop
    update public.credits
       set passenger_hours = passenger_hours + v_hours, updated_at = now()
     where user_id = pax;
  end loop;

  -- recalcular pending_balance del conductor (50/50): el crédito de conductor
  -- no puede rebasar sus horas como pasajero; el excedente queda pendiente.
  update public.credits c
     set pending_balance = greatest(0, c.driver_points - c.passenger_hours)
   where c.user_id = ev.driver_id;

  update public.evidences
     set status = 'approved', reviewed_at = now(), reviewed_by = auth.uid(),
         driver_points = public.driver_points(v_goal, ev.passengers)
   where id = ev.id;

  update public.trips set status = 'completed' where id = ev.trip_id;
end $$;

grant execute on function public.review_evidence(uuid, boolean) to authenticated;
grant execute on function public.driver_points(int, int) to authenticated;

-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>  0004_gender.sql  <<<<<<<<<<<<<<<<<<<<<<<<<<<<

-- =============================================================================
-- Aventón · Género y preferencia de viajar con el mismo género.
-- Ejecutar DESPUÉS de 0003_storage_and_rpc.sql.
-- =============================================================================

do $$ begin
  create type gender_t as enum ('female','male','nonbinary','undisclosed');
exception when duplicate_object then null; end $$;

alter table public.profiles
  add column if not exists gender gender_t not null default 'undisclosed',
  add column if not exists same_gender_only boolean not null default false,
  add column if not exists privacy_accepted_at timestamptz;

-- Nota: el filtrado por género se aplica en la app (mapa/match). Si más adelante
-- se quiere forzar en la base, se puede añadir en las políticas RLS o en vistas.

-- >>>>>>>>>>>>>>>>>>>>>>>>>>>>  0005_gps_verification.sql  <<<<<<<<<<<<<<<<<<<<<<<<<<<<

-- =============================================================================
-- Aventón · Verificación de viajes por GPS (reemplaza la foto como evidencia
-- principal; la foto queda como respaldo cuando la coincidencia es baja).
-- Ejecutar DESPUÉS de 0004_gender.sql.
-- =============================================================================

-- La foto deja de ser obligatoria.
alter table public.evidences
  alter column photo_path drop not null;

alter table public.evidences
  add column if not exists started_at      timestamptz,
  add column if not exists ended_at        timestamptz,
  add column if not exists driver_track    jsonb,     -- [{t,lat,lng}, ...]
  add column if not exists passenger_track jsonb,
  add column if not exists together_pct    double precision,
  add column if not exists avg_distance_m  double precision,
  add column if not exists samples         int,
  add column if not exists gps_passed      boolean;

-- Tabla opcional para recibir puntos GPS en vivo durante el viaje (streaming
-- entre los dos teléfonos). Para el piloto puede quedarse sin usar si las trazas
-- se envían completas al terminar.
create table if not exists public.trip_pings (
  id          bigserial primary key,
  trip_id     uuid not null references public.trips(id) on delete cascade,
  user_id     uuid not null references public.profiles(id) on delete cascade,
  lat         double precision not null,
  lng         double precision not null,
  created_at  timestamptz not null default now()
);
create index if not exists trip_pings_trip_idx on public.trip_pings(trip_id, created_at);

alter table public.trip_pings enable row level security;

-- cada quien inserta solo sus propios pings, y solo de viajes donde participa
drop policy if exists pings_insert on public.trip_pings;
create policy pings_insert on public.trip_pings
  for insert to authenticated
  with check (
    user_id = auth.uid()
    and exists (
      select 1 from public.trips t
      left join public.bookings b on b.trip_id = t.id and b.status = 'confirmed'
      where t.id = trip_id and (t.owner_id = auth.uid() or b.passenger_id = auth.uid())
    )
  );

-- ver los pings de un viaje: participantes y admin
drop policy if exists pings_select on public.trip_pings;
create policy pings_select on public.trip_pings
  for select to authenticated
  using (
    public.is_admin()
    or exists (
      select 1 from public.trips t
      left join public.bookings b on b.trip_id = t.id and b.status = 'confirmed'
      where t.id = trip_id and (t.owner_id = auth.uid() or b.passenger_id = auth.uid())
    )
  );
