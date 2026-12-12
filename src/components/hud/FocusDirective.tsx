"use client";
import { Crosshair } from "lucide-react";
import { useNexus } from "@/lib/store";
import { isoDate } from "@/lib/fortnite-engine/core";
import { Card, cx } from "@/components/ui/primitives";

export function FocusDirective() {
  const { state, setFocusExecuted, logGrind } = useNexus();
  const today = isoDate();
  const todays = state.grind.filter((g) => g.log_date === today);
  const executed = todays.length ? todays.every((g) => g.focus_executed === true) ? true : todays.some((g) => g.focus_executed === false) ? false : null : null;
  const leak = state.memory.recurring_leaks[0];
  const check = (v: boolean) => {
    if (!todays.length) logGrind({ pillar: "vod_review", minutes: 2, notes: "2-minute post-session check-in", executed: v });
    else setFocusExecuted(v);
  };
  return (
    <Card title={<><Crosshair size={16} className="text-cyan" /> Today's Single Focus</>}>
      <p className="text-lg font-semibold leading-snug text-white">&ldquo;{state.memory.active_weekly_directive}&rdquo;</p>
      {leak && <p className="mt-1 text-xs text-mute">Because {leak.share}% of your logged deaths are <span className="text-coral">{leak.tag}</span>. Drill: {leak.drill}</p>}
      <div className="mt-4 rounded-xl bg-pill/70 p-3">
        <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-mute">2-min post-session check-in · Did you execute it?</div>
        <div className="grid grid-cols-2 gap-2">
          {[true, false].map((v) => (
            <button key={String(v)} onClick={() => check(v)} className={cx("rounded-lg py-2.5 text-sm font-bold transition", executed === v ? (v ? "bg-lime text-canvas" : "bg-coral text-canvas") : "bg-canvas text-mute")}>
              {v ? "Yes — executed" : "No — leaked"}
            </button>
          ))}
        </div>
      </div>
    </Card>
  );
}
