"use client";
import { useState } from "react";
import { ChevronLeft, ChevronRight, Plus, Trash2, AlertTriangle } from "lucide-react";
import { useNexus } from "@/lib/store";
import { addMonths, decayAlerts, effectivePr, isoDate, prForPlacement } from "@/lib/fortnite-engine/core";
import { Button, Card, Field, Input, Sheet, cx } from "@/components/ui/primitives";

type Ev = { kind: "cup" | "fncs" | "decay" | "expire" | "event"; label: string };

/** Typical recurring competitive calendar (verify exact dates in-game; Epic changes schedules each season). */
function recurring(d: Date): Ev[] {
  const out: Ev[] = [];
  const dow = d.getDay();
  if (dow === 2) out.push({ kind: "cup", label: "Solo Cash Cup" });
  if (dow === 4) out.push({ kind: "cup", label: "Duo Cash Cup" });
  if (dow === 6 && d.getDate() <= 14) out.push({ kind: "fncs", label: "FNCS Qualifier" });
  if (dow === 0 && d.getDate() > 21) out.push({ kind: "fncs", label: "FNCS Divisional" });
  return out;
}

const COLORS: Record<Ev["kind"], string> = { cup: "#38BDF8", fncs: "#FACC15", decay: "#FB7185", expire: "#A855F7", event: "#B8F83B" };

