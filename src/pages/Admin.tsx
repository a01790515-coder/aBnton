import { useNavigate } from "react-router-dom";
import { Shield, UserCheck, Camera, Check, X, Leaf, Users } from "lucide-react";
import { useApp } from "../store/AppStore";
import { PageHeader, Empty } from "./Agenda";
import { Avatar } from "../components/Avatar";
import { co2ForTrip } from "../lib/vaso";

export default function Admin() {
  const { state, dispatch, t } = useApp();
  const nav = useNavigate();

  const pendingRegs = state.db.users.filter((u) => u.approval === "pending");
  const pendingEvidence = state.db.evidences.filter((e) => e.status === "pending_admin_review");

  return (
    <div className="scroll-area h-full p-4">
      <PageHeader icon={<Shield size={18} />} title={t("adminPanel")} onBack={() => nav("/home")} />

      {/* registrations */}
      <section className="mt-4">
        <h2 className="mb-2 flex items-center gap-2 text-sm font-bold text-slate-700">
          <UserCheck size={16} className="text-tec" /> {t("pendingRegs")} ({pendingRegs.length})
        </h2>
        <div className="space-y-2">
          {pendingRegs.length === 0 && <Empty text={t("nothingPending")} />}
          {pendingRegs.map((u) => (
            <div key={u.id} className="card flex items-center gap-3 p-3">
              <Avatar name={u.name} hue={u.avatarHue} />
              <div className="min-w-0 flex-1">
                <div className="font-bold text-slate-800">{u.name}</div>
                <div className="truncate text-xs text-slate-500">{u.email} · {u.schoolId}</div>
                <div className="truncate text-[11px] text-slate-400">{u.vehicle.make} {u.vehicle.model} · {u.vehicle.plates}</div>
              </div>
              <div className="flex flex-col gap-1.5">
                <button className="btn-primary px-2.5 py-1.5" onClick={() => dispatch({ type: "APPROVE_REG", userId: u.id })}>
                  <Check size={14} />
                </button>
                <button className="btn-danger px-2.5 py-1.5" onClick={() => dispatch({ type: "REJECT_REG", userId: u.id })}>
                  <X size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* evidence */}
      <section className="mt-6">
        <h2 className="mb-2 flex items-center gap-2 text-sm font-bold text-slate-700">
          <Camera size={16} className="text-tec" /> {t("pendingEvidence")} ({pendingEvidence.length})
        </h2>
        <div className="space-y-3">
          {pendingEvidence.length === 0 && <Empty text={t("nothingPending")} />}
          {pendingEvidence.map((ev) => {
            const driver = state.db.users.find((u) => u.id === ev.driverId);
            const co2 = co2ForTrip(ev.km, ev.passengers);
            const v = ev.verification;
            return (
              <div key={ev.id} className="card overflow-hidden">
                {/* foto de respaldo solo si existe (coincidencia GPS baja) */}
                {ev.photo && <img src={ev.photo} alt="evidence" className="h-40 w-full object-cover" />}
                <div className="p-3">
                  <div className="flex items-center justify-between">
                    <div className="font-bold text-slate-800">{driver?.name ?? "—"}</div>
                    <span className="text-[11px] text-slate-400">{new Date(ev.createdAt).toLocaleString()}</span>
                  </div>

                  {/* resultado de la verificación por GPS */}
                  {v && (
                    <div className={`mt-2 rounded-lg px-3 py-2 text-xs font-semibold ring-1 ${
                      v.passed
                        ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                        : "bg-amber-50 text-amber-700 ring-amber-200"
                    }`}>
                      {v.passed ? "✓ GPS: viajaron juntos" : "⚠ GPS baja — ver foto de respaldo"}
                      <span className="ml-1 font-normal text-slate-500">
                        · {v.togetherPct.toFixed(0)}% juntos · {v.avgDistanceM.toFixed(0)} m prom · {v.samples} muestras
                      </span>
                    </div>
                  )}

                  <div className="mt-2 flex flex-wrap gap-3 text-xs text-slate-500">
                    <span className="flex items-center gap-1"><Users size={12} /> {ev.passengers} {t("passengers")}</span>
                    <span>{ev.km} km</span>
                    <span className="font-bold text-emerald-600">+{ev.driverPoints} pts</span>
                    <span className="flex items-center gap-1 text-emerald-600"><Leaf size={12} /> {co2.toFixed(1)} kg CO₂</span>
                  </div>
                  <div className="mt-3 flex gap-2">
                    <button
                      className="btn-primary flex-1"
                      onClick={() => dispatch({ type: "REVIEW_EVIDENCE", evidenceId: ev.id, approve: true })}
                    >
                      <Check size={15} /> {t("approve")}
                    </button>
                    <button
                      className="btn-danger flex-1"
                      onClick={() => dispatch({ type: "REVIEW_EVIDENCE", evidenceId: ev.id, approve: false })}
                    >
                      <X size={15} /> {t("reject")}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
