import { useCallback, useEffect, useRef, useState } from "react";
import type { LatLng, TrackPoint } from "./types";

/**
 * Rastrea la ubicación del teléfono mientras un viaje está en curso.
 * Usa la Geolocation API del navegador; si no hay permiso/soporte, cae a un
 * "paseo" simulado desde `fallbackOrigin` hacia `fallbackDest` para poder probar.
 *
 * El rastreo SOLO ocurre entre start() y stop() (nunca después).
 */
export function useGeoTracker(fallbackOrigin: LatLng, fallbackDest: LatLng) {
  const [tracking, setTracking] = useState(false);
  const [track, setTrack] = useState<TrackPoint[]>([]);
  const [simulated, setSimulated] = useState(false);
  const watchId = useRef<number | null>(null);
  const simTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const simStep = useRef(0);

  const push = useCallback((lat: number, lng: number) => {
    setTrack((prev) => [...prev, { t: Date.now(), lat, lng }]);
  }, []);

  const start = useCallback(() => {
    setTrack([]);
    setTracking(true);
    simStep.current = 0;

    const startSim = () => {
      setSimulated(true);
      // avanza del origen al destino en ~12 pasos, un punto cada 2 s (demo)
      simTimer.current = setInterval(() => {
        const steps = 12;
        const f = Math.min(1, simStep.current / steps);
        push(
          fallbackOrigin.lat + (fallbackDest.lat - fallbackOrigin.lat) * f,
          fallbackOrigin.lng + (fallbackDest.lng - fallbackOrigin.lng) * f
        );
        simStep.current += 1;
        if (f >= 1 && simTimer.current) clearInterval(simTimer.current);
      }, 2000);
    };

    if (!("geolocation" in navigator)) {
      startSim();
      return;
    }
    // intenta GPS real; si no hay permiso, simula
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        push(pos.coords.latitude, pos.coords.longitude);
        watchId.current = navigator.geolocation.watchPosition(
          (p) => push(p.coords.latitude, p.coords.longitude),
          () => {},
          { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 }
        );
      },
      () => startSim(),
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }, [fallbackOrigin, fallbackDest, push]);

  const stop = useCallback(() => {
    setTracking(false);
    if (watchId.current != null) {
      navigator.geolocation.clearWatch(watchId.current);
      watchId.current = null;
    }
    if (simTimer.current) {
      clearInterval(simTimer.current);
      simTimer.current = null;
    }
  }, []);

  // limpieza al desmontar (no seguir rastreando tras salir)
  useEffect(() => () => stop(), [stop]);

  return { tracking, track, simulated, start, stop };
}
