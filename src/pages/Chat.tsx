import { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Send, Lock, ChevronLeft, Sparkles } from "lucide-react";
import { useApp } from "../store/AppStore";
import { Avatar } from "../components/Avatar";
import { getCampus } from "../lib/campus";
import { evaluateProximity } from "../lib/geo";
import { genderCompatible } from "../lib/genderMatch";
import { threadKey } from "../lib/db";
import { useChatRealtime } from "../lib/useChatRealtime";

export default function Chat() {
  const { userId } = useParams();
  const { self, state, dispatch, t, lang } = useApp();
  const nav = useNavigate();
  const [text, setText] = useState("");
  const meId = self?.id ?? "self";

  const other = state.db.users.find((u) => u.id === userId);
  const campus = getCampus(state.session.campus!);

  const prox = useMemo(() => {
    if (!self || !other) return null;
    return evaluateProximity(self.coords, campus.coords, other.coords);
  }, [self, other, campus.coords]);

  // Chat en tiempo real (Supabase). En mock devuelve null y se usa el store.
  const liveMessages = useChatRealtime(meId, userId);

  if (!other) return <div className="p-6 text-center text-slate-500">—</div>;

  // Gate por proximidad y por preferencia de género
  const genderOk = self ? genderCompatible(self, other) : true;
  if (!prox?.unlocked || !genderOk) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 p-8 text-center">
        <div className="grid h-16 w-16 place-items-center rounded-full bg-slate-100 text-slate-400">
          <Lock size={30} />
        </div>
        <h2 className="text-lg font-bold text-slate-700">{t("locked")}</h2>
        <p className="text-sm text-slate-500">{t("lockedByProximity")}</p>
        <button className="btn-ghost" onClick={() => nav("/mapa")}>{t("back")}</button>
      </div>
    );
  }

  const key = threadKey(meId, other.id);
  const thread = (liveMessages ?? state.db.messages.filter((m) => m.threadKey === key))
    .slice()
    .sort((a, b) => a.ts.localeCompare(b.ts));

  const presets = lang === "es"
    ? ["¡Hola! ¿Vas rumbo al campus?", "¿A qué hora sales?", "Te queda de pasada mi casa.", "¿Cuántos lugares tienes?"]
    : ["Hi! Heading to campus?", "What time do you leave?", "My place is on your way.", "How many seats do you have?"];

  const send = (msg: string) => {
    const txt = msg.trim();
    if (!txt) return;
    dispatch({ type: "SEND_MESSAGE", toId: other.id, text: txt });
    setText("");
  };

  return (
    <div className="flex h-full flex-col bg-slate-50">
      {/* header -> profile */}
      <button
        onClick={() => nav(`/perfil/${other.id}`)}
        className="flex items-center gap-2 border-b border-slate-200 bg-white px-3 py-2.5 text-left"
      >
        <ChevronLeft size={20} className="text-slate-400" onClick={(e) => { e.stopPropagation(); nav("/mapa"); }} />
        <Avatar name={other.name} hue={other.avatarHue} size={36} />
        <div className="flex-1">
          <div className="font-bold text-slate-800">{other.name}</div>
          <div className="text-[11px] text-emerald-600">{t("viewProfile")} ›</div>
        </div>
      </button>

      {/* messages */}
      <div className="scroll-area flex-1 space-y-2 p-4">
        {thread.length === 0 && (
          <div className="text-center text-xs text-slate-400">{t("unlocked")} · {Math.round(prox.distanceM)} m</div>
        )}
        {thread.map((m) => {
          const mine = m.fromId === meId;
          return (
            <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[75%] rounded-2xl px-3.5 py-2 text-sm ${
                mine ? "bg-tec text-white" : "bg-white text-slate-800 ring-1 ring-slate-100"
              }`}>
                {m.text}
              </div>
            </div>
          );
        })}
      </div>

      {/* presets */}
      <div className="border-t border-slate-200 bg-white px-3 pt-2">
        <div className="mb-2 flex items-center gap-1 text-[11px] font-bold text-slate-400">
          <Sparkles size={12} /> {t("presetMsgs")}
        </div>
        <div className="flex gap-2 overflow-x-auto pb-2">
          {presets.map((p) => (
            <button
              key={p}
              onClick={() => send(p)}
              className="shrink-0 rounded-full bg-tec/10 px-3 py-1.5 text-xs font-semibold text-tec"
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {/* open message */}
      <div className="flex items-center gap-2 border-t border-slate-200 bg-white p-3">
        <input
          className="input"
          placeholder={t("openMsg")}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && send(text)}
        />
        <button className="btn-primary px-3" onClick={() => send(text)}>
          <Send size={16} />
        </button>
      </div>
    </div>
  );
}
