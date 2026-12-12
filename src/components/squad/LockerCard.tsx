"use client";
import { useEffect, useState } from "react";
import { Download, Loader2, RefreshCw, Search, Shield } from "lucide-react";
import type { CosmeticItem } from "@/data/pro-knowledge/catalog";
import { useNexus } from "@/lib/store";
import { exportGrindCard } from "@/lib/share-card";
import { seasonByCode } from "@/data/pro-knowledge/seasons";
import { Avatar, Badge, Button, Card, Input, Pills, cx, useToast } from "@/components/ui/primitives";
import { SeasonArt } from "@/components/ui/SeasonBanner";

type Slot = CosmeticItem["type"];
const RARITY: Record<string, string> = { legendary: "#F59E0B", epic: "#A855F7", rare: "#38BDF8", uncommon: "#22C55E", common: "#9CA3AF" };

export function LockerCard() {
  const { state, updateProfile, addStats, linkAccount, canExport, recordExport, openPaywall } = useNexus();
  const toast = useToast();
  const [slot, setSlot] = useState<Slot>("outfit");
  const [q, setQ] = useState("");
  const [items, setItems] = useState<CosmeticItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [source, setSource] = useState("");
  const [epic, setEpic] = useState(state.linked.find((l) => l.provider === "epic")?.external_username ?? "");
  const [syncing, setSyncing] = useState(false);
  const p = state.profile;
  const st = state.stats[0];

  const search = async (query = q, type = slot) => {
    setLoading(true);
    try {
      const r = await fetch(`/api/fortnite/cosmetics?type=${type}&q=${encodeURIComponent(query)}`);
      const j = await r.json();
      setItems(j.items ?? []);
      setSource(j.source ?? "");
    } catch {
      setItems([]);
    }
    setLoading(false);
  };
  useEffect(() => { void search("", slot); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [slot]);

  const equip = (it: CosmeticItem) => {
    if (it.type === "outfit") updateProfile({ equipped_skin_id: it.id, equipped_skin_name: it.name, equipped_skin_image: it.image });
    if (it.type === "backpack") updateProfile({ equipped_backbling_id: it.id });
    if (it.type === "pickaxe") updateProfile({ equipped_pickaxe_id: it.id });
    if (it.type === "wrap") updateProfile({ equipped_wrap_id: it.id });
    toast.show(`Equipped ${it.name}`);
  };
  const equippedId = { outfit: p.equipped_skin_id, backpack: p.equipped_backbling_id, pickaxe: p.equipped_pickaxe_id, wrap: p.equipped_wrap_id }[slot];

  const sync = async () => {
    if (!epic.trim()) return;
    setSyncing(true);
    try {
      const r = await fetch(`/api/fortnite/stats?name=${encodeURIComponent(epic.trim())}&region=${p.region}`);
      const j = await r.json();
      if (j.snapshot) {
        addStats(j.snapshot);
        linkAccount({ provider: "epic", external_account_id: j.snapshot.account_id ?? epic.trim(), external_username: epic.trim(), verified: !j.sources.includes("simulation"), last_synced_at: new Date().toISOString() });
        toast.show(j.sources.includes("simulation") ? "Synced (simulated — add API keys for live stats)" : `Synced from ${j.sources.join(" + ")}`);
      }
    } catch {
      toast.show("Sync failed");
    }
    setSyncing(false);
  };

  const exportCard = async () => {
    if (!canExport()) return openPaywall("export");
    await exportGrindCard(state);
    recordExport();
    toast.show("Card exported");
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_1.2fr]">
      {/* Digital profile insert card */}
      <div className="space-y-3">
        <div className="relative overflow-hidden rounded-3xl border border-lime/40 bg-surface p-5 glow-lime">
          <SeasonArt code={p.favorite_season} url={p.favorite_season_wallpaper_url} />
          <div className="relative">
            <div className="flex items-center justify-between">
              <span className="hud-title text-sm text-white">Nexus<span className="text-lime">GG</span> PLAYER CARD</span>
              <Badge color="#FACC15">{seasonByCode(p.favorite_season).code}</Badge>
            </div>
            <div className="mt-4 flex items-center gap-4">
              <Avatar src={p.equipped_skin_image} name={p.display_name} size={96} />
              <div className="min-w-0">
                <div className="hud-title truncate text-3xl text-white">{p.display_name}</div>
                <div className="text-sm text-mute">@{p.username} · {p.region} · {p.platform}/{p.input_type}</div>
                <div className="mt-1 text-xs text-cyan">{p.primary_role} · {p.equipped_skin_name ?? "Default"}</div>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-2 text-center">
              {[["PR", (st?.current_pr ?? 0).toLocaleString(), "#B8F83B"], ["Ranked", st?.ranked_tier ?? "—", "#38BDF8"], ["Scrims", st?.scrim_tier?.replace("Manuscrims ", "MS ") ?? "—", "#A855F7"], ["K/D", st?.kd_ratio ?? "—", "#FACC15"], ["Unreal WR", st ? `${st.unreal_win_rate}%` : "—", "#FB7185"], ["Earnings", `$${(st?.earnings_usd ?? 0).toLocaleString()}`, "#FACC15"]].map(([k, v, c]) => (
                <div key={k as string} className="rounded-xl bg-canvas/70 p-2">
                  <div className="text-[10px] font-bold uppercase text-mute">{k}</div>
                  <div className="hud-title truncate text-lg" style={{ color: c as string }}>{v}</div>
                </div>
              ))}
            </div>
            <div className="mt-4 text-center text-[11px] text-mute">Developed by <span className="font-bold text-lime">@SELAHH</span></div>
          </div>
        </div>
        <Button className="w-full" onClick={exportCard}><Download size={16} /> Export TikTok Grind Card</Button>
        <Card title={<><Shield size={16} className="text-cyan" /> Sync stats</>}>
          <div className="flex gap-2">
            <Input value={epic} onChange={(e) => setEpic(e.target.value)} placeholder="Epic display name" />
            <Button onClick={sync} disabled={syncing || !epic.trim()}>{syncing ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} />}</Button>
          </div>
          <p className="mt-1 text-[11px] text-mute">Pulls PR, earnings, K/D and win rate (Fortnite-API + Fortnite Tracker when keys are set).</p>
        </Card>
      </div>

      <Card title="Cosmetic Locker">
        <Pills size="sm" value={slot} onChange={(s) => { setSlot(s); setQ(""); }} options={[{ value: "outfit", label: "Skins" }, { value: "backpack", label: "Back Blings" }, { value: "pickaxe", label: "Pickaxes" }, { value: "wrap", label: "Wraps" }]} />
        <form onSubmit={(e) => { e.preventDefault(); void search(); }} className="mt-3 flex gap-2">
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search all Fortnite cosmetics…" />
          <Button type="submit" variant="pill"><Search size={16} /></Button>
        </form>
        <div className="mt-1 text-[11px] text-mute">{source === "fortnite-api" ? "Live from Fortnite-API" : source === "fallback" ? "Offline catalog (API unreachable)" : "Featured — search to load the full catalog"}</div>
        {loading ? (
          <div className="flex justify-center py-10"><Loader2 className="animate-spin text-mute" /></div>
        ) : (
          <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4">
            {items.map((it) => (
              <button key={it.id} onClick={() => equip(it)} className={cx("overflow-hidden rounded-xl border-2 text-left", equippedId === it.id ? "border-lime" : "border-transparent")} style={{ background: `linear-gradient(180deg, ${RARITY[it.rarity] ?? "#555"}55, #16181D)` }}>
                <Avatar src={it.image} name={it.name} size={64} fluid />
                <div className="truncate px-1.5 py-1 text-[11px] font-semibold text-white">{it.name}</div>
              </button>
            ))}
            {!items.length && <p className="col-span-full py-6 text-center text-sm text-mute">No cosmetics found.</p>}
          </div>
        )}
      </Card>
      {toast.node}
    </div>
  );
}
