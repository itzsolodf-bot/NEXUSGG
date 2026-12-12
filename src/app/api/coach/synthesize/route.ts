import { NextResponse } from "next/server";
import { synthesizeMemory } from "@/lib/fortnite-engine/synthesis";
import { emptyMemory } from "@/data/pro-knowledge/demo";
import type { CoachMemory, GrindLog, MatchLog } from "@/lib/types";
import { getAdminSupabase, getServerUser } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const maxDuration = 60;

async function evolveUser(sb: NonNullable<ReturnType<typeof getAdminSupabase>>, userId: string) {
  const [{ data: matches }, { data: grind }, { data: mem }] = await Promise.all([
    sb.from("match_and_vod_logs").select("*").eq("user_id", userId).order("created_at", { ascending: false }).limit(60),
    sb.from("daily_grind_logs").select("*").eq("user_id", userId).order("log_date", { ascending: false }).limit(300),
    sb.from("coach_memory_profiles").select("*").eq("user_id", userId).maybeSingle(),
  ]);
  const next = synthesizeMemory({ ...emptyMemory(), ...(mem ?? {}) } as CoachMemory, (matches ?? []) as MatchLog[], (grind ?? []) as GrindLog[]);
  const { synthesis_notes, ...row } = next;
  await sb.from("coach_memory_profiles").upsert({ ...row, user_id: userId }, { onConflict: "user_id" });
  return { ...next, synthesis_notes };
}

/** POST: evolve the signed-in user's memory (or compute from posted data in local mode). */
export async function POST(req: Request) {
  const { user } = await getServerUser();
  const admin = getAdminSupabase();
  if (user && admin) return NextResponse.json({ memory: await evolveUser(admin, user.id), persisted: true });
  const body = (await req.json().catch(() => ({}))) as { memory?: CoachMemory; matches?: MatchLog[]; grind?: GrindLog[] };
  const memory = synthesizeMemory({ ...emptyMemory(), ...(body.memory ?? {}) }, (body.matches ?? []).slice(0, 60), (body.grind ?? []).slice(0, 300));
  return NextResponse.json({ memory, persisted: false });
}

/** GET (Vercel Cron, Bearer CRON_SECRET): 24/7 background synthesis for every active player. */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const admin = getAdminSupabase();
  if (!admin) return NextResponse.json({ evolved: 0, note: "Supabase service role not configured" });
  const since = new Date(Date.now() - 7 * 86_400_000).toISOString();
  const { data } = await admin.from("match_and_vod_logs").select("user_id").gte("created_at", since).limit(5000);
  const ids = [...new Set((data ?? []).map((r) => r.user_id as string))];
  for (const id of ids) await evolveUser(admin, id);
  return NextResponse.json({ evolved: ids.length });
}
