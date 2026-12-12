"use client";
import { useState } from "react";
import { MapPin, Plus, Save, Trash2, Wind } from "lucide-react";
import type { DropRoute, FarmNode, LootWaypoint } from "@/lib/types";
import { useNexus } from "@/lib/store";
import { passesFarmRule, uid } from "@/lib/fortnite-engine/core";
import { POIS } from "@/data/pro-knowledge/catalog";
import { Button, Card, Empty, Field, Input, Pills, Select, cx, useToast } from "@/components/ui/primitives";

type Tool = "glider" | LootWaypoint["kind"] | FarmNode["material"];
const TOOLS: { value: Tool; label: string; color: string }[] = [
  { value: "glider", label: "Glider", color: "#38BDF8" },
  { value: "chest", label: "Chest", color: "#FACC15" },
  { value: "ammo_box", label: "Ammo Box", color: "#B8F83B" },
  { value: "shockwave", label: "Shockwave", color: "#A855F7" },
  { value: "vending", label: "Vending", color: "#F472B6" },
  { value: "floor", label: "Floor", color: "#E5E7EB" },
  { value: "wood", label: "Wood", color: "#D97706" },
  { value: "brick", label: "Brick", color: "#F87171" },
  { value: "metal", label: "Metal", color: "#94A3B8" },
];
const colorFor = (t: string) => TOOLS.find((x) => x.value === t)?.color ?? "#fff";

const blank = (): Omit<DropRoute, "id" | "user_id"> => ({
  poi_name: POIS[0], playstyle_fit: "Balanced", glider_markers: [], loot_waypoints: [], farm_nodes: [],
  storm_sickness_plan: { zone1: "0 ticks — finish loot chain before Zone 1 closes", zone2: "Enter storm as Zone 2 closes", zone5_deadside: "Rotate to complete dead side of Zone 5 until Z6 −8s", mobility: "Hold shockwaves + vending refill" },
});

