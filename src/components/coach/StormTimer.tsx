"use client";
import { useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw, X, Compass } from "lucide-react";
import { stormState, STORM_THRESHOLDS } from "@/lib/fortnite-engine/core";
import { Button, cx } from "@/components/ui/primitives";
import { useVoice } from "./VoiceSession";

const DPS = [1, 2, 5, 8, 10];

/** Live Storm Sickness tracker (0 → 500 → 600 → 1000) + 2-second zone-swap countdown, with voice callouts. */
export function StormTimer({ onClose }: { onClose: () => void }) {
  const { say } = useVoice();
  const [total, setTotal] = useState(0);
  const [running, setRunning] = useState(false);
  const [dps, setDps] = useState(2);
  const [swap, setSwap] = useState<number | null>(null);
  const announced = useRef(new Set<number>());

  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setTotal((x) => Math.min(1000, x + dps * (x >= STORM_THRESHOLDS.triple ? 3 : 1))), 1000);
    return () => clearInterval(t);
  }, [running, dps]);

  useEffect(() => {
    const calls: [number, string][] = [
      [400, "One hundred until storm sickness warning."],
      [500, "Storm sickness warning. Five hundred damage."],
      [600, "Triple damage active. Get out of the storm now."],
      [900, "One hundred from elimination. Leave the storm."],
      [1000, "Storm sickness limit reached."],
    ];
    for (const [at, line] of calls) {
      if (total >= at && !announced.current.has(at)) {
        announced.current.add(at);
        void say(line);
      }
    }
    if (total >= 1000) setRunning(false);
  }, [total, say]);

  useEffect(() => {
    if (swap === null) return;
    if (swap === 10) void say("Zone swap in ten. Scout north, south, east, west.");
    if (swap === 2) void say("Swap window. Rotate now.");
    if (swap <= 0) {
      setSwap(null);
      return;
    }
    const t = setTimeout(() => setSwap((s) => (s === null ? null : s - 1)), 1000);
    return () => clearTimeout(t);
  }, [swap, say]);

  const st = stormState(total);
  const reset = () => { setTotal(0); setRunning(false); announced.current.clear(); };

  return (
    <div className="mt-3 rounded-xl border border-storm/40 bg-canvas p-3">
      <div className="flex items-center justify-between">
        <div className="hud-title text-sm text-storm">Storm Sickness Tracker</div>
        <button onClick={onClose} className="text-mute" aria-label="Close storm timer"><X size={16} /></button>
      </div>
      <div className="mt-2 flex items-end justify-between">
        <div className="hud-title text-5xl tabular-nums" style={{ color: st.color }}>{total}</div>
        <div className="text-right">
          <div className="text-xs font-bold" style={{ color: st.color }}>{st.label}</div>
          <div className="text-[11px] text-mute">500 warn · 600 3x · 1000 elim</div>
        </div>
      </div>
      <div className="relative mt-2 h-3 overflow-hidden rounded-full bg-pill">
        <div className="h-full transition-all" style={{ width: `${total / 10}%`, background: st.color }} />
        {[500, 600].map((m) => <span key={m} className="absolute top-0 h-full w-0.5 bg-white/60" style={{ left: `${m / 10}%` }} />)}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <Button size="sm" onClick={() => setRunning((r) => !r)} variant={running ? "pill" : "lime"}>{running ? <Pause size={14} /> : <Play size={14} />} {running ? "Pause" : "In storm"}</Button>
        {[10, 25, 50].map((n) => <Button key={n} size="sm" variant="pill" onClick={() => setTotal((x) => Math.min(1000, x + n))}>+{n}</Button>)}
        <Button size="sm" variant="ghost" onClick={reset}><RotateCcw size={14} /></Button>
      </div>
      <div className="mt-2 flex items-center gap-1 text-[11px] text-mute">
        Tick/s:
        {DPS.map((d) => <button key={d} onClick={() => setDps(d)} className={cx("rounded px-2 py-0.5 font-bold", dps === d ? "bg-storm text-canvas" : "bg-pill")}>{d}</button>)}
      </div>
      <div className="mt-3 flex items-center justify-between rounded-lg bg-pill/70 p-2">
        <div className="text-xs text-white"><Compass size={13} className="mr-1 inline text-cyan" /> Zone swap {swap !== null ? <b className={swap <= 2 ? "text-lime" : ""}>{swap <= 2 ? `GO — ${swap}s` : `in ${swap}s`}</b> : "countdown"}</div>
        <Button size="sm" variant="pill" onClick={() => setSwap(10)}>Start 10s</Button>
      </div>
    </div>
  );
}
