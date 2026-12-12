"use client";
import { useState } from "react";
import { Cpu, Gauge, Loader2, Keyboard, Crown } from "lucide-react";
import type { Hardware } from "@/lib/types";
import { useNexus } from "@/lib/store";
import { PRO_TWINS } from "@/data/pro-knowledge/catalog";
import { Badge, Bar, Button, Card, Field, Input, Select, useToast } from "@/components/ui/primitives";

const BIND_KEYS = ["edit", "wall", "floor", "ramp", "cone", "reset", "crouch"] as const;

export function PcBinds() {
  const { state, setHardware, updateProfile, isPro, openPaywall } = useNexus();
  const toast = useToast();
  const hw = state.hardware;
  const [f, setF] = useState<Omit<Hardware, "id" | "user_id">>(() => hw ?? {
    cpu: "", gpu: "", ram: "16GB", monitor_hz: 144, router_setup: "", binds_json: { edit: "F", wall: "Q", floor: "MOUSE4", ramp: "E", cone: "MOUSE5", reset: "F", crouch: "LCTRL" },
    sensitivity_json: { dpi: 800, x: 6.5, y: 6.5, targeting: 45, scope: 45 }, compared_pro: "Bugha", ai_optimization_report: null,
  });
  const [ping, setPing] = useState(String(state.profile.estimated_ping));
  const [busy, setBusy] = useState(false);

  const save = () => {
    setHardware({ ...f, id: hw?.id });
    updateProfile({ estimated_ping: Number(ping) || 0 });
    toast.show("Setup saved — Coach memory updated");
  };

  const audit = async () => {
    if (!isPro) return openPaywall("hardware");
    setBusy(true);
    save();
    try {
      const r = await fetch("/api/hardware/audit", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ hardware: f, profile: { ...state.profile, estimated_ping: Number(ping) || 0 } }) });
      const j = await r.json();
      if (j.report) {
        const next = { ...f, ai_optimization_report: j.report };
        setF(next);
        setHardware({ ...next, id: hw?.id });
      }
    } catch {
      toast.show("Audit failed — try again");
    }
    setBusy(false);
  };

  const pro = PRO_TWINS.find((p) => p.name === f.compared_pro) ?? PRO_TWINS[0];
  const myEdpi = ((f.sensitivity_json.dpi || 0) * (f.sensitivity_json.x || 0)) / 100;
  const proEdpi = (pro.dpi * pro.xSens) / 100;
  const report = f.ai_optimization_report;

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card title={<><Cpu size={16} className="text-cyan" /> Hardware & network</>}>
        <div className="grid grid-cols-2 gap-2">
          <Field label="CPU"><Input value={f.cpu} onChange={(e) => setF({ ...f, cpu: e.target.value })} placeholder="Ryzen 7 7800X3D" /></Field>
          <Field label="GPU"><Input value={f.gpu} onChange={(e) => setF({ ...f, gpu: e.target.value })} placeholder="RTX 4070" /></Field>
          <Field label="RAM"><Input value={f.ram} onChange={(e) => setF({ ...f, ram: e.target.value })} placeholder="32GB DDR5" /></Field>
          <Field label="Monitor Hz"><Input inputMode="numeric" value={f.monitor_hz} onChange={(e) => setF({ ...f, monitor_hz: Number(e.target.value) || 0 })} /></Field>
          <Field label="Ping (ms)"><Input inputMode="numeric" value={ping} onChange={(e) => setPing(e.target.value)} /></Field>
          <Field label="Router / connection"><Input value={f.router_setup} onChange={(e) => setF({ ...f, router_setup: e.target.value })} placeholder="Ethernet, QoS on" /></Field>
        </div>
      </Card>
      <Card title={<><Keyboard size={16} className="text-lime" /> Binds & sensitivity</>}>
        <div className="grid grid-cols-4 gap-2">
          {BIND_KEYS.map((k) => (
            <Field key={k} label={k}><Input value={f.binds_json[k] ?? ""} onChange={(e) => setF({ ...f, binds_json: { ...f.binds_json, [k]: e.target.value.toUpperCase() } })} className="!px-2 text-center" /></Field>
          ))}
        </div>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {(["dpi", "x", "y"] as const).map((k) => (
            <Field key={k} label={k === "dpi" ? "DPI" : `${k.toUpperCase()} sens`}><Input inputMode="decimal" value={f.sensitivity_json[k] ?? ""} onChange={(e) => setF({ ...f, sensitivity_json: { ...f.sensitivity_json, [k]: Number(e.target.value) || 0 } })} /></Field>
          ))}
        </div>
      </Card>
      <Card title="Compare vs pro">
        <Select value={f.compared_pro} onChange={(e) => setF({ ...f, compared_pro: e.target.value })}>
          {PRO_TWINS.filter((p) => p.dpi).map((p) => <option key={p.name}>{p.name}</option>)}
        </Select>
        <div className="mt-3 space-y-2 text-sm">
          <div className="flex justify-between"><span className="text-mute">Your eDPI</span><b className="text-white">{myEdpi.toFixed(1)}</b></div>
          <Bar pct={(myEdpi / 100) * 100} />
          <div className="flex justify-between"><span className="text-mute">{pro.name} reference eDPI</span><b className="text-white">{proEdpi.toFixed(1)}</b></div>
          <Bar pct={(proEdpi / 100) * 100} color="#38BDF8" />
          <p className="text-[11px] text-mute">Pro values are community-reported references and change often — use them as a range, not a target to copy.</p>
        </div>
      </Card>
      <Card title={<><Gauge size={16} className="text-gold" /> AI Optimization Report</>} action={!isPro && <Badge color="#FACC15"><Crown size={10} /> PRO</Badge>}>
        <div className="flex gap-2">
          <Button variant="pill" className="flex-1" onClick={save}>Save setup</Button>
          <Button className="flex-1" onClick={audit} disabled={busy}>{busy ? <Loader2 size={16} className="animate-spin" /> : <Gauge size={16} />} Run audit</Button>
        </div>
        {report && (
          <div className="mt-3">
            <div className="flex items-end justify-between"><span className="text-xs text-mute">Setup score</span><span className="hud-title text-3xl text-lime">{report.score}</span></div>
            <Bar pct={report.score} />
            <ul className="mt-3 space-y-2">
              {report.items.map((i, n) => (
                <li key={n} className="rounded-lg bg-pill/70 p-2.5">
                  <div className="flex items-center gap-2 text-sm font-semibold text-white">
                    <span className="h-2 w-2 rounded-full" style={{ background: i.status === "good" ? "#B8F83B" : i.status === "warn" ? "#FACC15" : "#FB7185" }} />
                    {i.area} <span className="text-xs font-normal text-mute">{i.finding}</span>
                  </div>
                  <p className="mt-0.5 text-xs text-mute">{i.action}</p>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Card>
      {toast.node}
    </div>
  );
}
