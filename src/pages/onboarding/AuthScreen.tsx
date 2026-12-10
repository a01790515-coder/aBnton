import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Mail, AlertCircle, ShieldCheck } from "lucide-react";
import { useApp } from "../../store/AppStore";
import { getCampus } from "../../lib/campus";

const TEC_RE = /^[a-zA-Z0-9._%+-]+@tec\.mx$/;

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden>
      <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.6l6.7-6.7C35.9 2.4 30.3 0 24 0 14.6 0 6.4 5.4 2.6 13.3l7.8 6.1C12.3 13.2 17.7 9.5 24 9.5z"/>
      <path fill="#4285F4" d="M46.1 24.6c0-1.6-.1-3.1-.4-4.6H24v9.1h12.4c-.5 2.9-2.1 5.3-4.6 7l7.1 5.5c4.2-3.9 6.6-9.6 6.6-16z"/>
      <path fill="#FBBC05" d="M10.4 28.6c-.5-1.5-.8-3-.8-4.6s.3-3.1.8-4.6l-7.8-6.1C1 16.3 0 20 0 24s1 7.7 2.6 10.7l7.8-6.1z"/>
      <path fill="#34A853" d="M24 48c6.3 0 11.6-2.1 15.5-5.7l-7.1-5.5c-2 1.4-4.6 2.2-8.4 2.2-6.3 0-11.7-3.7-13.6-9.4l-7.8 6.1C6.4 42.6 14.6 48 24 48z"/>
    </svg>
  );
}

export default function AuthScreen() {
  const { state, dispatch, t, mode, self, loading, signInGoogle } = useApp();
  const nav = useNavigate();
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);

  const campus = state.session.campus ? getCampus(state.session.campus) : null;

  // En Supabase: si ya hay sesión (volviste de Google), avanza al siguiente paso
  // en vez de volver a mostrar el login (esto rompe el bucle de redirección).
  useEffect(() => {
    if (mode !== "supabase" || loading) return;
    if (self) {
      if (!state.session.campus) nav("/onboarding/campus", { replace: true });
      else if (self.approval !== "approved") nav("/onboarding/register", { replace: true });
      else nav("/home", { replace: true });
    }
  }, [mode, loading, self, state.session.campus, nav]);

  const submit = () => {
    if (!TEC_RE.test(email.trim())) {
      setError(t("invalidEmail"));
      return;
    }
    dispatch({ type: "AUTH", email: email.trim().toLowerCase() });
    nav("/onboarding/register");
  };

  return (
    <div className="mx-auto flex h-full max-w-md flex-col justify-center bg-slate-50 p-6">
      <div className="card p-6">
        <div className="mb-5 text-center">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-tec/10 text-tec">
            <ShieldCheck size={28} />
          </div>
          <h1 className="mt-3 text-xl font-extrabold text-slate-800">{t("signInGoogle")}</h1>
          <p className="text-sm text-slate-500">{campus?.name}</p>
        </div>

        <div className="rounded-xl bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-700 ring-1 ring-amber-200">
          {t("onlyTec")} · <code>@tec.mx</code>
        </div>

        {mode === "supabase" ? (
          // --- Producción: OAuth real con Google (dominio @tec.mx) ---
          <button
            className="btn-ghost mt-5 w-full justify-center gap-3 border border-slate-300"
            onClick={() => signInGoogle()}
          >
            <GoogleIcon /> {t("signInGoogle")}
          </button>
        ) : (
          // --- Prototipo (mock): correo simulado con validación de dominio ---
          <>
            <label className="label mt-4">{t("emailLabel")}</label>
            <div className="relative">
              <Mail size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                className="input pl-9"
                placeholder="a01234567@tec.mx"
                value={email}
                autoFocus
                onChange={(e) => {
                  setEmail(e.target.value);
                  setError(null);
                }}
                onKeyDown={(e) => e.key === "Enter" && submit()}
              />
            </div>

            {error && (
              <div className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-rose-600">
                <AlertCircle size={14} /> {error}
              </div>
            )}

            <button className="btn-primary mt-5 w-full" onClick={submit}>
              <Mail size={16} /> {t("signInGoogle")}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
