import {
  createContext, useCallback, useContext, useEffect, useMemo, useReducer, useState,
  type ReactNode,
} from "react";
import {
  loadDB, loadSession, resetAll, saveDB, saveSession, threadKey,
} from "../lib/db";
import { buildSeed } from "../lib/seed";
import { emptyCredits } from "../lib/vaso";
import { t as translate } from "../lib/i18n";
import { USE_SUPABASE, supabase, TEC_EMAIL_RE } from "../lib/supabase";
import * as api from "../lib/api";
import { signedPhotoUrl } from "../lib/api";
import type {
  ApprovalStatus, CampusId, Credits, DB, Evidence, GoalHours, Lang, Role, Session, Trip, User,
} from "../lib/types";

interface State {
  db: DB;
  session: Session;
}

type Action =
  | { type: "SET_CAMPUS"; campus: CampusId }
  | { type: "AUTH"; email: string }
  | { type: "REGISTER"; patch: Partial<User>; approveNow: boolean }
  | { type: "APPROVE_SELF" }
  | { type: "SET_ROLE"; role: Role }
  | { type: "SET_LANG"; lang: Lang }
  | { type: "SET_GOAL"; goal: GoalHours }
  | { type: "UPDATE_SELF"; patch: Partial<User> }
  | { type: "PUBLISH_TRIP"; trip: Trip }
  | { type: "BOOK"; tripId: string }
  | { type: "CANCEL_BOOKING"; tripId: string }
  | { type: "CONFIRM_TRIP"; tripId: string }
  | { type: "CANCEL_TRIP"; tripId: string }
  | { type: "SET_PICKUP"; tripId: string }
  | { type: "SEND_MESSAGE"; toId: string; text: string }
  | { type: "ADD_EVIDENCE"; evidence: Evidence }
  | { type: "APPROVE_REG"; userId: string }
  | { type: "REJECT_REG"; userId: string }
  | { type: "REVIEW_EVIDENCE"; evidenceId: string; approve: boolean }
  | { type: "RESET" }
  | { type: "HYDRATE"; state: State };

function emptyDB(): DB {
  return { users: [], trips: [], bookings: [], messages: [], evidences: [], credits: [] };
}

