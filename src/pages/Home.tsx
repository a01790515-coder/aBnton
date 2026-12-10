import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Plus, Calendar, Map, GlassWater, Settings, Flag, Clock, Navigation, Leaf, Car, User,
} from "lucide-react";
import { useApp } from "../store/AppStore";
import { PublishModal } from "../components/PublishModal";
import { computeVaso } from "../lib/vaso";
import { getCampus } from "../lib/campus";

/** Shared hour-bar context persisted in sessionStorage so Mapa reads the same value. */
export function useHourBar(): [number, (h: number) => void] {
  const [hour, setHourState] = useState<number>(() => {
    const raw = sessionStorage.getItem("aventon.hourbar");
    return raw ? Number(raw) : 7;
  });
  const setHour = (h: number) => {
    sessionStorage.setItem("aventon.hourbar", String(h));
    setHourState(h);
  };
  return [hour, setHour];
}

export default function Home() {
  const { self, state, creditsOf, t } = useApp();
  const nav = useNavigate();
  const [showPublish, setShowPublish] = useState(false);
  const [hour, setHour] = useHourBar();

  const role = state.session.role;
  const campus = getCampus(state.session.campus!);
  const meId = self?.id ?? "self";
  const credits = creditsOf(meId);
  const vaso = useMemo(() => computeVaso(credits, self?.goal ?? 60), [credits, self?.goal]);

  const activeTrip = state.db.trips.find(
    (tr) => tr.status === "active" && (tr.ownerId === meId || tr.passengerIds.includes(meId))
  );

  const branches = [
    { path: "/agenda", icon: Calendar, label: t("agenda"), color: "bg-indigo-500" },
    { path: "/mapa", icon: Map, label: t("mapProximity"), color: "bg-sky-500" },
    { path: "/ley-de-vaso", icon: GlassWater, label: t("lawOfGlass"), color: "bg-blue-600" },
    { path: "/config", icon: Settings, label: t("settings"), color: "bg-slate-600" },
    { path: "/meta", icon: Flag, label: t("goal_meta"), color: "bg-emerald-600" },
  ];

  return (
    <div className="space-y-4 p-4">
      {/* role banner + publish */}
      <div className="card flex items-center justify-between gap-3 p-4">
        <div className="flex items-center gap-2">
          <div className={`grid h-10 w-10 place-items-center rounded-xl text-white ${role === "driver" ? "bg-emerald-600" : "bg-tec"}`}>
            {role === "driver" ? <Car size={20} /> : <User size={20} />}
          </div>
          <div>
            <div className="text-xs text-slate-500">{campus.name}</div>
            <div className="font-bold text-slate-800">
              {role === "driver" ? t("driver") : t("passenger")}
            </div>
          </div>
        </div>
        <button className="btn-primary" onClick={() => setShowPublish(true)}>
          <Plus size={16} /> {t("publish")}
        </button>
      </div>

      {/* active trip -> Meta */}
      {activeTrip ? (
        <button
          onClick={() => nav("/meta")}
          className="flex w-full items-center gap-3 rounded-2xl bg-emerald-600 p-4 text-left text-white shadow-sm"
        >
          <Flag size={22} />
          <div className="flex-1">
            <div className="text-xs text-white/80">{t("activeTrip")}</div>
            <div className="font-bold">{activeTrip.originLabel} → {activeTrip.destLabel}</div>
          </div>
          <Navigation size={18} />
        </button>
      ) : (
        <div className="rounded-2xl bg-slate-100 p-3 text-center text-xs font-semibold text-slate-400">
          {t("noActiveTrip")}
        </div>
      )}

      {/* Barra de Horas */}
      <div className="card p-4">
        <div className="mb-2 flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-sm font-bold text-slate-800">
            <Clock size={16} className="text-tec" /> {t("barraHoras")}
          </div>
          <span className="rounded-full bg-tec/10 px-2.5 py-0.5 text-sm font-extrabold text-tec">
            {String(hour).padStart(2, "0")}:00
          </span>
        </div>
        <input
          type="range" min={5} max={22} value={hour}
          onChange={(e) => setHour(Number(e.target.value))}
          className="w-full accent-tec"
        />
        <div className="mt-1 flex justify-between text-[10px] text-slate-400">
          <span>05:00</span><span>13:00</span><span>22:00</span>
        </div>
        <button className="btn-ghost mt-3 w-full" onClick={() => nav("/mapa")}>
          <Map size={15} /> {t("mapProximity")}
        </button>
      </div>

      {/* mini vaso + co2 */}
      <div className="grid grid-cols-2 gap-3">
        <button onClick={() => nav("/ley-de-vaso")} className="card p-4 text-left">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
            <GlassWater size={14} className="text-tec" /> {t("theGlass")}
          </div>
          <div className="mt-1 text-2xl font-extrabold text-tec">
            {vaso.totalCredited.toFixed(0)}<span className="text-sm text-slate-400">/{vaso.goal}h</span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
            <div className="h-full bg-tec" style={{ width: `${vaso.progressPct}%` }} />
          </div>
        </button>
        <button onClick={() => nav("/impacto")} className="card p-4 text-left">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
            <Leaf size={14} className="text-emerald-600" /> {t("co2Saved")}
          </div>
          <div className="mt-1 text-2xl font-extrabold text-emerald-600">
            {credits.co2Saved.toFixed(1)}<span className="text-sm text-slate-400"> kg</span>
          </div>
          <div className="mt-2 text-[11px] text-slate-400">CO₂</div>
        </button>
      </div>

      {/* branch grid */}
      <div className="grid grid-cols-3 gap-3">
        {branches.map((b) => {
          const Icon = b.icon;
          return (
            <button key={b.path} onClick={() => nav(b.path)} className="card flex flex-col items-center gap-2 p-3">
              <div className={`grid h-11 w-11 place-items-center rounded-xl text-white ${b.color}`}>
                <Icon size={20} />
              </div>
              <span className="text-center text-[11px] font-semibold leading-tight text-slate-600">{b.label}</span>
            </button>
          );
        })}
      </div>

      {showPublish && <PublishModal onClose={() => setShowPublish(false)} />}
    </div>
  );
}
