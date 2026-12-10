import { useState } from "react";
import { X, MapPin, Flag, Calendar, Clock, Users } from "lucide-react";
import { useApp } from "../store/AppStore";
import { getCampus } from "../lib/campus";
import { offsetMeters, distanceKm } from "../lib/geo";
import type { Trip } from "../lib/types";

export function PublishModal({ onClose }: { onClose: () => void }) {
  const { self, state, dispatch, t } = useApp();
  const role = state.session.role;
  const kind = role === "driver" ? "offer" : "request";
  const campus = getCampus(state.session.campus!);

  const [originLabel, setOriginLabel] = useState("Mi ubicación");
  const [destLabel, setDestLabel] = useState(campus.name);
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [time, setTime] = useState("07:30");
  const [seats, setSeats] = useState(role === "driver" ? 4 : 1);

  const submit = () => {
    if (!self) return;
    const origin = self.coords;
    const dest = campus.coords;
    const trip: Trip = {
      id: `trip_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      kind,
      ownerId: self.id,
      origin,
      originLabel,
      dest,
      destLabel,
      date,
      time,
      seats: Math.max(1, Math.min(4, seats)),
      km: Math.max(1, Math.round(distanceKm(origin, dest) * 10) / 10),
      status: "scheduled",
      passengerIds: [],
      campus: campus.id,
    };
    dispatch({ type: "PUBLISH_TRIP", trip });
    onClose();
  };

  void offsetMeters; // reserved for custom-point selection

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40" onClick={onClose}>
      <div
        className="w-full max-w-md rounded-t-3xl bg-white p-5 pb-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-slate-800">
            {role === "driver" ? t("publishTrip") : t("publishRequest")}
          </h2>
          <button onClick={onClose} className="grid h-8 w-8 place-items-center rounded-full bg-slate-100 text-slate-500">
            <X size={18} />
          </button>
        </div>

        <div className="space-y-3">
          <div>
            <label className="label flex items-center gap-1"><MapPin size={13} />{t("origin")}</label>
            <input className="input" value={originLabel} onChange={(e) => setOriginLabel(e.target.value)} />
          </div>
          <div>
            <label className="label flex items-center gap-1"><Flag size={13} />{t("dest")}</label>
            <input className="input" value={destLabel} onChange={(e) => setDestLabel(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label flex items-center gap-1"><Calendar size={13} />{t("date")}</label>
              <input type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
            <div>
              <label className="label flex items-center gap-1"><Clock size={13} />{t("time")}</label>
              <input type="time" className="input" value={time} onChange={(e) => setTime(e.target.value)} />
            </div>
          </div>
          <div>
            <label className="label flex items-center gap-1">
              <Users size={13} />{t("seats")} ({t("maxSeats")})
            </label>
            <div className="flex gap-2">
              {[1, 2, 3, 4].map((n) => (
                <button
                  key={n}
                  onClick={() => setSeats(n)}
                  className={`flex-1 rounded-xl py-2.5 font-bold ring-1 transition ${
                    seats === n ? "bg-tec text-white ring-tec" : "bg-white text-slate-600 ring-slate-200"
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>

          <button className="btn-primary mt-2 w-full" onClick={submit}>
            {role === "driver" ? t("publishTrip") : t("publishRequest")}
          </button>
        </div>
      </div>
    </div>
  );
}
