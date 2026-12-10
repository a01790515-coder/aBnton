import { haversine } from "./geo";
import type { GpsVerification, LatLng, TrackPoint } from "./types";

/**
 * Verificación de viaje por co-ubicación GPS.
 *
 * Idea: durante el viaje, el teléfono del conductor y el del pasajero reportan
 * su posición periódicamente. Si fueron juntos la mayor parte del tiempo y
 * ambos terminaron cerca del campus, el viaje se considera válido.
 *
 * Si NO pasa el umbral, el flujo exige una foto de respaldo y lo manda a
 * revisión del administrador.
 */
export const VERIFY = {
  MAX_TOGETHER_M: 100, // distancia máx. entre ambos para contar como "juntos"
  MIN_TOGETHER_PCT: 70, // % del tiempo juntos para auto-validar
  END_NEAR_CAMPUS_M: 500, // ambos deben terminar a <= 500 m del campus
  SAMPLE_EVERY_MS: 15000, // frecuencia de muestreo (referencia)
  MATCH_WINDOW_MS: 20000, // tolerancia temporal para parear muestras de ambos
};

/** Empareja cada punto de A con el punto de B más cercano en el tiempo. */
function pairByTime(a: TrackPoint[], b: TrackPoint[]): Array<[TrackPoint, TrackPoint]> {
  const pairs: Array<[TrackPoint, TrackPoint]> = [];
  if (!a.length || !b.length) return pairs;
  let j = 0;
  for (const pa of a) {
    // avanza j hasta el punto de b más cercano en el tiempo a pa
    while (
      j < b.length - 1 &&
      Math.abs(b[j + 1].t - pa.t) <= Math.abs(b[j].t - pa.t)
    ) {
      j++;
    }
    const pb = b[j];
    if (Math.abs(pb.t - pa.t) <= VERIFY.MATCH_WINDOW_MS) {
      pairs.push([pa, pb]);
    }
  }
  return pairs;
}

export function verifyTrip(
  driverTrack: TrackPoint[],
  passengerTrack: TrackPoint[],
  campus: LatLng
): GpsVerification {
  const pairs = pairByTime(driverTrack, passengerTrack);
  const samples = pairs.length;

  let together = 0;
  let sumDist = 0;
  for (const [pa, pb] of pairs) {
    const d = haversine({ lat: pa.lat, lng: pa.lng }, { lat: pb.lat, lng: pb.lng });
    sumDist += d;
    if (d <= VERIFY.MAX_TOGETHER_M) together++;
  }

  const togetherPct = samples ? (together / samples) * 100 : 0;
  const avgDistanceM = samples ? sumDist / samples : Infinity;

  const lastDriver = driverTrack[driverTrack.length - 1];
  const lastPax = passengerTrack[passengerTrack.length - 1];
  const endedNearCampus = Boolean(
    lastDriver &&
      lastPax &&
      haversine({ lat: lastDriver.lat, lng: lastDriver.lng }, campus) <= VERIFY.END_NEAR_CAMPUS_M &&
      haversine({ lat: lastPax.lat, lng: lastPax.lng }, campus) <= VERIFY.END_NEAR_CAMPUS_M
  );

  const passed =
    samples >= 3 && togetherPct >= VERIFY.MIN_TOGETHER_PCT && endedNearCampus;

  return { togetherPct, samples, endedNearCampus, avgDistanceM, passed };
}

/**
 * Simulador de traza para el modo prototipo (un solo teléfono).
 * Genera dos rutas desde dos orígenes hacia el campus. Si `together` es true,
 * el conductor pasa por el pasajero y siguen juntos (alta coincidencia). Si es
 * false, van por separado (baja coincidencia) para probar el flujo de respaldo.
 */
export function simulateTracks(
  driverOrigin: LatLng,
  passengerOrigin: LatLng,
  campus: LatLng,
  opts: { together: boolean; startMs?: number; steps?: number } = { together: true }
): { driver: TrackPoint[]; passenger: TrackPoint[] } {
  const steps = opts.steps ?? 10;
  const start = opts.startMs ?? Date.now();
  const lerp = (a: number, b: number, f: number) => a + (b - a) * f;
  const driver: TrackPoint[] = [];
  const passenger: TrackPoint[] = [];

  for (let i = 0; i <= steps; i++) {
    const f = i / steps;
    const t = start + i * VERIFY.SAMPLE_EVERY_MS;

    // conductor: su origen -> campus
    const dLat = lerp(driverOrigin.lat, campus.lat, f);
    const dLng = lerp(driverOrigin.lng, campus.lng, f);
    driver.push({ t, lat: dLat, lng: dLng });

    if (opts.together) {
      // pasajero: se une pronto a la ruta del conductor (va "en el mismo coche")
      if (f < 0.15) {
        passenger.push({
          t,
          lat: lerp(passengerOrigin.lat, driver[i].lat, f / 0.15),
          lng: lerp(passengerOrigin.lng, driver[i].lng, f / 0.15),
        });
      } else {
        // prácticamente misma posición que el conductor (ruido mínimo ~ pocos metros)
        passenger.push({ t, lat: dLat + 0.0002, lng: dLng + 0.0002 });
      }
    } else {
      // pasajero va por su cuenta a otro lado (no se fueron juntos)
      passenger.push({
        t,
        lat: lerp(passengerOrigin.lat, passengerOrigin.lat + 0.02, f),
        lng: lerp(passengerOrigin.lng, passengerOrigin.lng + 0.02, f),
      });
    }
  }
  return { driver, passenger };
}
