// Capa de acceso a datos real (Supabase). Todas las funciones asumen
// USE_SUPABASE === true; el AppStore decide si llamarlas o usar el mock.

import { supabase, TEC_DOMAIN, TEC_EMAIL_RE } from "./supabase";
import { threadKey } from "./db";
import {
  bookingToDomain, creditsToDomain, evidenceToDomain, messageToDomain,
  profileToUser, tripToDomain, userToProfilePatch,
  type BookingRow, type CreditsRow, type EvidenceRow, type MessageRow,
  type ProfileRow, type TripRow,
} from "./mappers";
import type { CampusId, DB, Evidence, GoalHours, Trip, User } from "./types";

function db() {
  if (!supabase) throw new Error("Supabase no configurado");
  return supabase;
}

// ---------------------------------------------------------------- AUTH
/**
 * Inicia sesión con Google restringido al dominio del Tec.
 * - `hd` sugiere a Google que solo acepte cuentas @tec.mx (el candado fuerte lo
 *   aplica la restricción de dominio del Workspace + el trigger en la BD).
 * - `prompt: "select_account"` siempre muestra el selector de cuenta.
 * - `max_age: "0"` obliga a Google a RE-AUTENTICAR (pedir contraseña) en cada
 *   inicio de sesión, aunque ya tengas sesión de Google abierta en el equipo.
 */
export async function signInWithGoogle(redirectTo?: string) {
  return db().auth.signInWithOAuth({
    provider: "google",
    options: {
      queryParams: {
        hd: TEC_DOMAIN,
        // "login" obliga a Google a re-pedir credenciales ignorando la sesión
        // actual; "select_account" muestra el selector. max_age=0 refuerza.
        prompt: "login select_account",
        max_age: "0",
      },
      redirectTo: redirectTo ?? window.location.origin,
    },
  });
}

export async function signOut() {
  await db().auth.signOut();
}

export async function getSessionUser() {
  const { data } = await db().auth.getUser();
  const email = data.user?.email ?? null;
  // Respaldo en cliente: si por cualquier razón entró un correo que no es
  // @tec.mx, cerramos la sesión de forma SILENCIOSA (sin revelar el motivo).
  // El usuario simplemente vuelve a la pantalla de inicio de sesión.
  if (email && !TEC_EMAIL_RE.test(email)) {
    await signOut();
    return null;
  }
  return data.user;
}

// ---------------------------------------------------------------- CARGA GENERAL
/**
 * Carga todo el estado visible para el usuario autenticado y lo arma en la
 * forma `DB` que la UI ya consume (misma estructura que el mock).
 */
export async function loadAll(selfId: string, photoResolver: (p: string) => string): Promise<DB> {
  const sb = db();
  const [profiles, trips, bookings, messages, evidences, credits] = await Promise.all([
    sb.from("profiles").select("*"),
    sb.from("trips").select("*").order("trip_date", { ascending: true }),
    sb.from("bookings").select("*").eq("status", "confirmed"),
    sb.from("messages").select("*").order("created_at", { ascending: true }),
    sb.from("evidences").select("*").order("created_at", { ascending: false }),
    sb.from("credits").select("*"),
  ]);

  const bookingRows = (bookings.data ?? []) as BookingRow[];
  const byTrip = new Map<string, string[]>();
  for (const b of bookingRows) {
    if (!byTrip.has(b.trip_id)) byTrip.set(b.trip_id, []);
    byTrip.get(b.trip_id)!.push(b.passenger_id);
  }

  return {
    users: (profiles.data ?? []).map((r) => profileToUser(r as ProfileRow, selfId)),
    trips: (trips.data ?? []).map((r) =>
      tripToDomain(r as TripRow, byTrip.get((r as TripRow).id) ?? [])
    ),
    bookings: bookingRows.map(bookingToDomain),
    messages: (messages.data ?? []).map((r) => messageToDomain(r as MessageRow)),
    evidences: (evidences.data ?? []).map((r) => {
      const row = r as EvidenceRow;
      return evidenceToDomain(row, row.photo_path ? photoResolver(row.photo_path) : "");
    }),
    credits: (credits.data ?? []).map((r) => creditsToDomain(r as CreditsRow)),
  };
}

// ---------------------------------------------------------------- PERFIL
export async function updateProfile(patch: Partial<User>) {
  const { data: u } = await db().auth.getUser();
  if (!u.user) throw new Error("Sin sesión");
  const row = userToProfilePatch(patch);
  const { error } = await db().from("profiles").update(row).eq("id", u.user.id);
  if (error) throw error;
}

export async function setCampus(campus: CampusId) {
  return updateProfile({ campus });
}

/** Marca el momento en que el usuario aceptó el aviso de privacidad. */
export async function markPrivacyAccepted() {
  const { data: u } = await db().auth.getUser();
  if (!u.user) return;
  await db().from("profiles")
    .update({ privacy_accepted_at: new Date().toISOString() })
    .eq("id", u.user.id);
}

// ---------------------------------------------------------------- VIAJES
export async function publishTrip(trip: Trip) {
  const { error } = await db().from("trips").insert({
    kind: trip.kind,
    owner_id: trip.ownerId,
    origin_lat: trip.origin.lat, origin_lng: trip.origin.lng, origin_label: trip.originLabel,
    dest_lat: trip.dest.lat, dest_lng: trip.dest.lng, dest_label: trip.destLabel,
    trip_date: trip.date, trip_time: trip.time,
    seats: trip.seats, km: trip.km, status: trip.status, campus: trip.campus,
  });
  if (error) throw error;
}

