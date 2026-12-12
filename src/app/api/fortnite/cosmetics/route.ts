import { NextResponse } from "next/server";
import { FALLBACK_COSMETICS, type CosmeticItem } from "@/data/pro-knowledge/catalog";

export const runtime = "nodejs";
export const revalidate = 3600;

const TYPE_MAP: Record<string, CosmeticItem["type"]> = { outfit: "outfit", backpack: "backpack", pickaxe: "pickaxe", wrap: "wrap" };

interface ApiItem { id: string; name: string; type?: { value?: string }; rarity?: { value?: string }; images?: { icon?: string; smallIcon?: string } }

export async function GET(req: Request) {
  const url = new URL(req.url);
  const q = (url.searchParams.get("q") ?? "").trim().slice(0, 60);
  const type = url.searchParams.get("type") ?? "outfit";
  const filterLocal = () =>
    FALLBACK_COSMETICS.filter((c) => (type === "all" || c.type === type) && (!q || c.name.toLowerCase().includes(q.toLowerCase())));
  if (!q) return NextResponse.json({ items: filterLocal(), source: "featured" });
  try {
    const headers: Record<string, string> = {};
    if (process.env.FORTNITE_API_KEY) headers.Authorization = process.env.FORTNITE_API_KEY;
    const r = await fetch(
      `https://fortnite-api.com/v2/cosmetics/br/search/all?name=${encodeURIComponent(q)}&matchMethod=contains&type=${encodeURIComponent(type)}`,
      { headers, next: { revalidate: 3600 } },
    );
    if (!r.ok) return NextResponse.json({ items: filterLocal(), source: "fallback" });
    const json = (await r.json()) as { data?: ApiItem[] };
    const items: CosmeticItem[] = (json.data ?? []).slice(0, 40).map((i) => ({
      id: i.id,
      name: i.name,
      type: TYPE_MAP[i.type?.value ?? ""] ?? "outfit",
      rarity: i.rarity?.value ?? "common",
      image: i.images?.icon ?? i.images?.smallIcon ?? "",
    }));
    return NextResponse.json({ items: items.length ? items : filterLocal(), source: items.length ? "fortnite-api" : "fallback" });
  } catch {
    return NextResponse.json({ items: filterLocal(), source: "fallback" });
  }
}
