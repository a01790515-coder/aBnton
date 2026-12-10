import { getCampus } from "./campus";
import { offsetMeters } from "./geo";
import { emptyCredits } from "./vaso";
import type { CampusId, DB, Gender, Trip, User } from "./types";

let seq = 0;
const uid = (p: string) => `${p}_${Date.now().toString(36)}_${(seq++).toString(36)}`;

function todayPlus(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

/**
 * Build a fresh mock relational database for the chosen campus.
 * Includes the self user plus NEAR (<500 m) and FAR (>500 m) users so the
 * chat/map privacy gate can be verified.
 */
export function buildSeed(campus: CampusId, selfEmail: string): DB {
  const c = getCampus(campus);
  const base = c.coords;

  const self: User = {
    id: "self",
    email: selfEmail,
    name: selfEmail.split("@")[0].replace(/[._]/g, " ").replace(/\b\w/g, (m) => m.toUpperCase()),
    campus,
    coords: offsetMeters(base, 120, -80), // ~140 m from campus
    driverLicense: "LIC-SELF-2024",
    schoolId: "A01" + Math.floor(100000 + Math.random() * 899999),
    objective: "Acreditar horas de servicio social con movilidad compartida.",
    description: "Estudiante de Ingeniería. Puntual y buena vibra.",
    music: "Indie / Pop en español",
    vehicle: { make: "Mazda", model: "3", color: "Rojo", plates: "SELF-01", seats: 4 },
    gender: "undisclosed",
    sameGenderOnly: false,
    approval: "approved",
    goal: 60,
    avatarHue: 215,
    isSelf: true,
  };

  const nearUsers: User[] = [
    mkUser(campus, "Ana López", "ana.lopez@tec.mx", offsetMeters(base, 200, 150), {
      objective: "Reducir mi huella de carbono y conocer gente.",
      description: "Estudio Negocios. Me gusta platicar en el camino.",
      music: "Pop / Taylor Swift", vehicle: car("Nissan", "Versa", "Blanco", "ANA-22"),
      goal: 60, hue: 330, gender: "female",
    }),
    mkUser(campus, "Luis Pérez", "luis.perez@tec.mx", offsetMeters(base, -300, 180), {
      objective: "Juntar mis 120 horas este semestre.",
      description: "Mecatrónica. Conductor frecuente ruta sur.",
      music: "Rock clásico", vehicle: car("VW", "Jetta", "Gris", "LUIS-07"),
      goal: 120, hue: 20, gender: "male",
    }),
    mkUser(campus, "María Ruiz", "maria.ruiz@tec.mx", offsetMeters(base, 350, -120), {
      objective: "Compartir viaje y ahorrar CO₂.",
      description: "Arquitectura. Suelo ir en las mañanas.",
      music: "Lo-fi / Jazz", vehicle: car("Kia", "Rio", "Azul", "MARIA-9"),
      goal: 180, hue: 160, gender: "female",
    }),
  ];

  const farUsers: User[] = [
    mkUser(campus, "Jorge Mena", "jorge.mena@tec.mx", offsetMeters(base, 2200, 1800), {
      objective: "Horas de servicio social.",
      description: "Vivo lejos del campus, otra zona de la ciudad.",
      music: "Reggaetón", vehicle: car("Honda", "Civic", "Negro", "JORGE-5"),
      goal: 60, hue: 270, gender: "male",
    }),
    mkUser(campus, "Sofía Cano", "sofia.cano@tec.mx", offsetMeters(base, -3000, -2500), {
      objective: "Movilidad sustentable.",
      description: "Zona opuesta de la ciudad. Fuera de rango.",
      music: "Clásica", vehicle: car("Toyota", "Yaris", "Plata", "SOFIA-3"),
      goal: 120, hue: 95, gender: "female",
    }),
  ];

  const users = [self, ...nearUsers, ...farUsers];
  const credits = users.map((u) => {
    const base = emptyCredits(u.id);
    // Give the self user some starting progress to show the vaso + 50/50 logic.
    if (u.id === "self") {
      base.passengerHours = 12;
      base.driverPoints = 18; // 6 will go to pending_balance (driver > passenger)
      base.co2Saved = 9.8;
    }
    if (u.id === nearUsers[0]?.id) { base.passengerHours = 22; base.driverPoints = 20; base.co2Saved = 15; }
    return base;
  });

  // Active + scheduled trips around the campus
  const trips: Trip[] = [
    {
      id: uid("trip"), kind: "offer", ownerId: self.id,
      origin: self.coords, originLabel: "Mi casa", dest: base, destLabel: c.name,
      date: todayPlus(0), time: "07:30", seats: 4, km: 8.4, status: "active",
      passengerIds: [nearUsers[0].id], campus,
    },
    {
      id: uid("trip"), kind: "offer", ownerId: nearUsers[1].id,
      origin: nearUsers[1].coords, originLabel: "Col. Sur", dest: base, destLabel: c.name,
      date: todayPlus(1), time: "08:00", seats: 3, km: 6.1, status: "scheduled",
      passengerIds: [], campus,
    },
    {
      id: uid("trip"), kind: "request", ownerId: nearUsers[2].id,
      origin: nearUsers[2].coords, originLabel: "Depto centro", dest: base, destLabel: c.name,
      date: todayPlus(1), time: "09:15", seats: 1, km: 5.5, status: "scheduled",
      passengerIds: [], campus,
    },
    {
      id: uid("trip"), kind: "offer", ownerId: farUsers[0].id,
      origin: farUsers[0].coords, originLabel: "Zona lejana", dest: base, destLabel: c.name,
      date: todayPlus(2), time: "07:45", seats: 4, km: 14.2, status: "scheduled",
      passengerIds: [], campus,
    },
  ];

  return { users, trips, bookings: [], messages: [], evidences: [], credits };
}

function car(make: string, model: string, color: string, plates: string) {
  return { make, model, color, plates, seats: 4 };
}

function mkUser(
  campus: CampusId,
  name: string,
  email: string,
  coords: { lat: number; lng: number },
  extra: {
    objective: string; description: string; music: string;
    vehicle: ReturnType<typeof car>; goal: 60 | 120 | 180; hue: number;
    gender: Gender;
  }
): User {
  return {
    id: uid("u"), email, name, campus, coords,
    driverLicense: "LIC-" + plates(email), schoolId: "A0" + Math.floor(1000000 + Math.random() * 8999999),
    objective: extra.objective, description: extra.description, music: extra.music,
    vehicle: extra.vehicle, gender: extra.gender, sameGenderOnly: false,
    approval: "approved", goal: extra.goal, avatarHue: extra.hue,
  };
}

function plates(email: string): string {
  return email.split("@")[0].toUpperCase().slice(0, 5);
}
