import { USE_SUPABASE } from "./supabase";
import { setPartnerPreference } from "./api";

const KEY = "aventon.favorites";
const FAV_PREFERENCE = 10; // peso que suma un favorito a la preferencia

/** Lee el set de favoritos locales (modo mock). */
function readLocal(): Set<string> {
  try {
    const raw = localStorage.getItem(KEY);
    return new Set(raw ? (JSON.parse(raw) as string[]) : []);
  } catch {
    return new Set();
  }
}

function writeLocal(set: Set<string>) {
  localStorage.setItem(KEY, JSON.stringify([...set]));
}

export function isFavoriteLocal(partnerId: string): boolean {
  return readLocal().has(partnerId);
}

export function getLocalFavorites(): Set<string> {
  return readLocal();
}

/**
 * Marca/desmarca a un compañero como favorito.
 * - Supabase: ajusta `preference` en ride_partners (crea la relación si no existe).
 * - Mock: guarda en localStorage.
 */
export async function toggleFavorite(
  userId: string,
  partnerId: string,
  makeFavorite: boolean
): Promise<void> {
  if (USE_SUPABASE) {
    // upsert de la preferencia (crea la relación con rides=0 si no existía)
    await setPartnerPreference(userId, partnerId, makeFavorite ? FAV_PREFERENCE : 0);
    return;
  }
  // mock
  const set = readLocal();
  if (makeFavorite) set.add(partnerId);
  else set.delete(partnerId);
  writeLocal(set);
}