export async function setTripStatus(tripId: string, status: Trip["status"]) {
  const { error } = await db().from("trips").update({ status }).eq("id", tripId);
  if (error) throw error;
}

export async function setPickup(tripId: string) {
  const { error } = await db().from("trips")
    .update({ pickup_ts: new Date().toISOString() }).eq("id", tripId);
  if (error) throw error;
}

// ---------------------------------------------------------------- BOOKINGS
export async function book(tripId: string, passengerId: string) {
  // el trigger enforce_seat_cap valida el tope de 4 en el servidor
  const { error } = await db().from("bookings")
    .upsert({ trip_id: tripId, passenger_id: passengerId, status: "confirmed" },
            { onConflict: "trip_id,passenger_id" });
  if (error) throw error;
}

export async function cancelBooking(tripId: string, passengerId: string) {
  const { error } = await db().from("bookings")
    .update({ status: "cancelled" }).eq("trip_id", tripId).eq("passenger_id", passengerId);
  if (error) throw error;
}

// ---------------------------------------------------------------- CHAT
export async function sendMessage(fromId: string, toId: string, body: string) {
  const { error } = await db().from("messages").insert({
    thread_key: threadKey(fromId, toId), from_id: fromId, to_id: toId, body,
  });
  if (error) throw error;
}

// ---------------------------------------------------------------- EVIDENCIA
/**
 * Crea la evidencia del viaje con la verificación por GPS.
 * La foto es OPCIONAL: solo se sube como respaldo cuando la coincidencia GPS
 * fue baja (ev.photo presente). Queda en estado pending_admin_review.
 */
export async function submitEvidence(ev: Evidence, _dataUrl: string | undefined, goal: GoalHours) {
  const sb = db();
  const { data: u } = await sb.auth.getUser();
  if (!u.user) throw new Error("Sin sesión");

  let photoPath: string | null = null;
  if (ev.photo) {
    const blob = await (await fetch(ev.photo)).blob();
    photoPath = `${u.user.id}/${ev.tripId}_${Date.now()}.jpg`;
    const up = await sb.storage.from("evidence").upload(photoPath, blob, {
      contentType: "image/jpeg", upsert: false,
    });
    if (up.error) throw up.error;
  }

  const v = ev.verification;
  const { error } = await sb.from("evidences").insert({
    trip_id: ev.tripId, driver_id: ev.driverId, photo_path: photoPath,
    passengers: ev.passengers, km: ev.km, status: "pending_admin_review",
    driver_points: ev.driverPoints ?? 0,
    started_at: ev.startedAt ?? null, ended_at: ev.endedAt ?? null,
    driver_track: ev.driverTrack ?? null, passenger_track: ev.passengerTrack ?? null,
    together_pct: v?.togetherPct ?? null, avg_distance_m: v?.avgDistanceM ?? null,
    samples: v?.samples ?? null, gps_passed: v?.passed ?? null,
  });
  if (error) throw error;
  void goal;
}

/** URL firmada temporal para ver una foto privada del bucket. */
export async function signedPhotoUrl(path: string, seconds = 3600): Promise<string> {
  const { data } = await db().storage.from("evidence").createSignedUrl(path, seconds);
  return data?.signedUrl ?? "";
}

// ---------------------------------------------------------------- ADMIN
export async function approveRegistration(userId: string) {
  const { error } = await db().from("profiles").update({ approval: "approved" }).eq("id", userId);
  if (error) throw error;
}

export async function rejectRegistration(userId: string) {
  const { error } = await db().from("profiles").update({ approval: "rejected" }).eq("id", userId);
  if (error) throw error;
}

/** Aprueba/rechaza evidencia vía RPC transaccional (motor del Vaso en el servidor). */
export async function reviewEvidence(evidenceId: string, approve: boolean) {
  const { error } = await db().rpc("review_evidence", {
    p_evidence: evidenceId, p_approve: approve,
  });
  if (error) throw error;
}

// ------------------------------------------------ HISTORIAL DE COMPAÑEROS
export interface RidePartnerRow {
  partner_id: string;
  rides: number;
  preference: number;
  last_ride: string;
}

/** Lista de personas con las que el usuario se ha subido. */
export async function loadRidePartners(userId: string): Promise<RidePartnerRow[]> {
  const { data, error } = await db()
    .from("ride_partners")
    .select("partner_id, rides, preference, last_ride")
    .eq("user_id", userId)
    .order("rides", { ascending: false });
  if (error) throw error;
  return (data ?? []) as RidePartnerRow[];
}

/** Marca que dos usuarios viajaron juntos (suma a ambos historiales). */
export async function recordRidePartners(a: string, b: string) {
  const { error } = await db().rpc("record_ride_partners", { p_a: a, p_b: b });
  if (error) throw error;
}

/**
 * Ajuste manual de preferencia hacia un compañero (+favorito / -bloquear).
 * Hace upsert: si aún no han viajado juntos, crea la relación con rides=0
 * (marcar favorito no debe inflar el conteo de viajes).
 */
export async function setPartnerPreference(userId: string, partnerId: string, preference: number) {
  const { error } = await db()
    .from("ride_partners")
    .upsert(
      { user_id: userId, partner_id: partnerId, preference },
      { onConflict: "user_id,partner_id", ignoreDuplicates: false }
    );
  if (error) throw error;
}

// ------------------------------------------------ PENALIZACIONES (admin)
export async function applyPenalty(userId: string, tripId: string | null, kind: "no_show" | "late") {
  const { error } = await db().rpc("apply_penalty", {
    p_user: userId, p_trip: tripId, p_kind: kind,
  });
  if (error) throw error;
}
