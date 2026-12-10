import { useNavigate, useLocation } from "react-router-dom";
import {
  Car, User, Calendar, Map, GlassWater, Settings, Flag, Shield, Globe, LogOut, Search,
} from "lucide-react";
import type { ReactNode } from "react";
import { useApp } from "../store/AppStore";

export function AppShell({ children }: { children: ReactNode }) {
  const { self, state, dispatch, t, lang } = useApp();
  const nav = useNavigate();
  const loc = useLocation();
  const role = state.session.role;

  const tabs = [
    { path: "/home", icon: GlassWater, label: t("home") },
    { path: "/agenda", icon: Calendar, label: t("agenda") },
    { path: "/mapa", icon: Map, label: t("mapProximity") },
    { path: "/ley-de-vaso", icon: GlassWater, label: t("lawOfGlass") },
    { path: "/config", icon: Settings, label: t("settings") },
  ];

  return (
    <div className="mx-auto flex h-full max-w-md flex-col bg-slate-50 shadow-xl">
      {/* header */}
      <header className="z-20 flex items-center justify-between gap-2 bg-tec px-4 py-3 text-white">
        <div className="flex items-center gap-2">
          <div className="grid h-8 w-8 place-items-center rounded-lg bg-white/15">
            <Car size={18} />
          </div>
          <div className="leading-none">
            <div className="text-base font-extrabold">{t("appName")}</div>
            <div className="text-[10px] text-white/70">{self?.name}</div>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {/* live role switch */}
          <div className="flex rounded-full bg-white/15 p-0.5 text-[11px] font-bold">
            <button
              onClick={() => dispatch({ type: "SET_ROLE", role: "passenger" })}
              className={`flex items-center gap-1 rounded-full px-2.5 py-1 transition ${
                role === "passenger" ? "bg-white text-tec" : "text-white/80"
              }`}
            >
              <User size={12} /> {t("passenger")}
            </button>
            <button
              onClick={() => dispatch({ type: "SET_ROLE", role: "driver" })}
              className={`flex items-center gap-1 rounded-full px-2.5 py-1 transition ${
                role === "driver" ? "bg-white text-tec" : "text-white/80"
              }`}
            >
              <Car size={12} /> {t("driver")}
            </button>
          </div>

          {/* buscar */}
          <button
            title={t("search")}
            onClick={() => nav("/buscar")}
            className="grid h-7 w-7 place-items-center rounded-full bg-white/15 hover:bg-white/25"
          >
            <Search size={15} />
          </button>

          {/* quick language toggle */}
          <button
            title={t("language")}
            onClick={() => dispatch({ type: "SET_LANG", lang: lang === "es" ? "en" : "es" })}
            className="grid h-7 w-7 place-items-center rounded-full bg-white/15 hover:bg-white/25"
          >
            <Globe size={15} />
          </button>

          {/* discreet admin access */}
          <button
            title={t("admin")}
            onClick={() => nav("/admin")}
            className="grid h-7 w-7 place-items-center rounded-full bg-white/10 text-white/60 hover:bg-white/25 hover:text-white"
          >
            <Shield size={14} />
          </button>
        </div>
      </header>

      {/* content */}
      <main className="scroll-area flex-1">{children}</main>

      {/* bottom nav */}
      <nav className="z-20 flex items-stretch justify-around border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)]">
        {tabs.map((tab) => {
          const active = loc.pathname === tab.path || loc.pathname.startsWith(tab.path + "/");
          const Icon = tab.icon;
          return (
            <button
              key={tab.path}
              onClick={() => nav(tab.path)}
              className={`flex flex-1 flex-col items-center gap-0.5 py-2.5 text-[10px] font-semibold ${
                active ? "text-tec" : "text-slate-400"
              }`}
            >
              <Icon size={20} />
              <span className="leading-none">{tab.label}</span>
            </button>
          );
        })}
        <button
          onClick={() => nav("/meta")}
          className={`flex flex-1 flex-col items-center gap-0.5 py-2.5 text-[10px] font-semibold ${
            loc.pathname === "/meta" ? "text-tec" : "text-slate-400"
          }`}
        >
          <Flag size={20} />
          <span className="leading-none">{t("goal_meta").split(" ")[0]}</span>
        </button>
      </nav>
    </div>
  );
}

export function LogoutButton() {
  const { dispatch, t } = useApp();
  const nav = useNavigate();
  return (
    <button
      className="btn-ghost w-full"
      onClick={() => {
        dispatch({ type: "RESET" });
        nav("/onboarding/campus");
      }}
    >
      <LogOut size={16} /> {t("logout")}
    </button>
  );
}
