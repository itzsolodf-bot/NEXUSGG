"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { Home, CalendarDays, MessagesSquare, FlaskConical, Users, Settings, Crown, Timer } from "lucide-react";
import { useNexus } from "@/lib/store";
import { cx, Avatar } from "./primitives";
import { SeasonBanner } from "./SeasonBanner";
import { Footer } from "./Footer";
import { PaywallSheet } from "./Paywall";
import { useNow } from "./useNow";

const NAV = [
  { href: "/", label: "Home", icon: Home },
  { href: "/schedule", label: "Schedule", icon: CalendarDays },
  { href: "/coach", label: "Coach", icon: MessagesSquare },
  { href: "/lab", label: "Lab", icon: FlaskConical },
  { href: "/squad", label: "Squad", icon: Users },
];

const BARE = ["/onboarding", "/login"];

export function AppShell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const { ready, state, isPro } = useNexus();
  const now = useNow(1000);
  const bare = BARE.some((b) => path.startsWith(b));

  useEffect(() => {
    if (ready && !state.onboarded && !bare) router.replace("/onboarding");
  }, [ready, state.onboarded, bare, router]);

  if (bare) return <>{children}</>;
  if (!ready || !state.onboarded) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <div className="hud-title animate-pulse text-2xl text-white">Nexus<span className="text-lime">GG</span></div>
      </div>
    );
  }

  const p = state.profile;
  const cooldownLeft = state.tilt.cooldownEndsAt ? new Date(state.tilt.cooldownEndsAt).getTime() - now : 0;
  const isActive = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));

  return (
    <div className="min-h-dvh lg:pl-60">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-line bg-canvas/95 p-4 lg:flex">
        <Link href="/" className="hud-title mb-6 px-2 text-2xl text-white">Nexus<span className="text-lime">GG</span></Link>
        <nav className="flex flex-1 flex-col gap-1">
          {NAV.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} className={cx("flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition", isActive(href) ? "bg-lime text-canvas" : "text-mute hover:bg-pill hover:text-white")}>
              <Icon size={18} /> {label}
            </Link>
          ))}
          <Link href="/settings" className={cx("mt-auto flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold", isActive("/settings") ? "bg-lime text-canvas" : "text-mute hover:bg-pill hover:text-white")}>
            <Settings size={18} /> Settings
          </Link>
        </nav>
        <Footer compact />
      </aside>

      <div className="relative">
        <SeasonBanner code={p.favorite_season} url={p.favorite_season_wallpaper_url} />
        {/* Top bar */}
        <header className="relative z-20 flex items-center justify-between px-4 pt-4 lg:px-8">
          <Link href="/" className="hud-title text-xl text-white lg:hidden">Nexus<span className="text-lime">GG</span></Link>
          <div className="hidden lg:block" />
          <div className="flex items-center gap-2">
            {cooldownLeft > 0 && (
              <Link href="/" className="flex items-center gap-1 rounded-full bg-coral/20 px-3 py-1 text-xs font-bold text-coral">
                <Timer size={14} /> {Math.ceil(cooldownLeft / 60000)}m cooldown
              </Link>
            )}
            {p.demo_mode && <span className="rounded-full bg-storm/20 px-2.5 py-1 text-[11px] font-bold text-storm">DEMO</span>}
            {isPro ? (
              <span className="flex items-center gap-1 rounded-full bg-gold/15 px-2.5 py-1 text-[11px] font-bold text-gold"><Crown size={12} /> PRO</span>
            ) : (
              <Link href="/settings#pro" className="flex items-center gap-1 rounded-full bg-lime px-3 py-1 text-[11px] font-bold text-canvas"><Crown size={12} /> Go Pro</Link>
            )}
            <Link href="/settings" aria-label="Settings" className="lg:hidden"><Avatar src={p.equipped_skin_image} name={p.display_name} size={34} /></Link>
          </div>
        </header>

        <main className="relative z-10 mx-auto max-w-6xl px-4 pb-28 pt-3 lg:px-8 lg:pb-10">
          {children}
          <Footer />
        </main>
      </div>

      {/* Mobile bottom bar */}
      <nav className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-line bg-canvas/95 backdrop-blur lg:hidden">
        <div className="mx-auto grid max-w-md grid-cols-5">
          {NAV.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} className={cx("flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-semibold", isActive(href) ? "text-lime" : "text-mute")}>
              <Icon size={22} strokeWidth={isActive(href) ? 2.5 : 2} />
              {label}
            </Link>
          ))}
        </div>
      </nav>
      <PaywallSheet />
    </div>
  );
}
