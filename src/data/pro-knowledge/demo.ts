// Pre-Loaded Pro Demo dataset + Clean Empty-State factory.
import type { NexusState, Profile, GrindLog, MatchLog, PrEvent, Pillar, CoachMemory, CoachMessage, ChannelSlug } from "@/lib/types";
import { addDays, isoDate, prEventDates, seeded, uid } from "@/lib/fortnite-engine/core";
import { synthesizeMemory } from "@/lib/fortnite-engine/synthesis";
import { FALLBACK_COSMETICS } from "./catalog";

export const STATE_VERSION = 3;

export function baseProfile(id = "local-user"): Profile {
  return {
    id,
    username: "player",
    display_name: "Player",
    birth_date: null,
    is_pro: false,
    stripe_customer_id: null,
    subscription_tier: "free",
    daily_ai_messages_used: 0,
    last_message_reset: isoDate(),
    region: "NAC",
    city: "",
    estimated_ping: 25,
    platform: "PC",
    input_type: "KBM",
    primary_role: "Fragger",
    daily_available_hours: 3,
    weekly_available_hours: 21,
    goal_1_year: "Reach 5,000 PR",
    goal_monthly: "",
    goal_weekly: "",
    starting_season: "C2S4",
    favorite_season: "C2S4",
    favorite_season_wallpaper_url: null,
    equipped_skin_id: null,
    equipped_skin_name: null,
    equipped_skin_image: null,
    equipped_backbling_id: null,
    equipped_pickaxe_id: null,
    equipped_wrap_id: null,
    voice_gender: "male",
    voice_accent: "en-US",
    voice_enabled: true,
    demo_mode: false,
    created_at: new Date().toISOString(),
  };
}

export const emptyMemory = (): CoachMemory => ({
  recurring_leaks: [],
  mastered_skills: [],
  active_weekly_directive: "Box-fight with 100% awareness — call their position after every edit",
  evolution_cycle_count: 0,
  last_evolved_at: null,
  synthesis_notes: [],
});

export function emptyState(profile?: Partial<Profile>): NexusState {
  const p = { ...baseProfile(), ...profile, demo_mode: false };
  return {
    version: STATE_VERSION,
    profile: p,
    linked: [],
    stats: [],
    prEvents: [],
    grind: [],
    matches: [],
    squadConnections: [],
    rosters: [],
    drops: [],
    hardware: null,
    messages: [],
    memory: emptyMemory(),
    tilt: { cooldownEndsAt: null, recentDeaths: [] },
    exportsToday: { date: isoDate(), count: 0 },
    onboarded: !!profile?.birth_date,
  };
}

