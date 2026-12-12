// Offline Nexus Coach — intent-matched responses built from the knowledge base + live telemetry.
// Used automatically by /api/coach/chat when ANTHROPIC_API_KEY is absent or the API fails.
import type { ChannelSlug, NexusState, PlaybookCard, VoiceAccent } from "@/lib/types";
import { LEAK_DRILLS } from "@/data/pro-knowledge/knowledge";
import { prBracket, nextMilestone, rankedCustomsRatio, dailyBlocks } from "./core";

type Ctx = Pick<NexusState, "profile" | "stats" | "matches" | "grind" | "memory" | "hardware" | "prEvents" | "rosters" | "squadConnections">;

interface Intent { keys: RegExp; reply: (c: Ctx) => { text: string; card?: PlaybookCard } }

const topLeak = (c: Ctx) => c.memory.recurring_leaks[0];
const pr = (c: Ctx) => c.stats[0]?.current_pr ?? 0;

const INTENTS: Intent[] = [
  {
    keys: /storm|sickness|zone ?5|dead ?side|rotate|rotation/i,
    reply: () => ({
      text: `**Storm Sickness math:** warning at **500** total storm damage, **3x damage at 600**, instant elimination at **1,000** — HP doesn't matter.\n\n**The play:**\n- **Zone 1:** loot fast, take **zero** ticks.\n- **Zone 2 closing:** enter storm right as it closes — your budget is still empty.\n- Refill mobility (shockwaves / vending) and rotate around to the **complete dead side of Zone 5**.\n- Hold the dead side until **8 seconds before Zone 6** appears, then move.\n\nNext action: run the **Storm Timer** in Live Voice mode during your next 3 Ranked games.`,
      card: { title: "Dead-Side Zone 5 Rotate", focus: "Spend storm budget on purpose", steps: ["0 ticks in Zone 1", "Enter storm as Zone 2 closes", "Refill shockwaves/vending", "Dead side of Zone 5 until Z6 −8s"], drill: "Live Storm Timer — 3 Ranked games", tag: "Mid-Game" },
    }),
  },
  {
    keys: /x[- ]?peek|red x/i,
    reply: () => ({
      text: `**X-Peeking:** click on the **exact frame the red X disappears** on the build/ramp. You deal full damage while exposing almost no hitbox.\n\n- Pre-aim where their head will be *before* the edit confirms.\n- One peek → reset. Second looks get you sprayed.\n- If you have to think about it, you're late — this needs **reps, not thinking**.\n\nDrill: ${LEAK_DRILLS["Missed X-Peek"].drill}.`,
      card: { title: "X-Peek Timing", focus: "Shoot on the frame the X disappears", steps: ["Pre-aim head height", "Edit → click on X vanish", "Reset instantly", "Never double-peek"], drill: LEAK_DRILLS["Missed X-Peek"].drill, tag: "Iceberg" },
    }),
  },
  {
    keys: /height|blind ?spot|high ground|layers?/i,
    reply: () => ({
      text: `**Blind-spot height without getting sprayed front-side:**\n- Don't build straight up in their crosshair. Come up from **2 layers below** or take the **backside blind spot**.\n- Use cover pieces on the side they're looking at; climb on the side they aren't.\n- In low-movement metas, front-side AR storm-pressure gets you lasered — blind-spot climbs win.\n- Once level, take a **right-angle** peek, not a frontal one.\n\nNext action: 15 reps in Martoz — every climb must start from the backside.`,
      card: { title: "Blind-Spot Height", focus: "Climb where they aren't looking", steps: ["Start 2 layers below", "Cover their side, climb the other", "Right-angle peek at level", "Reset if spotted"], drill: "Martoz Box Fights — 15 backside climbs", tag: "Endgame" },
    }),
  },
  {
    keys: /heal|box ?fight|panic|2x2|tagged|defend/i,
    reply: () => ({
      text: `**Defending a box:** never panic. Tagged for **100+**? Expand to a **2x2 instantly**.\n\n- **Never heal in the box you got fried in.** Fake-heal in box 1 (they'll push it), re-box and heal in box 2.\n- Bait exit directions — show one side, leave through another.\n- Read their pattern: counter-damage, tunnel-vision healing, or aggressive re-engage?\n\nAttacking? Take doubles/space, hit walls from safe right angles and pressure from **3 sides** to cut their awareness in half.`,
      card: { title: "Box Defense Protocol", focus: "2x2 → box 2 → heal", steps: ["Tagged 100+ → 2x2", "Fake-heal box 1", "Re-box, heal in box 2", "Bait the exit"], drill: LEAK_DRILLS["Healed in Original Box"].drill, tag: "Iceberg" },
    }),
  },
  {
    keys: /queue|q[- ]?tim|late start|final game|greed|cash cup|cup|tournament/i,
    reply: (c) => ({
      text: `**Queue timing (${prBracket(pr(c)).band}):**\n- Start **15–20 min late** for easier opening lobbies.\n- Died early off spawn? **Wait 30 min** to drop into lower-point ELO lobbies.\n- Final game: queue **14 min before close** for fast W-key lobbies, or **5 min before close** for hyper-stacked ones.\n\n**Final Game Greed:** never play scared in your last game — take the best loot and off-spawn wins. One top-100 spike outweighs 7 failed risky endgames.\n\nNext action: set your cup start/close in **Schedule → Day** and I'll time the windows.`,
      card: { title: "Cup Game Plan", focus: "Queue on purpose", steps: ["Late-start 15–20m", "Early death → wait 30m", "Final game: 14m (W-key) or 5m (stacked)", "Final game = greed"], drill: "Write the 3 windows on paper before the cup", tag: "Tournament" },
    }),
  },
  {
    keys: /pr\b|power ranking|points|decay/i,
    reply: (c) => {
      const p = pr(c);
      const m = nextMilestone(p);
      return {
        text: `You're at **${p.toLocaleString()} PR** — ${m.pct}% of the way from ${m.prev.toLocaleString()} to **${m.next.toLocaleString()}**.\n\n**Bracket rule (${prBracket(p).band}):** ${prBracket(p).rule}\n\n**Top-heavy math:** one Top 100 > ten Top 1,000s. PR decays **10% at 4 months** and expires at **18 months** — check **Schedule → Month** for your decay dates.\n\nNext action: pick the 2 highest-PR events this month and plan your queue windows.`,
      };
    },
  },
  {
    keys: /aim|kovaak|aimlab|crosshair|tracking/i,
    reply: () => ({
      text: `**Aim pillar (30m daily):** KovaaK's/aim trainer for raw click timing, target switching and tracking — then Creative vs elite aimers for crosshair placement, trigger discipline and movement-aiming.\n\n- **First shot head**, then chest/body on bloom weapons (ARs/SMGs).\n- Crosshair lives at head height on the build edge they'll peek from.\n- Don't spam: trigger discipline beats volume.`,
      card: { title: "30-Min Aim Block", focus: "Quality clicks", steps: ["10m click timing", "10m target switching", "10m tracking", "Then 1v1 an elite aimer"], drill: "KovaaK's routine + Realistic Arena", tag: "Aim" },
    }),
  },
  {
    keys: /scrim|manuscrim|vital|noble|discord|ladder/i,
    reply: (c) => ({
      text: `Current scrim tier: **${c.stats[0]?.scrim_tier ?? "unranked"}**.\n\n**NA:** Manuscrims Open (~120 pts, Top 15) → Jade → Vital Scrims → Lobby 1.\n**EU:** Noble Opens (Top 15) → Div 3 → Div 2 → Div 1 / Noble Pro (Top 1,000 PR).\n\nDon't get trapped in a comfortable 5-person friend group. Fight people slightly better — you want **~2/5 wins in a first-to-5**.\n\nNext action: open **Lab → Scrim Ladders** and set your next promotion target.`,
    }),
  },
  {
    keys: /duo|trio|team|carry|igl|role/i,
    reply: (c) => {
      const r = c.rosters[0];
      const friends = c.squadConnections;
      const mine = pr(c);
      const best = friends.reduce((a, f) => (f.friend_pr > a ? f.friend_pr : a), 0);
      const carry = mine >= best ? "you" : friends.find((f) => f.friend_pr === best)?.friend_username ?? "your partner";
      return {
        text: r
          ? `**${r.squad_name} (${r.mode})** — roles: ${Object.entries(r.assigned_roles).map(([k, v]) => `${k}: **${v}**`).join(", ")}. Shared drop: **${r.shared_drop_poi}**.\n\nHigher PR carrier: **${carry}**. The carrier takes first-contact fights and calls rotates; the support holds utility and keeps the 2x2 tarp ready for refreshes.\n\nWeekly hours: you **${c.profile.weekly_available_hours}h** vs ${friends.map((f) => `${f.friend_username} ${f.friend_weekly_hours}h`).join(", ") || "no imported friends"}. Mismatched hours = mismatched mechanics — schedule 2 shared VOD sessions this week.`
          : `No squad yet. Go to **Squad → Duos / Trios**, import friends and assign **IGL / Fragger / Support**. Then I'll balance roles and tell the higher-PR player how to carry.`,
      };
    },
  },
  {
    keys: /bind|sens|dpi|pc|fps|ping|hardware|settings|monitor/i,
    reply: (c) => {
      const hw = c.hardware;
      return {
        text: hw
          ? `Your setup: **${hw.cpu} / ${hw.gpu} / ${hw.ram} / ${hw.monitor_hz}Hz**, ${hw.router_setup}. Ping **${c.profile.estimated_ping}ms**.\n\n${hw.ai_optimization_report ? hw.ai_optimization_report.items.filter((i) => i.status !== "good").map((i) => `- **${i.area}:** ${i.action}`).join("\n") || "- Setup is clean — no fixes needed." : "Run the audit in **Lab → PC & Binds** and I'll rank every fix."}\n\nRule: change one setting at a time and keep sens fixed for 30 days.`
          : `No setup saved yet. Enter your CPU/GPU/RAM/monitor/router in **Lab → PC & Binds** and I'll run a full audit vs pro configs.`,
      };
    },
  },
  {
    keys: /tilt|angry|mad|losing|lost|frustrat|break/i,
    reply: () => ({
      text: `Reset. Breathe for 10 seconds.\n\n- **3 deaths in 20 minutes = mandatory 40-minute break.** It resets your ELO lobbies *and* your head.\n- Max **3 games per hour** — never queue a 4th in the same hour.\n- Drink water, stand up, then come back to **one** focus, not five.\n\nYour next game is a fresh lobby. Play slow, accurate, 100% aware.`,
      card: { title: "Tilt & ELO Guard", focus: "Reset before you re-queue", steps: ["Stand up + water", "40-min break if 3 deaths/20m", "Pick ONE focus", "Max 3 games/hour"], tag: "Mental" },
    }),
  },
  {
    keys: /drop|land|loot|farm|glide|redeploy|shockwave|ammo/i,
    reply: () => ({
      text: `**Drop, loot & farm path (1K→5K PR standard):**\n- Never skip **big ammo boxes** — they drop shields.\n- Farm rule: **Brick ≥3 normal / ≥6 crit**, **Metal ≥4 normal / ≥7 crit** — skip nodes below that.\n- Post-May 14 2026: redeploy the glider at your marked height to avoid the **2-second stun roll**.\n- Use a **shockwave off spawn** — 10 seconds of unlimited stamina/speed = ~50% faster loot & farm.\n\nNext action: build your route in **Lab → Drop & Farm**.`,
      card: { title: "Off-Spawn Route", focus: "First to loot, full mats", steps: ["Redeploy at marker", "Shockwave → loot chain", "Hit every ammo box", "Farm only rule-passing nodes"], tag: "Drop Map" },
    }),
  },
  {
    keys: /edit|mechanic|piece control|phase|pickaxe|pre-?fire/i,
    reply: () => ({
      text: `**Mechanics = intuition from thousands of high-level reps**, not thinking.\n\n- **Mess-Up Recovery:** missed edit? Fix it and regain awareness *immediately* — don't panic for -100.\n- **Phasing:** ramp phase; full-momentum 1-HP AR/shotgun sprint phase; crouch-spam phase from below.\n- **Pickaxe bait:** pull pickaxe for the audio cue, insta-swap to shotgun.\n- **Pre-fire** sloppy peanut-butter edits by tracking them through builds.\n\nIf you lose track of the enemy while editing, you're editing too fast for your level.`,
    }),
  },
];

