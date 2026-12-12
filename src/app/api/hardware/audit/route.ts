import { NextResponse } from "next/server";
import type { Hardware, Profile } from "@/lib/types";
import { hardwareAudit } from "@/lib/fortnite-engine/core";
import { getAnthropic, baseParams } from "@/lib/server/anthropic";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: Request) {
  const { hardware, profile } = (await req.json().catch(() => ({}))) as { hardware?: Hardware; profile?: Pick<Profile, "estimated_ping" | "platform" | "input_type"> };
  if (!hardware || !profile) return NextResponse.json({ error: "hardware + profile required" }, { status: 400 });
  const report = hardwareAudit(hardware, profile);
  const anthropic = getAnthropic();
  if (!anthropic) return NextResponse.json({ report, engine: "rules" });
  try {
    const res = await anthropic.beta.messages.create({
      ...baseParams,
      max_tokens: 2000,
      output_config: { effort: "low" },
      system: "You are NexusGG's PC/ping optimizer for competitive Fortnite. Write ONE short paragraph (max 70 words) with the single highest-impact change for this setup. Plain text, no markdown.",
      messages: [{ role: "user", content: `Setup: ${JSON.stringify({ ...hardware, ai_optimization_report: undefined })}. Ping ${profile.estimated_ping}ms, ${profile.platform}/${profile.input_type}. Rule findings: ${report.items.map((i) => `${i.area}:${i.status}`).join(", ")}` }],
    });
    const text = res.stop_reason === "refusal" ? "" : res.content.map((b) => (b.type === "text" ? b.text : "")).join("").trim();
    if (text) report.items.unshift({ area: "Coach Priority", status: "warn", finding: "Highest-impact change", action: text });
    return NextResponse.json({ report, engine: "claude" });
  } catch {
    return NextResponse.json({ report, engine: "rules" });
  }
}
