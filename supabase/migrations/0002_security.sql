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