const CHANNEL_OPENERS: Record<ChannelSlug, (c: Ctx) => { text: string; card?: PlaybookCard }> = {
  "pre-game-briefing": (c) => {
    const leak = topLeak(c);
    const blocks = dailyBlocks(c.profile.daily_available_hours);
    const ratio = rankedCustomsRatio(c.grind);
    return {
      text: `**Pre-game briefing for ${c.profile.display_name}.**\n\n**Today's single focus:** ${c.memory.active_weekly_directive}.\n${leak ? `Why: **${leak.share}%** of your logged deaths are "${leak.tag}" (${leak.trend === "up" ? "rising" : leak.trend === "down" ? "falling — keep going" : "steady"}).\n` : ""}\n**Warm-up:** ${blocks.map((b) => b.label).join(" → ")}.\n**Ratio check:** Ranked:Customs is ${ratio.ratio}:1 this week (target 5:1).\n**Drop plan:** confirm your route in Lab → Drop & Farm before queueing.`,
      card: { title: "Today's Game Plan", focus: c.memory.active_weekly_directive, steps: blocks.map((b) => b.label), drill: leak?.drill, tag: "Briefing" },
    };
  },
  "live-match-comms": () => ({
    text: `Reset. One focus. **Slow, accurate, 100% aware.** Max 3 games this hour.`,
  }),
  "vod-review-room": (c) => {
    const m = c.matches[0];
    if (!m) return { text: `Log a match or paste a clip link with the **10 seconds before death** and I'll break it down with a drill.` };
    const tag = m.mistake_tags[0] ?? "Over-Edited / Lost Awareness";
    return {
      text: `**Last logged death — ${m.mode} #${m.placement}:**\n- Tag: **${tag}**\n- 10s before death: ${m.root_cause_10s_before_death || "not logged"}\n\n**Diagnosis:** ${LEAK_DRILLS[tag]?.directive ?? tag}.\n**Assigned drill:** ${LEAK_DRILLS[tag]?.drill ?? "Realistic Arena — 30 reps"}.`,
      card: { title: "VOD Fix", focus: tag, steps: ["Re-watch the 10s before death", "Name the decision point", "Run the drill", "Re-test in 3 Ranked games"], drill: LEAK_DRILLS[tag]?.drill, tag: "VOD" },
    };
  },
  "pro-strats-lab": () => ({
    text: `Ask me anything from the **6 Pillars** or the **Fighting Iceberg** — X-peeks, blind-spot height, storm sickness, zone swaps, phasing, queue timing.`,
  }),
  "duo-trio-war-room": (c) => INTENTS.find((i) => i.keys.test("duo"))!.reply(c),
};

