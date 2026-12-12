"use client";
import { useState } from "react";
import { ArrowUp, Swords } from "lucide-react";
import { useNexus } from "@/lib/store";
import { isoDate } from "@/lib/fortnite-engine/core";
import { PRACTICE_MAPS, SCRIM_LADDERS } from "@/data/pro-knowledge/catalog";
import { Bar, Button, Card, Field, Input, Segmented, cx, useToast } from "@/components/ui/primitives";

export function ScrimLadders() {
  const { state, addStats, logGrind } = useNexus();
  const toast = useToast();
  const [region, setRegion] = useState<"NA" | "EU">(state.profile.region === "EU" ? "EU" : "NA");
  const [opp, setOpp] = useState("");
  const [wins, setWins] = useState(2);
  const [pts, setPts] = useState(String(state.stats[0]?.manuscrims_ladder_points ?? 0));
  const current = state.stats[0]?.scrim_tier ?? "";
  const ladder = SCRIM_LADDERS[region];
  const idx = ladder.findIndex((t) => t.tier === current);
  const ft5 = state.grind.filter((g) => g.notes.startsWith("FT5")).slice(0, 8);

  const setTier = (tier: string) => {
    const base = state.stats[0];
    addStats({
      synced_date: isoDate(), current_pr: base?.current_pr ?? 0, regional_pr_rank: base?.regional_pr_rank ?? 0, earnings_usd: base?.earnings_usd ?? 0,
      ranked_tier: base?.ranked_tier ?? "Unranked", unreal_win_rate: base?.unreal_win_rate ?? 0, kd_ratio: base?.kd_ratio ?? 0, matches_played: base?.matches_played ?? 0,
      scrim_tier: tier, manuscrims_ladder_points: Number(pts) || 0,
    });
    toast.show(`Scrim tier set: ${tier}`);
  };

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card title="Scrim Discord ladder" action={<div className="w-36"><Segmented value={region} onChange={setRegion} options={[{ value: "NA", label: "NA" }, { value: "EU", label: "EU" }]} /></div>}>
        <ol className="space-y-2">
          {ladder.map((t, i) => (
            <li key={t.tier}>
              <button onClick={() => setTier(t.tier)} className={cx("flex w-full items-center gap-3 rounded-xl p-3 text-left", i === idx ? "bg-lime/15 ring-1 ring-lime" : i < idx ? "bg-pill/40" : "bg-pill/70")}>
                <span className={cx("hud-title text-xl", i <= idx ? "text-lime" : "text-mute")}>{i + 1}</span>
                <div className="flex-1"><div className="font-semibold text-white">{t.tier}</div><div className="text-xs text-mute">{t.req}</div></div>
                {i === idx + 1 && <span className="flex items-center gap-1 text-xs font-bold text-gold"><ArrowUp size={12} /> NEXT</span>}
                {i === idx && <span className="text-xs font-bold text-lime">YOU</span>}
              </button>
            </li>
          ))}
        </ol>
        <div className="mt-3 grid grid-cols-[1fr_auto] items-end gap-2">
          <Field label="Ladder points"><Input inputMode="numeric" value={pts} onChange={(e) => setPts(e.target.value)} /></Field>
          <Button variant="pill" onClick={() => current && setTier(current)} disabled={!current}>Update</Button>
        </div>
        {region === "NA" && <div className="mt-3"><div className="mb-1 text-xs text-mute">Manuscrims promotion target (~120 pts)</div><Bar pct={((Number(pts) || 0) / 120) * 100} /></div>}
      </Card>
      <div className="space-y-4">
        <Card title={<><Swords size={16} className="text-coral" /> First-to-5 tracker</>}>
          <p className="mb-2 text-xs text-mute">Escape the comfy 5-person friend group. Target opponents where you win <b className="text-white">~2/5</b>.</p>
          <div className="grid grid-cols-[1fr_auto] gap-2">
            <Input value={opp} onChange={(e) => setOpp(e.target.value)} placeholder="Opponent name" />
            <div className="flex items-center gap-1 rounded-xl bg-pill px-2">
              {[0, 1, 2, 3, 4, 5].map((w) => <button key={w} onClick={() => setWins(w)} className={cx("h-8 w-7 rounded-md text-sm font-bold", wins === w ? "bg-lime text-canvas" : "text-mute")}>{w}</button>)}
            </div>
          </div>
          <Button className="mt-2 w-full" disabled={!opp.trim()} onClick={() => { logGrind({ pillar: "fighting_creative", minutes: 20, notes: `FT5 vs ${opp.trim()}: ${wins}-5` }); setOpp(""); toast.show("FT5 logged"); }}>Log FT5 ({wins} wins)</Button>
          <ul className="mt-3 space-y-1">
            {ft5.map((g) => {
              const w = Number(g.notes.match(/: (\d)-5/)?.[1] ?? 0);
              return <li key={g.id} className="flex justify-between text-sm"><span className="text-white">{g.notes.replace(/^FT5 vs /, "").replace(/: \d-5$/, "")}</span><span className={w >= 4 ? "text-gold" : w >= 2 ? "text-lime" : "text-coral"}>{w}-5 {w >= 4 ? "· find tougher" : w < 2 ? "· too strong" : "· perfect"}</span></li>;
            })}
          </ul>
        </Card>
        <Card title="Practice-quality maps">
          <ul className="space-y-2">
            {PRACTICE_MAPS.map((m) => (
              <li key={m.name} className="flex items-center justify-between gap-2 rounded-lg bg-pill/70 px-3 py-2">
                <div><div className="text-sm font-semibold text-white">{m.name}</div><div className="text-xs text-mute">{m.what}</div></div>
                <span className="text-[10px] font-bold text-cyan">{m.pillar}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
      {toast.node}
    </div>
  );
}
