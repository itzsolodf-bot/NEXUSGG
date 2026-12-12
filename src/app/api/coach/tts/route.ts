import { NextResponse } from "next/server";

export const runtime = "nodejs";

const VOICES: Record<string, string | undefined> = {
  "male-US": process.env.ELEVENLABS_VOICE_MALE_US || "pNInz6obpgDQGcFmaJgB",
  "female-US": process.env.ELEVENLABS_VOICE_FEMALE_US || "21m00Tcm4TlvDq8ikWAM",
  "male-GB": process.env.ELEVENLABS_VOICE_MALE_GB || "JBFqnCBsd6RMkjVDRZzb",
  "female-GB": process.env.ELEVENLABS_VOICE_FEMALE_GB || "Xb7hH8MSUJpSbSDYk0k2",
  "male-ES": process.env.ELEVENLABS_VOICE_MALE_ES || "pNInz6obpgDQGcFmaJgB",
  "female-ES": process.env.ELEVENLABS_VOICE_FEMALE_ES || "21m00Tcm4TlvDq8ikWAM",
};

/** 200 audio/mpeg when ElevenLabs is configured, 204 → client uses browser speechSynthesis. */
export async function POST(req: Request) {
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) return new Response(null, { status: 204, headers: { "X-Nexus-Voice": "browser" } });
  const { text, gender, accent, tone } = (await req.json().catch(() => ({}))) as { text?: string; gender?: string; accent?: string; tone?: string };
  if (!text || typeof text !== "string") return NextResponse.json({ error: "text required" }, { status: 400 });
  const region = accent === "en-GB" ? "GB" : accent?.startsWith("es") ? "ES" : "US";
  const voice = VOICES[`${gender === "female" ? "female" : "male"}-${region}`];
  try {
    const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voice}?output_format=mp3_44100_128`, {
      method: "POST",
      headers: { "xi-api-key": key, "Content-Type": "application/json", Accept: "audio/mpeg" },
      body: JSON.stringify({
        text: text.slice(0, 900),
        model_id: region === "ES" ? "eleven_multilingual_v2" : "eleven_turbo_v2_5",
        voice_settings: { stability: tone === "hype" ? 0.3 : 0.55, similarity_boost: 0.8, style: tone === "hype" ? 0.6 : 0.2 },
      }),
    });
    if (!r.ok || !r.body) return new Response(null, { status: 204, headers: { "X-Nexus-Voice": "browser" } });
    return new Response(r.body, { headers: { "Content-Type": "audio/mpeg", "Cache-Control": "no-store", "X-Nexus-Voice": "neural" } });
  } catch {
    return new Response(null, { status: 204, headers: { "X-Nexus-Voice": "browser" } });
  }
}
