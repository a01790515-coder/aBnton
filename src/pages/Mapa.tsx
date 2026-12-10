import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Clock, Lock, Unlock, MessageCircle, Navigation, Users } from "lucide-react";
import { useApp } from "../store/AppStore";
import { useHourBar } from "./Home";
import { LeafletMap, type MapPin } from "../components/LeafletMap";
import { Avatar } from "../components/Avatar";
import { getCampus } from "../lib/campus";
import { evaluateProximity } from "../lib/geo";
import { computeVaso } from "../lib/vaso";
import { genderCompatible } from "../lib/genderMatch";

export default function Mapa() {
  const { self, state, creditsOf, t } = useApp();
  const nav = useNavigate();
  const [hour] = useHourBar();
  const campus = getCampus(state.session.campus!);

  // Excluye al propio usuario y aplica la preferencia de "solo mi mismo género".
  const others = state.db.users.filter(
    (u) => u.id !== self?.id && (self ? genderCompatible(self, u) : true)
  );
  const genderFilterOn = Boolean(self?.sameGenderOnly);

  // The self user's reference route: home -> campus.
  const myOrigin = self?.coords ?? campus.coords;
  const myDest = campus.coords;

  // Evaluate proximity for each other user. Filter by hour-bar: show users
  // whose relevant trips are within +/- 2h of the selected hour (or no trip).
  const evaluated = useMemo(() => {
    return others.map((u) => {
      const prox = evaluateProximity(myOrigin, myDest, u.coords);
      const trip = state.db.trips.find(
        (tr) => tr.ownerId === u.id && (tr.status === "scheduled" || tr.status === "active")
      );
      const tripHour = trip ? Number(trip.time.split(":")[0]) : hour;
      const inWindow = Math.abs(tripHour - hour) <= 2;
      return { user: u, prox, inWindow, tripHour };
    });
  }, [others, myOrigin, myDest, state.db.trips, hour]);

  const visible = evaluated.filter((e) => e.inWindow);

  const pins: MapPin[] = visible.map((e) => ({
    id: e.user.id,
    coords: e.user.coords,
    label: e.user.name,
    hue: e.user.avatarHue,
    unlocked: e.prox.unlocked,
    onClick: e.prox.unlocked ? () => nav(`/chat/${e.user.id}`) : undefined,
  }));

  return (
    <div className="flex h-full flex-col">
      {/* hour bar readout */}
      <div className="flex items-center justify-between bg-white px-4 py-2.5 shadow-sm">
        <div className="flex items-center gap-1.5 text-sm font-bold text-slate-700">
          <Clock size={15} className="text-tec" /> {t("barraHoras")}
        </div>
        <div className="flex items-center gap-2">
          {genderFilterOn && (
            <span className="flex items-center gap-1 rounded-full bg-fuchsia-100 px-2 py-0.5 text-[10px] font-bold text-fuchsia-700">
              <Users size={11} /> {t("genderFilterActive")}
            </span>
          )}
          <span className="rounded-full bg-tec/10 px-2.5 py-0.5 text-sm font-extrabold text-tec">
            {String(hour).padStart(2, "0")}:00
          </span>
        </div>
      </div>

      {/* map */}
      <div className="relative h-56 shrink-0">
        <LeafletMap center={campus.coords} campus={campus.coords} radiusCenter={myOrigin} pins={pins} />
      </div>

      {/* nearby list */}
      <div className="scroll-area flex-1 space-y-2.5 bg-slate-50 p-4">
        <div className="text-xs font-bold uppercase tracking-wide text-slate-400">
          {visible.length} {t("nearby")}
        </div>
        {visible.map(({ user, prox }) => {
          const credits = creditsOf(user.id);
          const vaso = computeVaso(credits, user.goal);
          return (
            <div key={user.id} className={`card flex items-center gap-3 p-3 ${prox.unlocked ? "" : "opacity-70"}`}>
              <Avatar name={user.name} hue={user.avatarHue} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 font-bold text-slate-800">
                  {user.name}
                  {prox.unlocked ? (
                    <Unlock size={13} className="text-emerald-600" />
                  ) : (
                    <Lock size={13} className="text-slate-400" />
                  )}
                </div>
                <div className="flex gap-3 text-[11px] text-slate-500">
                  <span className="flex items-center gap-0.5">
                    <Navigation size={11} /> {t("distance")}: {Math.round(prox.distanceM)} m
                  </span>
                  <span>{t("detour")}: {prox.detourMin.toFixed(1)} min</span>
                </div>
                <div className="text-[11px] text-slate-400">
                  {t("vasoLevel")}: {vaso.totalCredited.toFixed(0)}/{vaso.goal}h
                </div>
              </div>
              {prox.unlocked ? (
                <button className="btn-primary px-3 py-2" onClick={() => nav(`/chat/${user.id}`)}>
                  <MessageCircle size={15} />
                </button>
              ) : (
                <div className="flex flex-col items-end">
                  <Lock size={18} className="text-slate-300" />
                  <span className="text-[9px] font-semibold text-slate-400">{t("locked")}</span>
                </div>
              )}
            </div>
          );
        })}
        {visible.some((e) => !e.prox.unlocked) && (
          <div className="rounded-xl bg-amber-50 px-3 py-2 text-[11px] font-semibold text-amber-700 ring-1 ring-amber-200">
            {t("lockedByProximity")}
          </div>
        )}
      </div>
    </div>
  );
}
