import "server-only";
import type { NexusState } from "@/lib/types";
import { emptyMemory, baseProfile } from "@/data/pro-knowledge/demo";

export type CoachCtx = Pick<NexusState, "profile" | "stats" | "matches" | "grind" | "memory" | "hardware" | "prEvents" | "rosters" | "squadConnections">;

/** Validates + normalizes the trimmed context the client sends (never trust shape). */
export function normalizeCtx(raw: unknown): CoachCtx {
  const r = (raw ?? {}) as Partial<CoachCtx>;
  const arr = <T,>(v: unknown, n: number): T[] => (Array.isArray(v) ? (v.slice(0, n) as T[]) : []);
  return {
    profile: { ...baseProfile(), ...(r.profile ?? {}) },
    stats: arr(r.stats, 3),
    matches: arr(r.matches, 30),
    grind: arr(r.grind, 200),
    memory: { ...emptyMemory(), ...(r.memory ?? {}) },
    hardware: r.hardware ?? null,
    prEvents: arr(r.prEvents, 10),
    rosters: arr(r.rosters, 3),
    squadConnections: arr(r.squadConnections, 10),
  };
}
