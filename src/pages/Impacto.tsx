import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Leaf, TreePine, Car } from "lucide-react";
import { useApp } from "../store/AppStore";
import { PageHeader } from "./Agenda";
import { VasoGraph } from "../components/VasoGraph";
import { computeVaso } from "../lib/vaso";
import type { GoalHours } from "../lib/types";

export default function Impacto() {
  const { self, creditsOf, t } = useApp();
  const nav = useNavigate();
  const credits = creditsOf(self?.id ?? "self");
  const goal = (self?.goal ?? 60) as GoalHours;
  const vaso = useMemo(() => computeVaso(credits, goal), [credits, goal]);

  // Rough equivalences for storytelling.
  const trees = (credits.co2Saved / 21).toFixed(2); // ~21 kg CO2 / tree / year
  const kmEq = (credits.co2Saved / 0.21).toFixed(0); // km of shared travel

  return (
    <div className="scroll-area h-full p-4">
      <PageHeader icon={<Leaf size={18} />} title={t("impact")} onBack={() => nav("/ley-de-vaso")} />

      <div className="mt-4 card p-4">
        <h2 className="mb-2 text-center text-sm font-bold text-slate-800">{t("theGlass")}</h2>
        <VasoGraph
          vaso={vaso}
          co2={credits.co2Saved}
          labels={{ passenger: t("passenger"), driver: t("driver"), co2: t("co2Saved") }}
        />
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <Stat icon={<TreePine size={18} />} color="text-emerald-600" value={`${trees}`} label="árboles/año eq." />
        <Stat icon={<Car size={18} />} color="text-sky-600" value={`${kmEq}`} label="km compartidos" />
      </div>

      <div className="mt-4 rounded-2xl bg-emerald-50 p-4 ring-1 ring-emerald-200">
        <div className="flex items-center gap-2 text-sm font-bold text-emerald-800">
          <Leaf size={16} /> {t("co2Saved")}
        </div>
        <p className="mt-1 text-sm text-emerald-700">
          Fórmula: km × pasajeros × 0.21 kg CO₂ (sólo viajes validados por el admin).
        </p>
      </div>
    </div>
  );
}

function Stat({ icon, color, value, label }: { icon: React.ReactNode; color: string; value: string; label: string }) {
  return (
    <div className="card p-4 text-center">
      <div className={`mx-auto mb-1 grid h-10 w-10 place-items-center rounded-xl bg-slate-50 ${color}`}>{icon}</div>
      <div className="text-xl font-extrabold text-slate-800">{value}</div>
      <div className="text-[11px] text-slate-500">{label}</div>
    </div>
  );
}
