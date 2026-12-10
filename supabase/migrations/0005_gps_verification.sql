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
