import type { User } from "./types";

/**
 * ¿Pueden emparejarse dos usuarios según la preferencia de "solo mi mismo género"?
 *
 * Regla: si cualquiera de los dos activó `sameGenderOnly`, ambos deben tener el
 * mismo género declarado. Las personas con género "undisclosed" no pueden activar
 * el filtro (se valida en el registro), así que no bloquean a nadie por su cuenta,
 * pero sí respetan el filtro de quien sí lo activó (no coincidirán con géneros
 * distintos al suyo).
 */
export function genderCompatible(a: User, b: User): boolean {
  const restricted = a.sameGenderOnly || b.sameGenderOnly;
  if (!restricted) return true;
  return a.gender === b.gender && a.gender !== "undisclosed";
}