export function MonthView() {
  const { state, addPrEvent, deletePrEvent } = useNexus();
  const [cursor, setCursor] = useState(() => { const d = new Date(); d.setDate(1); return d; });
  const [sel, setSel] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ tournament_name: "", placement: "100", pr_earned: "", event_date: isoDate() });

  const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
  const startPad = first.getDay();
  const daysIn = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate();
  const eventsFor = (key: string, d: Date): Ev[] => [
    ...recurring(d),
    ...state.prEvents.filter((e) => e.event_date === key).map((e) => ({ kind: "event" as const, label: `${e.tournament_name} #${e.placement} (+${e.pr_earned})` })),
    ...state.prEvents.filter((e) => e.decay_start_date === key).map((e) => ({ kind: "decay" as const, label: `−10% decay: ${e.tournament_name} (−${Math.round(e.pr_earned * 0.1)} PR)` })),
    ...state.prEvents.filter((e) => e.expiration_date === key).map((e) => ({ kind: "expire" as const, label: `Expires: ${e.tournament_name}` })),
  ];
  const alerts = decayAlerts(state.prEvents, new Date(), 120);
  const today = isoDate();

  return (
    <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
      <Card
        title={cursor.toLocaleDateString([], { month: "long", year: "numeric" })}
        action={
          <div className="flex gap-1">
            <button className="rounded-lg bg-pill p-2" onClick={() => setCursor(addMonths(cursor, -1))} aria-label="Previous month"><ChevronLeft size={16} /></button>
            <button className="rounded-lg bg-pill p-2" onClick={() => setCursor(addMonths(cursor, 1))} aria-label="Next month"><ChevronRight size={16} /></button>
          </div>
        }
      >
        <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold uppercase text-mute">
          {"SMTWTFS".split("").map((d, i) => <div key={i}>{d}</div>)}
        </div>
        <div className="mt-1 grid grid-cols-7 gap-1">
          {Array.from({ length: startPad }).map((_, i) => <div key={`p${i}`} />)}
          {Array.from({ length: daysIn }).map((_, i) => {
            const d = new Date(cursor.getFullYear(), cursor.getMonth(), i + 1);
            const key = isoDate(d);
            const evs = eventsFor(key, d);
            return (
              <button key={key} onClick={() => setSel(key)} className={cx("flex aspect-square flex-col items-center justify-start rounded-lg p-1 text-xs", key === today ? "bg-lime/15 ring-1 ring-lime" : "bg-pill/60", sel === key && "ring-1 ring-white")}>
                <span className="font-semibold text-white">{i + 1}</span>
                <span className="mt-auto flex flex-wrap justify-center gap-0.5">
                  {evs.slice(0, 4).map((e, j) => <span key={j} className="h-1.5 w-1.5 rounded-full" style={{ background: COLORS[e.kind] }} />)}
                </span>
              </button>
            );
          })}
        </div>
        <div className="mt-3 flex flex-wrap gap-3 text-[11px] text-mute">
          {(Object.keys(COLORS) as Ev["kind"][]).map((k) => <span key={k} className="flex items-center gap-1"><span className="h-2 w-2 rounded-full" style={{ background: COLORS[k] }} />{{ cup: "Cash Cup", fncs: "FNCS", decay: "PR −10%", expire: "PR expires", event: "Your result" }[k]}</span>)}
        </div>
        {sel && (
          <div className="mt-3 space-y-1.5 rounded-xl bg-pill/70 p-3">
            <div className="text-xs font-bold text-white">{new Date(sel + "T00:00").toLocaleDateString([], { weekday: "long", month: "short", day: "numeric" })}</div>
            {eventsFor(sel, new Date(sel + "T00:00")).map((e, i) => <div key={i} className="text-sm" style={{ color: COLORS[e.kind] }}>{e.label}</div>)}
            {!eventsFor(sel, new Date(sel + "T00:00")).length && <div className="text-sm text-mute">Training day.</div>}
          </div>
        )}
        <p className="mt-3 text-[11px] text-mute">Cup days follow the typical weekly format — always confirm times in the in-game Compete tab.</p>
      </Card>

      <div className="space-y-4">
        <Card title={<><AlertTriangle size={16} className="text-coral" /> PR Decay Radar</>}>
          {alerts.length ? (
            <ul className="space-y-2">
              {alerts.map((a) => (
                <li key={a.event.id + a.kind} className="rounded-lg bg-pill/70 p-2.5 text-sm">
                  <div className="font-semibold" style={{ color: a.kind === "decay" ? "#FB7185" : "#A855F7" }}>{a.kind === "decay" ? "−10% decay" : "Full expiry"} in {a.inDays} days</div>
                  <div className="text-xs text-mute">{a.event.tournament_name} · {a.date} · −{a.loss} PR</div>
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-mute">No decay events in the next 120 days.</p>}
        </Card>
        <Card title="Tournament results" action={<Button size="sm" onClick={() => setOpen(true)}><Plus size={14} /> Add</Button>}>
          <ul className="space-y-1.5">
            {state.prEvents.map((e) => (
              <li key={e.id} className="flex items-center justify-between gap-2 rounded-lg bg-pill/70 px-3 py-2 text-sm">
                <div className="min-w-0">
                  <div className="truncate font-semibold text-white">{e.tournament_name}</div>
                  <div className="text-[11px] text-mute">{e.event_date} · #{e.placement} · {effectivePr(e)}/{e.pr_earned} PR live</div>
                </div>
                <button onClick={() => deletePrEvent(e.id)} className="text-mute hover:text-coral" aria-label="Delete"><Trash2 size={14} /></button>
              </li>
            ))}
            {!state.prEvents.length && <p className="text-sm text-mute">Log your cup results to track decay.</p>}
          </ul>
        </Card>
      </div>

      <Sheet open={open} onClose={() => setOpen(false)} title="Add tournament result">
        <div className="space-y-3">
          <Field label="Tournament"><Input value={form.tournament_name} onChange={(e) => setForm({ ...form, tournament_name: e.target.value })} placeholder="Solo Cash Cup" /></Field>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Placement"><Input inputMode="numeric" value={form.placement} onChange={(e) => setForm({ ...form, placement: e.target.value })} /></Field>
            <Field label="PR earned" hint={`Estimate: ${prForPlacement(Number(form.placement) || 1)}`}><Input inputMode="numeric" value={form.pr_earned} onChange={(e) => setForm({ ...form, pr_earned: e.target.value })} placeholder={String(prForPlacement(Number(form.placement) || 1))} /></Field>
          </div>
          <Field label="Date"><Input type="date" value={form.event_date} onChange={(e) => setForm({ ...form, event_date: e.target.value })} /></Field>
          <Button className="w-full" disabled={!form.tournament_name.trim()} onClick={() => {
            const placement = Math.max(1, Number(form.placement) || 1);
            addPrEvent({ tournament_name: form.tournament_name.trim(), placement, pr_earned: Number(form.pr_earned) || prForPlacement(placement), event_date: form.event_date });
            setOpen(false);
            setForm({ tournament_name: "", placement: "100", pr_earned: "", event_date: isoDate() });
          }}>Save — decay dates auto-calculated</Button>
        </div>
      </Sheet>
    </div>
  );
}
