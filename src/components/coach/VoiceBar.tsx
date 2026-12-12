"use client";
import { useState } from "react";
import { Mic, MicOff, Radio, Volume2, Zap, RotateCcw, CloudLightning, Flame, ChevronDown } from "lucide-react";
import type { VoiceAccent, VoiceGender } from "@/lib/types";
import { useNexus } from "@/lib/store";
import { liveScript } from "@/lib/fortnite-engine/coach-sim";
import { Button, Select, cx } from "@/components/ui/primitives";
import { useVoice } from "./VoiceSession";
import { StormTimer } from "./StormTimer";

const ACCENTS: { value: VoiceAccent; label: string }[] = [
  { value: "en-US", label: "🇺🇸 English (US)" },
  { value: "en-GB", label: "🇬🇧 English (UK)" },
  { value: "es-MX", label: "🇲🇽 Español (LATAM)" },
  { value: "es-ES", label: "🇪🇸 Español (España)" },
];
const TEST: Record<VoiceAccent, string> = {
  "en-US": "Nexus Coach online. One focus. Slow, accurate, one hundred percent aware.",
  "en-GB": "Nexus Coach online. One focus today. Calm, accurate, fully aware.",
  "es-MX": "Nexus Coach en línea. Un solo enfoque. Lento, preciso, cien por ciento atento.",
  "es-ES": "Nexus Coach en línea. Un único objetivo hoy. Tranquilo, preciso y atento.",
};

export function VoiceBar() {
  const { state, updateProfile, isPro, openPaywall, startCooldown } = useNexus();
  const v = useVoice();
  const p = state.profile;
  const [expanded, setExpanded] = useState(false);
  const [storm, setStorm] = useState(false);

  const trigger = async (mode: "briefing" | "reset" | "storm" | "greed") => {
    if (!isPro) return openPaywall("voice");
    if (mode === "storm") {
      setStorm(true);
      setExpanded(true);
      return void v.say(liveScript("storm", state));
    }
    const cooling = Boolean(state.tilt.cooldownEndsAt && new Date(state.tilt.cooldownEndsAt).getTime() > Date.now());
    const recent = state.tilt.recentDeaths.filter((t) => Date.now() - new Date(t).getTime() <= 20 * 60_000).length;
    if (mode === "reset" && recent >= 3 && !cooling) startCooldown(40);
    const channel = mode === "briefing" ? "pre-game-briefing" : "live-match-comms";
    v.setChannel(channel);
    const prompt = {
      briefing: "Brief me for today's session in under 80 words: single focus, warm-up and drop-map reminder.",
      reset: `Between-game reset in under 50 words. Calm and tactical. ${cooling ? "I'm in the 40-minute tilt cooldown right now — tell me to use it well." : `Deaths in the last 20 minutes: ${recent}/3.`}`,
      greed: "FINAL GAME of the cup. Give me a high-conviction final-game greed callout in under 45 words.",
    }[mode];
    const reply = await v.chat.send(channel, prompt, { tone: mode === "greed" ? "hype" : "calm", silentUser: true });
    await v.say(reply || liveScript(mode, state), mode === "greed" ? "hype" : "calm");
  };

  return (
    <div className="rounded-2xl border border-line bg-surface p-3">
      <div className="flex items-center gap-2">
        <button
          onClick={v.handsFree ? v.stopHandsFree : v.startHandsFree}
          className={cx("flex h-11 items-center gap-2 rounded-xl px-3 text-sm font-bold", v.handsFree ? "bg-lime text-canvas" : "bg-pill text-white")}
        >
          <Radio size={16} className={v.handsFree ? "pulse-dot" : ""} /> {v.handsFree ? "LIVE" : "Hands-free"}
        </button>
        <button
          onClick={v.pushToTalk}
          aria-label="Push to talk"
          className={cx("flex h-11 w-11 items-center justify-center rounded-xl", v.listening ? "bg-coral text-canvas" : "bg-pill text-white")}
        >
          {v.listening ? <Mic size={18} /> : <MicOff size={18} />}
        </button>
        <div className="min-w-0 flex-1 truncate text-xs text-mute">
          {v.interim ? <span className="text-white">“{v.interim}”</span> : v.error ?? (v.listening ? "Listening…" : `Voice: ${p.voice_gender} · ${p.voice_accent}${isPro ? "" : " · Pro"}`)}
        </div>
        <button onClick={() => setExpanded((e) => !e)} className="rounded-lg bg-pill p-2 text-mute" aria-label="Voice settings">
          <ChevronDown size={16} className={cx("transition", expanded && "rotate-180")} />
        </button>
      </div>

      <div className="no-scrollbar mt-2 flex gap-1.5 overflow-x-auto">
        {[
          { m: "briefing" as const, label: "Pre-Game Briefing", icon: Zap },
          { m: "reset" as const, label: "Between-Game Reset", icon: RotateCcw },
          { m: "storm" as const, label: "Storm & Zone Timer", icon: CloudLightning },
          { m: "greed" as const, label: "Final Game Greed", icon: Flame },
        ].map(({ m, label, icon: Icon }) => (
          <button key={m} onClick={() => trigger(m)} className="flex shrink-0 items-center gap-1.5 rounded-full bg-pill px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#2b2f38]">
            <Icon size={13} className={m === "greed" ? "text-gold" : m === "storm" ? "text-storm" : "text-lime"} /> {label}
          </button>
        ))}
      </div>

      {expanded && (
        <div className="mt-3 grid gap-2 border-t border-line pt-3 sm:grid-cols-[auto_1fr_auto]">
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-pill p-1">
            {(["male", "female"] as VoiceGender[]).map((g) => (
              <button key={g} onClick={() => updateProfile({ voice_gender: g })} className={cx("rounded-lg px-3 py-1.5 text-xs font-bold capitalize", p.voice_gender === g ? "bg-lime text-canvas" : "text-mute")}>{g}</button>
            ))}
          </div>
          <Select value={p.voice_accent} onChange={(e) => updateProfile({ voice_accent: e.target.value as VoiceAccent })} className="!py-2">
            {ACCENTS.map((a) => <option key={a.value} value={a.value}>{a.label}</option>)}
          </Select>
          <Button variant="pill" onClick={() => v.say(TEST[p.voice_accent])}><Volume2 size={16} /> Test Voice</Button>
        </div>
      )}
      {storm && <StormTimer onClose={() => setStorm(false)} />}
    </div>
  );
}
