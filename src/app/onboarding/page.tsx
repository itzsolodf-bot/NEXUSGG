"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { motion } from "framer-motion";
import { ShieldCheck, Sparkles, Database, ArrowRight, Lock } from "lucide-react";
import type { InputType, Platform, Region, Role } from "@/lib/types";
import { useNexus } from "@/lib/store";
import { ageFromBirth } from "@/lib/fortnite-engine/core";
import { Button, Field, Input, Pills, Select, cx } from "@/components/ui/primitives";
import { Footer } from "@/components/ui/Footer";
import { SeasonArt } from "@/components/ui/SeasonBanner";
import { supabaseConfigured } from "@/lib/supabase/config";

const REGIONS: Region[] = ["NAC", "NAE", "NAW", "EU", "BR", "OCE", "ASIA", "ME"];
const PLATFORMS: Platform[] = ["PC", "PS5", "Xbox", "Switch", "Mobile"];
const INPUTS: InputType[] = ["KBM", "Controller", "Claw", "Hybrid"];
const ROLES: Role[] = ["IGL", "Fragger", "Support", "2-in-1", "3-in-1"];

export default function Onboarding() {
  const router = useRouter();
  const { completeOnboarding, session, state } = useNexus();
  const [step, setStep] = useState(0);
  const [birth, setBirth] = useState(state.profile.birth_date ?? "");
  const [blocked, setBlocked] = useState(false);
  const [form, setForm] = useState({
    username: state.profile.username === "player" ? "" : state.profile.username,
    display_name: state.profile.display_name === "Player" ? "" : state.profile.display_name,
    region: "NAC" as Region, city: "", platform: "PC" as Platform, input_type: "KBM" as InputType, primary_role: "Fragger" as Role,
    daily_available_hours: 3, goal_1_year: "Reach 5,000 PR",
  });
  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }));

  const checkAge = () => {
    if (!birth) return;
    if (ageFromBirth(birth) < 13) setBlocked(true);
    else setStep(1);
  };

  const finish = (mode: "demo" | "clean") => {
    completeOnboarding(
      {
        ...form,
        username: form.username.trim().toLowerCase().replace(/[^a-z0-9_]/g, ""),
        display_name: form.display_name.trim() || form.username.trim(),
        birth_date: birth,
        weekly_available_hours: Math.round(form.daily_available_hours * 7),
      },
      mode,
    );
    router.replace("/");
  };

  if (blocked) {
    return (
      <Shell>
        <div className="text-center">
          <Lock className="mx-auto text-coral" size={40} />
          <h1 className="hud-title mt-3 text-2xl text-white">NexusGG is for players 13+</h1>
          <p className="mt-2 text-sm text-mute">To match official FNCS eligibility, you need to be at least 13 to create an account. Come back when you&apos;re eligible — keep grinding Creative in the meantime!</p>
        </div>
      </Shell>
    );
  }

  return (
    <Shell>
      <div className="mb-6 flex justify-center gap-1.5">
        {[0, 1, 2].map((i) => <span key={i} className={cx("h-1.5 w-10 rounded-full", i <= step ? "bg-lime" : "bg-pill")} />)}
      </div>
      <motion.div key={step} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
        {step === 0 && (
          <div className="space-y-4">
            <div className="text-center">
              <ShieldCheck className="mx-auto text-lime" size={36} />
              <h1 className="hud-title mt-2 text-3xl text-white">Welcome to Nexus<span className="text-lime">GG</span></h1>
              <p className="mt-1 text-sm text-mute">Your competitive Fortnite grind HUD & 24/7 AI coach.</p>
            </div>
            <Field label="Date of birth" hint="NexusGG follows official FNCS eligibility: players must be 13 or older. We only store your birth date to verify this.">
              <Input type="date" value={birth} max={new Date().toISOString().slice(0, 10)} onChange={(e) => setBirth(e.target.value)} />
            </Field>
            <Button size="lg" className="w-full" disabled={!birth} onClick={checkAge}>Continue <ArrowRight size={18} /></Button>
            {supabaseConfigured() && !session && (
              <p className="text-center text-xs text-mute">Already have an account? <Link href="/login" className="font-semibold text-lime">Sign in</Link> to sync across devices.</p>
            )}
          </div>
        )}
        {step === 1 && (
          <div className="space-y-3">
            <h2 className="hud-title text-2xl text-white">Your player card</h2>
            <div className="grid grid-cols-2 gap-2">
              <Field label="Username"><Input value={form.username} onChange={(e) => set("username", e.target.value)} placeholder="nexus_player" /></Field>
              <Field label="Display name"><Input value={form.display_name} onChange={(e) => set("display_name", e.target.value)} placeholder="Nexus Player" /></Field>
            </div>
            <Field label="Region"><Pills size="sm" value={form.region} onChange={(v) => set("region", v)} options={REGIONS.map((r) => ({ value: r, label: r }))} /></Field>
            <div className="grid grid-cols-2 gap-2">
              <Field label="Platform"><Select value={form.platform} onChange={(e) => set("platform", e.target.value as Platform)}>{PLATFORMS.map((p) => <option key={p}>{p}</option>)}</Select></Field>
              <Field label="Input"><Select value={form.input_type} onChange={(e) => set("input_type", e.target.value as InputType)}>{INPUTS.map((p) => <option key={p}>{p}</option>)}</Select></Field>
            </div>
            <Field label="Primary role"><Pills size="sm" value={form.primary_role} onChange={(v) => set("primary_role", v)} options={ROLES.map((r) => ({ value: r, label: r }))} /></Field>
            <Field label={`Daily grind time: ${form.daily_available_hours}h`}>
              <input type="range" min={0.5} max={8} step={0.5} value={form.daily_available_hours} onChange={(e) => set("daily_available_hours", Number(e.target.value))} className="w-full accent-[#B8F83B]" />
            </Field>
            <Field label="1-year goal"><Input value={form.goal_1_year} onChange={(e) => set("goal_1_year", e.target.value)} /></Field>
            <Button size="lg" className="w-full" onClick={() => setStep(2)}>Next <ArrowRight size={18} /></Button>
          </div>
        )}
        {step === 2 && (
          <div className="space-y-3">
            <h2 className="hud-title text-2xl text-white">How do you want to start?</h2>
            <button onClick={() => finish("demo")} className="card glow-lime w-full text-left">
              <div className="flex items-center gap-2 font-bold text-lime"><Sparkles size={18} /> Pre-Loaded Pro Demo</div>
              <p className="mt-1 text-sm text-mute">16 weeks of grind, 40+ matches, PR history, squad, drop route and an evolved Coach. Every Pro feature unlocked to test instantly.</p>
            </button>
            <button onClick={() => finish("clean")} className="card w-full text-left hover:border-lime/50">
              <div className="flex items-center gap-2 font-bold text-white"><Database size={18} /> Clean Account</div>
              <p className="mt-1 text-sm text-mute">Start from zero with your own data. You can switch anytime in Settings.</p>
            </button>
          </div>
        )}
      </motion.div>
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative flex min-h-dvh flex-col">
      <div className="absolute inset-x-0 top-0 h-72"><SeasonArt code="C2S4" /></div>
      <div className="relative z-10 mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-5 py-10">{children}</div>
      <div className="relative z-10"><Footer /></div>
    </div>
  );
}
