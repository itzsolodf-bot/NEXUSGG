"use client";
import { motion, useScroll, useTransform } from "framer-motion";
import { seasonByCode } from "@/data/pro-knowledge/seasons";

/** Procedural season key-art: 12% opacity parallax backdrop with dark gradient mask for crisp text. */
export function SeasonArt({ code, url, className = "" }: { code: string; url?: string | null; className?: string }) {
  const s = seasonByCode(code);
  const [a, b] = s.colors;
  const motif = (() => {
    switch (s.motif) {
      case "nexus":
        return (
          <>
            <circle cx="620" cy="90" r="120" fill="none" stroke={a} strokeWidth="3" />
            <circle cx="620" cy="90" r="70" fill="none" stroke={b} strokeWidth="2" />
            {Array.from({ length: 12 }).map((_, i) => (
              <line key={i} x1="620" y1="90" x2={620 + Math.cos((i / 12) * Math.PI * 2) * 260} y2={90 + Math.sin((i / 12) * Math.PI * 2) * 260} stroke={i % 2 ? a : b} strokeWidth="1.5" />
            ))}
          </>
        );
      case "grid":
        return Array.from({ length: 16 }).map((_, i) => <rect key={i} x={i * 60} y={(i % 4) * 40} width="48" height="48" fill="none" stroke={i % 2 ? a : b} strokeWidth="2" />);
      case "waves":
        return [0, 1, 2, 3].map((i) => <path key={i} d={`M0 ${60 + i * 30} Q 200 ${20 + i * 30} 400 ${60 + i * 30} T 800 ${60 + i * 30} T 1200 ${60 + i * 30}`} fill="none" stroke={i % 2 ? a : b} strokeWidth="3" />);
      case "rift":
        return <path d="M380 0 L420 60 L360 100 L440 180" fill="none" stroke={a} strokeWidth="8" strokeLinejoin="bevel" />;
      case "sun":
        return <circle cx="640" cy="160" r="130" fill={a} opacity=".6" />;
      case "ice":
        return Array.from({ length: 20 }).map((_, i) => <circle key={i} cx={(i * 97) % 960} cy={(i * 53) % 180} r={2 + (i % 3)} fill={a} />);
      case "neon":
        return [0, 1, 2].map((i) => <rect key={i} x={120 + i * 220} y={30 + i * 20} width="180" height="90" rx="20" fill="none" stroke={i % 2 ? a : b} strokeWidth="4" />);
      case "jungle":
        return Array.from({ length: 9 }).map((_, i) => <path key={i} d={`M${i * 110} 200 Q ${i * 110 + 40} 80 ${i * 110 + 10} 0`} fill="none" stroke={i % 2 ? a : b} strokeWidth="6" />);
      case "space":
        return Array.from({ length: 40 }).map((_, i) => <circle key={i} cx={(i * 131) % 960} cy={(i * 71) % 200} r={(i % 3) * 0.8 + 0.6} fill="#fff" />);
      default:
        return <path d="M0 120 C 200 40, 400 200, 600 80 S 900 140, 960 60" fill="none" stroke={a} strokeWidth="6" />;
    }
  })();
  return (
    <div className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`} aria-hidden>
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="" className="h-full w-full object-cover opacity-[.12]" />
      ) : (
        <svg viewBox="0 0 960 200" preserveAspectRatio="xMidYMid slice" className="h-full w-full opacity-[.12]">
          <defs>
            <linearGradient id={`g-${s.code}`} x1="0" x2="1" y1="0" y2="1">
              <stop offset="0" stopColor={a} />
              <stop offset="1" stopColor={b} />
            </linearGradient>
          </defs>
          <rect width="960" height="200" fill={`url(#g-${s.code})`} opacity=".55" />
          {motif}
        </svg>
      )}
      <div className="absolute inset-0 bg-gradient-to-b from-canvas/20 via-canvas/60 to-canvas" />
    </div>
  );
}

export function SeasonBanner({ code, url }: { code: string; url?: string | null }) {
  const { scrollY } = useScroll();
  const y = useTransform(scrollY, [0, 300], [0, 80]);
  return (
    <motion.div style={{ y }} className="pointer-events-none absolute inset-x-0 top-0 h-56">
      <SeasonArt code={code} url={url} />
    </motion.div>
  );
}
