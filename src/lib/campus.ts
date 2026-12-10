import type { Campus, CampusId } from "./types";

// Real GPS coordinates of Tec de Monterrey campuses
export const CAMPUSES: Campus[] = [
  { id: "monterrey", name: "Campus Monterrey", city: "Monterrey, NL", coords: { lat: 25.6514, lng: -100.2895 } },
  { id: "santafe", name: "Campus Santa Fe", city: "CDMX (Santa Fe)", coords: { lat: 19.3597, lng: -99.2596 } },
  { id: "cdmx", name: "Campus Ciudad de México", city: "CDMX (Tlalpan)", coords: { lat: 19.2847, lng: -99.1386 } },
  { id: "guadalajara", name: "Campus Guadalajara", city: "Zapopan, Jal.", coords: { lat: 20.7340, lng: -103.4571 } },
  { id: "queretaro", name: "Campus Querétaro", city: "Querétaro, Qro.", coords: { lat: 20.6107, lng: -100.4175 } },
  { id: "puebla", name: "Campus Puebla", city: "Puebla, Pue.", coords: { lat: 19.0239, lng: -98.2622 } },
];

export function getCampus(id: CampusId): Campus {
  return CAMPUSES.find((c) => c.id === id) ?? CAMPUSES[0];
}
