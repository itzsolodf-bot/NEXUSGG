import { NextResponse } from "next/server";
import { isoDate, seeded } from "@/lib/fortnite-engine/core";

export const runtime = "nodejs";

/** Returns a normalized stats snapshot for an Epic name. Real sources first, deterministic simulation last. */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const name = (url.searchParams.get("name") ?? "").trim().slice(0, 40);
  const platform = url.searchParams.get("platform") ?? "epic";
  const region = (url.searchParams.get("region") ?? "NAC").replace(/[^A-Z]/g, "") || "NAC";
  if (!name) return NextResponse.json({ error: "name required" }, { status: 400 });

  const snapshot = {
    synced_date: isoDate(), current_pr: 0, regional_pr_rank: 0, earnings_usd: 0, ranked_tier: "Unranked",
    unreal_win_rate: 0, kd_ratio: 0, matches_played: 0, scrim_tier: "Manuscrims Open", manuscrims_ladder_points: 0,
  };
  const sources: string[] = [];

  // 1) Fortnite-API BR stats (K/D, matches, win rate)
  if (process.env.FORTNITE_API_KEY) {
    try {
      const r = await fetch(`https://fortnite-api.com/v2/stats/br/v2?name=${encodeURIComponent(name)}&accountType=${platform === "psn" ? "psn" : platform === "xbox" ? "xbl" : "epic"}`, {
        headers: { Authorization: process.env.FORTNITE_API_KEY }, cache: "no-store",
      });
      if (r.ok) {
        const j = (await r.json()) as { data?: { account?: { id: string; name: string }; stats?: { all?: { overall?: { kd?: number; matches?: number; winRate?: number } } } } };
        const o = j.data?.stats?.all?.overall;
        if (o) {
          snapshot.kd_ratio = Math.round((o.kd ?? 0) * 100) / 100;
          snapshot.matches_played = o.matches ?? 0;
          snapshot.unreal_win_rate = Math.round((o.winRate ?? 0) * 10) / 10;
          sources.push("fortnite-api");
        }
        if (j.data?.account) Object.assign(snapshot, { account_id: j.data.account.id });
      }
    } catch { /* continue */ }
  }

  // 2) Fortnite Tracker (PR / earnings)
  if (process.env.FORTNITE_TRACKER_API_KEY) {
    try {
      const r = await fetch(`https://api.fortnitetracker.com/v1/powerrankings/pc/${region}/${encodeURIComponent(name)}`, {
        headers: { "TRN-Api-Key": process.env.FORTNITE_TRACKER_API_KEY }, cache: "no-store",
      });
      if (r.ok) {
        const j = (await r.json()) as { points?: number; rank?: number; cashPrize?: number };
        if (typeof j.points === "number") {
          snapshot.current_pr = Math.round(j.points);
          snapshot.regional_pr_rank = j.rank ?? 0;
          snapshot.earnings_usd = j.cashPrize ?? 0;
          sources.push("fortnitetracker");
        }
      }
    } catch { /* continue */ }
  }

  if (!sources.length) {
    const rnd = seeded(name.toLowerCase());
    const pr = Math.round(150 + rnd() * rnd() * 9000);
    Object.assign(snapshot, {
      current_pr: pr, regional_pr_rank: Math.round(60000 / (1 + pr / 400)), earnings_usd: pr > 3000 ? Math.round(rnd() * 2500) : 0,
      ranked_tier: pr > 3000 ? "Unreal" : pr > 1000 ? "Champion" : "Elite", unreal_win_rate: Math.round((2 + rnd() * 14) * 10) / 10,
      kd_ratio: Math.round((1.5 + rnd() * 4) * 100) / 100, matches_played: Math.round(400 + rnd() * 3000),
      scrim_tier: pr > 6000 ? "Vital Lobby 2" : pr > 2500 ? "Manuscrims Jade" : "Manuscrims Open", manuscrims_ladder_points: Math.round(rnd() * 300),
    });
    sources.push("simulation");
  }
  return NextResponse.json({ snapshot, sources, name });
}
