import { NextResponse } from "next/server";
import type Anthropic from "@anthropic-ai/sdk";
import type { ChannelSlug, VoiceAccent } from "@/lib/types";
import { NEXUS_SYSTEM_PROMPT } from "@/data/pro-knowledge/knowledge";
import { telemetryContext } from "@/lib/fortnite-engine/synthesis";
import { simulateCoachReply } from "@/lib/fortnite-engine/coach-sim";
import { getAnthropic, baseParams } from "@/lib/server/anthropic";
import { normalizeCtx } from "@/lib/server/context";
import { getServerUser } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const maxDuration = 60;

const CHANNELS: ChannelSlug[] = ["pre-game-briefing", "live-match-comms", "vod-review-room", "pro-strats-lab", "duo-trio-war-room"];
const LANG: Record<VoiceAccent, string> = { "en-US": "American English", "en-GB": "British English", "es-MX": "Latin American Spanish", "es-ES": "Castilian Spanish (Spain)" };

interface Body {
  channel: ChannelSlug;
  messages: { role: "user" | "assistant"; content: string }[];
  context: unknown;
  accent?: VoiceAccent;
  tone?: "calm" | "hype";
}

function streamText(chunks: AsyncIterable<string> | string[], engine: string) {
  const enc = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        for await (const c of chunks as AsyncIterable<string>) controller.enqueue(enc.encode(c));
      } catch (e) {
        controller.enqueue(enc.encode(`\n\n_(Coach connection dropped: ${(e as Error).message}. Try again.)_`));
      }
      controller.close();
    },
  });
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8", "X-Nexus-Engine": engine, "Cache-Control": "no-store" } });
}

// Best-effort per-IP daily allowance for anonymous/local players (per serverless instance).
const ANON_LIMIT = Number(process.env.ANON_DAILY_AI_LIMIT ?? 20);
const anonHits = new Map<string, { day: string; n: number }>();
function anonAllowance(req: Request) {
  const ip = (req.headers.get("x-forwarded-for") ?? "local").split(",")[0].trim();
  const day = new Date().toISOString().slice(0, 10);
  const rec = anonHits.get(ip);
  const n = rec && rec.day === day ? rec.n + 1 : 1;
  anonHits.set(ip, { day, n });
  if (anonHits.size > 5000) anonHits.clear();
  return n <= ANON_LIMIT;
}

async function* simulated(text: string) {
  const words = text.split(/(\s+)/);
  for (let i = 0; i < words.length; i += 6) {
    yield words.slice(i, i + 6).join("");
    await new Promise((r) => setTimeout(r, 18));
  }
}

export async function POST(req: Request) {
  let body: Body;
  try {
    body = (await req.json()) as Body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const channel = CHANNELS.includes(body.channel) ? body.channel : "pro-strats-lab";
  const history = (Array.isArray(body.messages) ? body.messages : [])
    .filter((m) => (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content.trim())
    .slice(-16)
    .map((m) => ({ role: m.role, content: m.content.slice(0, 6000) }));
  // Messages must alternate and start with a user turn.
  while (history.length && history[0].role !== "user") history.shift();
  const ctx = normalizeCtx(body.context);
  const accent: VoiceAccent = body.accent && body.accent in LANG ? body.accent : ctx.profile.voice_accent;

  // Cost guard. Signed-in: Postgres enforces 3/day unless Stripe-verified Pro.
  // Demo mode or anonymous (local) players beyond their allowance get the simulation engine instead of paid LLM calls.
  let allowLlm = true;
  const { sb, user } = await getServerUser();
  if (sb && user) {
    const { data, error } = await sb.rpc("consume_ai_message", { p_limit: 3 });
    const row = Array.isArray(data) ? data[0] : data;
    if (!error && row && row.allowed === false) {
      if (!ctx.profile.demo_mode) return NextResponse.json({ error: "daily_limit", used: row.used }, { status: 402 });
      allowLlm = false;
    }
  } else {
    allowLlm = anonAllowance(req);
  }

  const lastUser = [...history].reverse().find((m) => m.role === "user")?.content ?? "";
  const anthropic = allowLlm ? getAnthropic() : null;
  if (!anthropic || !history.length) {
    const sim = simulateCoachReply(channel, lastUser, ctx, accent);
    const text = sim.card ? `${sim.text}\n\n\`\`\`playbook\n${JSON.stringify(sim.card)}\n\`\`\`` : sim.text;
    return streamText(simulated(text), "simulation");
  }

  const system = [
    NEXUS_SYSTEM_PROMPT,
    `\nACTIVE CHANNEL: #${channel}`,
    `LANGUAGE: Respond in ${LANG[accent]}.`,
    body.tone === "hype" ? "TONE: Final-game greed mode — high-conviction, short, competitive callouts." : "",
    `\nLIVE PLAYER TELEMETRY (synthesized by the background engine — use it, never invent stats):\n${telemetryContext(ctx)}`,
  ].join("\n");

  try {
    const stream = anthropic.beta.messages.stream({
      ...baseParams,
      max_tokens: 4096,
      output_config: { effort: channel === "live-match-comms" ? "low" : "medium" },
      system,
      messages: history as Anthropic.Beta.BetaMessageParam[],
    });
    async function* text() {
      for await (const ev of stream) {
        if (ev.type === "content_block_delta" && ev.delta.type === "text_delta") yield ev.delta.text;
      }
      const final = await stream.finalMessage();
      if (final.stop_reason === "refusal") yield "\n\nI can't help with that one — ask me about your gameplay, training or tournaments.";
      if (final.stop_reason === "max_tokens") yield "\n\n_(Reply trimmed — ask me to continue.)_";
    }
    return streamText(text(), "claude");
  } catch (e) {
    console.error("[coach/chat] falling back to simulation", e);
    const sim = simulateCoachReply(channel, lastUser, ctx, accent);
    return streamText(simulated(sim.text), "simulation");
  }
}
