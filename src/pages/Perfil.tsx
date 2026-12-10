import { useMemo } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Music, Target, FileText, Car, GlassWater, ChevronLeft } from "lucide-react";
import { useApp } from "../store/AppStore";
import { Avatar } from "../components/Avatar";
import { computeVaso } from "../lib/vaso";

export default function Perfil() {
  const { userId } = useParams();
  const { state, creditsOf, t } = useApp();
  const nav = useNavigate();

  const user = state.db.users.find((u) => u.id === userId);
  const credits = creditsOf(userId ?? "");
  const vaso = useMemo(() => computeVaso(credits, user?.goal ?? 60), [credits, user?.goal]);

  if (!user) return <div className="p-6 text-center text-slate-500">—</div>;

  return (
    <div className="scroll-area h-full bg-slate-50">
      <div className="bg-gradient-to-b from-tec to-tec-dark px-4 pb-8 pt-3 text-white">
        <button onClick={() => nav(-1)} className="mb-3 flex items-center gap-1 text-sm text-white/80">
          <ChevronLeft size={18} /> {t("back")}
        </button>
        <div className="flex items-center gap-3">
          <Avatar name={user.name} hue={user.avatarHue} size={64} />
          <div>
            <div className="text-xl font-extrabold">{user.name}</div>
            <div className="text-sm text-white/70">{user.email}</div>
          </div>
        </div>
      </div>

      <div className="space-y-3 p-4">
        <InfoRow icon={<Target size={16} />} label={t("objective")} value={user.objective} />
        <InfoRow icon={<FileText size={16} />} label={t("description")} value={user.description} />
        <InfoRow icon={<Music size={16} />} label={t("music")} value={user.music} />
        <InfoRow
          icon={<Car size={16} />}
          label={t("vehicle")}
          value={`${user.vehicle.make} ${user.vehicle.model} · ${user.vehicle.color} · ${user.vehicle.plates}`}
        />

        {/* Vaso level */}
        <div className="card p-4">
          <div className="mb-2 flex items-center gap-2 text-sm font-bold text-slate-800">
            <GlassWater size={16} className="text-tec" /> {t("vasoLevel")}
          </div>
          <div className="mb-1 flex justify-between text-xs font-semibold">
            <span className="text-blue-600">{t("passenger")} {vaso.passengerCredited.toFixed(0)}h</span>
            <span className="text-emerald-600">{t("driver")} {vaso.driverCredited.toFixed(0)}h</span>
          </div>
          <div className="flex h-3 overflow-hidden rounded-full bg-slate-100">
            <div className="h-full bg-blue-500" style={{ width: `${vaso.passengerPct / 2}%` }} />
            <div className="h-full bg-emerald-500" style={{ width: `${vaso.driverPct / 2}%` }} />
          </div>
          <div className="mt-1 text-right text-xs font-extrabold text-tec">
            {vaso.totalCredited.toFixed(0)}/{vaso.goal}h
          </div>
        </div>
      </div>
    </div>
  );
}

function InfoRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="card flex items-start gap-3 p-4">
      <span className="mt-0.5 text-tec">{icon}</span>
      <div className="min-w-0">
        <div className="text-xs font-semibold uppercase tracking-wide text-slate-400">{label}</div>
        <div className="text-sm text-slate-700">{value}</div>
      </div>
    </div>
  );
}
