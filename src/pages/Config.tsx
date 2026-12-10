import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Settings, Globe, User, Check, Car } from "lucide-react";
import { useApp } from "../store/AppStore";
import { PageHeader } from "./Agenda";
import { LogoutButton } from "../components/AppShell";
import { resetAll } from "../lib/db";
import type { Lang } from "../lib/types";

export default function Config() {
  const { self, state, dispatch, t, lang } = useApp();
  const nav = useNavigate();
  const [tab, setTab] = useState<"lang" | "profile">("lang");

  return (
    <div className="scroll-area h-full p-4">
      <PageHeader icon={<Settings size={18} />} title={t("settings")} onBack={() => nav("/home")} />

      {/* tabs */}
      <div className="mt-4 flex rounded-xl bg-slate-100 p-1">
        <TabBtn active={tab === "lang"} onClick={() => setTab("lang")} icon={<Globe size={15} />}>{t("language")}</TabBtn>
        <TabBtn active={tab === "profile"} onClick={() => setTab("profile")} icon={<User size={15} />}>{t("profile")}</TabBtn>
      </div>

      <div className="mt-4">
        {tab === "lang" ? (
          <LanguageTab lang={lang} setLang={(l) => dispatch({ type: "SET_LANG", lang: l })} t={t} />
        ) : (
          <ProfileTab />
        )}
      </div>

      <div className="mt-6 space-y-2">
        <LogoutButton />
        <button
          className="btn-ghost w-full text-rose-600"
          onClick={() => {
            resetAll();
            dispatch({ type: "RESET" });
            nav("/onboarding/campus");
          }}
        >
          {t("resetData")}
        </button>
      </div>

      <div className="mt-4 text-center text-[11px] text-slate-400">
        {state.session.campus} · {self?.email}
      </div>
    </div>
  );
}

function LanguageTab({ lang, setLang, t }: { lang: Lang; setLang: (l: Lang) => void; t: ReturnType<typeof useApp>["t"] }) {
  const options: { id: Lang; label: string; flag: string }[] = [
    { id: "es", label: t("spanish"), flag: "🇲🇽" },
    { id: "en", label: t("english"), flag: "🇺🇸" },
  ];
  return (
    <div className="space-y-2">
      {options.map((o) => (
        <button
          key={o.id}
          onClick={() => setLang(o.id)}
          className={`card flex w-full items-center gap-3 p-4 ${lang === o.id ? "ring-2 ring-tec" : ""}`}
        >
          <span className="text-2xl">{o.flag}</span>
          <span className="flex-1 text-left font-bold text-slate-800">{o.label}</span>
          {lang === o.id && <Check size={18} className="text-tec" />}
        </button>
      ))}
    </div>
  );
}

function ProfileTab() {
  const { self, dispatch, t } = useApp();
  const [form, setForm] = useState({
    name: self?.name ?? "",
    objective: self?.objective ?? "",
    description: self?.description ?? "",
    music: self?.music ?? "",
    make: self?.vehicle.make ?? "",
    model: self?.vehicle.model ?? "",
    color: self?.vehicle.color ?? "",
    plates: self?.vehicle.plates ?? "",
  });
  const [saved, setSaved] = useState(false);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    setSaved(false);
  };

  const save = () => {
    dispatch({
      type: "UPDATE_SELF",
      patch: {
        name: form.name,
        objective: form.objective,
        description: form.description,
        music: form.music,
        vehicle: { make: form.make, model: form.model, color: form.color, plates: form.plates, seats: 4 },
      },
    });
    setSaved(true);
  };

  return (
    <div className="space-y-3">
      <div className="card space-y-2.5 p-4">
        <Field label={t("profile")}><input className="input" value={form.name} onChange={set("name")} /></Field>
        <Field label={t("objective")}><textarea className="input" rows={2} value={form.objective} onChange={set("objective")} /></Field>
        <Field label={t("description")}><textarea className="input" rows={2} value={form.description} onChange={set("description")} /></Field>
        <Field label={t("music")}><input className="input" value={form.music} onChange={set("music")} /></Field>
      </div>
      <div className="card space-y-2.5 p-4">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-800"><Car size={16} className="text-tec" />{t("vehicle")}</div>
        <div className="grid grid-cols-2 gap-2">
          <Field label={t("make")}><input className="input" value={form.make} onChange={set("make")} /></Field>
          <Field label={t("model")}><input className="input" value={form.model} onChange={set("model")} /></Field>
          <Field label={t("color")}><input className="input" value={form.color} onChange={set("color")} /></Field>
          <Field label={t("plates")}><input className="input" value={form.plates} onChange={set("plates")} /></Field>
        </div>
      </div>
      <button className="btn-primary w-full" onClick={save}>
        {saved ? <><Check size={16} /> {t("approved")}</> : t("save")}
      </button>
    </div>
  );
}

function TabBtn({ active, onClick, icon, children }: { active: boolean; onClick: () => void; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-bold transition ${
        active ? "bg-white text-tec shadow-sm" : "text-slate-500"
      }`}
    >
      {icon}{children}
    </button>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="label">{label}</label>
      {children}
    </div>
  );
}
