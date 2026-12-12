export function Footer({ compact = false }: { compact?: boolean }) {
  return (
    <footer className={compact ? "py-3 text-center text-[11px] text-mute" : "mt-8 border-t border-line py-6 text-center text-xs text-mute"}>
      <span className="hud-title text-white">Nexus<span className="text-lime">GG</span></span>
      <span className="mx-2">•</span>
      Developed by <span className="font-bold text-lime">@SELAHH</span>
      {!compact && <div className="mt-1 text-[10px] opacity-70">Not affiliated with or endorsed by Epic Games. Fortnite is a trademark of Epic Games, Inc.</div>}
    </footer>
  );
}
