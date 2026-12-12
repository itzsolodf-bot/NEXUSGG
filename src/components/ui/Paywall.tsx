"use client";
import { useState } from "react";
import { Check, Crown, Loader2 } from "lucide-react";
import { useNexus, type PaywallReason } from "@/lib/store";
import { Button, Segmented, Sheet } from "./primitives";

const REASON: Record<PaywallReason, string> = {
  ai_limit: "You've used your 3 free AI Coach messages today.",
  voice: "The Live Hands-Free Voice Coach is a Nexus Pro feature.",
  vod: "The AI VOD & Clip Analyzer is a Nexus Pro feature.",
  hardware: "The PC/Ping Hardware & Pro Binds Optimizer is a Nexus Pro feature.",
  export: "Free accounts get 1 Grind Card export per day.",
  squad_sync: "Auto-synced Duo/Trio accountability is a Nexus Pro feature.",
  manual: "Unlock everything NexusGG can do.",
};

export const PRO_FEATURES = [
  "Unlimited 24/7 Discord War-Room AI Coach + background leak detection",
  "Real-Time Hands-Free Voice Coach (Male/Female • US/UK English • LATAM/Spain Spanish)",
  "AI VOD & Gameplay Clip Analyzer",
  "Auto-Synced Duo/Trio Accountability & Shared War Room",
  "Full PC/Ping Hardware & Pro Binds Optimizer",
  "Unlimited TikTok Grind Card exports",
];
export const FREE_FEATURES = ["Daily Grind Square Heatmap", "4-View Calendar", "Account Linking & Friend Import", "Complete Cosmetic Locker", "Basic Drop Map Viewer", "3 AI Coach messages/day"];

export function ProCheckout({ onDone }: { onDone?: () => void }) {
  const { unlockPro, state } = useNexus();
  const [plan, setPlan] = useState<"pro_monthly" | "pro_yearly">("pro_yearly");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const go = async () => {
    setBusy(true);
    setErr(null);
    try {
      const r = await fetch("/api/stripe/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ plan }) });
      const j = (await r.json()) as { url?: string; simulated?: boolean; error?: string };
      if (j.url) {
        window.location.href = j.url;
        return;
      }
      if (j.simulated) {
        unlockPro(plan);
        onDone?.();
      } else setErr(j.error ?? "Checkout unavailable");
    } catch {
      setErr("Network error — try again");
    }
    setBusy(false);
  };
  if (state.profile.is_pro) return <div className="rounded-xl bg-lime/10 p-3 text-center text-sm font-semibold text-lime">You're Nexus Pro ({state.profile.subscription_tier.replace("_", " ")}). GG.</div>;
  return (
    <div className="space-y-3">
      <Segmented value={plan} onChange={setPlan} options={[{ value: "pro_monthly", label: "$9.99 / mo" }, { value: "pro_yearly", label: "$79.99 / yr • save 33%" }]} />
      <Button size="lg" className="w-full" onClick={go} disabled={busy}>
        {busy ? <Loader2 className="animate-spin" size={18} /> : <Crown size={18} />} Start 7-Day Free Trial
      </Button>
      {err && <p className="text-center text-xs text-coral">{err}</p>}
      <p className="text-center text-[11px] text-mute">Secure Stripe checkout. Cancel anytime. Players under 18 need a parent/guardian to purchase.</p>
    </div>
  );
}

export function PaywallSheet() {
  const { paywall, closePaywall } = useNexus();
  return (
    <Sheet open={!!paywall} onClose={closePaywall} title={<span className="flex items-center gap-2"><Crown className="text-gold" size={18} /> Nexus Pro</span>}>
      {paywall && <p className="mb-4 rounded-xl bg-pill p-3 text-sm text-white">{REASON[paywall]}</p>}
      <ul className="mb-5 space-y-2">
        {PRO_FEATURES.map((f) => (
          <li key={f} className="flex gap-2 text-sm text-white"><Check size={16} className="mt-0.5 shrink-0 text-lime" />{f}</li>
        ))}
      </ul>
      <ProCheckout onDone={closePaywall} />
    </Sheet>
  );
}
