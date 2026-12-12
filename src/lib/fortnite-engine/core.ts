// NexusGG competitive engine — pure functions shared by client, API routes and simulation.
// Developed by @SELAHH
import type { GrindLog, Pillar, PrEvent, MatchLog, Profile, Hardware, OptimizationItem } from "@/lib/types";
import { PR_MILESTONES } from "@/data/pro-knowledge/catalog";

/* ───────────── dates ───────────── */
export const pad = (n: number) => String(n).padStart(2, "0");
export const isoDate = (d: Date = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parseDate = (s: string) => {
  const [y, m, d] = s.slice(0, 10).split("-").map(Number);
  return new Date(y, m - 1, d);
};
export const addDays = (d: Date, n: number) => {
  const c = new Date(d);
  c.setDate(c.getDate() + n);
  return c;
};
export const addMonths = (d: Date, n: number) => {
  const c = new Date(d);
  c.setMonth(c.getMonth() + n);
  return c;
};
export const daysBetween = (a: Date, b: Date) => Math.round((b.getTime() - a.getTime()) / 86_400_000);
export const uid = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
export const ageFromBirth = (birth: string, today = new Date()) => {
  const b = parseDate(birth);
  let age = today.getFullYear() - b.getFullYear();
  const m = today.getMonth() - b.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < b.getDate())) age--;
  return age;
};

/* ───────────── PR math & decay ───────────── */
export function prEventDates(eventDate: string) {
  const d = parseDate(eventDate);
  return { decay_start_date: isoDate(addMonths(d, 4)), expiration_date: isoDate(addMonths(d, 18)) };
}

/** Effective PR value of one event today: 100% → 90% after 4 months → 0 after 18 months. */
export function effectivePr(ev: PrEvent, today = new Date()) {
  const t = isoDate(today);
  if (t >= ev.expiration_date) return 0;
  if (t >= ev.decay_start_date) return Math.round(ev.pr_earned * 0.9);
  return ev.pr_earned;
}

export function totalEffectivePr(events: PrEvent[], today = new Date()) {
  return events.reduce((s, e) => s + effectivePr(e, today), 0);
}

export function decayAlerts(events: PrEvent[], today = new Date(), horizonDays = 45) {
  const out: { event: PrEvent; kind: "decay" | "expire"; date: string; inDays: number; loss: number }[] = [];
  for (const ev of events) {
    for (const kind of ["decay", "expire"] as const) {
      const date = kind === "decay" ? ev.decay_start_date : ev.expiration_date;
      const inDays = daysBetween(today, parseDate(date));
      if (inDays >= 0 && inDays <= horizonDays) {
        out.push({ event: ev, kind, date, inDays, loss: kind === "decay" ? Math.round(ev.pr_earned * 0.1) : Math.round(ev.pr_earned * 0.9) });
      }
    }
  }
  return out.sort((a, b) => a.inDays - b.inDays);
}

export function nextMilestone(pr: number) {
  const next = PR_MILESTONES.find((m) => m > pr) ?? PR_MILESTONES[PR_MILESTONES.length - 1];
  const prev = [...PR_MILESTONES].reverse().find((m) => m <= pr) ?? 0;
  const pct = next === prev ? 100 : Math.min(100, Math.round(((pr - prev) / (next - prev)) * 100));
  return { prev, next, pct };
}

export function prBracket(pr: number) {
  if (pr < 100) return { band: "0 → 100 PR", rule: "Slow, accurate, 100% aware. Max 3 games/hour. 3 deaths in 20 min = 40-min break." };
  if (pr < 1000) return { band: "100 → 1K PR", rule: "Hard-carry mindset. 5:1 Ranked-to-Customs until 10–25% Unreal W-key win rate." };
  if (pr < 5000) return { band: "1K → 5K PR", rule: "Confidence vs 20–30K PR fighters. Airtight drop, loot route & farm path." };
  return { band: "5K → 10K+ PR", rule: "Final Game Greed + deliberate queue timing. One top-100 spike beats 7 safe endgames." };
}