const ES: Record<string, string> = {
  "Next action": "Siguiente acción",
  "Today's single focus": "Enfoque único de hoy",
};

export function simulateCoachReply(
  channel: ChannelSlug,
  message: string,
  ctx: Ctx,
  accent: VoiceAccent = "en-US",
): { text: string; card: PlaybookCard | null } {
  const intent = INTENTS.find((i) => i.keys.test(message));
  let out: { text: string; card?: PlaybookCard };
  if (!message.trim() || /brief|plan|today|focus|ready|warm/i.test(message)) out = CHANNEL_OPENERS[channel](ctx);
  else if (intent) out = intent.reply(ctx);
  else if (channel === "live-match-comms") out = CHANNEL_OPENERS["live-match-comms"](ctx);
  else if (channel === "vod-review-room") out = CHANNEL_OPENERS["vod-review-room"](ctx);
  else {
    const leak = topLeak(ctx);
    out = {
      text: `Copy. Here's how that connects to your data:\n\n- Weekly directive: **${ctx.memory.active_weekly_directive}**\n${leak ? `- Biggest leak: **${leak.tag}** (${leak.share}% of deaths) → ${leak.drill}\n` : ""}- Bracket: **${prBracket(pr(ctx)).band}** — ${prBracket(pr(ctx)).rule}\n\nAsk me about X-peeks, box defense, height, storm sickness, queue timing, drop routes, scrims or your duo — I'll go deep.`,
    };
  }
  let text = out.text;
  if (accent.startsWith("es")) {
    for (const [en, es] of Object.entries(ES)) text = text.replaceAll(en, es);
    text = `*(Modo simulación — activa ANTHROPIC_API_KEY para respuestas completas en español.)*\n\n${text}`;
  }
  return { text, card: out.card ?? null };
}

/** Short spoken lines for the 4 live trigger modes. */
export function liveScript(mode: "briefing" | "reset" | "storm" | "greed", ctx: Ctx) {
  switch (mode) {
    case "briefing":
      return `Pre-game briefing. Today's single focus: ${ctx.memory.active_weekly_directive}. Confirm your drop route before you queue. Slow, accurate, one hundred percent aware.`;
    case "reset":
      return `Between-game reset. Take one breath. Forget the last game. If you have died three times in twenty minutes, the forty minute break starts now. Next game: one focus only.`;
    case "storm":
      return `Storm timer live. Warning at five hundred, triple damage at six hundred, elimination at one thousand. Zero ticks in zone one.`;
    case "greed":
      return `Final game. No fear. Take the best loot, take the off-spawn fight, play for the win. One top one hundred spike beats seven safe endgames. Let's go.`;
  }
}
