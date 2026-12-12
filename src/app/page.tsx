"use client";
import Link from "next/link";
import { Activity, Brain, TrendingUp } from "lucide-react";
import { useNexus } from "@/lib/store";
import { IdentityStrip } from "@/components/hud/IdentityStrip";
import { GrindHeatmap } from "@/components/hud/GrindHeatmap";
import { FocusDirective } from "@/components/hud/FocusDirective";
import { QuickLogBar } from "@/components/hud/QuickLogBar";
import { Bar, Card } from "@/components/ui/primitives";
import { decayAlerts, nextMilestone, prBracket } from "@/lib/fortnite-engine/core";

export default function HomePage() {
  const { state } = useNexus();
  const pr = state.stats[0]?.current_pr ?? 0;
  const m = nextMilestone(pr);
  const alerts = decayAlerts(state.prEvents).slice(0, 2);
  return (
    <div className="space-y-4">
      <IdentityStrip />
      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-4">
          <GrindHeatmap />
        </div>
        <div className="space-y-4">
          <FocusDirective />
          <QuickLogBar />
          <Card title={<><TrendingUp size={16} className="text-gold" /> PR Progress</>} action={<Link href="/schedule?view=year" className="text-xs font-semibold text-lime">Year view →</Link>}>
            <div className="flex items-end justify-between">
              <div className="hud-title text-3xl text-white">{pr.toLocaleString()}</div>
              <div className="text-xs text-mute">next: {m.next.toLocaleString()} PR</div>
            </div>
            <Bar pct={m.pct} className="mt-2" color="#FACC15" />
            <p className="mt-2 text-xs text-mute"><b className="text-white">{prBracket(pr).band}:</b> {prBracket(pr).rule}</p>
            {alerts.map((a) => (
              <p key={a.event.id + a.kind} className="mt-2 rounded-lg bg-coral/10 px-3 py-2 text-xs text-coral">
                {a.kind === "decay" ? "−10% decay" : "Expires"} in {a.inDays}d: {a.event.tournament_name} (−{a.loss} PR)
              </p>
            ))}
          </Card>
          <Card title={<><Brain size={16} className="text-storm" /> Coach is working</>} action={<Link href="/coach" className="text-xs font-semibold text-lime">War Room →</Link>}>
            <ul className="space-y-1.5 text-sm text-white">
              {(state.memory.synthesis_notes.length ? state.memory.synthesis_notes : ["Log your first match — the Coach starts analyzing immediately."]).slice(0, 4).map((n) => (
                <li key={n} className="flex gap-2"><Activity size={14} className="mt-1 shrink-0 text-lime" />{n}</li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}
