// Continuous Evolution engine: turns raw match/grind telemetry into the Coach's memory profile.
// Runs on every match log / PR update / setup change (client) and in /api/coach/synthesize (server).
import type { CoachMemory, GrindLog, Leak, MatchLog, VodAnalysis, NexusState } from "@/lib/types";
import { LEAK_DRILLS, MISTAKE_TAGS } from "@/data/pro-knowledge/knowledge";
import { addDays, isoDate, rankedCustomsRatio } from "./core";

export function synthesizeMemory(
  prev: CoachMemory,
  matches: MatchLog[],
  grind: GrindLog[],
  today = new Date(),
): CoachMemory {
  const recent = matches.slice(0, 30);
  const older = matches.slice(30, 60);
  const count = (list: MatchLog[]) => {
    const m = new Map<string, number>();
    list.forEach((x) => x.mistake_tags.forEach((t) => m.set(t, (m.get(t) ?? 0) + 1)));
    return m;
  };
  const now = count(recent);
  const before = count(older);
  const deaths = Math.max(1, recent.filter((m) => m.mistake_tags.length > 0).length);

  const leaks: Leak[] = [...now.entries()]
    .map(([tag, c]) => {
      const share = Math.round((c / deaths) * 100);
      const prevShare = older.length ? Math.round(((before.get(tag) ?? 0) / Math.max(1, older.length)) * 100) : share;
      return {
        tag,
        count: c,
        share,
        trend: (share > prevShare + 5 ? "up" : share < prevShare - 5 ? "down" : "flat") as Leak["trend"],
        drill: LEAK_DRILLS[tag]?.drill ?? "Realistic Arena — 30 focused reps on this exact situation",
      };
    })
    .sort((a, b) => b.count - a.count);

  // Mastered = known tags not seen in the last 15 matches but seen before (or never seen with 15+ logged).
  const last15 = count(matches.slice(0, 15));
  const mastered = new Set(prev.mastered_skills);
  if (matches.length >= 15) {
    MISTAKE_TAGS.forEach((t) => {
      if (!last15.has(t) && (count(matches).has(t) || matches.length >= 25)) mastered.add(fixName(t));
      if (last15.has(t)) mastered.delete(fixName(t));
    });
  }

  const top = leaks[0];
  const directive = top ? LEAK_DRILLS[top.tag]?.directive ?? `Fix: ${top.tag}` : prev.active_weekly_directive || "Box-fight with 100% awareness — call their position after every edit";

  const notes: string[] = [];
  if (recent.length) notes.push(`Processed your last ${recent.length} logged matches`);
  if (top) notes.push(`Detected ${top.share}% of deaths tagged "${top.tag}"`);
  const streaky = recent.filter((m) => m.died_within_20_min_streak >= 3).length;
  if (streaky) notes.push(`${streaky} tilt streak${streaky > 1 ? "s" : ""} (3 deaths / 20 min) flagged`);
  const ratio = rankedCustomsRatio(grind, 7, today);
  if (ratio.ranked + ratio.customs > 0) notes.push(`Ranked:Customs this week ${ratio.ratio}:1 (target 5:1)`);
  if (top) notes.push(`Updated this week's Creative drill block → ${LEAK_DRILLS[top.tag]?.drill.split(":")[0] ?? "Realistic Arena"}`);
  const weekAgo = isoDate(addDays(today, -7));
  const weekMin = grind.filter((g) => g.log_date >= weekAgo).reduce((s, g) => s + g.minutes_logged, 0);
  if (weekMin) notes.push(`Logged ${Math.round(weekMin / 6) / 10}h of grind in 7 days`);

  return {
    recurring_leaks: leaks,
    mastered_skills: [...mastered].slice(0, 12),
    active_weekly_directive: directive,
    evolution_cycle_count: prev.evolution_cycle_count + 1,
    last_evolved_at: today.toISOString(),
    synthesis_notes: notes,
  };
}

const fixName = (tag: string) =>
  ({
    "Missed X-Peek": "X-Peek timing",
    "Panicked in 1x1": "Composure in 1x1",
    "Healed in Original Box": "Box-2 healing",
    "Over-Edited / Lost Awareness": "Edit-speed awareness",
    "Late Zone Swap": "Zone-swap timing",
    "Wasted Sprint Stamina": "Stamina control",
    "Bad Free-Fall Glide": "Redeploy timing",
    "Poor Q-Timing": "Queue timing",
    "Over-Peaked": "Peek discipline",
  })[tag] ?? tag;

