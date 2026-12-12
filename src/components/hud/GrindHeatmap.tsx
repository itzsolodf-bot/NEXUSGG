"use client";
import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Check, Flame, NotebookPen, Share2 } from "lucide-react";
import type { Pillar } from "@/lib/types";
import { useNexus } from "@/lib/store";
import { buildHeatmap, isoDate, PILLAR_META } from "@/lib/fortnite-engine/core";
import { Button, Card, Pills, Sheet, Stat, Textarea, useToast, cx } from "@/components/ui/primitives";
import { exportGrindCard } from "@/lib/share-card";

const SHADES = ["#22252C", "#B8F83B33", "#B8F83B66", "#B8F83BAA", "#B8F83B"];
const DAYS = ["S", "M", "T", "W", "T", "F", "S"];

export function GrindHeatmap() {
  const { state, quickDone, addTodayNote, canExport, recordExport, openPaywall } = useNexus();
  const [filter, setFilter] = useState<Pillar | "all">("all");
  const [noteOpen, setNoteOpen] = useState(false);
  const [note, setNote] = useState("");
  const [sel, setSel] = useState<{ date: string; minutes: number } | null>(null);
  const toast = useToast();
  const hm = useMemo(() => buildHeatmap(state.grind, filter), [state.grind, filter]);
  const today = isoDate();
  const doneToday = state.grind.some((g) => g.log_date === today && g.notes.includes("1-tap Done"));

  const share = async () => {
    if (!canExport()) return openPaywall("export");
    const r = await exportGrindCard(state, filter);
    recordExport();
    toast.show(r === "shared" ? "Shared!" : "Grind Card saved (1080×1920)");
  };

  return (
    <Card
      title={<><Flame size={16} className="text-lime" /> Daily Grind</>}
      action={<button onClick={share} className="flex items-center gap-1 rounded-full bg-pill px-3 py-1 text-xs font-semibold text-white"><Share2 size={13} /> TikTok Card</button>}
    >
      <Pills
        size="sm"
        value={filter}
        onChange={setFilter}
        className="mb-3"
        options={[{ value: "all", label: "All Grind" }, ...(Object.keys(PILLAR_META) as Pillar[]).map((k) => ({ value: k, label: PILLAR_META[k].label }))]}
      />
      <div className="flex gap-1.5">
        <div className="grid grid-rows-7 gap-[3px] pt-0 text-[9px] leading-none text-mute">
          {DAYS.map((d, i) => <div key={i} className="flex aspect-square w-3 items-center">{d}</div>)}
        </div>
        <div className="grid flex-1 grid-flow-col grid-rows-7 gap-[3px]" style={{ gridTemplateColumns: `repeat(${hm.columns.length}, minmax(0,1fr))` }}>
          {hm.columns.flat().map((c) => (
            <motion.button
              key={c.date}
              aria-label={`${c.date}: ${Math.round(c.minutes)} minutes`}
              onClick={() => !c.future && setSel(c)}
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              className={cx("aspect-square rounded-[3px]", c.date === today && "ring-1 ring-white", c.future && "opacity-25")}
              style={{ background: SHADES[c.shade], boxShadow: c.shade === 4 ? "0 0 6px #B8F83B88" : undefined }}
            />
          ))}
        </div>
      </div>
      <div className="mt-2 flex items-center justify-end gap-1 text-[10px] text-mute">
        0h {SHADES.map((s) => <span key={s} className="h-2.5 w-2.5 rounded-[2px]" style={{ background: s }} />)} 3h+
      </div>
      {sel && (
        <div className="mt-2 rounded-lg bg-pill px-3 py-2 text-xs text-white">
          {sel.date}: <b>{Math.round(sel.minutes / 6) / 10}h</b> logged{filter !== "all" && ` (${PILLAR_META[filter].label})`}
        </div>
      )}
      <div className="mt-3 grid grid-cols-3 gap-2">
        <Stat label="Days Finished" value={hm.daysFinished} sub={`${hm.streak}-day streak`} />
        <Stat label="% Completed" value={`${hm.pctCompleted}%`} accent="#38BDF8" />
        <Stat label="Total Hours" value={hm.totalHours} accent="#FACC15" />
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Button size="lg" onClick={() => { const m = quickDone(); toast.show(`Logged ${Math.round(m / 6) / 10}h planned block`); }} className={doneToday ? "opacity-80" : ""}>
          <Check size={20} /> {doneToday ? "Done ✓ (+1)" : "Done"}
        </Button>
        <Button size="lg" variant="pill" onClick={() => setNoteOpen(true)}><NotebookPen size={18} /> Add Note</Button>
      </div>
      <Sheet open={noteOpen} onClose={() => setNoteOpen(false)} title="Today's note">
        <Textarea autoFocus value={note} onChange={(e) => setNote(e.target.value)} placeholder="What clicked today? What leaked?" />
        <Button className="mt-3 w-full" disabled={!note.trim()} onClick={() => { addTodayNote(note.trim()); setNote(""); setNoteOpen(false); toast.show("Note saved"); }}>Save note</Button>
      </Sheet>
      {toast.node}
    </Card>
  );
}
