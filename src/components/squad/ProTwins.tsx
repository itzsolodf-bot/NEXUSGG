"use client";
import Link from "next/link";
import { Dna, MessageSquare } from "lucide-react";
import { useNexus } from "@/lib/store";
import { PRO_TWINS } from "@/data/pro-knowledge/catalog";
import { LEAK_DRILLS } from "@/data/pro-knowledge/knowledge";
import { Badge, Bar, Button, Card } from "@/components/ui/primitives";

export function ProTwins() {
  const { state } = useNexus();
  const p = state.profile;
  const leakPillars = new Set(state.memory.recurring_leaks.slice(0, 3).map((l) => LEAK_DRILLS[l.tag]?.pillar).filter(Boolean));
  const ranked = PRO_TWINS.map((pro) => {
    let score = 0;
    if (pro.role === p.primary_role) score += 30;
    if (pro.input === p.input_type || (pro.input === "KBM" && p.input_type === "Hybrid")) score += 25;
    if (pro.region === p.region || (pro.region.startsWith("NA") && p.region.startsWith("NA"))) score += 20;
    const overlap = pro.strengths.filter((s) => leakPillars.has(s)).length;
    score += overlap * 12; // they're elite where you leak → best study target
    return { pro, score: Math.min(99, score + 10), overlap };
  }).sort((a, b) => b.score - a.score);
  const twin = ranked[0];

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_1.2fr]">
      <Card title={<><Dna size={16} className="text-storm" /> Your Pro Twin</>} className="glow-lime">
        <div className="hud-title text-4xl text-white">{twin.pro.name}</div>
        <div className="mt-1 flex flex-wrap gap-1">
          <Badge>{twin.score}% match</Badge><Badge color="#38BDF8">{twin.pro.role}</Badge><Badge color="#A855F7">{twin.pro.input}</Badge><Badge color="#FACC15">{twin.pro.region}</Badge>
        </div>
        <p className="mt-3 text-sm text-white">{twin.pro.style}.</p>
        <div className="mt-3 rounded-xl bg-pill/70 p-3">
          <div className="text-xs font-bold uppercase text-lime">Study assignment</div>
          <p className="mt-1 text-sm text-white">{twin.pro.study}</p>
          {twin.overlap > 0 && <p className="mt-1 text-xs text-mute">Matched because they&apos;re elite in the pillars where your leaks live.</p>}
        </div>
        <Link href="/coach"><Button className="mt-3 w-full"><MessageSquare size={16} /> Ask Coach to compare me to {twin.pro.name}</Button></Link>
        <p className="mt-2 text-[11px] text-mute">Pro profiles describe publicly known playstyles for study purposes only.</p>
      </Card>
      <Card title="All matches">
        <ul className="space-y-2">
          {ranked.map(({ pro, score }) => (
            <li key={pro.name} className="rounded-xl bg-pill/70 p-3">
              <div className="flex items-center justify-between"><span className="font-semibold text-white">{pro.name}</span><span className="text-xs text-mute">{pro.role} · {pro.input} · {pro.region}</span></div>
              <Bar pct={score} className="mt-1.5" color={score > 70 ? "#B8F83B" : "#38BDF8"} />
              <div className="mt-1.5 flex flex-wrap gap-1">{pro.strengths.map((s) => <span key={s} className="rounded-full bg-canvas px-2 py-0.5 text-[10px] text-mute">{s}</span>)}</div>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
