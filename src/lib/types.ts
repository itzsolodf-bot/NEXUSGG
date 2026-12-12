// NexusGG domain types — mirror supabase/migrations/001_nexusgg_schema.sql
// Developed by @SELAHH

export type Region = "NAC" | "NAE" | "NAW" | "EU" | "BR" | "OCE" | "ASIA" | "ME";
export type Platform = "PC" | "PS5" | "Xbox" | "Switch" | "Mobile";
export type InputType = "KBM" | "Controller" | "Claw" | "Hybrid";
export type Role = "IGL" | "Fragger" | "Support" | "2-in-1" | "3-in-1";
export type Tier = "free" | "pro_monthly" | "pro_yearly";
export type VoiceGender = "male" | "female";
export type VoiceAccent = "en-US" | "en-GB" | "es-MX" | "es-ES";
export type Pillar = "aim_trainer" | "fighting_creative" | "ranked_wkey" | "scrims" | "vod_review";
export type MatchMode = "Ranked" | "Scrim" | "Tournament" | "Creative_1v1" | "Tokens";
export type ChannelSlug =
  | "pre-game-briefing"
  | "live-match-comms"
  | "vod-review-room"
  | "pro-strats-lab"
  | "duo-trio-war-room";

export interface Profile {
  id: string;
  username: string;
  display_name: string;
  birth_date: string | null;
  is_pro: boolean;
  stripe_customer_id: string | null;
  subscription_tier: Tier;
  daily_ai_messages_used: number;
  last_message_reset: string;
  region: Region;
  city: string;
  estimated_ping: number;
  platform: Platform;
  input_type: InputType;
  primary_role: Role;
  daily_available_hours: number;
  weekly_available_hours: number;
  goal_1_year: string;
  goal_monthly: string;
  goal_weekly: string;
  starting_season: string;
  favorite_season: string;
  favorite_season_wallpaper_url: string | null;
  equipped_skin_id: string | null;
  equipped_skin_name: string | null;
  equipped_skin_image: string | null;
  equipped_backbling_id: string | null;
  equipped_pickaxe_id: string | null;
  equipped_wrap_id: string | null;
  voice_gender: VoiceGender;
  voice_accent: VoiceAccent;
  voice_enabled: boolean;
  demo_mode: boolean;
  created_at: string;
}

export interface LinkedAccount {
  id: string;
  user_id: string;
  provider: "epic" | "psn" | "xbox" | "nintendo" | "fortnitetracker";
  external_account_id: string;
  external_username: string;
  verified: boolean;
  last_synced_at: string | null;
}

export interface StatsSnapshot {
  id: string;
  user_id: string;
  synced_date: string;
  current_pr: number;
  regional_pr_rank: number;
  earnings_usd: number;
  ranked_tier: string;
  unreal_win_rate: number;
  kd_ratio: number;
  matches_played: number;
  scrim_tier: string;
  manuscrims_ladder_points: number;
}

export interface PrEvent {
  id: string;
  user_id: string;
  tournament_name: string;
  placement: number;
  pr_earned: number;
  event_date: string;
  decay_start_date: string;
  expiration_date: string;
}

export interface GrindLog {
  id: string;
  user_id: string;
  log_date: string;
  pillar: Pillar;
  minutes_logged: number;
  session_single_focus: string;
  focus_executed: boolean | null;
  notes: string;
  intensity_level: number;
  created_at: string;
}

export interface VodAnalysis {
  summary: string;
  timestamps: { t: string; note: string }[];
  primary_leak: string;
  drill: string;
  confidence: number;
}

export interface MatchLog {
  id: string;
  user_id: string;
  mode: MatchMode;
  placement: number;
  eliminations: number;
  match_duration_minutes: number;
  died_within_20_min_streak: number;
  mistake_tags: string[];
  root_cause_10s_before_death: string;
  clip_url: string;
  ai_vod_analysis: VodAnalysis | null;
  created_at: string;
}

export interface SquadConnection {
  id: string;
  user_id: string;
  friend_epic_id: string;
  friend_username: string;
  friend_skin_image: string;
  friend_pr: number;
  friend_weekly_hours: number;
  status: "imported" | "invited" | "active";
}

export interface SquadRoster {
  id: string;
  owner_id: string;
  squad_name: string;
  mode: "Duo" | "Trio";
  member_ids: string[]; // squad_connection ids locally / profile uuids in cloud
  assigned_roles: Record<string, Role>;
  shared_drop_poi: string;
}

export interface GliderMarker { x: number; y: number; label: string; redeploy_at_m: number; note: string }
export interface LootWaypoint { x: number; y: number; kind: "chest" | "floor" | "ammo_box" | "shockwave" | "vending"; label: string }
export interface FarmNode { x: number; y: number; material: "wood" | "brick" | "metal"; normal_yield: number; crit_yield: number; label: string }
export interface StormPlan { zone1: string; zone2: string; zone5_deadside: string; mobility: string }

export interface DropRoute {
  id: string;
  user_id: string;
  poi_name: string;
  playstyle_fit: "Off-Spawn Aggro" | "Balanced" | "Dead-Side Endgame";
  glider_markers: GliderMarker[];
  loot_waypoints: LootWaypoint[];
  farm_nodes: FarmNode[];
  storm_sickness_plan: StormPlan;
}

export interface OptimizationItem { area: string; status: "good" | "warn" | "fix"; finding: string; action: string }
export interface Hardware {
  id: string;
  user_id: string;
  cpu: string;
  gpu: string;
  ram: string;
  monitor_hz: number;
  router_setup: string;
  binds_json: Record<string, string>;
  sensitivity_json: Record<string, number>;
  compared_pro: string;
  ai_optimization_report: { score: number; items: OptimizationItem[]; generated_at: string } | null;
}

export interface PlaybookCard {
  title: string;
  focus: string;
  steps: string[];
  drill?: string;
  tag?: string;
}

export interface CoachMessage {
  id: string;
  channel: ChannelSlug;
  sender: "user" | "nexus_coach";
  content: string;
  voice_audio_played: boolean;
  structured_playbook_card: PlaybookCard | null;
  created_at: string;
}

export interface Leak { tag: string; count: number; share: number; trend: "up" | "down" | "flat"; drill: string }

export interface CoachMemory {
  recurring_leaks: Leak[];
  mastered_skills: string[];
  active_weekly_directive: string;
  evolution_cycle_count: number;
  last_evolved_at: string | null;
  synthesis_notes: string[];
}

export interface TiltState { cooldownEndsAt: string | null; recentDeaths: string[] }

export interface NexusState {
  version: number;
  profile: Profile;
  linked: LinkedAccount[];
  stats: StatsSnapshot[];
  prEvents: PrEvent[];
  grind: GrindLog[];
  matches: MatchLog[];
  squadConnections: SquadConnection[];
  rosters: SquadRoster[];
  drops: DropRoute[];
  hardware: Hardware | null;
  messages: CoachMessage[];
  memory: CoachMemory;
  tilt: TiltState;
  exportsToday: { date: string; count: number };
  onboarded: boolean;
}
