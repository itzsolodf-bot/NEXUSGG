"use client";
import { useState } from "react";
import { Check, Clock, Trophy } from "lucide-react";
import { useNexus } from "@/lib/store";
import { addMin, dailyBlocks, isoDate, PILLAR_META, queueWindows } from "@/lib/fortnite-engine/core";
import { Button, Card, Field, Input, useToast } from "@/components/ui/primitives";
import { useNow } from "@/components/ui/useNow";

const toTime = (d: Date) => d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

export function DayView() {
  const { state, logGrind } = useNexus();
  const toast = useToast();
  const [start, setStart] = useState("16:00");
  const [cupStart, setCupStart] = useState("18:00");
  const [cupClose, setCupClose] = useState("21:00");
  const now = useNow(15000);
  const blocks = dailyBlocks(state.profile.daily_available_hours);
  const today = isoDate();
  const loggedPillars = new Set(state.grind.filter((g) => g.log_date === today).map((g) => g.pillar));

  const at = (hhmm: string) => {
    const [h, m] = hhmm.split(":").map(Number);
    const d = new Date();
    d.setHours(h || 0, m || 0, 0, 0);
    return d;
  };
  let cursor = at(start);
  const timeline = blocks.map((b) => {
    const from = cursor;
    cursor = addMin(cursor, b.minutes);
    return { ...b, from, to: cursor };
  });
  const windows = queueWindows(at(cupStart), at(cupClose));

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card title={<><Clock size={16} className="text-lime" /> Today · {state.profile.daily_available_hours}h plan</>} action={<Input type="time" value={start} onChange={(e) => setStart(e.target.value)} className="!w-32 !py-1.5" aria-label="Session start" />}>
        <ol className="space-y-2">
          {timeline.map((b) => {
            const live = now >= b.from.getTime() && now < b.to.getTime();
            const done = loggedPillars.has(b.pillar);
            return (
              <li key={b.label} className="flex items-center gap-3 rounded-xl bg-pill/70 p-3" style={{ borderLeft: `4px solid ${PILLAR_META[b.pillar].color}`, boxShadow: live ? "0 0 0 1px #B8F83B" : undefined }}>
                <div className="w-20 shrink-0 text-xs text-mute">{toTime(b.from)}<br />{toTime(b.to)}</div>
                <div className="min-w-0 flex-1">
                  <div className="font-semibold text-white">{b.label} {live && <span className="ml-1 text-[10px] font-bold text-lime">● LIVE</span>}</div>
                  <div className="text-xs text-mute">{b.detail}</div>
                </div>
                <Button size="sm" variant={done ? "pill" : "lime"} onClick={() => { logGrind({ pillar: b.pillar, minutes: b.minutes }); toast.show(`${b.label} logged`); }}>
                  <Check size={14} /> {done ? "+" : "Log"}
                </Button>
              </li>
            );
          })}
        </ol>
        <p className="mt-3 text-xs text-mute">Rule: max <b className="text-white">3 games per hour</b> in the Ranked block. Change daily hours in Settings.</p>
      </Card>
      <Card title={<><Trophy size={16} className="text-gold" /> Tournament Queue Timing</>}>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Cup opens"><Input type="time" value={cupStart} onChange={(e) => setCupStart(e.target.value)} /></Field>
          <Field label="Queues close"><Input type="time" value={cupClose} onChange={(e) => setCupClose(e.target.value)} /></Field>
        </div>
        <div className="mt-3 space-y-2">
          {windows.map((w) => {
            const mins = Math.round((w.at.getTime() - now) / 60000);
            return (
              <div key={w.key} className="flex items-center justify-between rounded-xl bg-pill/70 p-3">
                <div>
                  <div className="font-semibold text-white">{w.label}</div>
                  <div className="text-xs text-mute">{w.note}</div>
                </div>
                <div className="text-right">
                  <div className="hud-title text-lg text-lime">{w.from === w.to ? w.from : `${w.from}–${w.to}`}</div>
                  <div className="text-[11px] text-mute">{mins > 0 ? `in ${mins}m` : mins > -5 ? "NOW" : "passed"}</div>
                </div>
              </div>
            );
          })}
        </div>
        <p className="mt-3 rounded-lg bg-storm/10 p-3 text-xs text-white">Died early off spawn? <b>Wait 30 minutes</b> before re-queueing to drop into lower-point ELO lobbies. Final game = <b className="text-gold">greed</b>.</p>
      </Card>
      {toast.node}
    </div>
  );
}