/** Rough PR for a placement (top-heavy curve). Used for "what-if" + simulated tournaments. */
export const prForPlacement = (placement: number) =>
  Math.max(0, Math.round(1200 * Math.exp(-placement / 180) + (placement <= 100 ? 400 : 0)));

/* ───────────── Grind heatmap ───────────── */
export const PILLAR_META: Record<Pillar, { label: string; short: string; color: string }> = {
  aim_trainer: { label: "Aim 30m", short: "Aim", color: "#38BDF8" },
  fighting_creative: { label: "Fighting", short: "Fight", color: "#B8F83B" },
  ranked_wkey: { label: "Ranked", short: "Ranked", color: "#FACC15" },
  scrims: { label: "Scrims", short: "Scrims", color: "#A855F7" },
  vod_review: { label: "VOD", short: "VOD", color: "#FB7185" },
};

export const shadeForMinutes = (min: number) => (min <= 0 ? 0 : min < 60 ? 1 : min < 120 ? 2 : min < 180 ? 3 : 4);

export function buildHeatmap(logs: GrindLog[], filter: Pillar | "all", weeks = 16, today = new Date()) {
  const byDay = new Map<string, number>();
  for (const l of logs) {
    if (filter !== "all" && l.pillar !== filter) continue;
    byDay.set(l.log_date, (byDay.get(l.log_date) ?? 0) + l.minutes_logged);
  }
  // Columns are weeks (Sun→Sat rows); last column contains today.
  const end = addDays(today, 6 - today.getDay());
  const start = addDays(end, -(weeks * 7 - 1));
  const columns: { date: string; minutes: number; shade: number; future: boolean }[][] = [];
  for (let w = 0; w < weeks; w++) {
    const col = [];
    for (let d = 0; d < 7; d++) {
      const day = addDays(start, w * 7 + d);
      const key = isoDate(day);
      const minutes = byDay.get(key) ?? 0;
      col.push({ date: key, minutes, shade: shadeForMinutes(minutes), future: day > today });
    }
    columns.push(col);
  }
  const past = columns.flat().filter((c) => !c.future);
  const daysFinished = past.filter((c) => c.minutes > 0).length;
  const totalMinutes = past.reduce((s, c) => s + c.minutes, 0);
  let streak = 0;
  for (let i = past.length - 1; i >= 0; i--) {
    if (past[i].minutes > 0) streak++;
    else if (i === past.length - 1) continue; // today not logged yet doesn't break streak
    else break;
  }
  return {
    columns,
    daysFinished,
    pctCompleted: past.length ? Math.round((daysFinished / past.length) * 100) : 0,
    totalHours: Math.round((totalMinutes / 60) * 10) / 10,
    streak,
  };
}

/* ───────────── Schedule engine ───────────── */
export interface Block { label: string; minutes: number; pillar: Pillar; detail: string }

export function dailyBlocks(hours: number): Block[] {
  const total = Math.max(30, Math.round(hours * 60));
  // Fixed proportions from the 3h template: 30/60/60/30.
  const aim = Math.min(30, Math.round(total * (30 / 180)));
  const vod = Math.max(15, Math.round(total * (30 / 180)));
  const rest = total - aim - vod;
  const fight = Math.round(rest / 2);
  const ranked = rest - fight;
  return [
    { label: `${aim}m KovaaK's Aim`, minutes: aim, pillar: "aim_trainer", detail: "Click timing → target switching → tracking" },
    { label: `${fight}m Realistic Arena 1v1s`, minutes: fight, pillar: "fighting_creative", detail: "Seek ~2/5 wins in FT5 vs better players" },
    { label: `${ranked}m Ranked/Scrims`, minutes: ranked, pillar: "ranked_wkey", detail: "Max 3 games/hour. Execute today's single focus" },
    { label: `${vod}m Replay Review`, minutes: vod, pillar: "vod_review", detail: "Log the 10 seconds before each death" },
  ].filter((b) => b.minutes > 0) as Block[];
}

