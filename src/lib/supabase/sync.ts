"use client";
// Cloud persistence layer. Pulls a full NexusState from Supabase on sign-in and writes
// through every mutation while the account is in Clean (non-demo) mode.
import type { SupabaseClient } from "@supabase/supabase-js";
import type { ChannelSlug, CoachMessage, NexusState, Profile } from "@/lib/types";
import { emptyMemory, emptyState } from "@/data/pro-knowledge/demo";
import { isoDate } from "@/lib/fortnite-engine/core";

const CHANNELS: { slug: ChannelSlug; title: string; description: string }[] = [
  { slug: "pre-game-briefing", title: "#pre-game-briefing", description: "Single focus, warm-up check, drop plan, pre-cup game plan" },
  { slug: "live-match-comms", title: "#live-match-comms", description: "Between-game resets, queue timing, final-game greed calls" },
  { slug: "vod-review-room", title: "#vod-review-room", description: "Clips, 10-seconds-before-death logs, drill assignments" },
  { slug: "pro-strats-lab", title: "#pro-strats-lab", description: "6 Pillars + Fighting Iceberg deep Q&A" },
  { slug: "duo-trio-war-room", title: "#duo-trio-war-room", description: "Combined stats, role balance, carry plans" },
];

export class CloudSync {
  private channelIds = new Map<ChannelSlug, string>();
  constructor(private sb: SupabaseClient, public userId: string) {}

  private warn(where: string, error: unknown) {
    if (error) console.warn(`[NexusGG sync] ${where}`, error);
  }

  async ensureChannels() {
    const { data } = await this.sb.from("coach_channels").select("id, slug").eq("user_id", this.userId);
    (data ?? []).forEach((c) => this.channelIds.set(c.slug as ChannelSlug, c.id));
    const missing = CHANNELS.filter((c) => !this.channelIds.has(c.slug));
    if (missing.length) {
      const { data: created, error } = await this.sb
        .from("coach_channels")
        .upsert(missing.map((c) => ({ ...c, user_id: this.userId })), { onConflict: "user_id,slug" })
        .select("id, slug");
      this.warn("channels", error);
      (created ?? []).forEach((c) => this.channelIds.set(c.slug as ChannelSlug, c.id));
    }
  }

  slugFor(channelId: string): ChannelSlug | undefined {
    for (const [slug, id] of this.channelIds) if (id === channelId) return slug;
    return undefined;
  }

  async pull(): Promise<NexusState | null> {
    const uid = this.userId;
    const { data: profile } = await this.sb.from("profiles").select("*").eq("id", uid).maybeSingle();
    if (!profile) return null;
    await this.ensureChannels();
    const q = <T,>(table: string, order?: string) => {
      let b = this.sb.from(table).select("*").eq("user_id", uid);
      if (order) b = b.order(order, { ascending: false });
      return b.limit(1000).then((r) => (r.data ?? []) as T[]);
    };
    const [linked, stats, prEvents, grind, matches, squadConnections, drops, hw, memRows, rosters, msgs] = await Promise.all([
      q<NexusState["linked"][number]>("linked_accounts"),
      q<NexusState["stats"][number]>("player_stats_snapshots", "synced_date"),
      q<NexusState["prEvents"][number]>("pr_decay_events", "event_date"),
      q<NexusState["grind"][number]>("daily_grind_logs", "log_date"),
      q<NexusState["matches"][number]>("match_and_vod_logs", "created_at"),
      q<NexusState["squadConnections"][number]>("squad_connections"),
      q<NexusState["drops"][number]>("drop_maps_and_routes"),
      q<NonNullable<NexusState["hardware"]>>("hardware_and_binds"),
      q<NexusState["memory"]>("coach_memory_profiles"),
      this.sb.from("squad_rosters").select("*").eq("owner_id", uid).then((r) => (r.data ?? []) as NexusState["rosters"]),
      this.sb.from("coach_messages").select("*").eq("user_id", uid).order("created_at", { ascending: true }).limit(500)
        .then((r) => r.data ?? []),
    ]);
    const base = emptyState(profile as Profile);
    const mem = memRows[0];
    return {
      ...base,
      profile: { ...base.profile, ...(profile as Profile), demo_mode: false },
      linked, stats, prEvents, grind, matches, squadConnections, drops, rosters,
      hardware: hw[0] ?? null,
      memory: mem ? { ...emptyMemory(), ...mem, synthesis_notes: [] } : emptyMemory(),
      messages: msgs.map((m) => ({
        id: m.id, channel: this.slugFor(m.channel_id) ?? "pro-strats-lab", sender: m.sender, content: m.content,
        voice_audio_played: m.voice_audio_played, structured_playbook_card: m.structured_playbook_card, created_at: m.created_at,
      })) as CoachMessage[],
      onboarded: Boolean((profile as Profile).birth_date),
    };
  }

