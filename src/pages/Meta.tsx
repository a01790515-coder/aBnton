import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Flag, Camera, CheckCircle2, Hourglass, MapPin, Satellite, ShieldCheck, AlertTriangle,
} from "lucide-react";
import { useApp } from "../store/AppStore";
import { PageHeader, Empty } from "./Agenda";
import { CameraCapture } from "../components/CameraCapture";
import { SwipeAction } from "../components/SwipeAction";
import { driverPointsForTrip } from "../lib/vaso";
import { getCampus } from "../lib/campus";
import { useGeoTracker } from "../lib/useGeoTracker";
import { verifyTrip, simulateTracks } from "../lib/tripVerify";
import type { Evidence, GoalHours, GpsVerification, TrackPoint } from "../lib/types";

type Phase = "idle" | "running" | "verifying" | "backup" | "confirmed";

export default function Meta() {
  const { self, state, dispatch, t } = useApp();
  const nav = useNavigate();
  const meId = self?.id ?? "self";
  const campus = getCampus(state.session.campus!);

  const trip = state.db.trips.find(
    (tr) => tr.status === "active" && (tr.ownerId === meId || tr.passengerIds.includes(meId))
  );

  const [phase, setPhase] = useState<Phase>("idle");
  const [verification, setVerification] = useState<GpsVerification | null>(null);
  const [simTogether, setSimTogether] = useState(true);

  // el "otro" participante (para simular su traza en modo prototipo)
  const other = useMemo(() => {
    if (!trip) return undefined;
    const otherId = trip.ownerId === meId ? trip.passengerIds[0] : trip.ownerId;
    return state.db.users.find((u) => u.id === otherId);
  }, [trip, meId, state.db.users]);

  const myOrigin = self?.coords ?? campus.coords;
  const tracker = useGeoTracker(myOrigin, campus.coords);

  if (!trip) {
    return (
      <div className="p-4">
        <PageHeader icon={<Flag size={18} />} title={t("gpsVerification")} onBack={() => nav("/home")} />
        <div className="mt-6"><Empty text={t("noActiveTrip")} /></div>
      </div>
    );
  }

  const passengers = Math.max(1, trip.passengerIds.length);
  const goal = (self?.goal ?? 60) as GoalHours;
  const points = driverPointsForTrip(goal, passengers);

  const startTrip = () => {
    dispatch({ type: "SET_PICKUP", tripId: trip.id });
    tracker.start();
    setPhase("running");
  };

  const endTrip = () => {
    tracker.stop();
    setPhase("verifying");

    // Traza mía (real o simulada) + traza del otro teléfono.
    const myTrack: TrackPoint[] = tracker.track.length
      ? tracker.track
      : simulateTracks(myOrigin, myOrigin, campus.coords, { together: true }).driver;

    // En el prototipo simulamos el segundo teléfono. En producción vendrá de
    // la base (el otro participante). El toggle permite probar ambos casos.
    const otherOrigin = other?.coords ?? myOrigin;
    const sim = simulateTracks(myOrigin, otherOrigin, campus.coords, { together: simTogether });

    const driverIsMe = trip.ownerId === meId;
    const driverTrack = driverIsMe ? myTrack : sim.passenger;
    const passengerTrack = driverIsMe ? sim.passenger : myTrack;

    const v = verifyTrip(driverTrack, passengerTrack, campus.coords);
    setVerification(v);

    setTimeout(() => {
      if (v.passed) {
        submitEvidence(v, driverTrack, passengerTrack, undefined);
        setPhase("confirmed");
      } else {
        setPhase("backup"); // coincidencia baja -> foto obligatoria
      }
    }, 900);
  };

  const submitEvidence = (
    v: GpsVerification,
    driverTrack: TrackPoint[],
    passengerTrack: TrackPoint[],
    photo: string | undefined
  ) => {
    const evidence: Evidence = {
      id: `ev_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      tripId: trip.id,
      driverId: trip.ownerId,
      status: "pending_admin_review",
      passengers,
      km: trip.km,
      createdAt: new Date().toISOString(),
      startedAt: trip.pickupTimestamp,
      endedAt: new Date().toISOString(),
      driverTrack,
      passengerTrack,
      verification: v,
      photo,
      driverPoints: points,
    };
    dispatch({ type: "ADD_EVIDENCE", evidence });
  };

  const onBackupPhoto = (dataUrl: string) => {
    if (!verification) return;
    const otherOrigin = other?.coords ?? myOrigin;
    const sim = simulateTracks(myOrigin, otherOrigin, campus.coords, { together: simTogether });
    const driverIsMe = trip.ownerId === meId;
    const myTrack = tracker.track.length ? tracker.track : sim.driver;
    const driverTrack = driverIsMe ? myTrack : sim.passenger;
    const passengerTrack = driverIsMe ? sim.passenger : myTrack;
    submitEvidence(verification, driverTrack, passengerTrack, dataUrl);
    setPhase("confirmed");
  };

  return (
    <div className="scroll-area h-full p-4">
      <PageHeader icon={<Satellite size={18} />} title={t("gpsVerification")} onBack={() => nav("/home")} />

      {/* resumen del viaje */}
      <div className="mt-4 card p-4 text-sm text-slate-600">
        <div className="flex items-center gap-2 font-bold text-slate-800">
          <MapPin size={15} className="text-tec" /> {trip.originLabel} → {trip.destLabel}
        </div>
        <div className="mt-1 flex flex-wrap gap-3 text-xs text-slate-500">
          <span>{trip.km} km</span>
          <span>{passengers} {t("passengers")}</span>
          <span className="font-bold text-emerald-600">+{points} pts</span>
          {other && <span>· {t("whoRides")} {other.name}</span>}
        </div>
      </div>

      {/* ----- IDLE: deslizar para iniciar ----- */}
      {phase === "idle" && (
        <div className="mt-4 space-y-4">
          <div className="rounded-xl bg-blue-50 px-3 py-2.5 text-xs text-blue-800 ring-1 ring-blue-100">
            {t("locationPermission")}
          </div>

          {/* toggle de simulación (solo prototipo) */}
          <div className="card p-3">
            <div className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-400">
              Demo
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setSimTogether(true)}
                className={`flex-1 rounded-lg px-2 py-2 text-xs font-bold ring-1 ${
                  simTogether ? "bg-emerald-600 text-white ring-emerald-600" : "bg-white text-slate-600 ring-slate-200"
                }`}
              >
                {t("simTogether")}
              </button>
              <button
                onClick={() => setSimTogether(false)}
                className={`flex-1 rounded-lg px-2 py-2 text-xs font-bold ring-1 ${
                  !simTogether ? "bg-amber-500 text-white ring-amber-500" : "bg-white text-slate-600 ring-slate-200"
                }`}
              >
                {t("simApart")}
              </button>
            </div>
          </div>

          <SwipeAction label={t("swipeStart")} color="tec" onConfirm={startTrip} />
        </div>
      )}

      {/* ----- RUNNING: tracking + deslizar para terminar ----- */}
      {phase === "running" && (
        <div className="mt-4 space-y-4">
          <div className="card p-5 text-center">
            <div className="mx-auto mb-2 grid h-14 w-14 animate-pulse place-items-center rounded-full bg-emerald-100 text-emerald-600">
              <Satellite size={26} />
            </div>
            <h2 className="text-base font-bold text-slate-800">{t("tripInProgress")}</h2>
            <p className="mt-1 text-xs font-semibold text-emerald-600">
              {tracker.simulated ? t("trackingSim") : t("trackingLive")}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              {tracker.track.length} {t("pointsCaptured")}
            </p>
          </div>
          <SwipeAction label={t("swipeEnd")} color="green" onConfirm={endTrip} />
        </div>
      )}

      {/* ----- VERIFYING ----- */}
      {phase === "verifying" && (
        <div className="mt-6 card p-6 text-center">
          <div className="mx-auto mb-3 grid h-14 w-14 animate-spin place-items-center rounded-full border-4 border-tec/20 border-t-tec" />
          <p className="font-semibold text-slate-700">{t("verifying")}</p>
        </div>
      )}

      {/* ----- BACKUP (coincidencia baja -> foto obligatoria) ----- */}
      {phase === "backup" && verification && (
        <div className="mt-4 space-y-4">
          <VerifBadge v={verification} t={t} />
          <div className="card p-5">
            <h2 className="mb-3 flex items-center gap-2 text-base font-bold text-slate-800">
              <Camera size={18} className="text-amber-600" /> {t("backupPhoto")}
            </h2>
            <CameraCapture onCapture={onBackupPhoto} />
          </div>
        </div>
      )}

      {/* ----- CONFIRMED ----- */}
      {phase === "confirmed" && verification && (
        <div className="mt-4 space-y-4">
          <VerifBadge v={verification} t={t} />
          <div className="card p-6 text-center">
            <div className="mx-auto mb-3 grid h-16 w-16 place-items-center rounded-full bg-emerald-100 text-emerald-600">
              <CheckCircle2 size={34} />
            </div>
            <h2 className="text-lg font-extrabold text-slate-800">{t("step3confirm")}</h2>
            <p className="mt-1 text-sm text-slate-500">{t("evidenceSent")}</p>
            <div className="mt-4 flex items-center justify-center gap-2 rounded-xl bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-700 ring-1 ring-amber-200">
              <Hourglass size={14} /> pending_admin_review
            </div>
            <div className="mt-4 flex gap-2">
              <button className="btn-ghost flex-1" onClick={() => nav("/ley-de-vaso")}>{t("lawOfGlass")}</button>
              <button className="btn-primary flex-1" onClick={() => nav("/admin")}>{t("admin")}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function VerifBadge({ v, t }: { v: GpsVerification; t: ReturnType<typeof useApp>["t"] }) {
  const ok = v.passed;
  return (
    <div className={`card flex items-center gap-3 p-4 ${ok ? "ring-emerald-200" : "ring-amber-200"}`}>
      <div className={`grid h-10 w-10 place-items-center rounded-xl ${ok ? "bg-emerald-100 text-emerald-600" : "bg-amber-100 text-amber-600"}`}>
        {ok ? <ShieldCheck size={20} /> : <AlertTriangle size={20} />}
      </div>
      <div className="flex-1">
        <div className={`text-sm font-bold ${ok ? "text-emerald-700" : "text-amber-700"}`}>
          {ok ? t("verifPassed") : t("verifLow")}
        </div>
        <div className="text-xs text-slate-500">
          {t("togetherPct")}: {v.togetherPct.toFixed(0)}% · {v.samples} muestras · {v.avgDistanceM.toFixed(0)} m prom.
        </div>
      </div>
    </div>
  );
}