export function queueWindows(start: Date, close: Date) {
  const fmt = (d: Date) => d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  return [
    { key: "late", label: "Late-start window", from: fmt(addMin(start, 15)), to: fmt(addMin(start, 20)), note: "Easier opening lobbies", at: addMin(start, 15) },
    { key: "wkey", label: "Final game — W-key", from: fmt(addMin(close, -14)), to: fmt(addMin(close, -14)), note: "Fast W-key lobbies (14m before close)", at: addMin(close, -14) },
    { key: "stacked", label: "Final game — stacked", from: fmt(addMin(close, -5)), to: fmt(addMin(close, -5)), note: "Hyper-stacked lobbies (5m before close)", at: addMin(close, -5) },
  ];
}
export const addMin = (d: Date, m: number) => new Date(d.getTime() + m * 60_000);

export function rankedCustomsRatio(logs: GrindLog[], days = 7, today = new Date()) {
  const from = isoDate(addDays(today, -(days - 1)));
  let ranked = 0, customs = 0;
  for (const l of logs) {
    if (l.log_date < from) continue;
    if (l.pillar === "ranked_wkey") ranked += l.minutes_logged;
    if (l.pillar === "scrims" || l.pillar === "fighting_creative") customs += l.minutes_logged;
  }
  const ratio = customs === 0 ? (ranked > 0 ? 99 : 0) : ranked / customs;
  return { ranked, customs, ratio: Math.round(ratio * 10) / 10 };
}

/* ───────────── Tilt guard ───────────── */
export function tiltCheck(recentDeaths: string[], now = new Date()) {
  const window = recentDeaths.filter((t) => now.getTime() - new Date(t).getTime() <= 20 * 60_000);
  return { inWindow: window.length, triggered: window.length >= 3 };
}

/* ───────────── Farming rule ───────────── */
export const passesFarmRule = (material: "wood" | "brick" | "metal", normal: number, crit: number) =>
  material === "brick" ? normal >= 3 && crit >= 6 : material === "metal" ? normal >= 4 && crit >= 7 : true;

/* ───────────── Storm sickness ───────────── */
export const STORM_THRESHOLDS = { warn: 500, triple: 600, elim: 1000 };
export function stormState(total: number) {
  if (total >= 1000) return { label: "ELIMINATED", color: "#FB7185", mult: 0 };
  if (total >= 600) return { label: "3x DAMAGE", color: "#FB7185", mult: 3 };
  if (total >= 500) return { label: "WARNING", color: "#FACC15", mult: 1 };
  return { label: "SAFE", color: "#B8F83B", mult: 1 };
}

