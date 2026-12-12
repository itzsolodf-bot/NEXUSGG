"use client";
import Link from "next/link";
import { useNexus } from "@/lib/store";
import { Avatar, Badge } from "@/components/ui/primitives";
import { seasonByCode } from "@/data/pro-knowledge/seasons";

export function IdentityStrip() {
  const { state } = useNexus();
  const p = state.profile;
  const st = state.stats[0];
  const season = seasonByCode(p.favorite_season);
  return (
    <div className="flex items-center gap-3">
      <Link href="/squad"><Avatar src={p.equipped_skin_image} name={p.display_name} size={56} /></Link>
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-2">
          <h1 className="hud-title truncate text-2xl text-white">{p.display_name}</h1>
          <span className="truncate text-xs text-mute">@{p.username}</span>
        </div>
        <div className="mt-1 flex flex-wrap gap-1.5">
          <Badge color="#B8F83B">{(st?.current_pr ?? 0).toLocaleString()} PR</Badge>
          <Badge color="#38BDF8">{st?.ranked_tier ?? "Unranked"}</Badge>
          <Badge color="#A855F7">{st?.scrim_tier ?? "No scrim tier"}</Badge>
          <Badge color="#FACC15">{season.code} · {season.name}</Badge>
        </div>
      </div>
    </div>
  );
}