export function demoState(profile?: Partial<Profile>): NexusState {
  const rnd = seeded("nexusgg-demo-selahh");
  const today = new Date();
  const uidv = profile?.id ?? "local-user";
  const skin = FALLBACK_COSMETICS[0];
  const p: Profile = {
    ...baseProfile(uidv),
    username: "nexus_selahh",
    display_name: "Nexus Grinder",
    birth_date: "2008-05-14",
    region: "NAC",
    city: "Dallas",
    estimated_ping: 18,
    platform: "PC",
    input_type: "KBM",
    primary_role: "Fragger",
    daily_available_hours: 3,
    weekly_available_hours: 21,
    goal_1_year: "Reach 10,000 PR and qualify for FNCS Grand Finals",
    goal_monthly: "Promote from Vital Lobby 2 to Lobby 1",
    goal_weekly: "Cut 'Healed in Original Box' deaths in half",
    starting_season: "C2S4",
    equipped_skin_id: skin.id,
    equipped_skin_name: skin.name,
    equipped_skin_image: skin.image,
    equipped_backbling_id: "BID_004_BlackKnight",
    equipped_pickaxe_id: "Pickaxe_Lockjaw",
    equipped_wrap_id: "Wrap_002_IceCream",
    ...profile,
    demo_mode: true,
  };

  // 16 weeks of grind
  const pillars: Pillar[] = ["aim_trainer", "fighting_creative", "ranked_wkey", "scrims", "vod_review"];
  const grind: GrindLog[] = [];
  for (let i = 111; i >= 1; i--) {
    const day = addDays(today, -i);
    const consistency = 0.55 + (111 - i) / 111 * 0.35; // improving consistency
    if (i > 9 && rnd() > consistency) continue; // last 9 days always logged → live streak
    for (const pillar of pillars) {
      if (pillar === "scrims" && day.getDay() % 2 === 1) continue;
      if (rnd() < 0.25) continue;
      const base = pillar === "aim_trainer" ? 30 : pillar === "vod_review" ? 25 : pillar === "ranked_wkey" ? 70 : 50;
      grind.push({
        id: uid(), user_id: uidv, log_date: isoDate(day), pillar,
        minutes_logged: Math.round(base * (0.6 + rnd() * 0.9)),
        session_single_focus: "Single-box in solo moving zones & X-peek only when the red X disappears",
        focus_executed: rnd() > 0.3, notes: "", intensity_level: 1 + Math.floor(rnd() * 4),
        created_at: day.toISOString(),
      });
    }
  }

  const tagsWeighted = ["Healed in Original Box", "Healed in Original Box", "Over-Peaked", "Over-Peaked", "Over-Peaked", "Missed X-Peek", "Late Zone Swap", "Panicked in 1x1", "Over-Edited / Lost Awareness", "Wasted Sprint Stamina", "Bad Free-Fall Glide", "Poor Q-Timing"];
  const causes = [
    "Peeked the right-hand window twice, got one-pumped on the second look",
    "Healed in the box I got tagged in; they edited straight in",
    "Rotated after the swap instead of in the 2-second window",
    "Lost track of him while editing, took 120 from the side",
    "Sprinted across open ground and arrived with no stamina",
  ];
  const modes: MatchLog["mode"][] = ["Ranked", "Ranked", "Ranked", "Scrim", "Tournament", "Creative_1v1"];
  const matches: MatchLog[] = [];
  for (let i = 0; i < 42; i++) {
    const t = new Date(today.getTime() - i * 9 * 3600_000 - rnd() * 3600_000);
    const nTags = rnd() < 0.2 ? 0 : rnd() < 0.7 ? 1 : 2;
    const tags = Array.from(new Set(Array.from({ length: nTags }, () => tagsWeighted[Math.floor(rnd() * tagsWeighted.length)])));
    matches.push({
      id: uid(), user_id: uidv, mode: modes[Math.floor(rnd() * modes.length)],
      placement: 1 + Math.floor(rnd() * rnd() * 60), eliminations: Math.floor(rnd() * 9),
      match_duration_minutes: 8 + Math.floor(rnd() * 14),
      died_within_20_min_streak: rnd() < 0.12 ? 3 : Math.floor(rnd() * 2),
      mistake_tags: tags, root_cause_10s_before_death: tags.length ? causes[Math.floor(rnd() * causes.length)] : "",
      clip_url: "", ai_vod_analysis: null, created_at: t.toISOString(),
    });
  }

  const prEvents: PrEvent[] = [
    ["FNCS Divisional Cup — Div 2", 47, 1180, -21],
    ["Solo Cash Cup Final", 212, 410, -45],
    ["Duo Cash Cup", 88, 690, -118],
    ["FNCS Qualifier Round 2", 340, 360, -140],
    ["Solo Victory Cash Cup", 160, 455, -380],
    ["Console Victory Cup", 95, 610, -500],
    ["FNCS Divisional Cup — Div 3", 31, 980, -560],
  ].map(([name, placement, pr, offset]) => {
    const event_date = isoDate(addDays(today, offset as number));
    return { id: uid(), user_id: uidv, tournament_name: name as string, placement: placement as number, pr_earned: pr as number, event_date, ...prEventDates(event_date) };
  });

  const stats = [0, 30, 60, 90, 120, 150, 180].map((d, i) => ({
    id: uid(), user_id: uidv, synced_date: isoDate(addDays(today, -d)),
    current_pr: Math.round(4685 - i * 520 + rnd() * 120), regional_pr_rank: 2140 + i * 900,
    earnings_usd: Math.max(0, 1275 - i * 150), ranked_tier: i === 0 ? "Unreal" : i < 3 ? "Champion" : "Elite",
    unreal_win_rate: Math.max(2, 14.5 - i * 1.6), kd_ratio: Math.round((4.2 - i * 0.3) * 100) / 100,
    matches_played: 1840 - i * 140, scrim_tier: i === 0 ? "Vital Lobby 2" : i < 3 ? "Manuscrims Jade" : "Manuscrims Open",
    manuscrims_ladder_points: Math.max(0, 342 - i * 40),
  }));

  const friends = [
    { name: "VoltFrag", pr: 6210, hrs: 24, skin: FALLBACK_COSMETICS[3] },
    { name: "StormIGL", pr: 3890, hrs: 15, skin: FALLBACK_COSMETICS[6] },
    { name: "TarpGod", pr: 2150, hrs: 30, skin: FALLBACK_COSMETICS[2] },
  ].map((f) => ({
    id: uid(), user_id: uidv, friend_epic_id: `epic_${f.name.toLowerCase()}`, friend_username: f.name,
    friend_skin_image: f.skin.image, friend_pr: f.pr, friend_weekly_hours: f.hrs, status: "active" as const,
  }));

  const state: NexusState = {
    version: STATE_VERSION,
    profile: p,
    linked: [
      { id: uid(), user_id: uidv, provider: "epic", external_account_id: "a1b2c3", external_username: "nexus selahh", verified: true, last_synced_at: today.toISOString() },
      { id: uid(), user_id: uidv, provider: "fortnitetracker", external_account_id: "trn-12345", external_username: "nexus selahh", verified: true, last_synced_at: today.toISOString() },
    ],
    stats,
    prEvents,
    grind,
    matches,
    squadConnections: friends,
    rosters: [
      {
        id: uid(), owner_id: uidv, squad_name: "Nexus Trio", mode: "Trio",
        member_ids: friends.slice(0, 2).map((f) => f.id),
        assigned_roles: { You: "Fragger", VoltFrag: "IGL", StormIGL: "Support" },
        shared_drop_poi: "Nexus Spire",
      },
    ],
    drops: [
      {
        id: uid(), user_id: uidv, poi_name: "Nexus Spire", playstyle_fit: "Off-Spawn Aggro",
        glider_markers: [
          { x: 22, y: 18, label: "Bus jump", redeploy_at_m: 0, note: "Jump 2 tiles past the bridge" },
          { x: 44, y: 38, label: "Redeploy", redeploy_at_m: 95, note: "Redeploy at 95m — skips the 2s stun roll" },
        ],
        loot_waypoints: [
          { x: 50, y: 46, kind: "chest", label: "Roof chest" },
          { x: 55, y: 52, kind: "ammo_box", label: "Big ammo box (shields)" },
          { x: 60, y: 48, kind: "shockwave", label: "Shockwave floor spawn" },
          { x: 64, y: 58, kind: "chest", label: "Basement chest" },
          { x: 70, y: 62, kind: "vending", label: "Vending (mobility refill)" },
        ],
        farm_nodes: [
          { x: 74, y: 40, material: "metal", normal_yield: 5, crit_yield: 8, label: "Container stack" },
          { x: 38, y: 64, material: "brick", normal_yield: 3, crit_yield: 6, label: "Stone wall" },
          { x: 30, y: 52, material: "brick", normal_yield: 2, crit_yield: 4, label: "Small rocks (skip)" },
          { x: 80, y: 70, material: "wood", normal_yield: 6, crit_yield: 10, label: "Pine line (Tarzan)" },
        ],
        storm_sickness_plan: {
          zone1: "0 ticks — loot chain done by 1:40",
          zone2: "Enter storm as Z2 closes (~150 dmg budget)",
          zone5_deadside: "Rotate to complete dead side, hold until Z6 −8s",
          mobility: "Keep 2 shockwaves + vending refill",
        },
      },
    ],
    hardware: {
      id: uid(), user_id: uidv, cpu: "Ryzen 7 7800X3D", gpu: "RTX 4070 Super", ram: "32GB DDR5-6000",
      monitor_hz: 240, router_setup: "Ethernet → ASUS RT-AX86U, QoS on",
      binds_json: { edit: "F", wall: "Q", floor: "MOUSE4", ramp: "E", cone: "MOUSE5", reset: "F", crouch: "LCTRL" },
      sensitivity_json: { dpi: 800, x: 6.4, y: 6.4, targeting: 45, scope: 45 },
      compared_pro: "Bugha",
      ai_optimization_report: null,
    },
    messages: [],
    memory: emptyMemory(),
    tilt: { cooldownEndsAt: null, recentDeaths: [] },
    exportsToday: { date: isoDate(), count: 0 },
    onboarded: true,
  };

  // Evolve memory 142 cycles worth (shown in the War Room header).
  const mem = synthesizeMemory({ ...emptyMemory(), evolution_cycle_count: 141 }, matches, grind, today);
  mem.mastered_skills = Array.from(new Set(["Redeploy timing", "Stamina control", ...mem.mastered_skills]));
  state.memory = mem;

  const welcome = (channel: ChannelSlug, content: string, minsAgo: number): CoachMessage => ({
    id: uid(), channel, sender: "nexus_coach", content, voice_audio_played: false, structured_playbook_card: null,
    created_at: new Date(today.getTime() - minsAgo * 60_000).toISOString(),
  });
  state.messages = [
    welcome("pre-game-briefing", `Morning. Overnight I processed **${matches.slice(0, 30).length} matches**. Your top leak is **${mem.recurring_leaks[0]?.tag ?? "awareness"}** (${mem.recurring_leaks[0]?.share ?? 0}% of deaths). Today's focus: **${mem.active_weekly_directive}**. Type "brief me" for the full plan.`, 240),
    welcome("live-match-comms", "Live comms ready. Tell me your placement after each game and I'll call the reset, queue timing and final-game greed.", 230),
    welcome("vod-review-room", "Paste a clip link or describe the 10 seconds before your death. I'll timestamp it and assign one Creative drill.", 220),
    welcome("pro-strats-lab", "Ask me anything: X-peeks, blind-spot height, storm sickness timing, zone swaps, phasing, queue timing.", 210),
    welcome("duo-trio-war-room", "Nexus Trio loaded: VoltFrag (IGL, 6,210 PR), StormIGL (Support, 3,890 PR) and you. Ask \"how do we balance roles?\"", 200),
  ];
  return state;
}
