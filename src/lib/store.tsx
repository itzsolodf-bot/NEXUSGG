"use client";
// NexusGG app store: localStorage-first state, optional Supabase write-through + realtime.
// Developed by @SELAHH
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import type {
  CoachMessage, DropRoute, GrindLog, Hardware, LinkedAccount, MatchLog, NexusState, Pillar, PrEvent, Profile,
  SquadConnection, SquadRoster, StatsSnapshot,
} from "./types";
import { STATE_VERSION, demoState, emptyState } from "@/data/pro-knowledge/demo";
import { dailyBlocks, isoDate, prEventDates, tiltCheck, uid } from "./fortnite-engine/core";
import { synthesizeMemory } from "./fortnite-engine/synthesis";
import { getSupabase } from "./supabase/client";
import { CloudSync } from "./supabase/sync";

const KEY = "nexusgg:state:v3";
export const FREE_DAILY_AI = 3;
export const FREE_DAILY_EXPORTS = 1;

export type PaywallReason = "ai_limit" | "voice" | "vod" | "hardware" | "export" | "squad_sync" | "manual";

interface Ctx {
  ready: boolean;
  state: NexusState;
  isPro: boolean;
  session: Session | null;
  cloud: boolean;
  paywall: PaywallReason | null;
  openPaywall: (r: PaywallReason) => void;
  closePaywall: () => void;
  aiRemaining: number;
  updateProfile: (patch: Partial<Profile>) => void;
  setDemoMode: (on: boolean) => Promise<void>;
  completeOnboarding: (patch: Partial<Profile>, mode: "demo" | "clean") => void;
  logGrind: (g: { pillar: Pillar; minutes: number; focus?: string; notes?: string; executed?: boolean | null; date?: string }) => void;
  quickDone: () => number;
  addTodayNote: (note: string) => void;
  setFocusExecuted: (executed: boolean) => void;
  deleteGrind: (id: string) => void;
  logMatch: (m: Omit<MatchLog, "id" | "user_id" | "created_at">) => MatchLog;
  updateMatch: (id: string, patch: Partial<MatchLog>) => void;
  registerDeath: () => { triggered: boolean; inWindow: number };
  startCooldown: (minutes?: number) => void;
  clearCooldown: () => void;
  addPrEvent: (e: { tournament_name: string; placement: number; pr_earned: number; event_date: string }) => void;
  deletePrEvent: (id: string) => void;
  addStats: (s: Omit<StatsSnapshot, "id" | "user_id">) => void;
  addMessage: (m: Omit<CoachMessage, "id" | "created_at"> & { id?: string }) => CoachMessage;
  patchMessage: (id: string, patch: Partial<CoachMessage>, persist?: boolean) => void;
  clearChannel: (channel: CoachMessage["channel"]) => void;
  setHardware: (h: Omit<Hardware, "id" | "user_id"> & { id?: string }) => void;
  saveDrop: (d: Omit<DropRoute, "id" | "user_id"> & { id?: string }) => void;
  deleteDrop: (id: string) => void;
  addFriend: (f: Omit<SquadConnection, "id" | "user_id">) => void;
  removeFriend: (id: string) => void;
  updateFriend: (id: string, patch: Partial<SquadConnection>) => void;
  saveRoster: (r: Omit<SquadRoster, "id" | "owner_id"> & { id?: string }) => void;
  linkAccount: (a: Omit<LinkedAccount, "id" | "user_id">) => void;
  unlinkAccount: (id: string) => void;
  consumeAi: () => boolean;
  canExport: () => boolean;
  recordExport: () => void;
  unlockPro: (tier: Profile["subscription_tier"]) => void;
  evolve: () => void;
  resetAll: () => void;
  signOut: () => Promise<void>;
}

const StoreCtx = createContext<Ctx | null>(null);

