"use client";
import Link from "next/link";
import { useState } from "react";
import { Loader2, MessagesSquare, UserPlus, X, Crown, RefreshCw } from "lucide-react";
import type { Role } from "@/lib/types";
import { useNexus } from "@/lib/store";
import { POIS, FALLBACK_COSMETICS } from "@/data/pro-knowledge/catalog";
import { Avatar, Badge, Button, Card, Empty, Field, Input, Segmented, Select, cx, useToast } from "@/components/ui/primitives";

const ROLES: Role[] = ["IGL", "Fragger", "Support", "2-in-1", "3-in-1"];

export function DuoTrio() {
  const { state, addFriend, removeFriend, updateFriend, saveRoster, isPro, openPaywall } = useNexus();
  const [syncing, setSyncing] = useState(false);
  const toast = useToast();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const roster = state.rosters[0];
  const [mode, setMode] = useState<"Duo" | "Trio">(roster?.mode ?? "Trio");
  const [squadName, setSquadName] = useState(roster?.squad_name ?? "My Squad");
  const [members, setMembers] = useState<string[]>(roster?.member_ids ?? []);
  const [roles, setRoles] = useState<Record<string, Role>>(roster?.assigned_roles ?? { You: state.profile.primary_role });
  const [poi, setPoi] = useState(roster?.shared_drop_poi ?? POIS[0]);
  const maxMembers = mode === "Duo" ? 1 : 2;

  const importFriend = async () => {
    const n = name.trim();
    if (!n) return;
    setBusy(true);
    try {
      const r = await fetch(`/api/fortnite/stats?name=${encodeURIComponent(n)}&region=${state.profile.region}`);
      const j = await r.json();
      const skin = FALLBACK_COSMETICS[(n.length * 7) % 8];
      addFriend({ friend_epic_id: n, friend_username: n, friend_skin_image: skin.image, friend_pr: j.snapshot?.current_pr ?? 0, friend_weekly_hours: 10, status: "imported" });
      toast.show(`${n} imported`);
      setName("");
    } catch {
      toast.show("Import failed");
    }
    setBusy(false);
  };

  const syncSquad = async () => {
    setSyncing(true);
    await Promise.all(state.squadConnections.map(async (f) => {
      try {
        const r = await fetch(`/api/fortnite/stats?name=${encodeURIComponent(f.friend_epic_id || f.friend_username)}&region=${state.profile.region}`);
        const j = await r.json();
        if (j.snapshot) updateFriend(f.id, { friend_pr: j.snapshot.current_pr, status: f.status === "imported" ? "active" : f.status });
      } catch { /* keep previous */ }
    }));
    setSyncing(false);
    toast.show(`Synced ${state.squadConnections.length} squadmates`);
  };

  const toggle = (id: string) => setMembers((m) => (m.includes(id) ? m.filter((x) => x !== id) : m.length >= maxMembers ? [...m.slice(1), id] : [...m, id]));
  const chosen = state.squadConnections.filter((f) => members.includes(f.id));
  const team = [{ name: "You", pr: state.stats[0]?.current_pr ?? 0, hrs: state.profile.weekly_available_hours }, ...chosen.map((f) => ({ name: f.friend_username, pr: f.friend_pr, hrs: f.friend_weekly_hours }))];
  const carrier = [...team].sort((a, b) => b.pr - a.pr)[0];
  const combined = team.reduce((s, t) => s + t.pr, 0);
  const assigned = new Set(Object.entries(roles).filter(([k]) => team.some((t) => t.name === k)).map(([, v]) => v));
  const missing = (["IGL", "Fragger", "Support"] as Role[]).filter((r) => !assigned.has(r) && !assigned.has("3-in-1") && !(mode === "Duo" && r === "Support" && assigned.has("2-in-1")));

  const save = () => {
    saveRoster({ id: roster?.id, squad_name: squadName.trim() || "My Squad", mode, member_ids: members, assigned_roles: Object.fromEntries(team.map((t) => [t.name, roles[t.name] ?? "Fragger"])) as Record<string, Role>, shared_drop_poi: poi });
    toast.show("Roster saved — Coach briefed in #duo-trio-war-room");
  };

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card title="Friends" action={<Badge color="#38BDF8">{state.squadConnections.length}</Badge>}>
        <form onSubmit={(e) => { e.preventDefault(); void importFriend(); }} className="flex gap-2">
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Import by Epic name" />
          <Button type="submit" disabled={busy || !name.trim()}>{busy ? <Loader2 size={16} className="animate-spin" /> : <UserPlus size={16} />}</Button>
        </form>
        <ul className="mt-3 space-y-2">
          {state.squadConnections.map((f) => (
            <li key={f.id} className={cx("flex items-center gap-3 rounded-xl p-2", members.includes(f.id) ? "bg-lime/10 ring-1 ring-lime/60" : "bg-pill/70")}>
              <button onClick={() => toggle(f.id)} className="flex flex-1 items-center gap-3 text-left">
                <Avatar src={f.friend_skin_image} name={f.friend_username} size={38} ring={members.includes(f.id) ? "#B8F83B" : "#242730"} />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-semibold text-white">{f.friend_username}</div>
                  <div className="text-xs text-mute">{f.friend_pr.toLocaleString()} PR · {f.friend_weekly_hours}h/wk · {f.status}</div>
                </div>
              </button>
              <button onClick={() => removeFriend(f.id)} className="p-1 text-mute hover:text-coral" aria-label={`Remove ${f.friend_username}`}><X size={14} /></button>
            </li>
          ))}
          {!state.squadConnections.length && <Empty icon={<UserPlus />} title="No friends imported" body="Import duo/trio partners by Epic name to build a roster." />}
        </ul>
      </Card>

      <Card title="Roster builder">
        <div className="space-y-3">
          <div className="grid grid-cols-[1fr_auto] gap-2">
            <Input value={squadName} onChange={(e) => setSquadName(e.target.value)} />
            <div className="w-36"><Segmented value={mode} onChange={(m) => { setMode(m); setMembers((x) => x.slice(0, m === "Duo" ? 1 : 2)); }} options={[{ value: "Duo", label: "Duo" }, { value: "Trio", label: "Trio" }]} /></div>
          </div>
          {team.map((t) => (
            <div key={t.name} className="flex items-center gap-2 rounded-xl bg-pill/70 p-2">
              <span className="flex-1 font-semibold text-white">{t.name} {t.name === carrier.name && team.length > 1 && <Crown size={12} className="inline text-gold" />}</span>
              <span className="text-xs text-mute">{t.pr.toLocaleString()} PR</span>
              <Select value={roles[t.name] ?? "Fragger"} onChange={(e) => setRoles({ ...roles, [t.name]: e.target.value as Role })} className="!w-28 !py-1.5 text-sm">
                {ROLES.map((r) => <option key={r}>{r}</option>)}
              </Select>
            </div>
          ))}
          {team.length < maxMembers + 1 && <p className="text-xs text-mute">Tap {maxMembers + 1 - team.length} friend{maxMembers + 1 - team.length > 1 ? "s" : ""} on the left to add them.</p>}
          <Field label="Shared drop POI"><Select value={poi} onChange={(e) => setPoi(e.target.value)}>{POIS.map((p) => <option key={p}>{p}</option>)}</Select></Field>
          <div className="rounded-xl bg-canvas p-3 text-sm">
            <div className="flex justify-between"><span className="text-mute">Combined PR</span><b className="text-white">{combined.toLocaleString()}</b></div>
            <div className="flex justify-between"><span className="text-mute">Carrier</span><b className="text-gold">{carrier.name}</b></div>
            <div className="flex justify-between"><span className="text-mute">Role balance</span><b className={missing.length ? "text-coral" : "text-lime"}>{missing.length ? `Missing ${missing.join(", ")}` : "Balanced"}</b></div>
            <div className="flex justify-between"><span className="text-mute">Hours gap</span><b className="text-white">{Math.max(...team.map((t) => t.hrs)) - Math.min(...team.map((t) => t.hrs))}h/wk</b></div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Button onClick={save}>Save roster</Button>
            <Link href="/coach"><Button variant="pill" className="w-full"><MessagesSquare size={16} /> War Room</Button></Link>
          </div>
          <Button variant="outline" className="w-full" disabled={syncing} onClick={() => (isPro ? void syncSquad() : openPaywall("squad_sync"))}>
            <RefreshCw size={14} className={syncing ? "animate-spin" : ""} /> Sync squad stats & accountability {!isPro && <Badge color="#FACC15">PRO</Badge>}
          </Button>
        </div>
      </Card>
      {toast.node}
    </div>
  );
}