export function DropFarm() {
  const { state, saveDrop, deleteDrop } = useNexus();
  const toast = useToast();
  const [selId, setSelId] = useState<string | null>(state.drops[0]?.id ?? null);
  const current = state.drops.find((d) => d.id === selId);
  const [draft, setDraft] = useState<Omit<DropRoute, "id" | "user_id"> & { id?: string }>(() => current ?? blank());
  const [tool, setTool] = useState<Tool>("glider");
  const [yields, setYields] = useState({ normal: 4, crit: 7 });

  const pick = (id: string | null) => {
    setSelId(id);
    const d = state.drops.find((x) => x.id === id);
    setDraft(d ?? blank());
  };

  const place = (e: React.MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = Math.round(((e.clientX - r.left) / r.width) * 100);
    const y = Math.round(((e.clientY - r.top) / r.height) * 100);
    if (tool === "glider") {
      setDraft((d) => ({ ...d, glider_markers: [...d.glider_markers, { x, y, label: d.glider_markers.length ? "Redeploy" : "Bus jump", redeploy_at_m: d.glider_markers.length ? 95 : 0, note: d.glider_markers.length ? "Redeploy here to skip the 2s stun roll" : "Jump point" }] }));
    } else if (tool === "wood" || tool === "brick" || tool === "metal") {
      setDraft((d) => ({ ...d, farm_nodes: [...d.farm_nodes, { x, y, material: tool, normal_yield: yields.normal, crit_yield: yields.crit, label: `${tool} node` }] }));
    } else {
      setDraft((d) => ({ ...d, loot_waypoints: [...d.loot_waypoints, { x, y, kind: tool, label: TOOLS.find((t) => t.value === tool)!.label }] }));
    }
  };

  const path = draft.loot_waypoints.map((w) => `${w.x},${w.y}`).join(" ");
  const ammoBoxes = draft.loot_waypoints.filter((w) => w.kind === "ammo_box").length;
  const hasShock = draft.loot_waypoints.some((w) => w.kind === "shockwave");
  const failing = draft.farm_nodes.filter((n) => !passesFarmRule(n.material, n.normal_yield, n.crit_yield));

  return (
    <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
      <Card title={<><MapPin size={16} className="text-lime" /> {draft.poi_name}</>} action={
        <div className="flex gap-1">
          <Select value={selId ?? ""} onChange={(e) => pick(e.target.value || null)} className="!w-40 !py-1.5 text-sm">
            <option value="">+ New route</option>
            {state.drops.map((d) => <option key={d.id} value={d.id}>{d.poi_name}</option>)}
          </Select>
        </div>
      }>
        <Pills size="sm" value={tool} onChange={setTool} options={TOOLS.map((t) => ({ value: t.value, label: <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full" style={{ background: t.color }} />{t.label}</span> }))} className="mb-2" />
        <div onClick={place} className="relative aspect-square w-full cursor-crosshair overflow-hidden rounded-xl border border-line" style={{ background: "radial-gradient(circle at 55% 50%, #1f3a2a 0%, #15241c 45%, #0f1714 100%)" }}>
          <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full">
            {Array.from({ length: 9 }).map((_, i) => <line key={`v${i}`} x1={(i + 1) * 10} y1="0" x2={(i + 1) * 10} y2="100" stroke="#ffffff10" strokeWidth=".3" />)}
            {Array.from({ length: 9 }).map((_, i) => <line key={`h${i}`} y1={(i + 1) * 10} x1="0" y2={(i + 1) * 10} x2="100" stroke="#ffffff10" strokeWidth=".3" />)}
            <circle cx="55" cy="52" r="20" fill="#B8F83B0d" stroke="#B8F83B40" strokeDasharray="2 2" strokeWidth=".4" />
            {draft.glider_markers.length > 1 && <polyline points={draft.glider_markers.map((g) => `${g.x},${g.y}`).join(" ")} fill="none" stroke="#38BDF8" strokeWidth=".7" strokeDasharray="2 1.5" />}
            {draft.loot_waypoints.length > 1 && <polyline points={path} fill="none" stroke="#FACC15" strokeWidth=".6" />}
          </svg>
          {draft.glider_markers.map((g, i) => <Dot key={`g${i}`} x={g.x} y={g.y} color="#38BDF8" label={g.redeploy_at_m ? `${g.redeploy_at_m}m` : "✈"} />)}
          {draft.loot_waypoints.map((w, i) => <Dot key={`l${i}`} x={w.x} y={w.y} color={colorFor(w.kind)} label={String(i + 1)} />)}
          {draft.farm_nodes.map((n, i) => <Dot key={`f${i}`} x={n.x} y={n.y} color={colorFor(n.material)} label={passesFarmRule(n.material, n.normal_yield, n.crit_yield) ? "✓" : "✗"} square />)}
          <div className="absolute bottom-2 left-2 rounded bg-black/60 px-2 py-0.5 text-[10px] text-white">Tap to drop a {TOOLS.find((t) => t.value === tool)?.label} marker</div>
        </div>
        {(tool === "brick" || tool === "metal" || tool === "wood") && (
          <div className="mt-2 grid grid-cols-2 gap-2">
            <Field label="Normal hit yield"><Input inputMode="numeric" value={yields.normal} onChange={(e) => setYields({ ...yields, normal: Number(e.target.value) || 0 })} /></Field>
            <Field label="Crit hit yield"><Input inputMode="numeric" value={yields.crit} onChange={(e) => setYields({ ...yields, crit: Number(e.target.value) || 0 })} /></Field>
          </div>
        )}
        <div className="mt-2 flex gap-2">
          <Button variant="pill" size="sm" onClick={() => setDraft((d) => ({ ...d, glider_markers: [], loot_waypoints: [], farm_nodes: [] }))}>Clear markers</Button>
          {draft.id && <Button variant="danger" size="sm" onClick={() => { deleteDrop(draft.id!); pick(null); }}><Trash2 size={14} /> Delete route</Button>}
        </div>
      </Card>

      <div className="space-y-4">
        <Card title="Route setup">
          <div className="space-y-2">
            <Field label="POI"><Select value={draft.poi_name} onChange={(e) => setDraft({ ...draft, poi_name: e.target.value })}>{POIS.map((p) => <option key={p}>{p}</option>)}</Select></Field>
            <Field label="Playstyle fit">
              <Pills size="sm" value={draft.playstyle_fit} onChange={(v) => setDraft({ ...draft, playstyle_fit: v })} options={(["Off-Spawn Aggro", "Balanced", "Dead-Side Endgame"] as const).map((v) => ({ value: v, label: v }))} />
            </Field>
          </div>
        </Card>
        <Card title="Route audit">
          <ul className="space-y-1.5 text-sm">
            <Check ok={draft.glider_markers.some((g) => g.redeploy_at_m > 0)} text="Free-fall redeploy marker set (avoids 2-second stun roll)" />
            <Check ok={ammoBoxes > 0} text={`${ammoBoxes} big ammo box${ammoBoxes === 1 ? "" : "es"} on route (they drop shields)`} />
            <Check ok={hasShock} text="Shockwave off spawn → 10s unlimited stamina, ~50% faster loot & farm" />
            <Check ok={draft.farm_nodes.length > 0 && failing.length === 0} text={failing.length ? `${failing.length} farm node(s) fail the rule — skip them` : "All farm nodes pass Brick ≥3/6 · Metal ≥4/7"} />
          </ul>
        </Card>
        <Card title={<><Wind size={16} className="text-storm" /> Storm Sickness plan</>}>
          <div className="space-y-2">
            {(["zone1", "zone2", "zone5_deadside", "mobility"] as const).map((k) => (
              <Field key={k} label={{ zone1: "Zone 1", zone2: "Zone 2", zone5_deadside: "Zone 5 dead side", mobility: "Mobility" }[k]}>
                <Input value={draft.storm_sickness_plan[k]} onChange={(e) => setDraft({ ...draft, storm_sickness_plan: { ...draft.storm_sickness_plan, [k]: e.target.value } })} />
              </Field>
            ))}
          </div>
        </Card>
        <Button size="lg" className="w-full" onClick={() => { const id = draft.id ?? uid(); saveDrop({ ...draft, id }); setDraft({ ...draft, id }); setSelId(id); toast.show("Route saved"); }}>
          {draft.id ? <Save size={18} /> : <Plus size={18} />} {draft.id ? "Save route" : "Create route"}
        </Button>
        {!state.drops.length && <Empty icon={<MapPin />} title="No drop routes yet" body="Pick a POI, tap the map to place your glider, loot chain and farm nodes, then save." />}
      </div>
      {toast.node}
    </div>
  );
}

function Dot({ x, y, color, label, square }: { x: number; y: number; color: string; label: string; square?: boolean }) {
  return (
    <span className={cx("absolute flex h-5 w-5 -translate-x-1/2 -translate-y-1/2 items-center justify-center text-[9px] font-black text-canvas shadow", square ? "rounded-md" : "rounded-full")} style={{ left: `${x}%`, top: `${y}%`, background: color }}>
      {label}
    </span>
  );
}

function Check({ ok, text }: { ok: boolean; text: string }) {
  return <li className={ok ? "text-white" : "text-mute"}><span className={ok ? "text-lime" : "text-coral"}>{ok ? "✓" : "○"}</span> {text}</li>;
}
