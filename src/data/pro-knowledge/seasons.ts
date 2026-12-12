// Season wallpaper engine data. Each season gets a procedurally rendered key-art banner
// (palette + motif) so the app never hot-links copyrighted art. Users can override with
// their own wallpaper URL in Settings (profiles.favorite_season_wallpaper_url).

export interface Season {
  code: string;
  name: string;
  chapter: number;
  year: number;
  colors: [string, string, string];
  motif: "storm" | "rift" | "grid" | "waves" | "sun" | "nexus" | "ice" | "neon" | "jungle" | "space";
}

export const SEASONS: Season[] = [
  { code: "C1S1", name: "Battle Royale Launch", chapter: 1, year: 2017, colors: ["#38BDF8", "#1E3A8A", "#0D0E11"], motif: "storm" },
  { code: "C1S2", name: "Medieval", chapter: 1, year: 2017, colors: ["#A855F7", "#4C1D95", "#0D0E11"], motif: "grid" },
  { code: "C1S3", name: "Into the Void", chapter: 1, year: 2018, colors: ["#6366F1", "#0EA5E9", "#0D0E11"], motif: "space" },
  { code: "C1S4", name: "Meteor Strike", chapter: 1, year: 2018, colors: ["#F97316", "#7C2D12", "#0D0E11"], motif: "space" },
  { code: "C1S5", name: "Worlds Collide", chapter: 1, year: 2018, colors: ["#A855F7", "#38BDF8", "#0D0E11"], motif: "rift" },
  { code: "C1S6", name: "Darkness Rises", chapter: 1, year: 2018, colors: ["#7C3AED", "#111827", "#0D0E11"], motif: "storm" },
  { code: "C1S7", name: "You Better Watch Out", chapter: 1, year: 2018, colors: ["#E0F2FE", "#38BDF8", "#0D0E11"], motif: "ice" },
  { code: "C1S8", name: "X Marks the Spot", chapter: 1, year: 2019, colors: ["#FB7185", "#B45309", "#0D0E11"], motif: "jungle" },
  { code: "C1S9", name: "Future is Yours", chapter: 1, year: 2019, colors: ["#38BDF8", "#B8F83B", "#0D0E11"], motif: "neon" },
  { code: "C1S10", name: "Out of Time", chapter: 1, year: 2019, colors: ["#A855F7", "#FACC15", "#0D0E11"], motif: "rift" },
  { code: "C2S1", name: "New World", chapter: 2, year: 2019, colors: ["#38BDF8", "#065F46", "#0D0E11"], motif: "waves" },
  { code: "C2S2", name: "Top Secret", chapter: 2, year: 2020, colors: ["#FACC15", "#111827", "#0D0E11"], motif: "grid" },
  { code: "C2S3", name: "Splash Down", chapter: 2, year: 2020, colors: ["#0EA5E9", "#155E75", "#0D0E11"], motif: "waves" },
  { code: "C2S4", name: "Nexus War", chapter: 2, year: 2020, colors: ["#B8F83B", "#38BDF8", "#0D0E11"], motif: "nexus" },
  { code: "C2S5", name: "Zero Point", chapter: 2, year: 2020, colors: ["#38BDF8", "#FACC15", "#0D0E11"], motif: "rift" },
  { code: "C2S6", name: "Primal", chapter: 2, year: 2021, colors: ["#84CC16", "#78350F", "#0D0E11"], motif: "jungle" },
  { code: "C2S7", name: "Invasion", chapter: 2, year: 2021, colors: ["#A855F7", "#22C55E", "#0D0E11"], motif: "space" },
  { code: "C2S8", name: "Cubed", chapter: 2, year: 2021, colors: ["#A855F7", "#1E1B4B", "#0D0E11"], motif: "grid" },
  { code: "C3S1", name: "Flipped", chapter: 3, year: 2021, colors: ["#38BDF8", "#E0F2FE", "#0D0E11"], motif: "ice" },
  { code: "C3S2", name: "Resistance", chapter: 3, year: 2022, colors: ["#FB7185", "#1F2937", "#0D0E11"], motif: "storm" },
  { code: "C3S3", name: "Vibin'", chapter: 3, year: 2022, colors: ["#F472B6", "#FACC15", "#0D0E11"], motif: "sun" },
  { code: "C3S4", name: "Paradise", chapter: 3, year: 2022, colors: ["#C084FC", "#38BDF8", "#0D0E11"], motif: "neon" },
  { code: "C4S1", name: "Chapter 4", chapter: 4, year: 2022, colors: ["#38BDF8", "#A855F7", "#0D0E11"], motif: "rift" },
  { code: "C4S2", name: "Mega", chapter: 4, year: 2023, colors: ["#F472B6", "#38BDF8", "#0D0E11"], motif: "neon" },
  { code: "C4S3", name: "Wilds", chapter: 4, year: 2023, colors: ["#22C55E", "#14532D", "#0D0E11"], motif: "jungle" },
  { code: "C4S4", name: "Last Resort", chapter: 4, year: 2023, colors: ["#FACC15", "#7F1D1D", "#0D0E11"], motif: "grid" },
  { code: "C4SOG", name: "OG", chapter: 4, year: 2023, colors: ["#38BDF8", "#1E3A8A", "#0D0E11"], motif: "storm" },
  { code: "C5S1", name: "Underground", chapter: 5, year: 2023, colors: ["#94A3B8", "#1E293B", "#0D0E11"], motif: "grid" },
  { code: "C5S2", name: "Myths & Mortals", chapter: 5, year: 2024, colors: ["#FACC15", "#1E3A8A", "#0D0E11"], motif: "sun" },
  { code: "C5S3", name: "Wrecked", chapter: 5, year: 2024, colors: ["#F97316", "#78350F", "#0D0E11"], motif: "sun" },
  { code: "C5S4", name: "Absolute Doom", chapter: 5, year: 2024, colors: ["#22C55E", "#052E16", "#0D0E11"], motif: "storm" },
  { code: "C6S1", name: "Hunters", chapter: 6, year: 2024, colors: ["#FB7185", "#4C0519", "#0D0E11"], motif: "sun" },
  { code: "C6S2", name: "Lawless", chapter: 6, year: 2025, colors: ["#FACC15", "#14532D", "#0D0E11"], motif: "grid" },
  { code: "C6S3", name: "Super", chapter: 6, year: 2025, colors: ["#38BDF8", "#FB7185", "#0D0E11"], motif: "neon" },
  { code: "C6S4", name: "Shock 'N Awesome", chapter: 6, year: 2025, colors: ["#A855F7", "#B8F83B", "#0D0E11"], motif: "rift" },
  { code: "C7S1", name: "Chapter 7", chapter: 7, year: 2026, colors: ["#B8F83B", "#A855F7", "#0D0E11"], motif: "nexus" },
  { code: "C7S2", name: "Chapter 7 — 2026", chapter: 7, year: 2026, colors: ["#38BDF8", "#FACC15", "#0D0E11"], motif: "storm" },
];

export const seasonByCode = (code: string): Season =>
  SEASONS.find((s) => s.code === code) ?? SEASONS.find((s) => s.code === "C2S4")!;
