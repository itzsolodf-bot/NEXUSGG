"use client";
import { Mountain } from "lucide-react";
import { useNexus } from "@/lib/store";
import { addMonths, nextMilestone, totalEffectivePr } from "@/lib/fortnite-engine/core";
import { PR_MILESTONES } from "@/data/pro-knowledge/catalog";
import { Bar, Card, Stat } from "@/components/ui/primitives";

export function YearView() {
  const { state } = useNexus();
  const pr = state.stats[0]?.current_pr ?? 0;
  const goalMatch = state.profile.goal_1_year.replace(/,/g, "").match(/(\d+(?:\.\d+)?)\s*(k)?/i);
  const goal = goalMatch ? Math.round(Number(goalMatch[1]) * (goalMatch[2] ? 1000 : 1)) : nextMilestone(pr).next;
  const target = goal > pr ? goal : nextMilestone(pr).next;
  const monthlyNeeded = Math.ceil(Math.max(0, target - pr) / 12);
  const now = new Date();
  const months = Array.from({ length: 12 }, (_, i) => addMonths(now, i));
  const history = [...state.stats].reverse();
  const maxHist = Math.max(1, ...history.map((h) => h.current_pr));
  const live = totalEffectivePr(state.prEvents);

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card title={<><Mountain size={16} className="text-gold" /> 12-Month Macro Path</>} className="lg:col-span-2">
        <div className="mb-3 flex items-end justify-between">
          <div><div className="text-xs text-mute">Now</div><div className="hud-title text-3xl text-white">{pr.toLocaleString()} PR</div></div>
          <div className="text-right"><div className="text-xs text-mute">1-year goal</div><div className="hud-title text-3xl text-gold">{target.toLocaleString()} PR</div></div>
        </div>
        <Bar pct={(pr / target) * 100} color="#FACC15" />
        <div className="mt-4 grid grid-cols-6 gap-1.5 sm:grid-cols-12">
          {months.map((m, i) => {
            const projected = Math.round(pr + monthlyNeeded * (i + 1));
            return (
              <div key={i} className="rounded-lg bg-pill/70 p-2 text-center">
                <div className="text-[10px] font-bold uppercase text-mute">{m.toLocaleDateString([], { month: "short" })}</div>
                <div className="mt-1 h-16 overflow-hidden rounded bg-canvas">
                  <div className="w-full bg-gradient-to-t from-lime to-cyan" style={{ height: `${Math.min(100, (projected / target) * 100)}%`, marginTop: `${100 - Math.min(100, (projected / target) * 100)}%` }} />
                </div>
                <div className="mt-1 text-[10px] text-white">{projected >= 1000 ? `${(projected / 1000).toFixed(1)}K` : projected}</div>
              </div>
            );
          })}
        </div>
        <p className="mt-3 text-sm text-white">Required pace: <b className="text-lime">+{monthlyNeeded.toLocaleString()} PR / month</b>. One top-100 finish can cover several months — play for spikes.</p>
      </Card>
      <Card title="Milestone ladder">
        <div className="space-y-2">
          {PR_MILESTONES.map((m) => (
            <div key={m} className="flex items-center gap-3">
              <span className={`hud-title w-16 text-right ${pr >= m ? "text-lime" : "text-mute"}`}>{m >= 1000 ? `${m / 1000}K` : m}</span>
              <Bar pct={(pr / m) * 100} color={pr >= m ? "#B8F83B" : "#38BDF8"} />
            </div>
          ))}
        </div>
      </Card>
      <Card title="PR history">
        <div className="grid grid-cols-2 gap-2">
          <Stat label="Live PR (decayed)" value={live.toLocaleString()} />
          <Stat label="Earnings" value={`$${(state.stats[0]?.earnings_usd ?? 0).toLocaleString()}`} accent="#FACC15" />
        </div>
        <div className="mt-3 flex h-28 items-end gap-1.5">
          {history.map((h) => (
            <div key={h.id} className="flex flex-1 flex-col items-center gap-1">
              <div className="w-full rounded-t bg-lime/80" style={{ height: `${(h.current_pr / maxHist) * 100}%` }} title={`${h.synced_date}: ${h.current_pr} PR`} />
              <span className="text-[9px] text-mute">{h.synced_date.slice(5)}</span>
            </div>
          ))}
          {!history.length && <p className="text-sm text-mute">Sync stats in Squad → Locker & Card or Settings → Linked accounts.</p>}
        </div>
      </Card>
    </div>
  );
}
