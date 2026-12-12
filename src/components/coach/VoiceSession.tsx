"use client";
// Global live-voice session: survives tab navigation so the floating mini-pill keeps the coach in your ear.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Mic, MicOff, Radio, Square } from "lucide-react";
import type { ChannelSlug } from "@/lib/types";
import { useNexus } from "@/lib/store";
import { createRecognizer, speak, speechRecognitionSupported, stopSpeaking } from "@/lib/voice";
import { useCoachChat } from "./useCoachChat";

interface VoiceCtx {
  handsFree: boolean;
  listening: boolean;
  interim: string;
  error: string | null;
  supported: boolean;
  channel: ChannelSlug;
  setChannel: (c: ChannelSlug) => void;
  startHandsFree: () => void;
  stopHandsFree: () => void;
  pushToTalk: () => void;
  say: (text: string, tone?: "calm" | "hype") => Promise<void>;
  chat: ReturnType<typeof useCoachChat>;
}

const Ctx = createContext<VoiceCtx | null>(null);

export function VoiceSessionProvider({ children }: { children: ReactNode }) {
  const { state, isPro, openPaywall } = useNexus();
  const chat = useCoachChat();
  const [handsFree, setHandsFree] = useState(false);
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [channel, setChannel] = useState<ChannelSlug>("live-match-comms");
  const [supported, setSupported] = useState(false);
  const recRef = useRef<ReturnType<typeof createRecognizer>>(null);
  const sendRef = useRef(chat.send);
  sendRef.current = chat.send;
  const channelRef = useRef(channel);
  channelRef.current = channel;
  const handsFreeRef = useRef(false);
  handsFreeRef.current = handsFree;
  const prefs = useRef(state.profile);
  prefs.current = state.profile;

  useEffect(() => setSupported(speechRecognitionSupported()), []);

  const say = useCallback(async (text: string, tone: "calm" | "hype" = "calm") => {
    const p = prefs.current;
    if (!p.voice_enabled) return;
    await speak(text, { gender: p.voice_gender, accent: p.voice_accent, tone });
  }, []);

  const onFinal = useCallback(async (text: string) => {
    if (!text) return;
    setInterim("");
    // Pause the mic while the coach talks so it doesn't hear itself.
    recRef.current?.stop();
    const reply = await sendRef.current(channelRef.current, text);
    if (reply) {
      await new Promise<void>((resolve) => {
        const p = prefs.current;
        if (!p.voice_enabled) return resolve();
        void speak(reply, { gender: p.voice_gender, accent: p.voice_accent, onEnd: resolve });
        setTimeout(resolve, 45_000);
      });
    }
    if (handsFreeRef.current) recRef.current?.start();
  }, []);
  const build = useCallback(
    (continuous: boolean) =>
      createRecognizer({
        lang: prefs.current.voice_accent,
        continuous,
        onFinal: (t) => void onFinal(t),
        onInterim: setInterim,
        onState: setListening,
        onError: setError,
      }),
    [onFinal],
  );

  const gate = () => {
    if (!isPro) {
      openPaywall("voice");
      return false;
    }
    if (!speechRecognitionSupported()) {
      setError("Voice input isn't supported in this browser — use Chrome/Edge/Safari, or type below.");
      return false;
    }
    return true;
  };

  const startHandsFree = () => {
    if (!gate()) return;
    setError(null);
    recRef.current?.stop();
    recRef.current = build(true);
    setHandsFree(true);
    recRef.current?.start();
  };
  const stopHandsFree = () => {
    setHandsFree(false);
    recRef.current?.stop();
    recRef.current = null;
    stopSpeaking();
    setListening(false);
  };
  const pushToTalk = () => {
    if (!gate()) return;
    setError(null);
    if (listening) {
      recRef.current?.stop();
      return;
    }
    stopSpeaking();
    recRef.current = build(false);
    recRef.current?.start();
  };

  return (
    <Ctx.Provider value={{ handsFree, listening, interim, error, supported, channel, setChannel, startHandsFree, stopHandsFree, pushToTalk, say, chat }}>
      {children}
      <MiniPill />
    </Ctx.Provider>
  );
}

export function useVoice() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useVoice outside VoiceSessionProvider");
  return c;
}

function MiniPill() {
  const v = useContext(Ctx)!;
  const path = usePathname();
  if (!v.handsFree || path.startsWith("/coach")) return null;
  return (
    <div className="fixed bottom-20 right-3 z-50 flex items-center gap-1 rounded-full border border-lime/50 bg-surface/95 p-1 pl-3 shadow-xl backdrop-blur lg:bottom-6">
      <Link href="/coach" className="flex items-center gap-2 text-xs font-bold text-lime">
        <Radio size={14} className="pulse-dot" /> LIVE COACH
        {v.listening ? <Mic size={14} /> : <MicOff size={14} className="text-mute" />}
      </Link>
      <button onClick={v.stopHandsFree} aria-label="Stop live coach" className="ml-1 rounded-full bg-coral/20 p-2 text-coral"><Square size={12} /></button>
    </div>
  );
}
