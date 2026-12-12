"use client";
import { useCallback, useState } from "react";
import type { ChannelSlug, NexusState, PlaybookCard } from "@/lib/types";
import { useNexus } from "@/lib/store";
import { isoDate, addDays } from "@/lib/fortnite-engine/core";

export function trimContext(s: NexusState) {
  const weekAgo = isoDate(addDays(new Date(), -14));
  return {
    profile: s.profile,
    stats: s.stats.slice(0, 2),
    matches: s.matches.slice(0, 20).map((m) => ({ ...m, ai_vod_analysis: null })),
    grind: s.grind.filter((g) => g.log_date >= weekAgo),
    memory: s.memory,
    hardware: s.hardware,
    prEvents: s.prEvents.slice(0, 6),
    rosters: s.rosters.slice(0, 1),
    squadConnections: s.squadConnections.slice(0, 6),
  };
}

export function splitPlaybook(text: string): { body: string; card: PlaybookCard | null } {
  const m = text.match(/```playbook\s*([\s\S]*?)```/);
  if (!m) return { body: text.replace(/```playbook[\s\S]*$/, "").trim(), card: null };
  let card: PlaybookCard | null = null;
  try {
    const parsed = JSON.parse(m[1]);
    if (parsed && typeof parsed.title === "string" && Array.isArray(parsed.steps)) card = parsed;
  } catch { /* partial while streaming */ }
  return { body: text.replace(m[0], "").trim(), card };
}

export function useCoachChat() {
  const { state, addMessage, patchMessage, consumeAi, openPaywall } = useNexus();
  const [streaming, setStreaming] = useState<ChannelSlug | null>(null);
  const [engine, setEngine] = useState<string | null>(null);

  const send = useCallback(
    async (channel: ChannelSlug, text: string, opts: { tone?: "calm" | "hype"; silentUser?: boolean } = {}): Promise<string | null> => {
      if (!consumeAi()) return null;
      const history = state.messages
        .filter((m) => m.channel === channel)
        .slice(-14)
        .map((m) => ({ role: m.sender === "user" ? ("user" as const) : ("assistant" as const), content: m.content }));
      if (!opts.silentUser) addMessage({ channel, sender: "user", content: text, voice_audio_played: false, structured_playbook_card: null });
      const reply = addMessage({ channel, sender: "nexus_coach", content: "", voice_audio_played: false, structured_playbook_card: null });
      setStreaming(channel);
      let full = "";
      try {
        const res = await fetch("/api/coach/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ channel, messages: [...history, { role: "user", content: text }], context: trimContext(state), accent: state.profile.voice_accent, tone: opts.tone }),
        });
        if (res.status === 402) {
          patchMessage(reply.id, { content: "You've hit today's 3 free Coach messages. Upgrade to **Nexus Pro** for unlimited 24/7 coaching." }, true);
          openPaywall("ai_limit");
          return null;
        }
        setEngine(res.headers.get("X-Nexus-Engine"));
        const reader = res.body?.getReader();
        const dec = new TextDecoder();
        if (reader) {
          for (;;) {
            const { done, value } = await reader.read();
            if (done) break;
            full += dec.decode(value, { stream: true });
            patchMessage(reply.id, { content: splitPlaybook(full).body });
          }
        }
      } catch {
        full = full || "Connection dropped — I'm still here. Try again in a second.";
      }
      const { body, card } = splitPlaybook(full);
      patchMessage(reply.id, { content: body, structured_playbook_card: card }, true);
      setStreaming(null);
      return body;
    },
    [state, addMessage, patchMessage, consumeAi, openPaywall],
  );

  return { send, streaming, engine };
}
