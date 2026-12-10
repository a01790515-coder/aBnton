import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FileCheck, IdCard, Car, Music, Target, FileText, Zap, Clock, Users, ShieldCheck, AlertCircle } from "lucide-react";
import { useApp } from "../../store/AppStore";
import { PrivacyNotice } from "../../components/PrivacyNotice";
import { validateRegister } from "../../lib/validateRegister";
import type { Gender, GoalHours } from "../../lib/types";

export default function Register() {
  const { self, dispatch, t, mode, lang } = useApp();
  const nav = useNavigate();
  const [showPrivacy, setShowPrivacy] = useState(false);
  const [acceptedPrivacy, setAcceptedPrivacy] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  // En Supabase, cuando el perfil queda aprobado (por el admin o por ti mismo),
  // entra automáticamente al Home.
  useEffect(() => {
    if (mode === "supabase" && self?.approval === "approved") {
      nav("/home", { replace: true });
    }
  }, [mode, self?.approval, nav]);

  const [form, setForm] = useState({
    driverLicense: self?.driverLicense ?? "",
    schoolId: self?.schoolId ?? "",
    plates: self?.vehicle.plates ?? "",
    make: self?.vehicle.make ?? "",
    model: self?.vehicle.model ?? "",
    color: self?.vehicle.color ?? "",
    objective: self?.objective ?? "",
    description: self?.description ?? "",
    music: self?.music ?? "",
    goal: (self?.goal ?? 60) as GoalHours,
    gender: (self?.gender ?? "undisclosed") as Gender,
    sameGenderOnly: self?.sameGenderOnly ?? false,
  });

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const buildPatch = () => ({
    driverLicense: form.driverLicense,
    schoolId: form.schoolId,
    objective: form.objective,
    description: form.description,
    music: form.music,
    goal: form.goal,
    gender: form.gender,
    sameGenderOnly: form.sameGenderOnly,
    vehicle: {
      make: form.make, model: form.model, color: form.color,
      plates: form.plates, seats: 4,
    },
  });

  const submit = (approveNow: boolean) => {
    // valida formato y contenido; si hay errores, los muestra y no envía
    const errs = validateRegister(form, lang);
    if (!acceptedPrivacy) {
      errs.push(t("privacyRequired"));
    }
    if (errs.length > 0) {
      setErrors(errs);
      return;
    }
    setErrors([]);
    dispatch({ type: "REGISTER", patch: buildPatch(), approveNow });
    setSubmitted(true);
    // mock: el botón "Simular aprobación" aprueba y entra directo.
    if (approveNow && mode === "mock") nav("/home");
    // Supabase: si ya estás aprobado (p. ej. te auto-aprobaste como admin),
    // el useEffect de arriba te manda al Home en cuanto recargue el perfil.
  };

  const genders: { id: Gender; label: string }[] = [
    { id: "female", label: t("genderFemale") },
    { id: "male", label: t("genderMale") },
    { id: "nonbinary", label: t("genderNonBinary") },
    { id: "undisclosed", label: t("genderUndisclosed") },
  ];

  return (
    <div className="mx-auto flex h-full max-w-md flex-col bg-slate-50">
      <header className="bg-tec px-5 py-4 text-white">
        <h1 className="text-lg font-extrabold">{t("register")}</h1>
        <p className="text-xs text-white/70">{self?.email}</p>
      </header>

      <div className="scroll-area flex-1 space-y-4 p-5">
        {(submitted || self?.approval === "pending") && self?.approval !== "approved" && (
          <div className="rounded-xl bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-700 ring-1 ring-amber-200">
            {t("pendingApproval")}
          </div>
        )}

        {/* Documents */}
        <section className="card p-4">
          <SectionTitle icon={<FileCheck size={16} />}>{t("documents")}</SectionTitle>
          <Field label={t("driverLicense")} icon={<IdCard size={14} />}>
            <input className="input" value={form.driverLicense} onChange={set("driverLicense")} placeholder="LIC-123456" />
          </Field>
          <Field label={t("schoolId")}>
            <input className="input" value={form.schoolId} onChange={set("schoolId")} placeholder="A01234567" />
          </Field>
        </section>

        {/* Vehicle */}
        <section className="card p-4">
          <SectionTitle icon={<Car size={16} />}>{t("vehicle")}</SectionTitle>
          <div className="grid grid-cols-2 gap-2">
            <Field label={t("make")}><input className="input" value={form.make} onChange={set("make")} /></Field>
            <Field label={t("model")}><input className="input" value={form.model} onChange={set("model")} /></Field>
            <Field label={t("color")}><input className="input" value={form.color} onChange={set("color")} /></Field>
            <Field label={t("plates")}><input className="input" value={form.plates} onChange={set("plates")} /></Field>
          </div>
        </section>

        {/* Social profile */}
        <section className="card p-4">
          <SectionTitle icon={<Target size={16} />}>{t("socialProfile")}</SectionTitle>
          <Field label={t("objective")} icon={<Target size={14} />}>
            <textarea className="input" rows={2} value={form.objective} onChange={set("objective")} />
          </Field>
          <Field label={t("description")} icon={<FileText size={14} />}>
            <textarea className="input" rows={2} value={form.description} onChange={set("description")} />
          </Field>
          <Field label={t("music")} icon={<Music size={14} />}>
            <input className="input" value={form.music} onChange={set("music")} />
          </Field>
        </section>

        {/* Gender + preference */}
        <section className="card p-4">
          <SectionTitle icon={<Users size={16} />}>{t("gender")}</SectionTitle>
          <div className="grid grid-cols-2 gap-2">
            {genders.map((g) => (
              <button
                key={g.id}
                onClick={() => setForm((f) => ({ ...f, gender: g.id }))}
                className={`rounded-xl py-2.5 text-center text-sm font-bold ring-1 transition ${
                  form.gender === g.id ? "bg-tec text-white ring-tec" : "bg-white text-slate-600 ring-slate-200"
                }`}
              >
                {g.label}
              </button>
            ))}
          </div>

          <label className="mt-3 flex cursor-pointer items-start gap-3 rounded-xl bg-slate-50 p-3">
            <input
              type="checkbox"
              className="mt-0.5 h-5 w-5 accent-tec"
              checked={form.sameGenderOnly}
              onChange={(e) => setForm((f) => ({ ...f, sameGenderOnly: e.target.checked }))}
              disabled={form.gender === "undisclosed"}
            />
            <span>
              <span className="block text-sm font-semibold text-slate-800">{t("sameGenderOnly")}</span>
              <span className="block text-xs text-slate-500">{t("sameGenderHint")}</span>
            </span>
          </label>
        </section>

        {/* Goal */}
        <section className="card p-4">
          <SectionTitle icon={<Clock size={16} />}>{t("goalLabel")}</SectionTitle>
          <div className="grid grid-cols-3 gap-2">
            {([60, 120, 180] as GoalHours[]).map((g) => (
              <button
                key={g}
                onClick={() => setForm((f) => ({ ...f, goal: g }))}
                className={`rounded-xl py-3 text-center font-extrabold ring-1 transition ${
                  form.goal === g ? "bg-tec text-white ring-tec" : "bg-white text-slate-600 ring-slate-200"
                }`}
              >
                {g}h
              </button>
            ))}
          </div>
        </section>

        {/* Privacy consent (required) */}
        <section className="card p-4">
          <label className="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              className="mt-0.5 h-5 w-5 accent-tec"
              checked={acceptedPrivacy}
              onChange={(e) => setAcceptedPrivacy(e.target.checked)}
            />
            <span className="text-sm text-slate-700">
              {t("privacyAccept")}{" "}
              <button
                type="button"
                className="font-semibold text-tec underline"
                onClick={(e) => { e.preventDefault(); setShowPrivacy(true); }}
              >
                ({t("privacyRead")})
              </button>
            </span>
          </label>
          {!acceptedPrivacy && (
            <p className="mt-2 flex items-center gap-1 text-[11px] font-semibold text-amber-600">
              <ShieldCheck size={13} /> {t("privacyRequired")}
            </p>
          )}
        </section>

        {/* Mensaje de error (lista de lo que está mal) */}
        {errors.length > 0 && (
          <div className="rounded-xl bg-rose-50 p-3 ring-1 ring-rose-200">
            <div className="mb-1 flex items-center gap-1.5 text-sm font-bold text-rose-700">
              <AlertCircle size={15} /> {lang === "es" ? "Corrige lo siguiente:" : "Please fix:"}
            </div>
            <ul className="list-disc space-y-0.5 pl-5 text-xs text-rose-700">
              {errors.map((msg, i) => <li key={i}>{msg}</li>)}
            </ul>
          </div>
        )}

        <div className="space-y-2 pt-1">
          <button className="btn-primary w-full" onClick={() => submit(false)}>
            {t("submitReg")}
          </button>
          {mode === "mock" && (
            <button className="btn-ghost w-full" onClick={() => submit(true)}>
              <Zap size={16} /> {t("simulateAdmin")}
            </button>
          )}
        </div>
      </div>

      {showPrivacy && <PrivacyNotice onClose={() => setShowPrivacy(false)} />}
    </div>
  );
}

function SectionTitle({ children, icon }: { children: React.ReactNode; icon: React.ReactNode }) {
  return (
    <div className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-800">
      <span className="text-tec">{icon}</span>
      {children}
    </div>
  );
}

function Field({ label, icon, children }: { label: string; icon?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="mb-2.5 last:mb-0">
      <label className="label flex items-center gap-1">{icon}{label}</label>
      {children}
    </div>
  );
}
