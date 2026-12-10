import { useEffect, useState } from "react";
import { supabase, USE_SUPABASE } from "./supabase";
import { threadKey } from "./db";
import { messageToDomain, type MessageRow } from "./mappers";
import type { Message } from "./types";

/**
 * Chat en tiempo real con Supabase.
 * - Carga el historial del hilo (meId ↔ otherId).
 * - Se suscribe a nuevos mensajes vía Realtime y los agrega al vuelo.
 *
 * En modo mock devuelve null para que el Chat use el estado local del store.
 *
 * Requiere activar Realtime para la tabla `messages` en Supabase:
 *   Database → Replication → habilitar `messages`
 *   (o Table Editor → messages → Realtime: ON).
 */
export function useChatRealtime(meId: string, otherId: string | undefined): Message[] | null {
  const [messages, setMessages] = useState<Message[]>([]);

  useEffect(() => {
    if (!USE_SUPABASE || !supabase || !otherId) return;
    const key = threadKey(meId, otherId);
    let active = true;

    // 1) historial
    (async () => {
      const { data } = await supabase!
        .from("messages")
        .select("*")
        .eq("thread_key", key)
        .order("created_at", { ascending: true });
      if (active && data) setMessages((data as MessageRow[]).map(messageToDomain));
    })();

    // 2) suscripción a inserts de este hilo
    const channel = supabase
      .channel(`chat:${key}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages", filter: `thread_key=eq.${key}` },
        (payload) => {
          const row = payload.new as MessageRow;
          setMessages((prev) =>
            prev.some((m) => m.id === row.id) ? prev : [...prev, messageToDomain(row)]
          );
        }
      )
      .subscribe();

    return () => {
      active = false;
      supabase!.removeChannel(channel);
    };
  }, [meId, otherId]);

  return USE_SUPABASE ? messages : null;
}