/* ───────────── Hardware audit ───────────── */
export function hardwareAudit(hw: Hardware, profile: Pick<Profile, "estimated_ping" | "platform" | "input_type">) {
  const items: OptimizationItem[] = [];
  const hz = hw.monitor_hz || 60;
  items.push(
    hz >= 240
      ? { area: "Monitor", status: "good", finding: `${hz}Hz — pro standard`, action: "Cap FPS at your refresh rate +/- 0 in Performance mode for stable frametimes." }
      : hz >= 144
        ? { area: "Monitor", status: "warn", finding: `${hz}Hz — competitive but below pro 240Hz`, action: "A 240Hz panel is the single biggest visual upgrade for tracking edits." }
        : { area: "Monitor", status: "fix", finding: `${hz}Hz limits edit/peek reaction`, action: "Upgrade to 144Hz minimum; enable Performance render mode now." },
  );
  const ping = profile.estimated_ping || 0;
  items.push(
    ping <= 20
      ? { area: "Ping", status: "good", finding: `${ping}ms`, action: "Keep the wired connection; avoid background uploads during cups." }
      : ping <= 45
        ? { area: "Ping", status: "warn", finding: `${ping}ms — playable, edits may feel delayed`, action: "Check your matchmaking region and test the nearest server region." }
        : { area: "Ping", status: "fix", finding: `${ping}ms — major disadvantage in box fights`, action: "Switch to Ethernet, enable QoS for your PC, and confirm the correct server region." },
  );
  const router = (hw.router_setup || "").toLowerCase();
  items.push(
    router.includes("ethernet") || router.includes("wired")
      ? { area: "Network", status: "good", finding: "Wired connection", action: "Good. Disable Wi-Fi adapters to prevent route flapping." }
      : { area: "Network", status: "fix", finding: "Wireless connection detected", action: "Run Ethernet or a MoCA adapter — Wi-Fi causes packet loss spikes in fights." },
  );
  const ram = parseInt(hw.ram || "0", 10);
  items.push(
    ram >= 16
      ? { area: "RAM", status: "good", finding: `${ram}GB`, action: "Enable XMP/EXPO in BIOS so memory runs at rated speed." }
      : { area: "RAM", status: "fix", finding: `${ram || "?"}GB — stutters in late game`, action: "Upgrade to 16GB+ dual-channel; close browser tabs during cups." },
  );
  const gpu = (hw.gpu || "").toLowerCase();
  const strongGpu = /(4070|4080|4090|5070|5080|5090|7800|7900|9070|3080|3090)/.test(gpu);
  items.push(
    strongGpu
      ? { area: "GPU", status: "good", finding: hw.gpu, action: "Performance mode, low meshes, view distance Epic for clarity." }
      : { area: "GPU", status: "warn", finding: hw.gpu || "Unknown GPU", action: "Use Performance render mode, 3D resolution 100%, and cap FPS to stay stable." },
  );
  const sens = hw.sensitivity_json || {};
  const edpi = (sens.dpi || 0) * (sens.x || 0) / 100;
  if (profile.input_type === "KBM" && sens.dpi) {
    items.push(
      edpi >= 30 && edpi <= 70
        ? { area: "Sensitivity", status: "good", finding: `eDPI ${edpi.toFixed(1)} (pro range 30–70)`, action: "Keep it fixed for 30 days — consistency beats tweaking." }
        : { area: "Sensitivity", status: "warn", finding: `eDPI ${edpi.toFixed(1)} outside pro range`, action: "Move toward 40–60 eDPI gradually (10% per week)." },
    );
  }
  const binds = hw.binds_json || {};
  const editKey = (binds.edit || "").toUpperCase();
  if (editKey) {
    items.push(
      ["F", "G", "E", "MOUSE4", "MOUSE5"].includes(editKey)
        ? { area: "Binds", status: "good", finding: `Edit on ${editKey}`, action: "Reachable without moving off WASD." }
        : { area: "Binds", status: "warn", finding: `Edit on ${editKey} — far from WASD`, action: "Move edit to F/G or a side mouse button." },
    );
  }
  const score = Math.round((items.reduce((s, i) => s + (i.status === "good" ? 1 : i.status === "warn" ? 0.55 : 0.15), 0) / items.length) * 100);
  return { score, items, generated_at: new Date().toISOString() };
}

/* ───────────── Match helpers ───────────── */
export function recentForm(matches: MatchLog[], n = 10) {
  const last = matches.slice(0, n);
  if (!last.length) return { avgPlacement: 0, avgElims: 0, top10: 0 };
  return {
    avgPlacement: Math.round(last.reduce((s, m) => s + m.placement, 0) / last.length),
    avgElims: Math.round((last.reduce((s, m) => s + m.eliminations, 0) / last.length) * 10) / 10,
    top10: last.filter((m) => m.placement <= 10).length,
  };
}

/** Deterministic seeded RNG for simulations. */
export function seeded(seed: string) {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}
