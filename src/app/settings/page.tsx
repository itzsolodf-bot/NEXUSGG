"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Check, Cloud, CloudOff, Crown, Link2, LogOut, RotateCcw, Sparkles, Database, X } from "lucide-react";
import type { InputType, LinkedAccount, Platform, Region, Role, VoiceAccent } from "@/lib/types";
import { useNexus } from "@/lib/store";
import { SEASONS } from "@/data/pro-knowledge/seasons";
import { supabaseConfigured } from "@/lib/supabase/config";
import { Badge, Button, Card, Field, Input, Select, Toggle, cx, useToast } from "@/components/ui/primitives";
import { SeasonArt } from "@/components/ui/SeasonBanner";
import { ProCheckout, PRO_FEATURES, FREE_FEATURES } from "@/components/ui/Paywall";

const PROVIDERS: { id: LinkedAccount["provider"]; label: string }[] = [
  { id: "epic", label: "Epic Games" }, { id: "psn", label: "PlayStation" }, { id: "xbox", label: "Xbox" }, { id: "nintendo", label: "Nintendo" }, { id: "fortnitetracker", label: "Fortnite Tracker" },
];

export default function SettingsPage() {
  const { state, updateProfile, setDemoMode, session, cloud, signOut, resetAll, linkAccount, unlinkAccount, unlockPro, isPro } = useNexus();
  const p = state.profile;
  const toast = useToast();
  const [linkInputs, setLinkInputs] = useState<Record<string, string>>({});
  const [switching, setSwitching] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    const qs = new URLSearchParams(window.location.search);
    const status = qs.get("checkout");
    if (status === "success") {
      const sid = qs.get("session_id");
      const plan = (qs.get("plan") as "pro_monthly" | "pro_yearly") ?? "pro_monthly";
      fetch(`/api/stripe/checkout?session_id=${encodeURIComponent(sid ?? "")}`)
        .then((r) => r.json())
        .then((j) => {
          if (j.active) {
            unlockPro(j.plan ?? plan);
            toast.show("Welcome to Nexus Pro — 7-day trial started");
          }
        })
        .catch(() => undefined);
      window.history.replaceState(null, "", "/settings");
    } else if (status === "cancelled") {
      toast.show("Checkout cancelled");
      window.history.replaceState(null, "", "/settings");
    }
    if (window.location.hash === "#pro") document.getElementById("pro")?.scrollIntoView({ behavior: "smooth" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const switchMode = async (demo: boolean) => {
    setSwitching(true);
    await setDemoMode(demo);
    setSwitching(false);
    toast.show(demo ? "Pre-Loaded Pro Demo loaded" : "Clean account mode");
  };

  return (
    <div className="space-y-4">
      <h1 className="hud-title text-2xl text-white">Settings</h1>

      <Card title="Account mode">
        <div className="grid gap-2 sm:grid-cols-2">
          <button disabled={switching} onClick={() => !p.demo_mode && switchMode(true)} className={cx("rounded-xl border p-3 text-left", p.demo_mode ? "border-lime bg-lime/10" : "border-line bg-pill/50")}>
            <div className="flex items-center gap-2 font-bold text-white"><Sparkles size={16} className="text-lime" /> Pre-Loaded Pro Demo {p.demo_mode && <Check size={14} className="text-lime" />}</div>
            <p className="mt-1 text-xs text-mute">Full sample data, every Pro feature unlocked. Demo data never syncs to the cloud.</p>
          </button>
          <button disabled={switching} onClick={() => p.demo_mode && switchMode(false)} className={cx("rounded-xl border p-3 text-left", !p.demo_mode ? "border-lime bg-lime/10" : "border-line bg-pill/50")}>
            <div className="flex items-center gap-2 font-bold text-white"><Database size={16} /> Clean Empty-State Account {!p.demo_mode && <Check size={14} className="text-lime" />}</div>
            <p className="mt-1 text-xs text-mute">Your real data only{session ? ", synced to your NexusGG cloud account" : ""}. Free-tier limits apply unless you&apos;re Pro.</p>
          </button>
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Player profile">
          <div className="grid grid-cols-2 gap-2">
            <Field label="Display name"><Input value={p.display_name} onChange={(e) => updateProfile({ display_name: e.target.value })} /></Field>
            <Field label="Username"><Input value={p.username} onChange={(e) => updateProfile({ username: e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, "") })} /></Field>
            <Field label="Region"><Select value={p.region} onChange={(e) => updateProfile({ region: e.target.value as Region })}>{["NAC", "NAE", "NAW", "EU", "BR", "OCE", "ASIA", "ME"].map((r) => <option key={r}>{r}</option>)}</Select></Field>
            <Field label="City"><Input value={p.city} onChange={(e) => updateProfile({ city: e.target.value })} /></Field>
            <Field label="Platform"><Select value={p.platform} onChange={(e) => updateProfile({ platform: e.target.value as Platform })}>{["PC", "PS5", "Xbox", "Switch", "Mobile"].map((r) => <option key={r}>{r}</option>)}</Select></Field>
            <Field label="Input"><Select value={p.input_type} onChange={(e) => updateProfile({ input_type: e.target.value as InputType })}>{["KBM", "Controller", "Claw", "Hybrid"].map((r) => <option key={r}>{r}</option>)}</Select></Field>
            <Field label="Primary role"><Select value={p.primary_role} onChange={(e) => updateProfile({ primary_role: e.target.value as Role })}>{["IGL", "Fragger", "Support", "2-in-1", "3-in-1"].map((r) => <option key={r}>{r}</option>)}</Select></Field>
            <Field label="Starting season"><Select value={p.starting_season} onChange={(e) => updateProfile({ starting_season: e.target.value })}>{SEASONS.map((s) => <option key={s.code} value={s.code}>{s.code} — {s.name}</option>)}</Select></Field>
            <Field label="Hours / day"><Input inputMode="decimal" value={p.daily_available_hours} onChange={(e) => updateProfile({ daily_available_hours: Number(e.target.value) || 0 })} /></Field>
            <Field label="Hours / week"><Input inputMode="decimal" value={p.weekly_available_hours} onChange={(e) => updateProfile({ weekly_available_hours: Number(e.target.value) || 0 })} /></Field>
          </div>
        </Card>
        <Card title="Goals">
          <div className="space-y-2">
            <Field label="1-year goal"><Input value={p.goal_1_year} onChange={(e) => updateProfile({ goal_1_year: e.target.value })} placeholder="Reach 10,000 PR" /></Field>
            <Field label="Monthly goal"><Input value={p.goal_monthly} onChange={(e) => updateProfile({ goal_monthly: e.target.value })} /></Field>
            <Field label="Weekly goal"><Input value={p.goal_weekly} onChange={(e) => updateProfile({ goal_weekly: e.target.value })} /></Field>
          </div>
        </Card>
      </div>

      <Card title="Season wallpaper">
        <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
          {SEASONS.map((s) => (
            <button key={s.code} onClick={() => updateProfile({ favorite_season: s.code })} className={cx("relative h-20 w-32 shrink-0 overflow-hidden rounded-xl border-2 text-left", p.favorite_season === s.code ? "border-lime" : "border-line")}>
              <div className="absolute inset-0 [&_svg]:!opacity-100 [&_img]:!opacity-100"><SeasonArt code={s.code} /></div>
              <div className="relative p-2"><div className="hud-title text-sm text-white">{s.code}</div><div className="truncate text-[10px] text-mute">{s.name}</div></div>
            </button>
          ))}
        </div>
        <Field label="Custom key-art URL (optional)" hint="Paste an image you have the rights to use. Shown at 12% opacity behind a dark mask.">
          <Input value={p.favorite_season_wallpaper_url ?? ""} onChange={(e) => updateProfile({ favorite_season_wallpaper_url: e.target.value || null })} placeholder="https://…" />
        </Field>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Coach voice">
          <div className="space-y-3">
            <Toggle checked={p.voice_enabled} onChange={(v) => updateProfile({ voice_enabled: v })} label="Spoken coach replies" />
            <div className="grid grid-cols-2 gap-2">
              <Field label="Voice"><Select value={p.voice_gender} onChange={(e) => updateProfile({ voice_gender: e.target.value as "male" | "female" })}><option value="male">Male</option><option value="female">Female</option></Select></Field>
              <Field label="Language"><Select value={p.voice_accent} onChange={(e) => updateProfile({ voice_accent: e.target.value as VoiceAccent })}><option value="en-US">English (US)</option><option value="en-GB">English (UK)</option><option value="es-MX">Español (LATAM)</option><option value="es-ES">Español (España)</option></Select></Field>
            </div>
          </div>
        </Card>
        <Card title="Cloud account">
          {supabaseConfigured() ? (
            session ? (
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm text-white"><Cloud size={16} className="text-lime" /> Signed in as <b>{session.user.email}</b></div>
                <p className="text-xs text-mute">{cloud ? "Syncing live to Supabase (Realtime on)." : "Demo mode is local-only — switch to Clean mode to sync."}</p>
                <Button variant="pill" onClick={() => void signOut()}><LogOut size={14} /> Sign out</Button>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm text-mute"><CloudOff size={16} /> Local mode — data lives on this device.</div>
                <Link href="/login"><Button>Sign in / create account</Button></Link>
              </div>
            )
          ) : (
            <p className="flex items-center gap-2 text-sm text-mute"><CloudOff size={16} /> Supabase isn&apos;t configured on this deployment — running fully local.</p>
          )}
        </Card>
      </div>

      <Card title={<><Link2 size={16} className="text-cyan" /> Linked accounts</>}>
        <ul className="space-y-2">
          {PROVIDERS.map((pr) => {
            const linked = state.linked.find((l) => l.provider === pr.id);
            return (
              <li key={pr.id} className="flex items-center gap-2 rounded-xl bg-pill/70 p-2">
                <span className="w-32 shrink-0 text-sm font-semibold text-white">{pr.label}</span>
                {linked ? (
                  <>
                    <span className="flex-1 truncate text-sm text-white">{linked.external_username} {linked.verified ? <Badge>verified</Badge> : <Badge color="#FACC15">unverified</Badge>}</span>
                    <button onClick={() => unlinkAccount(linked.id)} className="p-1 text-mute hover:text-coral" aria-label={`Unlink ${pr.label}`}><X size={14} /></button>
                  </>
                ) : (
                  <>
                    <Input value={linkInputs[pr.id] ?? ""} onChange={(e) => setLinkInputs({ ...linkInputs, [pr.id]: e.target.value })} placeholder="Username" className="!py-1.5" />
                    <Button size="sm" disabled={!linkInputs[pr.id]?.trim()} onClick={() => { linkAccount({ provider: pr.id, external_account_id: linkInputs[pr.id].trim(), external_username: linkInputs[pr.id].trim(), verified: false, last_synced_at: null }); toast.show(`${pr.label} linked`); }}>Link</Button>
                  </>
                )}
              </li>
            );
          })}
        </ul>
        <p className="mt-2 text-[11px] text-mute">Usernames are used to pull public stats. Ownership verification requires the platform&apos;s official OAuth when available.</p>
      </Card>

      <section id="pro" className="card scroll-mt-20">
        <h2 className="hud-title mb-3 flex items-center gap-2 text-lg text-white"><Crown size={18} className="text-gold" /> Nexus Pro {isPro && <Badge color="#FACC15">{p.demo_mode && !p.is_pro ? "DEMO UNLOCKED" : "ACTIVE"}</Badge>}</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl bg-pill/60 p-4">
            <div className="hud-title text-white">Free · $0/mo</div>
            <ul className="mt-2 space-y-1.5">{FREE_FEATURES.map((f) => <li key={f} className="flex gap-2 text-sm text-mute"><Check size={14} className="mt-0.5 shrink-0" />{f}</li>)}</ul>
          </div>
          <div className="rounded-xl border border-lime/50 bg-lime/5 p-4">
            <div className="hud-title text-lime">Pro · $9.99/mo or $79.99/yr</div>
            <ul className="mt-2 space-y-1.5">{PRO_FEATURES.map((f) => <li key={f} className="flex gap-2 text-sm text-white"><Check size={14} className="mt-0.5 shrink-0 text-lime" />{f}</li>)}</ul>
          </div>
        </div>
        <div className="mt-4"><ProCheckout /></div>
      </section>

      <Card title="Danger zone">
        {confirmReset ? (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm text-coral">Erase all NexusGG data on this device?</span>
            <Button variant="danger" onClick={() => { resetAll(); setConfirmReset(false); }}>Yes, erase</Button>
            <Button variant="ghost" onClick={() => setConfirmReset(false)}>Cancel</Button>
          </div>
        ) : (
          <Button variant="danger" onClick={() => setConfirmReset(true)}><RotateCcw size={14} /> Reset local data</Button>
        )}
      </Card>
      <p className="text-center text-xs text-mute">NexusGG v1.0 · Developed by <span className="font-bold text-lime">@SELAHH</span></p>
      {toast.node}
    </div>
  );
}
