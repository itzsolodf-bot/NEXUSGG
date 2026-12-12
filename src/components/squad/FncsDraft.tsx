"use client";
import { useMemo, useState } from "react";
import { Shuffle, Trophy, Save } from "lucide-react";
import type { Role } from "@/lib/types";
import { useNexus } from "@/lib/store";
import { POIS } from "@/data/pro-knowledge/catalog";
import { Avatar, Badge, Bar, Button, Card, Empty, cx, useToast } from "@/components/ui/primitives";

interface Pick { id: string; name: string; pr: number; hrs: number; img: string; role: Role }

/** FNCS Trio draft: picks the best 2 partners from your connections by PR, role coverage and schedule fit. */
export function FncsDraft() {
  const { state, saveRoster } = useNexus();
  const toast = useToast();
  const me: Pick = { id: "me", name: "You", pr: state.stats[0]?.current_pr ?? 0, hrs: state.profile.weekly_available_hours, img: state.profile.equipped_skin_image ?? "", role: state.profile.primary_role };
  const pool = state.squadConnections.map((f, i): Pick => ({ id: f.id, name: f.friend_username, pr: f.friend_pr, hrs: f.friend_weekly_hours, img: f.friend_skin_image, role: (["IGL", "Support", "Fragger"] as Role[])[i % 3] }));
  const [picks, setPicks] = useState<string[]>([]);

  const score = (team: Pick[]) => {
    const prAvg = team.reduce((s, t) => s + t.pr, 0) / team.length;
    const roles = new Set(team.map((t) => t.role));
    const roleScore = (roles.has("IGL") ? 1 : 0) + (roles.has("Fragger") ? 1 : 0) + (roles.has("Support") ? 1 : 0);
    const hrsGap = Math.max(...team.map((t) => t.hrs)) - Math.min(...team.map((t) => t.hrs));
    const prSpread = Math.max(...team.map((t) => t.pr)) - Math.min(...team.map((t) => t.pr));
    const total = Math.min(100, Math.round(Math.min(40, prAvg / 250) + roleScore * 12 + Math.max(0, 15 - hrsGap) + Math.max(0, 9 - prSpread / 1000)));
    return { total, prAvg: Math.round(prAvg), roleScore, hrsGap };
  };

  const best = useMemo(() => {
    let top: { ids: string[]; s: number } = { ids: [], s: -1 };
    for (let i = 0; i < pool.length; i++)
      for (let j = i + 1; j < pool.length; j++) {
        const s = score([me, pool[i], pool[j]]).total;
        if (s > top.s) top = { ids: [pool[i].id, pool[j].id], s };
      }
    return top;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.squadConnections, state.stats, state.profile.primary_role]);

  const team = [me, ...pool.filter((p) => picks.includes(p.id))];
  const s = team.length === 3 ? score(team) : null;
  const toggle = (id: string) => setPicks((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length >= 2 ? [p[1], id] : [...p, id]));

  if (pool.length < 2) return <Empty icon={<Trophy />} title="Need 2+ connections" body="Import at least two friends in Duos/Trios to run the FNCS Trio draft." />;

  return (
    <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
      <Card title={<><Trophy size={16} className="text-gold" /> FNCS Trio Draft Board</>} action={<Button size="sm" variant="pill" onClick={() => setPicks(best.ids)}><Shuffle size={14} /> Auto-draft</Button>}>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {pool.map((p) => (
            <button key={p.id} onClick={() => toggle(p.id)} className={cx("rounded-xl p-3 text-left transition", picks.includes(p.id) ? "bg-lime/15 ring-2 ring-lime" : "bg-pill/70")}>
              <Avatar src={p.img} name={p.name} size={44} ring={picks.includes(p.id) ? "#B8F83B" : "#242730"} />
              <div className="mt-2 truncate font-semibold text-white">{p.name}</div>
              <div className="text-[11px] text-mute">{p.pr.toLocaleString()} PR · {p.hrs}h</div>
              <Badge color="#38BDF8">{p.role}</Badge>
              {best.ids.includes(p.id) && <div className="mt-1 text-[10px] font-bold text-gold">★ optimal pick</div>}
            </button>
          ))}
        </div>
      </Card>
      <Card title="Your trio">
        <ul className="space-y-2">
          {team.map((t) => (
            <li key={t.id} className="flex items-center gap-3 rounded-xl bg-pill/70 p-2">
              <Avatar src={t.img} name={t.name} size={36} />
              <span className="flex-1 font-semibold text-white">{t.name}</span>
              <Badge color="#A855F7">{t.role}</Badge>
            </li>
          ))}
        </ul>
        {s ? (
          <div className="mt-3 space-y-2">
            <div className="flex items-end justify-between"><span className="text-sm text-mute">Draft score</span><span className="hud-title text-4xl text-lime">{s.total}</span></div>
            <Bar pct={s.total} />
            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div className="rounded-lg bg-canvas p-2"><div className="text-mute">Avg PR</div><b className="text-white">{s.prAvg.toLocaleString()}</b></div>
              <div className="rounded-lg bg-canvas p-2"><div className="text-mute">Roles</div><b className="text-white">{s.roleScore}/3</b></div>
              <div className="rounded-lg bg-canvas p-2"><div className="text-mute">Hrs gap</div><b className="text-white">{s.hrsGap}h</b></div>
            </div>
            <Button className="w-full" onClick={() => {
              saveRoster({ id: state.rosters[0]?.id, squad_name: "FNCS Trio", mode: "Trio", member_ids: picks, assigned_roles: Object.fromEntries(team.map((t) => [t.name, t.role])) as Record<string, Role>, shared_drop_poi: state.rosters[0]?.shared_drop_poi ?? POIS[0] });
              toast.show("FNCS Trio locked in");
            }}><Save size={16} /> Lock in as FNCS Trio</Button>
          </div>
        ) : <p className="mt-3 text-sm text-mute">Pick {3 - team.length} more teammate{3 - team.length > 1 ? "s" : ""}.</p>}
      </Card>
      {toast.node}
    </div>
  );
}