  async profile(p: Profile) {
    // Billing columns are server-controlled (Stripe webhook); never sent from the client.
    const { is_pro: _a, subscription_tier: _b, stripe_customer_id: _c, created_at: _d, ...rest } = p;
    void _a; void _b; void _c; void _d;
    const { error } = await this.sb.from("profiles").upsert({ ...rest, id: this.userId });
    this.warn("profile", error);
  }

  async upsert(table: string, row: object, onConflict?: string) {
    const { error } = await this.sb.from(table).upsert({ ...row, user_id: this.userId }, onConflict ? { onConflict } : undefined);
    this.warn(table, error);
  }

  async remove(table: string, id: string) {
    const { error } = await this.sb.from(table).delete().eq("id", id).eq("user_id", this.userId);
    this.warn(`delete ${table}`, error);
  }

  async prEvent(row: NexusState["prEvents"][number]) {
    // decay/expiration are generated columns in Postgres.
    const { decay_start_date: _a, expiration_date: _b, ...rest } = row;
    void _a; void _b;
    await this.upsert("pr_decay_events", rest);
  }

  async stats(row: NexusState["stats"][number]) {
    await this.upsert("player_stats_snapshots", { ...row, synced_date: row.synced_date || isoDate() }, "user_id,synced_date");
  }

  async memory(m: NexusState["memory"]) {
    const { synthesis_notes: _n, ...rest } = m;
    void _n;
    await this.upsert("coach_memory_profiles", rest, "user_id");
  }

  async hardware(h: NonNullable<NexusState["hardware"]>) {
    await this.upsert("hardware_and_binds", h, "user_id");
  }

  async roster(r: NexusState["rosters"][number]) {
    const { error } = await this.sb.from("squad_rosters").upsert({ ...r, owner_id: this.userId });
    this.warn("roster", error);
  }

  async message(m: CoachMessage) {
    const channel_id = this.channelIds.get(m.channel);
    if (!channel_id) return;
    const { error } = await this.sb.from("coach_messages").upsert({
      id: m.id, channel_id, user_id: this.userId, sender: m.sender, content: m.content,
      voice_audio_played: m.voice_audio_played, structured_playbook_card: m.structured_playbook_card, created_at: m.created_at,
    });
    this.warn("message", error);
  }

  /** Realtime: messages written from another device / the server appear instantly. */
  subscribe(onMessage: (m: CoachMessage) => void) {
    const ch = this.sb
      .channel(`nexus-coach-${this.userId}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "coach_messages", filter: `user_id=eq.${this.userId}` }, (payload) => {
        const m = payload.new as Record<string, unknown>;
        onMessage({
          id: m.id as string, channel: this.slugFor(m.channel_id as string) ?? "pro-strats-lab",
          sender: m.sender as CoachMessage["sender"], content: m.content as string,
          voice_audio_played: Boolean(m.voice_audio_played), structured_playbook_card: (m.structured_playbook_card as CoachMessage["structured_playbook_card"]) ?? null,
          created_at: m.created_at as string,
        });
      })
      .subscribe();
    return () => {
      void this.sb.removeChannel(ch);
    };
  }
}
