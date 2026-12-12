import { NextResponse } from "next/server";
import type { MatchLog, VodAnalysis } from "@/lib/types";
import { simulateVodAnalysis } from "@/lib/fortnite-engine/synthesis";
import { NEXUS_SYSTEM_PROMPT, MISTAKE_TAGS } from "@/data/pro-knowledge/knowledge";
import { getAnthropic, baseParams } from "@/lib/server/anthropic";

export const runtime = "nodejs";
export const maxDuration = 60;

const schema = {
  type: "object",
  additionalProperties: false,
  required: ["summary", "timestamps", "primary_leak", "drill", "confidence"],
  properties: {
    summary: { type: "string" },
    timestamps: {
      type: "array",
      items: { type: "object", additionalProperties: false, required: ["t", "note"], properties: { t: { type: "string" }, note: { type: "string" } } },
    },
    primary_leak: { type: "string" },
    drill: { type: "string" },
    confidence: { type: "number" },
  },
} as const;

export async function POST(req: Request) {
  const { match, fileName } = (await req.json().catch(() => ({}))) as { match?: Partial<MatchLog>; fileName?: string };
  if (!match) return NextResponse.json({ error: "match required" }, { status: 400 });
  const m = {
    mode: match.mode ?? "Ranked",
    placement: match.placement ?? 50,
    match_duration_minutes: match.match_duration_minutes ?? 14,
    mistake_tags: Array.isArray(match.mistake_tags) ? match.mistake_tags.slice(0, 5) : [],
    root_cause_10s_before_death: (match.root_cause_10s_before_death ?? "").slice(0, 800),
  } as MatchLog;

  const anthropic = getAnthropic();
  if (!anthropic) return NextResponse.json({ analysis: simulateVodAnalysis(m), engine: "simulation" });
  try {
    const res = await anthropic.beta.messages.create({
      ...baseParams,
      max_tokens: 4000,
      output_config: { effort: "medium", format: { type: "json_schema", schema } },
      system: `${NEXUS_SYSTEM_PROMPT}\n\nYou are in #vod-review-room. Produce a timestamped diagnostic of the death (timestamps as m:ss of match time, counting back from the death) and ONE Creative drill. primary_leak must be one of: ${MISTAKE_TAGS.join(", ")}. confidence 0–1 reflects how much detail the player gave.`,
      messages: [{
        role: "user",
        content: `Mode: ${m.mode}. Placement: #${m.placement}. Match length: ${m.match_duration_minutes} min. Tags: ${m.mistake_tags.join(", ") || "none"}. Clip: ${match.clip_url || fileName || "none"}.\n10 seconds before death: ${m.root_cause_10s_before_death || "not described"}`,
      }],
    });
    if (res.stop_reason === "refusal") return NextResponse.json({ analysis: simulateVodAnalysis(m), engine: "simulation" });
    const text = res.content.map((b) => (b.type === "text" ? b.text : "")).join("");
    const analysis = JSON.parse(text) as VodAnalysis;
    return NextResponse.json({ analysis, engine: "claude" });
  } catch (e) {
    console.error("[coach/vod]", e);
    return NextResponse.json({ analysis: simulateVodAnalysis(m), engine: "simulation" });
  }
}
