import { useNavigate } from "react-router-dom";
import { Calendar, Users, Clock, MapPin, Flag, Car, User, CheckCircle2, XCircle } from "lucide-react";
import { useApp } from "../store/AppStore";
import { genderCompatible } from "../lib/genderMatch";
import type { Trip } from "../lib/types";

export default function Agenda() {
  const { self, state, dispatch, t } = useApp();
  const nav = useNavigate();
  const meId = self?.id ?? "self";

  const usersById = new Map(state.db.users.map((u) => [u.id, u]));

  const trips = state.db.trips
    .filter((tr) => tr.status === "scheduled" || tr.status === "active")
    .filter((tr) => tr.ownerId === meId || tr.passengerIds.includes(meId) || tr.status === "scheduled")
    // respeta la preferencia de "solo mi mismo género" (salvo mis propios viajes)
    .filter((tr) => {
      if (tr.ownerId === meId || !self) return true;
      const owner = usersById.get(tr.ownerId);
      return owner ? genderCompatible(self, owner) : true;
    })
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));

  return (
    <div className="p-4">
      <PageHeader icon={<Calendar size={18} />} title={t("futureTrips")} onBack={() => nav("/home")} />

      <div className="mt-4 space-y-3">
        {trips.length === 0 && <Empty text={t("noActiveTrip")} />}
        {trips.map((tr) => (
          <TripCard key={tr.id} trip={tr} dispatch={dispatch} t={t} meId={meId} />
        ))}
      </div>
    </div>
  );
}

function TripCard({ trip, dispatch, t, meId }: { trip: Trip; dispatch: ReturnType<typeof useApp>["dispatch"]; t: ReturnType<typeof useApp>["t"]; meId: string }) {
  const isOwner = trip.ownerId === meId;
  const joined = trip.passengerIds.includes(meId);
  const full = trip.passengerIds.length >= 4;
  const cancelled = trip.status === "cancelled";

  return (
    <div className="card p-4">
      <div className="flex items-center justify-between">
        <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
          trip.kind === "offer" ? "bg-emerald-100 text-emerald-700" : "bg-sky-100 text-sky-700"
        }`}>
          {trip.kind === "offer" ? <Car size={12} /> : <User size={12} />}
          {trip.kind === "offer" ? t("driver") : t("passenger")}
        </span>
        {trip.status === "active" && (
          <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-700">
            {t("activeTrip")}
          </span>
        )}
      </div>

      <div className="mt-2 flex items-center gap-2 text-sm font-bold text-slate-800">
        <MapPin size={15} className="text-tec" />
        {trip.originLabel} <span className="text-slate-300">→</span> {trip.destLabel}
      </div>

      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
        <span className="flex items-center gap-1"><Calendar size={13} /> {trip.date}</span>
        <span className="flex items-center gap-1"><Clock size={13} /> {trip.time}</span>
        <span className="flex items-center gap-1"><Flag size={13} /> {trip.km} km</span>
        <span className="flex items-center gap-1">
          <Users size={13} /> {trip.passengerIds.length}/{Math.min(4, trip.seats)} ({t("maxSeats")})
        </span>
      </div>

      <div className="mt-3 flex gap-2">
        {isOwner ? (
          <>
            {trip.status === "scheduled" && !cancelled && (
              <button className="btn-primary flex-1" onClick={() => dispatch({ type: "CONFIRM_TRIP", tripId: trip.id })}>
                <CheckCircle2 size={15} /> {t("confirm")}
              </button>
            )}
            {!cancelled && (
              <button className="btn-danger flex-1" onClick={() => dispatch({ type: "CANCEL_TRIP", tripId: trip.id })}>
                <XCircle size={15} /> {t("cancel")}
              </button>
            )}
          </>
        ) : joined ? (
          <button className="btn-danger flex-1" onClick={() => dispatch({ type: "CANCEL_BOOKING", tripId: trip.id })}>
            <XCircle size={15} /> {t("cancel")}
          </button>
        ) : (
          <button
            className="btn-primary flex-1"
            disabled={full}
            onClick={() => dispatch({ type: "BOOK", tripId: trip.id })}
          >
            <CheckCircle2 size={15} /> {full ? t("full") : t("confirm")}
          </button>
        )}
      </div>
    </div>
  );
}

export function PageHeader({ icon, title, onBack }: { icon: React.ReactNode; title: string; onBack: () => void }) {
  return (
    <div className="flex items-center gap-3">
      <button onClick={onBack} className="grid h-9 w-9 place-items-center rounded-xl bg-white text-tec shadow-sm ring-1 ring-slate-100">
        ‹
      </button>
      <h1 className="flex items-center gap-2 text-lg font-extrabold text-slate-800">
        <span className="text-tec">{icon}</span>{title}
      </h1>
    </div>
  );
}

export function Empty({ text }: { text: string }) {
  return <div className="rounded-2xl bg-slate-100 p-6 text-center text-sm font-semibold text-slate-400">{text}</div>;
}
