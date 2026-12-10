import { useNavigate } from "react-router-dom";
import { GlassWater, Scale, Grid3x3, AlertTriangle, ArrowRight } from "lucide-react";
import { useApp } from "../store/AppStore";
import { PageHeader } from "./Agenda";
import { BONUS_MATRIX, computeVaso, unlockBlock } from "../lib/vaso";
import type { GoalHours } from "../lib/types";

export default function LeyDeVaso() {
  const { self, creditsOf, t } = useApp();
  const nav = useNavigate();
  const goal = (self?.goal ?? 60) as GoalHours;
  const vaso = computeVaso(creditsOf(self?.id ?? "self"), goal);
  const block = unlockBlock(goal);

  return (
    <div className="scroll-area h-full p-4">
      <PageHeader icon={<GlassWater size={18} />} title={t("lawOfGlass")} onBack={() => nav("/home")} />

      <div className="mt-4 space-y-4">
        {/* 50/50 rule */}
        <section className="card p-4">
          <h2 className="flex items-center gap-2 text-sm font-bold text-slate-800">
            <Scale size={16} className="text-tec" /> {t("rule5050")}
          </h2>
          <p className="mt-1 text-sm text-slate-600">{t("rule5050desc")}</p>
          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            {([60, 120, 180] as GoalHours[]).map((g) => (
              <div key={g} className={`rounded-xl p-2 ring-1 ${g === goal ? "bg-tec/10 ring-tec" : "bg-slate-50 ring-slate-200"}`}>
                <div className="text-lg font-extrabold text-tec">{g}h</div>
                <div className="text-[11px] text-slate-500">{g / 2}h / {g / 2}h</div>
                <div className="text-[10px] text-slate-400">bloque {g / 4}/{g / 4}</div>
              </div>
            ))}
          </div>
          <div className="mt-2 text-[11px] text-slate-400">
            {t("passenger")}: {vaso.passengerCredited.toFixed(0)}h · {t("driver")}: {vaso.driverCredited.toFixed(0)}h ·
            {" "}bloque mínimo {block}/{block} {vaso.unlocked ? "✓" : "✗"}
          </div>
        </section>

        {/* bonus matrix */}
        <section className="card p-4">
          <h2 className="flex items-center gap-2 text-sm font-bold text-slate-800">
            <Grid3x3 size={16} className="text-tec" /> {t("bonusMatrix")}
          </h2>
          <div className="mt-3 overflow-hidden rounded-xl ring-1 ring-slate-200">
            <table className="w-full text-center text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500">
                <tr>
                  <th className="py-2 font-semibold">Meta</th>
                  <th className="py-2 font-semibold">1 pax</th>
                  <th className="py-2 font-semibold">2 pax</th>
                  <th className="py-2 font-semibold">3 pax</th>
                  <th className="py-2 font-semibold">4 pax</th>
                </tr>
              </thead>
              <tbody>
                {([60, 120, 180] as GoalHours[]).map((g) => (
                  <tr key={g} className={`border-t border-slate-100 ${g === goal ? "bg-tec/5 font-bold" : ""}`}>
                    <td className="py-2 font-bold text-tec">{g}h</td>
                    {BONUS_MATRIX[g].map((v, i) => (
                      <td key={i} className="py-2 text-slate-700">{v}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-[11px] text-slate-400">
            Puntos de conductor por viaje según pasajeros simultáneos (1–4).
          </p>
        </section>

        {/* pending balance */}
        {vaso.pendingBalance > 0 && (
          <section className="card border-l-4 border-amber-400 p-4">
            <h2 className="flex items-center gap-2 text-sm font-bold text-amber-700">
              <AlertTriangle size={16} /> {t("pendingBalance")}: {vaso.pendingBalance.toFixed(1)}h
            </h2>
            <p className="mt-1 text-sm text-slate-600">{t("pendingBalanceDesc")}</p>
          </section>
        )}

        <button className="btn-primary w-full" onClick={() => nav("/impacto")}>
          {t("impact")} <ArrowRight size={16} />
        </button>
      </div>
    </div>
  );
}
