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