function creditsFor(db: DB, userId: string): Credits {
  return db.credits.find((c) => c.userId === userId) ?? emptyCredits(userId);
}

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "HYDRATE":
      return action.state;

    case "SET_CAMPUS":
      return { ...state, session: { ...state.session, campus: action.campus } };

    case "AUTH": {
      // Seed the DB for this campus if empty, then log the self user in.
      const campus = state.session.campus!;
      let db = state.db;
      if (db.users.length === 0) {
        db = buildSeed(campus, action.email);
      } else {
        // update self email if re-authing
        db = {
          ...db,
          users: db.users.map((u) => (u.id === "self" ? { ...u, email: action.email } : u)),
        };
      }
      return { ...state, db, session: { ...state.session, userId: "self" } };
    }

    case "REGISTER": {
      const db = {
        ...state.db,
        users: state.db.users.map((u) =>
          u.id === "self"
            ? { ...u, ...action.patch, approval: (action.approveNow ? "approved" : "pending") as ApprovalStatus }
            : u
        ),
      };
      return { ...state, db };
    }

    case "APPROVE_SELF": {
      const db = {
        ...state.db,
        users: state.db.users.map((u) => (u.id === "self" ? { ...u, approval: "approved" as const } : u)),
      };
      return { ...state, db };
    }

    case "SET_ROLE":
      return { ...state, session: { ...state.session, role: action.role } };
    case "SET_LANG":
      return { ...state, session: { ...state.session, lang: action.lang } };

    case "SET_GOAL": {
      const db = {
        ...state.db,
        users: state.db.users.map((u) => (u.id === "self" ? { ...u, goal: action.goal } : u)),
      };
      return { ...state, db };
    }

    case "UPDATE_SELF": {
      const db = {
        ...state.db,
        users: state.db.users.map((u) => (u.id === "self" ? { ...u, ...action.patch } : u)),
      };
      return { ...state, db };
    }

    case "PUBLISH_TRIP":
      return { ...state, db: { ...state.db, trips: [action.trip, ...state.db.trips] } };

    case "BOOK": {
      const self = state.session.userId!;
      const db = {
        ...state.db,
        trips: state.db.trips.map((tr) => {
          if (tr.id !== action.tripId) return tr;
          if (tr.passengerIds.includes(self)) return tr;
          if (tr.passengerIds.length >= 4) return tr; // max 4
          return { ...tr, passengerIds: [...tr.passengerIds, self] };
        }),
      };
      return { ...state, db };
    }

    case "CANCEL_BOOKING": {
      const self = state.session.userId!;
      const db = {
        ...state.db,
        trips: state.db.trips.map((tr) =>
          tr.id === action.tripId
            ? { ...tr, passengerIds: tr.passengerIds.filter((p) => p !== self) }
            : tr
        ),
      };
      return { ...state, db };
    }

    case "CONFIRM_TRIP": {
      const db = {
        ...state.db,
        trips: state.db.trips.map((tr) =>
          tr.id === action.tripId ? { ...tr, status: "active" as const } : tr
        ),
      };
      return { ...state, db };
    }

    case "CANCEL_TRIP": {
      const db = {
        ...state.db,
        trips: state.db.trips.map((tr) =>
          tr.id === action.tripId ? { ...tr, status: "cancelled" as const } : tr
        ),
      };
      return { ...state, db };
    }

    case "SET_PICKUP": {
      const db = {
        ...state.db,
        trips: state.db.trips.map((tr) =>
          tr.id === action.tripId ? { ...tr, pickupTimestamp: new Date().toISOString() } : tr
        ),
      };
      return { ...state, db };
    }

    case "SEND_MESSAGE": {
      const from = state.session.userId!;
      const msg = {
        id: `m_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        threadKey: threadKey(from, action.toId),
        fromId: from, toId: action.toId, text: action.text, ts: new Date().toISOString(),
      };
      return { ...state, db: { ...state.db, messages: [...state.db.messages, msg] } };
    }

    case "ADD_EVIDENCE":
      return { ...state, db: { ...state.db, evidences: [action.evidence, ...state.db.evidences] } };

    case "APPROVE_REG": {
      const db = {
        ...state.db,
        users: state.db.users.map((u) => (u.id === action.userId ? { ...u, approval: "approved" as const } : u)),
      };
      return { ...state, db };
    }

    case "REJECT_REG": {
      const db = {
        ...state.db,
        users: state.db.users.map((u) => (u.id === action.userId ? { ...u, approval: "rejected" as const } : u)),
      };
      return { ...state, db };
    }

    case "REVIEW_EVIDENCE": {
      const ev = state.db.evidences.find((e) => e.id === action.evidenceId);
      if (!ev) return state;

      if (!action.approve) {
        const db = {
          ...state.db,
          evidences: state.db.evidences.map((e) =>
            e.id === ev.id ? { ...e, status: "rejected" as const } : e
          ),
        };
        return { ...state, db };
      }

      // On approval: credit driver points (via bonus matrix captured at submit),
      // passenger hours for each passenger, and CO2.
      const driver = state.db.users.find((u) => u.id === ev.driverId);
      const goal = (driver?.goal ?? 60) as GoalHours;
      const tripHours = ev.km / 30; // ~30 km/h -> hours
      const credits = [...state.db.credits];

      const upsert = (userId: string, mut: (c: Credits) => Credits) => {
        const idx = credits.findIndex((c) => c.userId === userId);
        if (idx === -1) credits.push(mut(emptyCredits(userId)));
        else credits[idx] = mut(credits[idx]);
      };

      // driver gains matrix points toward driver quota + co2
      upsert(ev.driverId, (c) => ({
        ...c,
        driverPoints: c.driverPoints + (ev.driverPoints ?? 0),
        co2Saved: c.co2Saved + ev.km * Math.max(1, ev.passengers) * 0.21,
      }));

      // each passenger gains passenger hours
      const trip = state.db.trips.find((tt) => tt.id === ev.tripId);
      trip?.passengerIds.forEach((pid) => {
        upsert(pid, (c) => ({ ...c, passengerHours: c.passengerHours + tripHours }));
      });
      void goal;

      const db = {
        ...state.db,
        credits,
        evidences: state.db.evidences.map((e) =>
          e.id === ev.id ? { ...e, status: "approved" as const } : e
        ),
        trips: state.db.trips.map((tt) =>
          tt.id === ev.tripId ? { ...tt, status: "completed" as const } : tt
        ),
      };
      return { ...state, db };
    }

    case "RESET":
      resetAll();
      return { db: emptyDB(), session: { campus: null, userId: null, role: "passenger", lang: state.session.lang } };

    default:
      return state;
  }
}

interface StoreCtx {
  state: State;
  dispatch: React.Dispatch<Action>;
  self: User | undefined;
  lang: Lang;
  t: (key: Parameters<typeof translate>[0]) => string;
  creditsOf: (userId: string) => Credits;
  mode: "supabase" | "mock";
  loading: boolean;
  /** Solo modo Supabase: lanza el login con Google @tec.mx. */
  signInGoogle: () => Promise<void>;
}

const Ctx = createContext<StoreCtx | null>(null);

// ===========================================================================
//  MODO MOCK (localStorage) — comportamiento original del prototipo
// ===========================================================================
function MockProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, null, () => ({
    db: loadDB() ?? emptyDB(),
    session: loadSession(),
  }));

  useEffect(() => { saveDB(state.db); }, [state.db]);
  useEffect(() => { saveSession(state.session); }, [state.session]);

  const self = useMemo(
    () => state.db.users.find((u) => u.id === state.session.userId),
    [state.db.users, state.session.userId]
  );
  const lang = state.session.lang;
  const t = useCallback((key: Parameters<typeof translate>[0]) => translate(key, lang), [lang]);
  const creditsOf = useCallback((userId: string) => creditsFor(state.db, userId), [state.db]);

  const value = useMemo<StoreCtx>(
    () => ({
      state, dispatch, self, lang, t, creditsOf,
      mode: "mock", loading: false,
      signInGoogle: async () => { /* no aplica en mock */ },
    }),
    [state, self, lang, t, creditsOf]
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

// ===========================================================================
//  MODO SUPABASE (producción) — misma interfaz dispatch, datos reales
// ===========================================================================
function SupabaseProvider({ children }: { children: ReactNode }) {
  const [db, setDb] = useState<DB>(emptyDB());
  const [session, setSession] = useState<Session>(() => {
    const s = loadSession();
    return { ...s, userId: null, campus: null };
  });
  const [selfId, setSelfId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const photoResolver = useCallback((path: string) => {
    // devolvemos el path; las URLs firmadas se resuelven on-demand al mostrar
    return path;
  }, []);

  const refresh = useCallback(async (uid: string) => {
    const fresh = await api.loadAll(uid, photoResolver);
    setDb(fresh);
    const me = fresh.users.find((u) => u.id === uid);
    setSession((s) => ({ ...s, userId: uid, campus: me?.campus ?? s.campus }));
  }, [photoResolver]);

  // sesión inicial + suscripción a cambios de auth
  useEffect(() => {
    if (!supabase) return;
    let active = true;
    (async () => {
      try {
        const user = await api.getSessionUser();
        if (user && active) { setSelfId(user.id); await refresh(user.id); }
      } catch {
        /* dominio inválido ya cerró sesión */
      } finally {
        if (active) setLoading(false);
      }
    })();

    const { data: sub } = supabase.auth.onAuthStateChange((_e, sess) => {
      const email = sess?.user?.email ?? null;
      // Candado de dominio: si no es @tec.mx, cerramos sesión en silencio
      // (sin mensaje que explique el motivo).
      if (email && !TEC_EMAIL_RE.test(email)) {
        api.signOut();
        setSelfId(null); setDb(emptyDB()); setLoading(false);
        return;
      }
      const uid = sess?.user?.id ?? null;
      setSelfId(uid);
      if (uid) refresh(uid).finally(() => setLoading(false));
      else { setDb(emptyDB()); setLoading(false); }
    });
    return () => { active = false; sub.subscription.unsubscribe(); };
  }, [refresh]);

  const self = useMemo(
    () => db.users.find((u) => u.id === selfId),
    [db.users, selfId]
  );
  const lang = session.lang;

  // dispatch que traduce acciones de la UI a escrituras reales y recarga
  const dispatch = useCallback<React.Dispatch<Action>>((action) => {
    const run = async () => {
      if (!selfId && action.type !== "SET_LANG" && action.type !== "SET_ROLE") {
        // acciones de datos requieren sesión
      }
      switch (action.type) {
        case "SET_LANG":
          setSession((s) => ({ ...s, lang: action.lang }));
          saveSession({ ...session, lang: action.lang });
          return;
        case "SET_ROLE":
          setSession((s) => ({ ...s, role: action.role }));
          saveSession({ ...session, role: action.role });
          return;
        case "SET_CAMPUS":
          setSession((s) => ({ ...s, campus: action.campus }));
          if (selfId) await api.setCampus(action.campus);
          return;
        case "REGISTER":
          await api.updateProfile(action.patch);
          await api.markPrivacyAccepted();
          break;
        case "SET_GOAL":
          await api.updateProfile({ goal: action.goal });
          break;
        case "UPDATE_SELF":
          await api.updateProfile(action.patch);
          break;
        case "PUBLISH_TRIP":
          await api.publishTrip({ ...action.trip, ownerId: selfId! });
          break;
        case "BOOK":
          await api.book(action.tripId, selfId!);
          break;
        case "CANCEL_BOOKING":
          await api.cancelBooking(action.tripId, selfId!);
          break;
        case "CONFIRM_TRIP":
          await api.setTripStatus(action.tripId, "active");
          break;
        case "CANCEL_TRIP":
          await api.setTripStatus(action.tripId, "cancelled");
          break;
        case "SET_PICKUP":
          await api.setPickup(action.tripId);
          break;
        case "SEND_MESSAGE":
          await api.sendMessage(selfId!, action.toId, action.text);
          break;
        case "ADD_EVIDENCE": {
          const goal = (self?.goal ?? 60) as GoalHours;
          await api.submitEvidence(action.evidence, action.evidence.photo, goal);
          break;
        }
        case "APPROVE_REG":
          await api.approveRegistration(action.userId);
          break;
        case "REJECT_REG":
          await api.rejectRegistration(action.userId);
          break;
        case "REVIEW_EVIDENCE":
          await api.reviewEvidence(action.evidenceId, action.approve);
          break;
        case "RESET":
          await api.signOut();
          setSelfId(null); setDb(emptyDB());
          setSession({ campus: null, userId: null, role: "passenger", lang });
          return;
        default:
          return;
      }
      if (selfId) await refresh(selfId);
    };
    run().catch((e) => { console.error("[AppStore]", e); alert(e?.message ?? "Error"); });
  }, [selfId, self, session, lang, refresh]);

  const t = useCallback((key: Parameters<typeof translate>[0]) => translate(key, lang), [lang]);
  const creditsOf = useCallback((userId: string) => creditsFor(db, userId), [db]);

  const signInGoogle = useCallback(async () => {
    const { error } = await api.signInWithGoogle();
    if (error) alert(error.message);
  }, []);

  const value = useMemo<StoreCtx>(
    () => ({
      state: { db, session: { ...session, userId: selfId } },
      dispatch, self, lang, t, creditsOf,
      mode: "supabase", loading, signInGoogle,
    }),
    [db, session, selfId, dispatch, self, lang, t, creditsOf, loading, signInGoogle]
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function AppStoreProvider({ children }: { children: ReactNode }) {
  return USE_SUPABASE
    ? <SupabaseProvider>{children}</SupabaseProvider>
    : <MockProvider>{children}</MockProvider>;
}

/** Resuelve una URL firmada para una foto de evidencia (solo modo Supabase). */
export async function resolveEvidencePhoto(path: string): Promise<string> {
  if (!USE_SUPABASE) return path; // en mock ya es un dataURL
  return signedPhotoUrl(path);
}

export function useApp(): StoreCtx {
  const v = useContext(Ctx);
  if (!v) throw new Error("useApp must be used within AppStoreProvider");
  return v;
}
