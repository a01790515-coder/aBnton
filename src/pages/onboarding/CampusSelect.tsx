import { useNavigate } from "react-router-dom";
import { Car, MapPin, ChevronRight } from "lucide-react";
import { useApp } from "../../store/AppStore";
import { CAMPUSES } from "../../lib/campus";
import type { CampusId } from "../../lib/types";

export default function CampusSelect() {
  const { dispatch, t, mode } = useApp();
  const nav = useNavigate();

  const pick = (campusId: CampusId) => {
    dispatch({ type: "SET_CAMPUS", campus: campusId });
    // En Supabase ya estás autenticado al llegar aquí -> vas directo a registro.
    // En mock, el siguiente paso es el login simulado.
    if (mode === "supabase") nav("/onboarding/register");
    else nav("/onboarding/auth");
  };

  return (
    <div className="mx-auto flex h-full max-w-md flex-col bg-gradient-to-b from-tec to-tec-dark text-white">
      <div className="flex flex-col items-center px-6 pt-14 pb-8 text-center">
        <div className="grid h-16 w-16 place-items-center rounded-2xl bg-white/15">
          <Car size={32} />
        </div>
        <h1 className="mt-4 text-3xl font-extrabold">{t("appName")}</h1>
        <p className="mt-1 text-sm text-white/70">{t("tagline")}</p>
      </div>

      <div className="scroll-area flex-1 rounded-t-3xl bg-slate-50 p-5 text-slate-800">
        <h2 className="mb-4 text-lg font-bold">{t("selectCampus")}</h2>
        <div className="space-y-2.5">
          {CAMPUSES.map((c) => (
            <button
              key={c.id}
              onClick={() => pick(c.id)}
              className="card flex w-full items-center gap-3 p-4 text-left transition hover:ring-tec/40"
            >
              <div className="grid h-10 w-10 place-items-center rounded-xl bg-tec/10 text-tec">
                <MapPin size={20} />
              </div>
              <div className="flex-1">
                <div className="font-bold">{c.name}</div>
                <div className="text-xs text-slate-500">{c.city}</div>
              </div>
              <ChevronRight size={18} className="text-slate-300" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
