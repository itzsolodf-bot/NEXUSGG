"use client";
import { useState } from "react";
import { PlusCircle, Skull, Timer, X } from "lucide-react";
import { useNexus } from "@/lib/store";
import { Button, Card, useToast } from "@/components/ui/primitives";
import { useNow } from "@/components/ui/useNow";
import { MatchLogSheet } from "./MatchLogSheet";
import { recentForm } from "@/lib/fortnite-engine/core";

export function QuickLogBar() {
  const { state, registerDeath, startCooldown, clearCooldown } = useNexus();
  const [open, setOpen] = useState(false);
  const now = useNow(1000);
  const toast = useToast();
  const ends = state.tilt.cooldownEndsAt ? new Date(state.tilt.cooldownEndsAt).getTime() : 0;
  const left = Math.max(0, ends - now);
  const inWindow = state.tilt.recentDeaths.filter((t) => now - new Date(t).getTime() <= 20 * 60_000).length;
  const form = recentForm(state.matches);

  const death = () => {
    const r = registerDeath();
    toast.show(r.triggered ? "3 deaths in 20 min — 40-min Tilt & ELO cooldown started" : `Death logged (${r.inWindow}/3 in 20 min)`);
  };

  if (left > 0) {
    const mm = Math.floor(left / 60000), ss = Math.floor((left % 60000) / 1000);
    const pct = 100 - (left / (40 * 60_000)) * 100;
    return (
      <Card className="border-coral/40">
        <div className="flex items-center justify-between">
          <div>
            <div className="hud-title flex items-center gap-2 text-coral"><Timer size={16} /> Tilt & ELO Cooldown</div>
            <p className="text-xs text-mute">Step away. Water, stretch, reset. Lobbies cool down too.</p>
          </div>
          <button onClick={clearCooldown} className="rounded-full bg-pill p-2 text-mute" aria-label="End cooldown"><X size={14} /></button>
        </div>
        <div className="hud-title my-3 text-center text-6xl tabular-nums text-white">{mm}:{String(ss).padStart(2, "0")}</div>
        <div className="h-2 overflow-hidden rounded-full bg-pill"><div className="h-full bg-coral" style={{ width: `${pct}%` }} /></div>
      </Card>
    );
  }

  return (
    <Card>
      <div className="grid grid-cols-[1fr_auto] items-center gap-2">
        <Button size="lg" onClick={() => setOpen(true)}><PlusCircle size={18} /> Log Match / Cup</Button>
        <Button size="lg" variant="danger" onClick={death} aria-label="Quick death"><Skull size={18} /> {inWindow}/3</Button>
      </div>
      <div className="mt-3 flex items-center justify-between text-xs text-mute">
        <span>Last 10: avg #{form.avgPlacement || "–"} · {form.avgElims} elims · {form.top10} top-10s</span>
        <button onClick={() => startCooldown(40)} className="font-semibold text-coral">Start 40-min break</button>
      </div>
      <MatchLogSheet open={open} onClose={() => setOpen(false)} onLogged={(m) => toast.show(`Logged ${m.mode} #${m.placement} — Coach memory updated`)} />
      {toast.node}
    </Card>
  );
}
