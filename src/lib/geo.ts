import type { LatLng } from "./types";

const R = 6371000; // earth radius meters
const URBAN_SPEED_KMH = 30; // average urban speed for detour estimate

function toRad(d: number): number {
  return (d * Math.PI) / 180;
}

/** Great-circle distance in meters. */
export function haversine(a: LatLng, b: LatLng): number {
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Distance in km between two points. */
export function distanceKm(a: LatLng, b: LatLng): number {
  return haversine(a, b) / 1000;
}

/**
 * Estimated detour in minutes to pick up a passenger:
 * extra distance = (O->P) + (P->D) - (O->D), converted to minutes.
 */
export function detourMinutes(origin: LatLng, dest: LatLng, pax: LatLng): number {
  const extraKm =
    (haversine(origin, pax) + haversine(pax, dest) - haversine(origin, dest)) /
    1000;
  const extra = Math.max(0, extraKm);
  return (extra / URBAN_SPEED_KMH) * 60;
}

export interface ProximityResult {
  unlocked: boolean;
  distanceM: number; // nearest of origin/dest to pax
  detourMin: number;
  reason: "radius" | "detour" | "locked";
}

/**
 * Privacy gate: unlocked if the passenger is within 500 m of the driver's
 * origin/route OR picking them up adds <= 5 min detour.
 */
export function evaluateProximity(
  driverOrigin: LatLng,
  driverDest: LatLng,
  paxPoint: LatLng
): ProximityResult {
  const dOrigin = haversine(driverOrigin, paxPoint);
  const dDest = haversine(driverDest, paxPoint);
  const distanceM = Math.min(dOrigin, dDest);
  const detourMin = detourMinutes(driverOrigin, driverDest, paxPoint);

  if (distanceM <= 500) return { unlocked: true, distanceM, detourMin, reason: "radius" };
  if (detourMin <= 5) return { unlocked: true, distanceM, detourMin, reason: "detour" };
  return { unlocked: false, distanceM, detourMin, reason: "locked" };
}

/** Offset a base point by meters (for seeding near/far users). */
export function offsetMeters(base: LatLng, north: number, east: number): LatLng {
  const dLat = north / 111320;
  const dLng = east / (111320 * Math.cos(toRad(base.lat)));
  return { lat: base.lat + dLat, lng: base.lng + dLng };
}
