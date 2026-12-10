// ---- Simulated relational DB types ----

export type Lang = "es" | "en";
export type Role = "driver" | "passenger";
export type GoalHours = 60 | 120 | 180;

export type CampusId =
  | "monterrey"
  | "santafe"
  | "cdmx"
  | "guadalajara"
  | "queretaro"
  | "puebla";

export interface Campus {
  id: CampusId;
  name: string;
  city: string;
  coords: LatLng; // real GPS of the campus
}

export interface LatLng {
  lat: number;
  lng: number;
}

export interface Vehicle {
  make: string;
  model: string;
  color: string;
  plates: string;
  seats: number; // capacity (max 4 passengers enforced in business logic)
}

export type ApprovalStatus = "pending" | "approved" | "rejected";

export type Gender = "female" | "male" | "nonbinary" | "undisclosed";

export interface User {
  id: string;
  email: string; // @tec.mx
  name: string;
  campus: CampusId;
  coords: LatLng; // home / pickup point near campus
  // documents
  driverLicense: string;
  schoolId: string;
  // social profile
  objective: string;
  description: string;
  music: string;
  vehicle: Vehicle;
  gender: Gender;
  sameGenderOnly: boolean; // prefiere viajar solo con su mismo género
  approval: ApprovalStatus; // admin approval of registration
  goal: GoalHours;
  avatarHue: number; // for avatar color
  isSelf?: boolean;
}

export type TripKind = "offer" | "request"; // driver offer vs passenger request
export type TripStatus = "scheduled" | "active" | "completed" | "cancelled";

export interface Trip {
  id: string;
  kind: TripKind;
  ownerId: string;
  origin: LatLng;
  originLabel: string;
  dest: LatLng;
  destLabel: string;
  date: string; // ISO date
  time: string; // HH:mm
  seats: number; // offered/needed (max 4)
  km: number; // estimated distance
  status: TripStatus;
  passengerIds: string[]; // confirmed passengers
  pickupTimestamp?: string; // set in Meta step 1
  campus: CampusId;
}

export interface Booking {
  id: string;
  tripId: string;
  passengerId: string;
  status: "confirmed" | "cancelled";
}

export interface Message {
  id: string;
  threadKey: string; // `${a}|${b}` sorted
  fromId: string;
  toId: string;
  text: string;
  ts: string;
}

export type EvidenceStatus = "pending_admin_review" | "approved" | "rejected";

/** Un punto de la traza GPS de un viaje. */
export interface TrackPoint {
  t: number; // epoch ms
  lat: number;
  lng: number;
}

/** Resultado del algoritmo de verificación por co-ubicación. */
export interface GpsVerification {
  togetherPct: number; // % del tiempo que ambos fueron juntos (0..100)
  samples: number; // pares de muestras comparados
  endedNearCampus: boolean; // ambos terminaron cerca del campus
  avgDistanceM: number; // distancia promedio entre ambos durante el viaje
  passed: boolean; // cumplió los umbrales -> auto-aprobable
}

export interface Evidence {
  id: string;
  tripId: string;
  driverId: string;
  status: EvidenceStatus;
  passengers: number;
  km: number;
  createdAt: string;
  // --- verificación por GPS ---
  startedAt?: string;
  endedAt?: string;
  driverTrack?: TrackPoint[];
  passengerTrack?: TrackPoint[];
  verification?: GpsVerification;
  // --- respaldo por foto (obligatorio solo si la coincidencia GPS es baja) ---
  photo?: string; // dataURL, solo cuando se requirió respaldo
  // computed on approval
  driverPoints?: number;
}

export interface Credits {
  userId: string;
  passengerHours: number; // credited as passenger
  driverPoints: number; // raw accumulated driver points (before 50/50 cap)
  pendingBalance: number; // driver excess waiting for passenger balance
  co2Saved: number; // kg, from approved trips only
}

export interface DB {
  users: User[];
  trips: Trip[];
  bookings: Booking[];
  messages: Message[];
  evidences: Evidence[];
  credits: Credits[];
}

export interface Session {
  campus: CampusId | null;
  userId: string | null; // authenticated user
  role: Role;
  lang: Lang;
}
