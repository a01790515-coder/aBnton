import { useEffect, useState } from "react";
import { USE_SUPABASE } from "./supabase";
import { loadRidePartners } from "./api";
import type { PartnerStat } from "./recommend";

/**
 * Carga el historial de compañeros de viaje del usuario.
 * - Supabase: lee la tabla ride_partners.
 * - Mock: devuelve un historial vacío (se puede sembrar en el futuro).
 * Devuelve un Map partnerId -> {rides, preference} para el algoritmo.
 */
export function useRidePartners(userId: string | undefined): Map<string, PartnerStat> {
  const [map, setMap] = useState<Map<string, PartnerStat>>(new Map());

  useEffect(() => {
    if (!userId) return;
    if (!USE_SUPABASE) { setMap(new Map()); return; }
    let active = true;
    loadRidePartners(userId)
      .then((rows) => {
        if (!active) return;
        const m = new Map<string, PartnerStat>();
        for (const r of rows) {
          m.set(r.partner_id, { partnerId: r.partner_id, rides: r.rides, preference: r.preference });
        }
        setMap(m);
      })
      .catch(() => { if (active) setMap(new Map()); });
    return () => { active = false; };
  }, [userId]);

  return map;
}
