"use client";
// Voice engine: ElevenLabs neural voice via /api/coach/tts with automatic Web Speech fallback,
// plus a SpeechRecognition wrapper for push-to-talk and continuous hands-free mode.
import type { VoiceAccent, VoiceGender } from "./types";

export const stripMarkdown = (t: string) =>
  t
    .replace(/```[\s\S]*?```/g, "")
    .replace(/\*\*|__|\*|`|#+\s/g, "")
    .replace(/\[(.*?)\]\(.*?\)/g, "$1")
    .replace(/→/g, ", then ")
    .replace(/\s+/g, " ")
    .trim();

const FEMALE_HINTS = /(female|woman|samantha|victoria|karen|moira|tessa|serena|kate|susan|zira|hazel|libby|sonia|jenny|aria|monica|paulina|helena|laura|elvira|dalia|google uk english female|google español)/i;
const MALE_HINTS = /(male|man|daniel|alex|fred|oliver|arthur|george|ryan|guy|david|mark|james|jorge|diego|pablo|alvaro|raul|google uk english male)/i;

let currentAudio: HTMLAudioElement | null = null;

function pickVoice(lang: VoiceAccent, gender: VoiceGender): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  const exact = voices.filter((v) => v.lang.replace("_", "-").toLowerCase() === lang.toLowerCase());
  const family = voices.filter((v) => v.lang.toLowerCase().startsWith(lang.slice(0, 2)));
  const pool = exact.length ? exact : family;
  const hint = gender === "female" ? FEMALE_HINTS : MALE_HINTS;
  return pool.find((v) => hint.test(v.name)) ?? pool[0] ?? null;
}

export function stopSpeaking() {
  if (typeof window === "undefined") return;
  currentAudio?.pause();
  currentAudio = null;
  window.speechSynthesis?.cancel();
}

export interface SpeakOptions { gender: VoiceGender; accent: VoiceAccent; tone?: "calm" | "hype"; onEnd?: () => void }

export async function speak(text: string, opts: SpeakOptions): Promise<"neural" | "browser" | "none"> {
  const clean = stripMarkdown(text).slice(0, 900);
  if (!clean) return "none";
  stopSpeaking();
  try {
    const res = await fetch("/api/coach/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: clean, gender: opts.gender, accent: opts.accent, tone: opts.tone ?? "calm" }),
    });
    if (res.ok && res.status === 200 && res.headers.get("content-type")?.includes("audio")) {
      const blob = await res.blob();
      const audio = new Audio(URL.createObjectURL(blob));
      currentAudio = audio;
      audio.onended = () => opts.onEnd?.();
      await audio.play();
      return "neural";
    }
  } catch {
    /* fall through to browser voice */
  }
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    opts.onEnd?.();
    return "none";
  }
  const u = new SpeechSynthesisUtterance(clean);
  u.lang = opts.accent;
  const v = pickVoice(opts.accent, opts.gender);
  if (v) u.voice = v;
  u.rate = opts.tone === "hype" ? 1.12 : 1.0;
  u.pitch = opts.gender === "female" ? 1.1 : 0.9;
  u.onend = () => opts.onEnd?.();
  window.speechSynthesis.speak(u);
  return "browser";
}

/* ───────── Speech recognition ───────── */
interface SRResultEvent { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }
interface SR {
  lang: string; continuous: boolean; interimResults: boolean;
  onresult: ((e: SRResultEvent) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  start(): void; stop(): void; abort(): void;
}

export const speechRecognitionSupported = () =>
  typeof window !== "undefined" && ("SpeechRecognition" in window || "webkitSpeechRecognition" in window);

export function createRecognizer(opts: {
  lang: VoiceAccent;
  continuous: boolean;
  onFinal: (text: string) => void;
  onInterim?: (text: string) => void;
  onState?: (listening: boolean) => void;
  onError?: (msg: string) => void;
}) {
  if (!speechRecognitionSupported()) return null;
  const W = window as unknown as { SpeechRecognition?: new () => SR; webkitSpeechRecognition?: new () => SR };
  const Ctor = W.SpeechRecognition ?? W.webkitSpeechRecognition!;
  const rec = new Ctor();
  rec.lang = opts.lang;
  rec.continuous = opts.continuous;
  rec.interimResults = true;
  let wantOn = false;
  rec.onresult = (e) => {
    let interim = "";
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const r = e.results[i];
      if (r.isFinal) opts.onFinal(r[0].transcript.trim());
      else interim += r[0].transcript;
    }
    if (interim) opts.onInterim?.(interim);
  };
  rec.onerror = (e) => {
    if (e.error === "not-allowed") wantOn = false;
    opts.onError?.(e.error === "not-allowed" ? "Microphone permission denied" : `Mic error: ${e.error}`);
  };
  rec.onend = () => {
    if (wantOn && opts.continuous) {
      try {
        rec.start();
        return;
      } catch {
        /* restart race */
      }
    }
    opts.onState?.(false);
  };
  return {
    start() {
      wantOn = true;
      try {
        rec.start();
        opts.onState?.(true);
      } catch {
        /* already started */
      }
    },
    stop() {
      wantOn = false;
      rec.stop();
    },
  };
}
