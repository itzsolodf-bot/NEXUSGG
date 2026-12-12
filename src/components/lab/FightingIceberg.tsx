"use client";
import { useState } from "react";
import Link from "next/link";
import { ChevronDown, Dumbbell, MessageSquare } from "lucide-react";
import { useNexus } from "@/lib/store";
import { ICEBERG } from "@/data/pro-knowledge/catalog";
import { PILLARS } from "@/data/pro-knowledge/knowledge";
import { Button, Card, cx, useToast } from "@/components/ui/primitives";

export function FightingIceberg() {
  const { logGrind, state } = useNexus();
  const [open, setOpen] = useState(0);
  const toast = useToast();
  const mastered = new Set(state.memory.mastered_skills.map((s) => s.toLowerCase()));
  return (
    <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
      <div className="space-y-2">
        {ICEBERG.map((layer, i) => (
          <div key={layer.layer} className="overflow-hidden rounded-2xl border border-line bg-surface" style={{ marginLeft: `${i * 4}%` }}>
            <button onClick={() => setOpen(open === i ? -1 : i)} className="flex w-full items-center gap-3 p-4 text-left" style={{ background: `linear-gradient(90deg, ${layer.color}22, transparent)` }}>
              <span className="hud-title text-2xl" style={{ color: layer.color }}>{layer.depth}</span>
              <span className="hud-title flex-1 text-white">{layer.layer}</span>
              <ChevronDown size={18} className={cx("text-mute transition", open === i && "rotate-180")} />
            </button>
            {open === i && (
              <ul className="space-y-2 px-4 pb-4">
                {layer.items.map((it) => (
                  <li key={it.name} className="rounded-xl bg-pill/70 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="font-semibold text-white">{it.name} {mastered.has(it.name.toLowerCase()) && <span className="text-xs text-lime">✓ mastered</span>}</div>
                      <div className="flex gap-1">
                        <Button size="sm" variant="pill" onClick={() => { logGrind({ pillar: "fighting_creative", minutes: 15, focus: it.name, notes: `Iceberg drill: ${it.name}` }); toast.show(`15m ${it.name} logged`); }}><Dumbbell size={13} /> 15m</Button>
                        <Link href="/coach"><Button size="sm" variant="ghost" aria-label="Ask coach"><MessageSquare size={13} /></Button></Link>
                      </div>
                    </div>
                    <p className="mt-1 text-sm text-mute">{it.how}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>
      <Card title="The 6 Core Pillars">
        <p className="mb-3 rounded-lg bg-lime/10 p-2.5 text-sm text-white"><b className="text-lime">Core axiom:</b> fighting is the foundation of competitive Fortnite — and 100% opponent awareness is the foundation of fighting. Lose awareness while building/editing? You&apos;re going too fast for your level.</p>
        <ol className="space-y-2">
          {PILLARS.map((p, i) => (
            <li key={p.name} className="flex gap-3">
              <span className="hud-title w-5 text-lime">{i + 1}</span>
              <div><div className="font-semibold text-white">{p.name}</div><div className="text-xs text-mute">{p.text}</div></div>
            </li>
          ))}
        </ol>
      </Card>
      {toast.node}
    </div>
  );
}
