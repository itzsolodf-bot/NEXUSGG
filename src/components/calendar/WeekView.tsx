"use client";
import { Scale, Target, Users } from "lucide-react";
import { useNexus } from "@/lib/store";
import { addDays, isoDate, PILLAR_META, rankedCustomsRatio } from "@/lib/fortnite-engine/core";
import { Bar, Card, Empty } from "@/components/ui/primitives";
import type { Pillar } from "@/lib/types";

export function WeekView() {
  const { state } = useNexus();
  const today = new Date();
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
  const ratio = rankedCustomsRatio(state.grind);
  const ratioPct = Math.min(100, (ratio.ratio / 5) * 100);
  const weekMinutes = state.grind.filter((g) => g.log_date >= isoDate(days[0])).reduce((s, g) => s + g.minutes_logged, 0);
  const myHours = Math.round(weekMinutes / 6) / 10;
  const squad = [{ name: "You", hrs: myHours, target: state.profile.weekly_available_hours }, ...state.squadConnections.map((f) => ({ name: f.friend_username, hrs: f.friend_weekly_hours, target: f.friend_weekly_hours }))];
  const maxH = Math.max(1, ...squad.map((s) => Math.max(s.hrs, s.target)));

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card title={<><Target size={16} className="text-lime" /> 7-Day Focus Tracker</>} className="lg:col-span-2">
        <div className="grid grid-cols-7 gap-1.5">
          {days.map((d) => {
            const key = isoDate(d);
            const logs = state.grind.filter((g) => g.log_date === key);
            const mins = logs.reduce((s, g) => s + g.minutes_logged, 0);
            const executed = logs.some((g) => g.focus_executed === true);
            const leaked = logs.some((g) => g.focus_executed === false);
            const pillars = [...new Set(logs.map((g) => g.pillar))] as Pillar[];
            return (
              <div key={key} className={`rounded-xl p-2 text-center ${key === isoDate() ? "bg-lime/10 ring-1 ring-lime/50" : "bg-pill/70"}`}>
                <div className="text-[10px] font-bold uppercase text-mute">{d.toLocaleDateString([], { weekday: "short" })}</div>
                <div className="hud-title text-lg text-white">{mins ? `${Math.round(mins / 6) / 10}h` : "–"}</div>
                <div className="mt-1 flex flex-wrap justify-center gap-0.5">
                  {pillars.map((p) => <span key={p} className="h-1.5 w-1.5 rounded-full" style={{ background: PILLAR_META[p].color }} />)}
                </div>
                <div className="mt-1 text-[10px] font-bold">{executed ? <span className="text-lime">✓ focus</span> : leaked ? <span className="text-coral">✗ leak</span> : <span className="text-mute">—</span>}</div>
              </div>
            );
          })}
        </div>
      </Card>
      <Card title={<><Scale size={16} className="text-gold" /> 5:1 Ranked-to-Customs</>}>
        <div className="flex items-end justify-between">
          <div className="hud-title text-4xl text-white">{ratio.ratio}<span className="text-xl text-mute">:1</span></div>
          <div className="text-right text-xs text-mute">Ranked {Math.round(ratio.ranked / 6) / 10}h<br />Customs {Math.round(ratio.customs / 6) / 10}h</div>
        </div>
        <Bar pct={ratioPct} className="mt-2" color={ratio.ratio >= 4 && ratio.ratio <= 6 ? "#B8F83B" : "#FACC15"} />
        <p className="mt-2 text-xs text-mute">{ratio.ratio < 4 ? "Too many customs — add Ranked W-key reps." : ratio.ratio > 6 ? "Too much Ranked — schedule Creative fights/scrims." : "On target. Hold 5:1 until 10–25% Unreal W-key win rate."}</p>
      </Card>
      <Card title={<><Users size={16} className="text-cyan" /> Duo/Trio Weekly Hours</>}>
        {squad.length < 2 ? (
          <Empty icon={<Users />} title="No squad yet" body="Import friends in Squad → Duos/Trios to compare weekly grind hours." />
        ) : (
          <div className="space-y-2.5">
            {squad.map((s) => (
              <div key={s.name}>
                <div className="flex justify-between text-sm"><span className="font-semibold text-white">{s.name}</span><span className="text-mute">{s.hrs}h</span></div>
                <Bar pct={(s.hrs / maxH) * 100} color={s.name === "You" ? "#B8F83B" : "#38BDF8"} />
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