function load(): NexusState | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as NexusState;
    if (s.version !== STATE_VERSION) return null;
    return s;
  } catch {
    return null;
  }
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<NexusState>(() => emptyState());
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [paywall, setPaywall] = useState<Ctx["paywall"]>(null);
  const syncRef = useRef<CloudSync | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;

  // Cloud write-through only for signed-in Clean-mode accounts (demo data never leaves the device).
  const cloud = useCallback(() => (syncRef.current && !stateRef.current.profile.demo_mode ? syncRef.current : null), []);

  const commit = useCallback((fn: (s: NexusState) => NexusState) => {
    setState((prev) => {
      const next = fn(prev);
      try {
        localStorage.setItem(KEY, JSON.stringify(next));
      } catch {
        /* quota — ignore */
      }
      return next;
    });
  }, []);

  /* ── boot ── */
  useEffect(() => {
    const local = load();
    setState(local ?? emptyState());
    setReady(true);

    const sb = getSupabase();
    if (!sb) return;
    let unsubRealtime: (() => void) | null = null;
    const attach = async (sess: Session | null) => {
      setSession(sess);
      unsubRealtime?.();
      unsubRealtime = null;
      if (!sess) {
        syncRef.current = null;
        return;
      }
      const sync = new CloudSync(sb, sess.user.id);
      syncRef.current = sync;
      const current = load();
      if (current?.profile.demo_mode && current.profile.id === sess.user.id) {
        await sync.ensureChannels();
      } else {
        const pulled = await sync.pull().catch(() => null);
        if (pulled) commit(() => pulled);
      }
      unsubRealtime = sync.subscribe((m) =>
        commit((s) => (s.messages.some((x) => x.id === m.id) ? s : { ...s, messages: [...s.messages, m] })),
      );
    };
    sb.auth.getSession().then(({ data }) => attach(data.session));
    const { data: sub } = sb.auth.onAuthStateChange((_e, sess) => {
      if (sess?.user.id !== syncRef.current?.userId) void attach(sess);
    });
    return () => {
      sub.subscription.unsubscribe();
      unsubRealtime?.();
    };
  }, [commit]);

  /* ── daily counters reset ── */
  useEffect(() => {
    if (!ready) return;
    const today = isoDate();
    if (state.profile.last_message_reset !== today || state.exportsToday.date !== today) {
      commit((s) => ({
        ...s,
        profile: { ...s.profile, daily_ai_messages_used: s.profile.last_message_reset === today ? s.profile.daily_ai_messages_used : 0, last_message_reset: today },
        exportsToday: s.exportsToday.date === today ? s.exportsToday : { date: today, count: 0 },
      }));
    }
  }, [ready, state.profile.last_message_reset, state.exportsToday.date, commit]);

  const isPro = state.profile.is_pro || state.profile.demo_mode;
  const aiRemaining = isPro ? Infinity : Math.max(0, FREE_DAILY_AI - state.profile.daily_ai_messages_used);

  const runSynthesis = useCallback(
    (s: NexusState): NexusState => {
      const memory = synthesizeMemory(s.memory, s.matches, s.grind);
      void cloud()?.memory(memory);
      return { ...s, memory };
    },
    [cloud],
  );

  const api = useMemo<Omit<Ctx, "ready" | "state" | "isPro" | "session" | "paywall" | "aiRemaining">>(() => ({
    cloud: false,
    openPaywall: (r) => setPaywall(r),
    closePaywall: () => setPaywall(null),

    updateProfile: (patch) =>
      commit((s) => {
        const profile = { ...s.profile, ...patch };
        void cloud()?.profile(profile);
        return { ...s, profile };
      }),

    setDemoMode: async (on) => {
      const cur = stateRef.current;
      // Identity, preferences and billing follow the player across modes; empty fields fall back to mode defaults.
      const { demo_mode: _dm, ...rest } = cur.profile;
      void _dm;
      const keep = Object.fromEntries(Object.entries(rest).filter(([, v]) => v !== null && v !== "")) as Partial<Profile>;
      if (on) {
        commit(() => demoState(keep));
        return;
      }
      const sync = syncRef.current;
      if (sync) {
        const pulled = await sync.pull().catch(() => null);
        if (pulled) {
          commit(() => ({ ...pulled, profile: { ...pulled.profile, demo_mode: false } }));
          void sync.profile({ ...pulled.profile, demo_mode: false });
          return;
        }
      }
      commit(() => {
        const e = emptyState(keep);
        return { ...e, onboarded: true };
      });
    },

    completeOnboarding: (patch, mode) => {
      const id = syncRef.current?.userId ?? stateRef.current.profile.id;
      const demo = mode === "demo";
      const merged = { ...patch, id, username: patch.username || (demo ? "nexus_selahh" : "player"), display_name: patch.display_name || (demo ? "Nexus Grinder" : "Player") };
      if (demo) {
        const s = { ...demoState(merged), onboarded: true };
        commit(() => s);
        void syncRef.current?.profile(s.profile);
      } else {
        const s = { ...emptyState(merged), onboarded: true };
        commit(() => s);
        void syncRef.current?.profile(s.profile);
        void syncRef.current?.ensureChannels();
      }
    },

    logGrind: ({ pillar, minutes, focus, notes, executed, date }) =>
      commit((s) => {
        const g: GrindLog = {
          id: uid(), user_id: s.profile.id, log_date: date ?? isoDate(), pillar, minutes_logged: Math.max(1, Math.round(minutes)),
          session_single_focus: focus ?? s.memory.active_weekly_directive, focus_executed: executed ?? null, notes: notes ?? "",
          intensity_level: minutes >= 120 ? 4 : minutes >= 60 ? 3 : minutes >= 30 ? 2 : 1, created_at: new Date().toISOString(),
        };
        void cloud()?.upsert("daily_grind_logs", g);
        return runSynthesis({ ...s, grind: [g, ...s.grind] });
      }),

    quickDone: () => {
      const s = stateRef.current;
      const blocks = dailyBlocks(s.profile.daily_available_hours);
      const today = isoDate();
      const logs: GrindLog[] = blocks.map((b) => ({
        id: uid(), user_id: s.profile.id, log_date: today, pillar: b.pillar, minutes_logged: b.minutes,
        session_single_focus: s.memory.active_weekly_directive, focus_executed: null, notes: "Planned block — 1-tap Done",
        intensity_level: b.minutes >= 60 ? 3 : 2, created_at: new Date().toISOString(),
      }));
      logs.forEach((g) => void cloud()?.upsert("daily_grind_logs", g));
      commit((st) => runSynthesis({ ...st, grind: [...logs, ...st.grind] }));
      return blocks.reduce((a, b) => a + b.minutes, 0);
    },

    addTodayNote: (note) =>
      commit((s) => {
        const today = isoDate();
        const idx = s.grind.findIndex((g) => g.log_date === today);
        if (idx === -1) {
          const g: GrindLog = {
            id: uid(), user_id: s.profile.id, log_date: today, pillar: "vod_review", minutes_logged: 5,
            session_single_focus: s.memory.active_weekly_directive, focus_executed: null, notes: note, intensity_level: 1,
            created_at: new Date().toISOString(),
          };
          void cloud()?.upsert("daily_grind_logs", g);
          return { ...s, grind: [g, ...s.grind] };
        }
        const grind = [...s.grind];
        grind[idx] = { ...grind[idx], notes: grind[idx].notes ? `${grind[idx].notes}\n${note}` : note };
        void cloud()?.upsert("daily_grind_logs", grind[idx]);
        return { ...s, grind };
      }),

    setFocusExecuted: (executed) =>
      commit((s) => {
        const today = isoDate();
        const grind = s.grind.map((g) => (g.log_date === today ? { ...g, focus_executed: executed } : g));
        grind.filter((g) => g.log_date === today).forEach((g) => void cloud()?.upsert("daily_grind_logs", g));
        return { ...s, grind };
      }),

    deleteGrind: (id) =>
      commit((s) => {
        void cloud()?.remove("daily_grind_logs", id);
        return runSynthesis({ ...s, grind: s.grind.filter((g) => g.id !== id) });
      }),

    logMatch: (m) => {
      const match: MatchLog = { ...m, id: uid(), user_id: stateRef.current.profile.id, created_at: new Date().toISOString() };
      void cloud()?.upsert("match_and_vod_logs", match);
      commit((s) => runSynthesis({ ...s, matches: [match, ...s.matches] }));
      return match;
    },

    updateMatch: (id, patch) =>
      commit((s) => {
        const matches = s.matches.map((m) => (m.id === id ? { ...m, ...patch } : m));
        const m = matches.find((x) => x.id === id);
        if (m) void cloud()?.upsert("match_and_vod_logs", m);
        return runSynthesis({ ...s, matches });
      }),

    registerDeath: () => {
      const now = new Date();
      const recent = [...stateRef.current.tilt.recentDeaths, now.toISOString()].filter(
        (t) => now.getTime() - new Date(t).getTime() <= 20 * 60_000,
      );
      const check = tiltCheck(recent, now);
      commit((s) => ({
        ...s,
        tilt: {
          recentDeaths: check.triggered ? [] : recent,
          cooldownEndsAt: check.triggered ? new Date(now.getTime() + 40 * 60_000).toISOString() : s.tilt.cooldownEndsAt,
        },
      }));
      return check;
    },
    startCooldown: (minutes = 40) =>
      commit((s) => ({ ...s, tilt: { recentDeaths: [], cooldownEndsAt: new Date(Date.now() + minutes * 60_000).toISOString() } })),
    clearCooldown: () => commit((s) => ({ ...s, tilt: { ...s.tilt, cooldownEndsAt: null } })),

    addPrEvent: (e) =>
      commit((s) => {
        const ev: PrEvent = { ...e, id: uid(), user_id: s.profile.id, ...prEventDates(e.event_date) };
        void cloud()?.prEvent(ev);
        return { ...s, prEvents: [ev, ...s.prEvents].sort((a, b) => b.event_date.localeCompare(a.event_date)) };
      }),
    deletePrEvent: (id) =>
      commit((s) => {
        void cloud()?.remove("pr_decay_events", id);
        return { ...s, prEvents: s.prEvents.filter((e) => e.id !== id) };
      }),

    addStats: (st) =>
      commit((s) => {
        const snap: StatsSnapshot = { ...st, id: uid(), user_id: s.profile.id };
        void cloud()?.stats(snap);
        const rest = s.stats.filter((x) => x.synced_date !== snap.synced_date);
        return runSynthesis({ ...s, stats: [snap, ...rest].sort((a, b) => b.synced_date.localeCompare(a.synced_date)) });
      }),

    addMessage: (m) => {
      const msg: CoachMessage = { ...m, id: m.id ?? uid(), created_at: new Date().toISOString() };
      if (msg.sender === "user" || msg.content) void cloud()?.message(msg);
      commit((s) => ({ ...s, messages: [...s.messages, msg] }));
      return msg;
    },
    patchMessage: (id, patch, persist = false) =>
      commit((s) => {
        const messages = s.messages.map((m) => (m.id === id ? { ...m, ...patch } : m));
        if (persist) {
          const m = messages.find((x) => x.id === id);
          if (m) void cloud()?.message(m);
        }
        return { ...s, messages };
      }),
    clearChannel: (channel) => commit((s) => ({ ...s, messages: s.messages.filter((m) => m.channel !== channel) })),

    setHardware: (h) =>
      commit((s) => {
        const hw: Hardware = { ...h, id: h.id ?? s.hardware?.id ?? uid(), user_id: s.profile.id };
        void cloud()?.hardware(hw);
        return { ...s, hardware: hw };
      }),

    saveDrop: (d) =>
      commit((s) => {
        const drop: DropRoute = { ...d, id: d.id ?? uid(), user_id: s.profile.id };
        void cloud()?.upsert("drop_maps_and_routes", drop);
        const exists = s.drops.some((x) => x.id === drop.id);
        return { ...s, drops: exists ? s.drops.map((x) => (x.id === drop.id ? drop : x)) : [drop, ...s.drops] };
      }),
    deleteDrop: (id) =>
      commit((s) => {
        void cloud()?.remove("drop_maps_and_routes", id);
        return { ...s, drops: s.drops.filter((d) => d.id !== id) };
      }),

    addFriend: (f) =>
      commit((s) => {
        const fr: SquadConnection = { ...f, id: uid(), user_id: s.profile.id };
        void cloud()?.upsert("squad_connections", fr);
        return { ...s, squadConnections: [...s.squadConnections, fr] };
      }),
    removeFriend: (id) =>
      commit((s) => {
        void cloud()?.remove("squad_connections", id);
        return {
          ...s,
          squadConnections: s.squadConnections.filter((f) => f.id !== id),
          rosters: s.rosters.map((r) => ({ ...r, member_ids: r.member_ids.filter((m) => m !== id) })),
        };
      }),
    updateFriend: (id, patch) =>
      commit((s) => {
        const squadConnections = s.squadConnections.map((f) => (f.id === id ? { ...f, ...patch } : f));
        const f = squadConnections.find((x) => x.id === id);
        if (f) void cloud()?.upsert("squad_connections", f);
        return { ...s, squadConnections };
      }),
    saveRoster: (r) =>
      commit((s) => {
        const roster: SquadRoster = { ...r, id: r.id ?? uid(), owner_id: s.profile.id };
        void cloud()?.roster(roster);
        const exists = s.rosters.some((x) => x.id === roster.id);
        return { ...s, rosters: exists ? s.rosters.map((x) => (x.id === roster.id ? roster : x)) : [roster, ...s.rosters] };
      }),

    linkAccount: (a) =>
      commit((s) => {
        const existing = s.linked.find((l) => l.provider === a.provider);
        const acc: LinkedAccount = { ...a, id: existing?.id ?? uid(), user_id: s.profile.id };
        void cloud()?.upsert("linked_accounts", acc, "user_id,provider");
        return { ...s, linked: [...s.linked.filter((l) => l.provider !== a.provider), acc] };
      }),
    unlinkAccount: (id) =>
      commit((s) => {
        void cloud()?.remove("linked_accounts", id);
        return { ...s, linked: s.linked.filter((l) => l.id !== id) };
      }),

    consumeAi: () => {
      const s = stateRef.current;
      const pro = s.profile.is_pro || s.profile.demo_mode;
      if (!pro && s.profile.daily_ai_messages_used >= FREE_DAILY_AI) {
        setPaywall("ai_limit");
        return false;
      }
      commit((st) => ({ ...st, profile: { ...st.profile, daily_ai_messages_used: st.profile.daily_ai_messages_used + 1, last_message_reset: isoDate() } }));
      return true;
    },

    canExport: () => {
      const s = stateRef.current;
      return s.profile.is_pro || s.profile.demo_mode || s.exportsToday.count < FREE_DAILY_EXPORTS;
    },
    recordExport: () => commit((s) => ({ ...s, exportsToday: { date: isoDate(), count: s.exportsToday.count + 1 } })),

    unlockPro: (tier) => commit((s) => ({ ...s, profile: { ...s.profile, is_pro: tier !== "free", subscription_tier: tier } })),

    evolve: () => commit((s) => runSynthesis(s)),

    resetAll: () => {
      localStorage.removeItem(KEY);
      commit(() => emptyState());
    },

    signOut: async () => {
      await getSupabase()?.auth.signOut();
      syncRef.current = null;
      setSession(null);
    },
  }), [commit, cloud, runSynthesis]);

  const value: Ctx = { ...api, ready, state, isPro, session, cloud: Boolean(session && !state.profile.demo_mode), paywall, aiRemaining };
  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}

export function useNexus() {
  const ctx = useContext(StoreCtx);
  if (!ctx) throw new Error("useNexus must be used inside <StoreProvider>");
  return ctx;
}

/** Persist a finished coach message to the cloud (called after streaming completes). */
export function usePersistMessage() {
  const { patchMessage } = useNexus();
  return (id: string, patch: Partial<CoachMessage>) => patchMessage(id, patch, true);
}
