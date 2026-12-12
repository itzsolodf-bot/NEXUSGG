"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2, Mail } from "lucide-react";
import { getSupabase } from "@/lib/supabase/client";
import { supabaseConfigured } from "@/lib/supabase/config";
import { ageFromBirth } from "@/lib/fortnite-engine/core";
import { Button, Field, Input, Segmented } from "@/components/ui/primitives";
import { Footer } from "@/components/ui/Footer";
import { SeasonArt } from "@/components/ui/SeasonBanner";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [birth, setBirth] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const sb = getSupabase();

  const redirect = typeof window !== "undefined" ? `${window.location.origin}/auth/callback` : undefined;

  const submit = async () => {
    if (!sb) return;
    setBusy(true);
    setMsg(null);
    if (mode === "signup") {
      if (!birth || ageFromBirth(birth) < 13) {
        setMsg({ ok: false, text: "You must be 13 or older to create a NexusGG account (FNCS eligibility)." });
        setBusy(false);
        return;
      }
      const { error, data } = await sb.auth.signUp({
        email, password,
        options: { emailRedirectTo: redirect, data: { username: username.toLowerCase().replace(/[^a-z0-9_]/g, ""), display_name: username, birth_date: birth } },
      });
      if (error) setMsg({ ok: false, text: error.message });
      else if (!data.session) setMsg({ ok: true, text: "Check your email to confirm your account." });
      else router.replace("/");
    } else {
      const { error } = await sb.auth.signInWithPassword({ email, password });
      if (error) setMsg({ ok: false, text: error.message });
      else router.replace("/");
    }
    setBusy(false);
  };

  const magic = async () => {
    if (!sb || !email) return;
    setBusy(true);
    const { error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: redirect, shouldCreateUser: false } });
    setMsg(error ? { ok: false, text: error.message } : { ok: true, text: "Magic link sent — check your inbox." });
    setBusy(false);
  };

  const oauth = async (provider: "discord" | "google") => {
    if (!sb) return;
    await sb.auth.signInWithOAuth({ provider, options: { redirectTo: redirect } });
  };

  return (
    <div className="relative flex min-h-dvh flex-col">
      <div className="absolute inset-x-0 top-0 h-72"><SeasonArt code="C2S4" /></div>
      <div className="relative z-10 mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-5 py-10">
        <h1 className="hud-title mb-6 text-center text-3xl text-white">Nexus<span className="text-lime">GG</span></h1>
        {!supabaseConfigured() ? (
          <div className="card text-center">
            <p className="text-sm text-white">Cloud accounts aren&apos;t configured on this deployment, so NexusGG runs in <b className="text-lime">local mode</b> — your data stays on this device.</p>
            <Link href="/onboarding"><Button className="mt-4 w-full">Continue locally</Button></Link>
          </div>
        ) : (
          <div className="card space-y-3">
            <Segmented value={mode} onChange={setMode} options={[{ value: "signin", label: "Sign in" }, { value: "signup", label: "Create account" }]} />
            <div className="grid grid-cols-2 gap-2">
              <Button variant="pill" onClick={() => oauth("discord")}>Discord</Button>
              <Button variant="pill" onClick={() => oauth("google")}>Google</Button>
            </div>
            <div className="text-center text-[11px] uppercase tracking-wide text-mute">or with email</div>
            {mode === "signup" && (
              <>
                <Field label="Username"><Input value={username} onChange={(e) => setUsername(e.target.value)} /></Field>
                <Field label="Date of birth" hint="13+ required (official FNCS eligibility)."><Input type="date" value={birth} onChange={(e) => setBirth(e.target.value)} /></Field>
              </>
            )}
            <Field label="Email"><Input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
            <Field label="Password"><Input type="password" autoComplete={mode === "signup" ? "new-password" : "current-password"} value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
            <Button size="lg" className="w-full" onClick={submit} disabled={busy || !email || password.length < 6}>
              {busy && <Loader2 className="animate-spin" size={16} />} {mode === "signup" ? "Create account" : "Sign in"}
            </Button>
            {mode === "signin" && <Button variant="ghost" className="w-full" onClick={magic} disabled={!email || busy}><Mail size={16} /> Email me a magic link</Button>}
            {msg && <p className={msg.ok ? "text-center text-sm text-lime" : "text-center text-sm text-coral"}>{msg.text}</p>}
            <Link href="/" className="block text-center text-xs text-mute">Continue without an account →</Link>
          </div>
        )}
      </div>
      <div className="relative z-10"><Footer /></div>
    </div>
  );
}
