import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anon = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
const forceMock = (import.meta.env.VITE_USE_MOCK as string | undefined) === "true";

/**
 * La app corre en dos modos:
 *  - REAL: hay VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY → usa Supabase.
 *  - MOCK: faltan llaves (o VITE_USE_MOCK=true) → usa localStorage (prototipo).
 * Esto permite seguir probando el prototipo sin credenciales y, al llenarlas,
 * cambiar a producción sin tocar la UI.
 */
export const USE_SUPABASE = Boolean(url && anon) && !forceMock;

export const supabase: SupabaseClient | null = USE_SUPABASE
  ? createClient(url!, anon!, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

/** Dominio institucional permitido. */
export const TEC_DOMAIN = "tec.mx";
export const TEC_EMAIL_RE = /^[a-zA-Z0-9._%+-]+@tec\.mx$/;
