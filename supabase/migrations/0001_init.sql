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
