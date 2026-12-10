import { Routes, Route, Navigate } from "react-router-dom";
import { GuardedRoute } from "./components/GuardedRoute";
import { useApp } from "./store/AppStore";

import CampusSelect from "./pages/onboarding/CampusSelect";
import AuthScreen from "./pages/onboarding/AuthScreen";
import Register from "./pages/onboarding/Register";

import Home from "./pages/Home";
import Agenda from "./pages/Agenda";
import Mapa from "./pages/Mapa";
import Chat from "./pages/Chat";
import Perfil from "./pages/Perfil";
import LeyDeVaso from "./pages/LeyDeVaso";
import Impacto from "./pages/Impacto";
import Config from "./pages/Config";
import Meta from "./pages/Meta";
import Admin from "./pages/Admin";
import Buscar from "./pages/Buscar";

/**
 * Punto de entrada: decide a dónde mandar según el modo y el estado de sesión.
 * Resuelve el regreso de Google (vuelve a "/") sin bucles.
 */
function Landing() {
  const { mode, self, loading, state } = useApp();

  if (mode === "supabase") {
    if (loading) {
      return (
        <div className="mx-auto flex h-full max-w-md flex-col items-center justify-center gap-3 bg-slate-50">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-tec/20 border-t-tec" />
          <p className="text-sm font-semibold text-slate-500">Cargando…</p>
        </div>
      );
    }
    if (!self) return <Navigate to="/onboarding/auth" replace />;
    if (!state.session.campus) return <Navigate to="/onboarding/campus" replace />;
    if (self.approval !== "approved") return <Navigate to="/onboarding/register" replace />;
    return <Navigate to="/home" replace />;
  }
  return <Navigate to="/onboarding/campus" replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />

      {/* Onboarding (linear) */}
      <Route path="/onboarding/campus" element={<CampusSelect />} />
      <Route path="/onboarding/auth" element={<AuthScreen />} />
      <Route path="/onboarding/register" element={<Register />} />

      {/* Guarded hub + branches */}
      <Route path="/home" element={<GuardedRoute><Home /></GuardedRoute>} />
      <Route path="/agenda" element={<GuardedRoute><Agenda /></GuardedRoute>} />
      <Route path="/mapa" element={<GuardedRoute><Mapa /></GuardedRoute>} />
      <Route path="/chat/:userId" element={<GuardedRoute><Chat /></GuardedRoute>} />
      <Route path="/perfil/:userId" element={<GuardedRoute><Perfil /></GuardedRoute>} />
      <Route path="/ley-de-vaso" element={<GuardedRoute><LeyDeVaso /></GuardedRoute>} />
      <Route path="/impacto" element={<GuardedRoute><Impacto /></GuardedRoute>} />
      <Route path="/config" element={<GuardedRoute><Config /></GuardedRoute>} />
      <Route path="/meta" element={<GuardedRoute><Meta /></GuardedRoute>} />
      <Route path="/buscar" element={<GuardedRoute><Buscar /></GuardedRoute>} />
      <Route path="/admin" element={<GuardedRoute><Admin /></GuardedRoute>} />

      <Route path="*" element={<Navigate to="/home" replace />} />
    </Routes>
  );
}
