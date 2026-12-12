import "server-only";
import Anthropic from "@anthropic-ai/sdk";

export const MODEL = process.env.ANTHROPIC_MODEL || "claude-opus-5-5";

let client: Anthropic | null = null;
export function getAnthropic(): Anthropic | null {
  if (!process.env.ANTHROPIC_API_KEY) return null;
  if (!client) client = new Anthropic();
  return client;
}

/** Shared request options: adaptive thinking + server-side refusal fallback (beta). */
export const baseParams = {
  model: MODEL,
  thinking: { type: "adaptive" as const },
  betas: ["server-side-fallback-2026-07-01"],
  fallbacks: "default" as const,
};
