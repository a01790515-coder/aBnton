-- =============================================================================
-- Aventón · Al aprobar una evidencia, registrar también el historial de
-- compañeros de viaje (conductor ↔ cada pasajero). Reemplaza review_evidence
-- añadiendo ese paso al final. Ejecutar DESPUÉS de 0007_ride_history.sql.
-- =============================================================================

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
  v_hours := ev.km / 30.0;
  v_co2   := ev.km * greatest(1, ev.passengers) * 0.21;

  update public.credits
     set driver_points = driver_points + public.driver_points(v_goal, ev.passengers),
         co2_saved     = co2_saved + v_co2,
         updated_at    = now()
   where user_id = ev.driver_id;

  for pax in
    select passenger_id from public.bookings
     where trip_id = ev.trip_id and status = 'confirmed'
  loop
    update public.credits
       set passenger_hours = passenger_hours + v_hours, updated_at = now()
     where user_id = pax;

    -- NUEVO: registrar el historial de compañeros (conductor ↔ pasajero)
    perform public.record_ride_partners(ev.driver_id, pax);
  end loop;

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