/** Builds the telemetry block injected into the LLM system prompt so the Coach never forgets. */
export function telemetryContext(s: Pick<NexusState, "profile" | "stats" | "matches" | "grind" | "memory" | "hardware" | "prEvents" | "rosters" | "squadConnections">) {
  const p = s.profile;
  const st = s.stats[0];
  const lines = [
    `PLAYER: ${p.display_name} (@${p.username}) • ${p.region} ${p.city} • ${p.platform}/${p.input_type} • role ${p.primary_role} • ping ${p.estimated_ping}ms`,
    `AVAILABILITY: ${p.daily_available_hours}h/day, ${p.weekly_available_hours}h/week`,
    `GOALS: 1-year "${p.goal_1_year}" | monthly "${p.goal_monthly}" | weekly "${p.goal_weekly}"`,
    st
      ? `STATS: PR ${st.current_pr} (regional #${st.regional_pr_rank}) • ${st.ranked_tier} • Unreal WR ${st.unreal_win_rate}% • K/D ${st.kd_ratio} • ${st.matches_played} matches • scrims ${st.scrim_tier} (${st.manuscrims_ladder_points} ladder pts) • earnings $${st.earnings_usd}`
      : "STATS: none synced yet",
    `MEMORY (cycle #${s.memory.evolution_cycle_count}): weekly directive "${s.memory.active_weekly_directive}"`,
    `RECURRING LEAKS: ${s.memory.recurring_leaks.slice(0, 5).map((l) => `${l.tag} ${l.share}% (${l.trend})`).join("; ") || "none yet"}`,
    `MASTERED: ${s.memory.mastered_skills.join(", ") || "none yet"}`,
    `LAST MATCHES: ${s.matches.slice(0, 6).map((m) => `${m.mode} #${m.placement} ${m.eliminations}k [${m.mistake_tags.join("/")}]${m.root_cause_10s_before_death ? ` cause: ${m.root_cause_10s_before_death}` : ""}`).join(" | ") || "none"}`,
    s.hardware ? `SETUP: ${s.hardware.cpu} / ${s.hardware.gpu} / ${s.hardware.ram} / ${s.hardware.monitor_hz}Hz / ${s.hardware.router_setup}` : "SETUP: not entered",
    `PR EVENTS: ${s.prEvents.slice(0, 5).map((e) => `${e.tournament_name} #${e.placement} +${e.pr_earned} (decays ${e.decay_start_date})`).join("; ") || "none"}`,
    s.rosters[0]
      ? `SQUAD: ${s.rosters[0].squad_name} (${s.rosters[0].mode}) roles ${JSON.stringify(s.rosters[0].assigned_roles)} drop ${s.rosters[0].shared_drop_poi}; friends: ${s.squadConnections.map((f) => `${f.friend_username} ${f.friend_pr}PR ${f.friend_weekly_hours}h/wk`).join(", ")}`
      : "SQUAD: none",
  ];
  return lines.join("\n");
}

/** Simulated VOD analyzer used when no LLM key is configured. */
export function simulateVodAnalysis(m: Pick<MatchLog, "mistake_tags" | "root_cause_10s_before_death" | "mode" | "placement" | "match_duration_minutes">): VodAnalysis {
  const tag = m.mistake_tags[0] ?? "Over-Edited / Lost Awareness";
  const info = LEAK_DRILLS[tag] ?? LEAK_DRILLS["Over-Edited / Lost Awareness"];
  const end = Math.max(1, m.match_duration_minutes || 14);
  const ts = (offset: number) => {
    const total = end * 60 - offset;
    return `${Math.floor(total / 60)}:${String(Math.max(0, total % 60)).padStart(2, "0")}`;
  };
  return {
    summary: `${m.mode} #${m.placement}: the fight was lost ${tag === "Late Zone Swap" ? "before it started — the rotation was late" : "inside the last 10 seconds"}. Root cause: ${m.root_cause_10s_before_death || tag}.`,
    timestamps: [
      { t: ts(10), note: "Awareness check — where was the enemy? Pause and say it out loud." },
      { t: ts(6), note: `Decision point: ${info.directive}` },
      { t: ts(2), note: `Leak executed: ${tag}` },
      { t: ts(0), note: "Elimination — reset, don't re-queue angry." },
    ],
    primary_leak: tag,
    drill: info.drill,
    confidence: 0.78,
  };
}
