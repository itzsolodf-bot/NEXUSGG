"use client";
import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Hash, Menu, Send, Loader2, Brain, Volume2, Trash2, Film, X, BookOpen } from "lucide-react";
import type { ChannelSlug, CoachMessage } from "@/lib/types";
import { useNexus, FREE_DAILY_AI } from "@/lib/store";
import { Avatar, Badge, Button, Portal, cx } from "@/components/ui/primitives";
import { MatchLogSheet } from "@/components/hud/MatchLogSheet";
import { Markdown } from "./Markdown";
import { VoiceBar } from "./VoiceBar";
import { useVoice } from "./VoiceSession";

export const CHANNELS: { slug: ChannelSlug; title: string; desc: string; starters: string[] }[] = [
  { slug: "pre-game-briefing", title: "pre-game-briefing", desc: "Single focus · warm-up · drop plan · cup game plan", starters: ["Brief me for today", "Did I finish my warm-up?", "Pre-cup game plan for tonight"] },
  { slug: "live-match-comms", title: "live-match-comms", desc: "Between-game resets · queue timing · final-game greed", starters: ["Died 3rd off spawn, reset me", "When do I queue my last game?", "Final game — hype me"] },
  { slug: "vod-review-room", title: "vod-review-room", desc: "Clips · 10s-before-death logs · drill assignment", starters: ["Review my last death", "I keep healing in the box I got tagged in", "Why do I lose right-hand window fights?"] },
  { slug: "pro-strats-lab", title: "pro-strats-lab", desc: "6 Pillars · Fighting Iceberg deep Q&A", starters: ["How do I blind-spot height without getting sprayed front-side?", "Explain Storm Sickness timing for zone 2–5 dead-side rotates", "Teach me X-peeking"] },
  { slug: "duo-trio-war-room", title: "duo-trio-war-room", desc: "Combined stats · role balance · carry plan", starters: ["How do we balance roles?", "How should the higher-PR player carry?", "Plan our shared drop"] },
];

