"use client";
import { useState } from "react";
import { Loader2, Upload } from "lucide-react";
import type { MatchLog, MatchMode } from "@/lib/types";
import { useNexus } from "@/lib/store";
import { MISTAKE_TAGS } from "@/data/pro-knowledge/knowledge";
import { Button, Field, Input, Pills, Sheet, Textarea, cx } from "@/components/ui/primitives";

const MODES: MatchMode[] = ["Ranked", "Scrim", "Tournament", "Creative_1v1", "Tokens"];

export function MatchLogSheet({ open, onClose, withVod = false, onLogged }: { open: boolean; onClose: () => void; withVod?: boolean; onLogged?: (m: MatchLog) => void }) {
  const { logMatch, updateMatch, isPro, openPaywall, registerDeath, state } = useNexus();
  const [mode, setMode] = useState<MatchMode>("Ranked");
  const [placement, setPlacement] = useState("20");
  const [elims, setElims] = useState("2");
  const [duration, setDuration] = useState("14");
  const [tags, setTags] = useState<string[]>([]);
  const [cause, setCause] = useState("");
  const [clip, setClip] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [died, setDied] = useState(true);
  const [busy, setBusy] = useState(false);

  const toggle = (t: string) => setTags((s) => (s.includes(t) ? s.filter((x) => x !== t) : [...s, t]));

  const submit = async () => {
    setBusy(true);
    const tilt = died ? registerDeath() : { inWindow: 0, triggered: false };
    const m = logMatch({
      mode, placement: Math.max(1, Number(placement) || 1), eliminations: Math.max(0, Number(elims) || 0),
      match_duration_minutes: Math.max(1, Number(duration) || 1), died_within_20_min_streak: tilt.inWindow || (tilt.triggered ? 3 : 0),
      mistake_tags: tags, root_cause_10s_before_death: cause.trim(), clip_url: clip.trim() || (file ? `upload:${file.name}` : ""), ai_vod_analysis: null,
    });
    const wantsVod = withVod || clip.trim() || file;
    if (wantsVod && (isPro || state.profile.demo_mode)) {
      try {
        const r = await fetch("/api/coach/vod", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ match: m, fileName: file?.name }) });
        const j = await r.json();
        if (j.analysis) {
          updateMatch(m.id, { ai_vod_analysis: j.analysis });
          m.ai_vod_analysis = j.analysis;
        }
      } catch { /* analysis optional */ }
    } else if (wantsVod) openPaywall("vod");
    setBusy(false);
    setTags([]); setCause(""); setClip(""); setFile(null);
    onLogged?.(m);
    onClose();
  };

  return (
    <Sheet open={open} onClose={onClose} title={withVod ? "VOD / Death Review" : "Log Match / Cup"} wide>
      <div className="space-y-4">
        <Pills size="sm" value={mode} onChange={setMode} options={MODES.map((m) => ({ value: m, label: m.replace("_", " ") }))} />
        <div className="grid grid-cols-3 gap-2">
          <Field label="Placement"><Input inputMode="numeric" value={placement} onChange={(e) => setPlacement(e.target.value)} /></Field>
          <Field label="Elims"><Input inputMode="numeric" value={elims} onChange={(e) => setElims(e.target.value)} /></Field>
          <Field label="Minutes"><Input inputMode="numeric" value={duration} onChange={(e) => setDuration(e.target.value)} /></Field>
        </div>
        <label className="flex items-center gap-2 text-sm text-white">
          <input type="checkbox" checked={died} onChange={(e) => setDied(e.target.checked)} className="h-4 w-4 accent-[#B8F83B]" />
          I died this game (counts toward the 3-deaths-in-20-min Tilt Guard)
        </label>
        <Field label="Mistake tags">
          <div className="flex flex-wrap gap-1.5">
            {MISTAKE_TAGS.map((t) => (
              <button key={t} type="button" onClick={() => toggle(t)} className={cx("rounded-full px-3 py-1.5 text-xs font-semibold", tags.includes(t) ? "bg-coral text-canvas" : "bg-pill text-mute")}>
                {t}
              </button>
            ))}
          </div>
        </Field>
        <Field label="Root cause — the 10 seconds before death">
          <Textarea value={cause} onChange={(e) => setCause(e.target.value)} placeholder="e.g. Peeked the right window twice and got one-pumped on the second look" />
        </Field>
        {withVod && (
          <div className="grid gap-2 sm:grid-cols-2">
            <Field label="Clip link (YouTube / Medal / TikTok)"><Input value={clip} onChange={(e) => setClip(e.target.value)} placeholder="https://" /></Field>
            <Field label="Or upload MP4">
              <label className="flex h-[46px] cursor-pointer items-center gap-2 rounded-xl border border-dashed border-line px-3 text-sm text-mute">
                <Upload size={16} /> <span className="truncate">{file ? file.name : "Choose gameplay clip"}</span>
                <input type="file" accept="video/mp4,video/*" className="hidden" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
              </label>
            </Field>
          </div>
        )}
        {!withVod && (
          <Field label="Clip link (optional — triggers AI VOD analysis)"><Input value={clip} onChange={(e) => setClip(e.target.value)} placeholder="https://" /></Field>
        )}
        <Button size="lg" className="w-full" onClick={submit} disabled={busy}>
          {busy ? <Loader2 className="animate-spin" size={18} /> : null} {withVod ? "Analyze & log" : "Log match"}
        </Button>
        <p className="text-center text-[11px] text-mute">Every log updates your Coach memory profile instantly.</p>
      </div>
    </Sheet>
  );
}
