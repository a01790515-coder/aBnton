import { evaluateProximity } from "./geo";
import type { LatLng, User } from "./types";

/** Resumen del historial con un compañero (de ride_partners). */
export interface PartnerStat {
  partnerId: string;
  rides: number;      // veces que han viajado juntos
  preference: number; // ajuste manual del usuario (+favorito / -bloqueado)
}

export interface Recommendation {
  user: User;
  score: number;        // 0..100, mayor = más recomendado
  rides: number;        // historial juntos
  distanceM: number;    // proximidad al origen/ruta
  detourMin: number;    // desvío estimado
  reason: "historial" | "cercanía" | "ruta" | "mixto";
  unlocked: boolean;    // cumple la regla de privacidad (≤500 m o ≤5 min)
}

/**
 * Recomienda compañeros ordenando por un puntaje que pondera:
 *  - Historial: con quién ya te has subido (y tu preferencia manual).  [55%]
 *  - Proximidad: qué tan cerca está de tu origen/ruta.                 [30%]
 *  - Desvío: cuánto te cuesta recogerlo.                               [15%]
 *
 * Solo incluye candidatos que cumplen la regla de privacidad (desbloqueados):
 * ≤ 500 m de proximidad O ≤ 5 min de desvío. Los demás no se recomiendan.
 */
export function recommendPartners(
  candidates: User[],
  myOrigin: LatLng,
  myDest: LatLng,
  history: Map<string, PartnerStat>
): Recommendation[] {
  const maxRides = Math.max(1, ...[...history.values()].map((h) => h.rides));

  const recs: Recommendation[] = [];
  for (const u of candidates) {
    const prox = evaluateProximity(myOrigin, myDest, u.coords);
    if (!prox.unlocked) continue; // respeta la privacidad: fuera de rango no se recomienda

    const h = history.get(u.id);
    const rides = h?.rides ?? 0;
    const pref = h?.preference ?? 0;

    // Sub-puntajes normalizados 0..1
    const histScore = Math.min(1, rides / maxRides) + Math.max(-0.5, Math.min(0.5, pref / 10));
    const proxScore = 1 - Math.min(1, prox.distanceM / 500); // 0 m -> 1, 500 m -> 0
    const detourScore = 1 - Math.min(1, prox.detourMin / 5); // 0 min -> 1, 5 min -> 0

    const score =
      Math.max(0, Math.min(1, histScore)) * 55 +
      proxScore * 30 +
      detourScore * 15;

    let reason: Recommendation["reason"] = "mixto";
    if (rides > 0 && histScore >= proxScore && histScore >= detourScore) reason = "historial";
    else if (prox.reason === "radius") reason = "cercanía";
    else if (prox.reason === "detour") reason = "ruta";

    recs.push({
      user: u,
      score: Math.round(score),
      rides,
      distanceM: Math.round(prox.distanceM),
      detourMin: Number(prox.detourMin.toFixed(1)),
      reason,
      unlocked: true,
    });
  }

  return recs.sort((a, b) => b.score - a.score);
}
