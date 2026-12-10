// Convierte entre filas de la BD (snake_case, esquema 0001_init.sql) y los
// tipos de dominio de la app (camelCase en types.ts).

import type {
  ApprovalStatus, Booking, CampusId, Credits, Evidence, EvidenceStatus,
  Gender, GoalHours, Message, TrackPoint, Trip, TripKind, TripStatus, User, Vehicle,
} from "./types";

// ---------- filas crudas ----------
export interface ProfileRow {
  id: string;
  email: string;
  name: string;
  campus: CampusId | null;
  lat: number | null;
  lng: number | null;
  driver_license: string | null;
  school_id: string | null;
  veh_make: string | null;
  veh_model: string | null;
  veh_color: string | null;
  veh_plates: string | null;
  veh_seats: number | null;
  objective: string | null;
  description: string | null;
  music: string | null;
  gender: Gender | null;
  same_gender_only: boolean | null;
  goal: number;
  avatar_hue: number;
  approval: ApprovalStatus;
  is_admin: boolean;
}

export interface TripRow {
  id: string;
  kind: TripKind;
  owner_id: string;
  origin_lat: number;
  origin_lng: number;
  origin_label: string;
  dest_lat: number;
  dest_lng: number;
  dest_label: string;
  trip_date: string;
  trip_time: string;
  seats: number;
  km: number;
  status: TripStatus;
  campus: CampusId;
  pickup_ts: string | null;
}

export interface BookingRow {
  id: string;
  trip_id: string;
  passenger_id: string;
  status: "confirmed" | "cancelled";
}

export interface MessageRow {
  id: string;
  thread_key: string;
  from_id: string;
  to_id: string;
  body: string;
  created_at: string;
}

export interface EvidenceRow {
  id: string;
  trip_id: string;
  driver_id: string;
  photo_path: string | null;
  status: EvidenceStatus;
  passengers: number;
  km: number;
  driver_points: number;
  created_at: string;
  started_at: string | null;
  ended_at: string | null;
  driver_track: TrackPoint[] | null;
  passenger_track: TrackPoint[] | null;
  together_pct: number | null;
  avg_distance_m: number | null;
  samples: number | null;
  gps_passed: boolean | null;
}

export interface CreditsRow {
  user_id: string;
  passenger_hours: number;
  driver_points: number;
  pending_balance: number;
  co2_saved: number;
}

// ---------- row -> domain ----------
export function profileToUser(r: ProfileRow, selfId?: string): User {
  const vehicle: Vehicle = {
    make: r.veh_make ?? "",
    model: r.veh_model ?? "",
    color: r.veh_color ?? "",
    plates: r.veh_plates ?? "",
    seats: r.veh_seats ?? 4,
  };
  return {
    id: r.id,
    email: r.email,
    name: r.name || r.email.split("@")[0],
    campus: (r.campus ?? "monterrey") as CampusId,
    coords: { lat: r.lat ?? 0, lng: r.lng ?? 0 },
    driverLicense: r.driver_license ?? "",
    schoolId: r.school_id ?? "",
    objective: r.objective ?? "",
    description: r.description ?? "",
    music: r.music ?? "",
    vehicle,
    gender: (r.gender ?? "undisclosed") as Gender,
    sameGenderOnly: r.same_gender_only ?? false,
    approval: r.approval,
    goal: (r.goal as GoalHours) ?? 60,
    avatarHue: r.avatar_hue ?? 215,
    isSelf: selfId ? r.id === selfId : undefined,
  };
}

export function tripToDomain(r: TripRow, passengerIds: string[]): Trip {
  return {
    id: r.id,
    kind: r.kind,
    ownerId: r.owner_id,
    origin: { lat: r.origin_lat, lng: r.origin_lng },
    originLabel: r.origin_label,
    dest: { lat: r.dest_lat, lng: r.dest_lng },
    destLabel: r.dest_label,
    date: r.trip_date,
    time: r.trip_time,
    seats: r.seats,
    km: r.km,
    status: r.status,
    passengerIds,
    pickupTimestamp: r.pickup_ts ?? undefined,
    campus: r.campus,
  };
}

export function bookingToDomain(r: BookingRow): Booking {
  return { id: r.id, tripId: r.trip_id, passengerId: r.passenger_id, status: r.status };
}

export function messageToDomain(r: MessageRow): Message {
  return {
    id: r.id, threadKey: r.thread_key, fromId: r.from_id,
    toId: r.to_id, text: r.body, ts: r.created_at,
  };
}

export function evidenceToDomain(r: EvidenceRow, photoUrl: string): Evidence {
  const verification =
    r.gps_passed == null
      ? undefined
      : {
          togetherPct: r.together_pct ?? 0,
          samples: r.samples ?? 0,
          endedNearCampus: r.gps_passed, // aproximación; el detalle vive en el servidor
          avgDistanceM: r.avg_distance_m ?? 0,
          passed: r.gps_passed,
        };
  return {
    id: r.id, tripId: r.trip_id, driverId: r.driver_id,
    photo: photoUrl || undefined,
    status: r.status, passengers: r.passengers, km: r.km,
    createdAt: r.created_at, driverPoints: r.driver_points,
    startedAt: r.started_at ?? undefined,
    endedAt: r.ended_at ?? undefined,
    driverTrack: r.driver_track ?? undefined,
    passengerTrack: r.passenger_track ?? undefined,
    verification,
  };
}

export function creditsToDomain(r: CreditsRow): Credits {
  return {
    userId: r.user_id,
    passengerHours: r.passenger_hours,
    driverPoints: r.driver_points,
    pendingBalance: r.pending_balance,
    co2Saved: r.co2_saved,
  };
}

// ---------- domain -> row (para escrituras) ----------
export function userToProfilePatch(patch: Partial<User>): Partial<ProfileRow> {
  const out: Partial<ProfileRow> = {};
  if (patch.name !== undefined) out.name = patch.name;
  if (patch.campus !== undefined) out.campus = patch.campus;
  if (patch.coords !== undefined) { out.lat = patch.coords.lat; out.lng = patch.coords.lng; }
  if (patch.driverLicense !== undefined) out.driver_license = patch.driverLicense;
  if (patch.schoolId !== undefined) out.school_id = patch.schoolId;
  if (patch.objective !== undefined) out.objective = patch.objective;
  if (patch.description !== undefined) out.description = patch.description;
  if (patch.music !== undefined) out.music = patch.music;
  if (patch.gender !== undefined) out.gender = patch.gender;
  if (patch.sameGenderOnly !== undefined) out.same_gender_only = patch.sameGenderOnly;
  if (patch.goal !== undefined) out.goal = patch.goal;
  if (patch.vehicle !== undefined) {
    out.veh_make = patch.vehicle.make;
    out.veh_model = patch.vehicle.model;
    out.veh_color = patch.vehicle.color;
    out.veh_plates = patch.vehicle.plates;
    out.veh_seats = patch.vehicle.seats;
  }
  return out;
}
