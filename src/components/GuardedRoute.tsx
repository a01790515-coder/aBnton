import { Navigate } from "react-router-dom";
import type { ReactNode } from "react";
import { useApp } from "../store/AppStore";
import { AppShell } from "./AppShell";

/**
 * Enforces the linear onboarding gate (design.md §2):
 * campus -> auth @tec.mx -> approved registration -> /home.
 *
 * En modo Supabase el "estar autenticado" se mide por `self` (perfil real
 * cargado), no por session.userId, y se respeta el estado `loading` para no
 * rebotar al usuario mientras Supabase procesa el token del login (evita el
 * bucle de redirección al volver de Google).
 */
export function GuardedRoute({ children }: { children: ReactNode }) {
  const { state, self, mode, loading } = useApp();

  // Mientras Supabase resuelve la sesión inicial, no redirigir.
  if (mode === "supabase" && loading) {
    return <LoadingScreen />;
  }

  if (mode === "supabase") {
    // 1) autenticado?  -> self existe cuando hay sesión válida @tec.mx
    if (!self) return <Navigate to="/onboarding/auth" replace />;
    // 2) campus elegido? (vive en el perfil)
    if (!state.session.campus) return <Navigate to="/onboarding/campus" replace />;
    // 3) registro aprobado?
    if (self.approval !== "approved") return <Navigate to="/onboarding/register" replace />;
    return <AppShell>{children}</AppShell>;
  }

  // --- modo prototipo (mock) ---
  if (!state.session.campus) return <Navigate to="/onboarding/campus" replace />;
  if (!state.session.userId) return <Navigate to="/onboarding/auth" replace />;
  if (!self || self.approval !== "approved") return <Navigate to="/onboarding/register" replace />;
  return <AppShell>{children}</AppShell>;
}

function LoadingScreen() {
  return (
    <div className="mx-auto flex h-full max-w-md flex-col items-center justify-center gap-3 bg-slate-50">
      <div className="h-10 w-10 animate-spin rounded-full border-4 border-tec/20 border-t-tec" />
      <p className="text-sm font-semibold text-slate-500">Cargando…</p>
    </div>
  );
}