export function WarRoom() {
  const { state, isPro, aiRemaining, clearChannel, patchMessage, openPaywall } = useNexus();
  const voice = useVoice();
  const { send, streaming, engine } = voice.chat;
  const [channel, setChannelLocal] = useState<ChannelSlug>("pre-game-briefing");
  const [drawer, setDrawer] = useState(false);
  const [text, setText] = useState("");
  const [vodOpen, setVodOpen] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const msgs = state.messages.filter((m) => m.channel === channel);
  const meta = CHANNELS.find((c) => c.slug === channel)!;
  const mem = state.memory;

  const setChannel = (c: ChannelSlug) => {
    setChannelLocal(c);
    voice.setChannel(c);
    setDrawer(false);
  };

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [msgs.length, msgs[msgs.length - 1]?.content.length]);

  const submit = async (t = text) => {
    const v = t.trim();
    if (!v || streaming) return;
    setText("");
    await send(channel, v);
  };

  const replay = (m: CoachMessage) => {
    void voice.say(m.content);
    patchMessage(m.id, { voice_audio_played: true }, true);
  };

  const ChannelList = (
    <div className="flex h-full flex-col">
      <div className="border-b border-line p-4">
        <div className="hud-title text-sm text-white">NEXUS WAR ROOM • AI ANALYST</div>
        <div className="mt-1 flex items-center gap-1.5 text-[11px] font-semibold text-lime">
          <span className="pulse-dot h-2 w-2 rounded-full bg-lime" /> ONLINE — ANALYZING 24/7 (Cycle #{mem.evolution_cycle_count})
        </div>
      </div>
      <div className="flex-1 space-y-0.5 overflow-y-auto p-2">
        <div className="px-2 pb-1 pt-2 text-[10px] font-bold uppercase tracking-wider text-mute">Text channels</div>
        {CHANNELS.map((c) => {
          const unread = state.messages.filter((m) => m.channel === c.slug).length;
          return (
            <button key={c.slug} onClick={() => setChannel(c.slug)} className={cx("flex w-full items-center gap-1.5 rounded-lg px-2 py-2 text-left text-sm", channel === c.slug ? "bg-pill font-semibold text-white" : "text-mute hover:bg-pill/60 hover:text-white")}>
              <Hash size={16} className="shrink-0 opacity-70" /> <span className="truncate">{c.title}</span>
              {unread > 0 && channel !== c.slug && <span className="ml-auto rounded-full bg-pill px-1.5 text-[10px]">{unread}</span>}
            </button>
          );
        })}
      </div>
      <div className="border-t border-line p-3">
        <div className="mb-1 text-[10px] font-bold uppercase tracking-wider text-mute">Coach memory</div>
        <div className="flex flex-wrap gap-1">
          {mem.recurring_leaks.slice(0, 3).map((l) => <Badge key={l.tag} color="#FB7185">{l.tag} {l.share}%</Badge>)}
          {mem.mastered_skills.slice(0, 3).map((s) => <Badge key={s} color="#B8F83B">✓ {s}</Badge>)}
          {!mem.recurring_leaks.length && !mem.mastered_skills.length && <span className="text-[11px] text-mute">Log matches to train the Coach.</span>}
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-3">
      <VoiceBar />

      {/* Background synthesis banner */}
      <div className="relative overflow-hidden rounded-2xl border border-storm/30 bg-gradient-to-r from-storm/15 via-surface to-cyan/10 p-3">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-storm"><Brain size={14} /> Coach Intelligence & Background Synthesis</div>
        <p className="mt-1 text-sm text-white">
          {mem.synthesis_notes.length ? mem.synthesis_notes.join(" • ") : "Waiting for telemetry — log a match, a grind block or a VOD and the Coach evolves instantly."}
        </p>
        {mem.last_evolved_at && <p className="mt-1 text-[11px] text-mute">Last evolved {new Date(mem.last_evolved_at).toLocaleString()} · Weekly directive: <span className="text-lime">{mem.active_weekly_directive}</span></p>}
      </div>

      <div className="grid h-[calc(100dvh-330px)] min-h-[460px] grid-cols-1 overflow-hidden rounded-2xl border border-line bg-surface lg:h-[calc(100dvh-300px)] lg:grid-cols-[260px_1fr]">
        <aside className="hidden border-r border-line bg-canvas/40 lg:block">{ChannelList}</aside>

        <Portal>
        <AnimatePresence>
          {drawer && (
            <motion.div className="fixed inset-0 z-50 bg-black/60 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setDrawer(false)}>
              <motion.aside onClick={(e) => e.stopPropagation()} initial={{ x: -280 }} animate={{ x: 0 }} exit={{ x: -280 }} className="h-full w-72 border-r border-line bg-surface">
                <button className="absolute right-3 top-3 rounded-full bg-pill p-2 text-mute" onClick={() => setDrawer(false)} aria-label="Close channels"><X size={14} /></button>
                {ChannelList}
              </motion.aside>
            </motion.div>
          )}
        </AnimatePresence>
        </Portal>

        <div className="flex min-h-0 min-w-0 flex-col">
          <header className="flex items-center gap-2 border-b border-line px-3 py-2.5">
            <button className="rounded-lg bg-pill p-2 text-white lg:hidden" onClick={() => setDrawer(true)} aria-label="Channels"><Menu size={16} /></button>
            <Hash size={18} className="text-mute" />
            <div className="min-w-0 flex-1">
              <div className="truncate font-bold text-white">{meta.title}</div>
              <div className="truncate text-[11px] text-mute">{meta.desc}</div>
            </div>
            {engine && <Badge color={engine === "claude" ? "#38BDF8" : "#A855F7"}>{engine === "claude" ? "LIVE AI" : "SIM ENGINE"}</Badge>}
            {channel === "vod-review-room" && <Button size="sm" variant="pill" onClick={() => (isPro ? setVodOpen(true) : openPaywall("vod"))}><Film size={14} /> Clip</Button>}
            <button onClick={() => clearChannel(channel)} className="rounded-lg p-2 text-mute hover:text-coral" aria-label="Clear channel"><Trash2 size={15} /></button>
          </header>

          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-3 py-4">
            {!msgs.length && (
              <div className="py-6 text-center">
                <Hash size={36} className="mx-auto text-mute" />
                <div className="hud-title mt-2 text-xl text-white">Welcome to #{meta.title}</div>
                <p className="text-sm text-mute">{meta.desc}</p>
              </div>
            )}
            {msgs.map((m) => (
              <div key={m.id} className="flex gap-3">
                {m.sender === "nexus_coach" ? (
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-lime text-canvas"><Brain size={20} /></div>
                ) : (
                  <Avatar src={state.profile.equipped_skin_image} name={state.profile.display_name} size={40} ring="#242730" />
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline gap-2">
                    <span className={cx("text-sm font-bold", m.sender === "nexus_coach" ? "text-lime" : "text-white")}>{m.sender === "nexus_coach" ? "NEXUS COACH" : state.profile.display_name}</span>
                    {m.sender === "nexus_coach" && <span className="rounded bg-lime/20 px-1 text-[9px] font-bold text-lime">AI</span>}
                    <span className="text-[10px] text-mute">{new Date(m.created_at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</span>
                    {m.sender === "nexus_coach" && m.content && (
                      <button onClick={() => replay(m)} className="text-mute hover:text-lime" aria-label="Play voice"><Volume2 size={13} /></button>
                    )}
                  </div>
                  {m.content ? <Markdown text={m.content} /> : <Loader2 size={16} className="mt-1 animate-spin text-mute" />}
                  {m.structured_playbook_card && (
                    <div className="mt-2 rounded-xl border-l-4 border-lime bg-pill/70 p-3">
                      <div className="flex items-center gap-2 text-xs font-bold uppercase text-lime"><BookOpen size={13} /> Playbook · {m.structured_playbook_card.tag ?? "Drill"}</div>
                      <div className="mt-1 font-bold text-white">{m.structured_playbook_card.title}</div>
                      <div className="text-xs text-mute">Focus: {m.structured_playbook_card.focus}</div>
                      <ol className="mt-2 space-y-1">
                        {m.structured_playbook_card.steps.map((s, i) => (
                          <li key={i} className="flex gap-2 text-sm text-white"><span className="hud-title text-lime">{i + 1}</span>{s}</li>
                        ))}
                      </ol>
                      {m.structured_playbook_card.drill && <div className="mt-2 rounded-lg bg-canvas px-2 py-1.5 text-xs text-cyan">Drill: {m.structured_playbook_card.drill}</div>}
                    </div>
                  )}
                </div>
              </div>
            ))}
            <div ref={endRef} />
          </div>

          <div className="border-t border-line p-3">
            <div className="no-scrollbar mb-2 flex gap-1.5 overflow-x-auto">
              {meta.starters.map((s) => (
                <button key={s} onClick={() => submit(s)} disabled={!!streaming} className="shrink-0 rounded-full border border-line px-3 py-1 text-xs text-mute hover:border-lime/50 hover:text-white">{s}</button>
              ))}
            </div>
            <form onSubmit={(e) => { e.preventDefault(); void submit(); }} className="flex items-center gap-2 rounded-xl bg-pill px-3">
              <input value={text} onChange={(e) => setText(e.target.value)} placeholder={`Message #${meta.title}`} className="h-12 flex-1 bg-transparent text-white outline-none placeholder:text-mute" />
              <button type="submit" disabled={!text.trim() || !!streaming} className="rounded-lg bg-lime p-2 text-canvas disabled:opacity-30" aria-label="Send">
                {streaming ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
              </button>
            </form>
            {!isPro && <p className="mt-1.5 text-center text-[11px] text-mute">{Number.isFinite(aiRemaining) ? `${aiRemaining}/${FREE_DAILY_AI}` : "∞"} free Coach messages left today · <button onClick={() => openPaywall("ai_limit")} className="font-semibold text-lime">Go unlimited</button></p>}
          </div>
        </div>
      </div>
      <MatchLogSheet open={vodOpen} onClose={() => setVodOpen(false)} withVod onLogged={(m) => {
        const a = m.ai_vod_analysis;
        void send("vod-review-room", a
          ? `I just logged a ${m.mode} death (#${m.placement}). Analyzer found primary leak "${a.primary_leak}". Timestamps: ${a.timestamps.map((t) => `${t.t} ${t.note}`).join("; ")}. Break it down and confirm my drill.`
          : `Review my ${m.mode} death (#${m.placement}). Tags: ${m.mistake_tags.join(", ") || "none"}. 10s before death: ${m.root_cause_10s_before_death || "not described"}.`);
      }} />
    </div>
  );
}
