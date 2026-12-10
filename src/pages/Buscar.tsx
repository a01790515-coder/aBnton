import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, MessageCircle, Navigation, History, Star, Lock } from "lucide-react";
import { useApp } from "../store/AppStore";
import { PageHeader } from "./Agenda";
import { Avatar } from "../components/Avatar";
import { getCampus } from "../lib/campus";
import { genderCompatible } from "../lib/genderMatch";
import { recommendPartners, type Recommendation } from "../lib/recommend";
import { useRidePartners } from "../lib/useRidePartners";
import { toggleFavorite, getLocalFavorites } from "../lib/favorites";

export default function Buscar() {
  const { self, state, t } = useApp();
  const nav = useNavigate();
  const [q, setQ] = useState("");

  const campus = getCampus(state.session.campus!);
  const meId = self?.id ?? "self";
  const history = useRidePartners(self?.id);

  // favoritos: en Supabase vienen de la preferencia del historial; en mock, de localStorage.
  const [favs, setFavs] = useState<Set<string>>(() => getLocalFavorites());
  const isFav = (id: string) => favs.has(id) || (history.get(id)?.preference ?? 0) > 0;

  const onToggleFav = async (partnerId: string) => {
    const makeFav = !isFav(partnerId);
    setFavs((prev) => {
      const n = new Set(prev);
      if (makeFav) n.add(partnerId); else n.delete(partnerId);
      return n;
    });
    try {
      await toggleFavorite(meId, partnerId, makeFav);
    } catch (e) {
      console.error(e);
    }
  };

  const myOrigin = self?.coords ?? campus.coords;
  const myDest = campus.coords;

  // candidatos: otros usuarios compatibles por género
  const candidates = useMemo(
    () =>
      state.db.users.filter(
        (u) => u.id !== meId && (self ? genderCompatible(self, u) : true)
      ),
    [state.db.users, meId, self]
  );

  // el algoritmo: historial + proximidad + desvío (solo desbloqueados)
  const recs = useMemo(
    () => recommendPartners(candidates, myOrigin, myDest, history),
    [candidates, myOrigin, myDest, history]
  );

  // buscador: filtra por nombre SOLO dentro de los recomendados (en rango)
  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return recs;
    return recs.filter((r) => r.user.name.toLowerCase().includes(term));
  }, [recs, q]);

  const reasonLabel = (r: Recommendation["reason"]) =>
    r === "historial" ? t("reasonHistorial")
    : r === "cercanía" ? t("reasonCercania")
    : r === "ruta" ? t("reasonRuta")
    : t("reasonMixto");

  const withHistory = recs.filter((r) => r.rides > 0);

  return (
    <div className="scroll-area h-full p-4">
      <PageHeader icon={<Search size={18} />} title={t("search")} onBack={() => nav("/home")} />

      {/* buscador */}
      <div className="relative mt-4">
        <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          className="input pl-9"
          placeholder={t("searchPlaceholder")}
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>
      <p className="mt-2 flex items-center gap-1.5 rounded-lg bg-slate-50 px-3 py-2 text-[11px] text-slate-500">
        <Lock size={12} /> {t("searchOnlyNearby")}
      </p>

      {/* con quién me he subido */}
      {withHistory.length > 0 && !q && (
        <section className="mt-5">
          <h2 className="mb-2 flex items-center gap-1.5 text-sm font-bold text-slate-700">
            <History size={15} className="text-tec" /> {t("myPartners")}
          </h2>
          <div className="flex gap-3 overflow-x-auto pb-2">
            {withHistory.map((r) => (
              <button
                key={r.user.id}
                onClick={() => nav(`/chat/${r.user.id}`)}
                className="flex w-20 shrink-0 flex-col items-center gap-1"
              >
                <Avatar name={r.user.name} hue={r.user.avatarHue} size={52} />
                <span className="truncate text-[11px] font-semibold text-slate-700">{r.user.name.split(" ")[0]}</span>
                <span className="text-[10px] text-slate-400">{r.rides} {t("ridesCount")}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* recomendados (ordenados por el algoritmo) */}
      <section className="mt-5">
        <h2 className="mb-2 text-sm font-bold text-slate-700">{t("recommended")}</h2>
        <div className="space-y-2.5">
          {filtered.length === 0 && (
            <div className="rounded-2xl bg-slate-100 p-6 text-center text-sm font-semibold text-slate-400">
              {t("noResults")}
            </div>
          )}
          {filtered.map((r) => (
            <div key={r.user.id} className="card flex items-center gap-3 p-3">
              <Avatar name={r.user.name} hue={r.user.avatarHue} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 font-bold text-slate-800">
                  {r.user.name}
                  {r.rides > 0 && <span className="text-[10px] font-semibold text-slate-400">· {r.rides} {t("ridesCount")}</span>}
                </div>
                <div className="text-[11px] text-slate-500">{reasonLabel(r.reason)}</div>
                <div className="flex gap-3 text-[11px] text-slate-400">
                  <span className="flex items-center gap-0.5"><Navigation size={11} /> {r.distanceM} m</span>
                  <span>{t("detour")}: {r.detourMin} min</span>
                </div>
              </div>
              <div className="flex flex-col items-end gap-1.5">
                <div className="flex items-center gap-1.5">
                  <button
                    title={isFav(r.user.id) ? t("removeFavorite") : t("addFavorite")}
                    onClick={() => onToggleFav(r.user.id)}
                    className="grid h-8 w-8 place-items-center rounded-full bg-slate-100 hover:bg-amber-50"
                  >
                    <Star
                      size={16}
                      className={isFav(r.user.id) ? "fill-amber-400 text-amber-400" : "text-slate-400"}
                    />
                  </button>
                  <span className="rounded-full bg-tec/10 px-2 py-0.5 text-[11px] font-extrabold text-tec">
                    {r.score}% {t("match")}
                  </span>
                </div>
                <button className="btn-primary w-full px-3 py-1.5" onClick={() => nav(`/chat/${r.user.id}`)}>
                  <MessageCircle size={15} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
