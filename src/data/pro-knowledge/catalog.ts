// Static competitive catalogs: iceberg, scrim ladders, pro twins, POIs, cosmetics fallback.
import type { Role } from "@/lib/types";

export const ICEBERG: { layer: string; depth: number; color: string; items: { name: string; how: string }[] }[] = [
  {
    layer: "Surface — Fundamentals",
    depth: 1,
    color: "#B8F83B",
    items: [
      { name: "100% Awareness", how: "Say the enemy's position out loud after every build/edit. Lose it = slow down." },
      { name: "Right-Angle Window Peek", how: "Stand far left of the window edit so you see them before they see you." },
      { name: "2x2 Expand When Tagged", how: "Tagged for 100+? Expand to a 2x2 instantly — space buys heals and resets." },
      { name: "First-Shot Head, Then Body", how: "Headshot the first bullet, then chest/body on bloom weapons (ARs/SMGs)." },
    ],
  },
  {
    layer: "Shallow — Box Fighting",
    depth: 2,
    color: "#38BDF8",
    items: [
      { name: "Peanut Butter Edit", how: "From far left: edit, jump + shoot, instant reset. One look, no second peek." },
      { name: "Standing-On Ramp Edit", how: "Edit the ramp you stand on — never edit out from underneath an enemy." },
      { name: "Standing-On Floor Edit", how: "Edit tiles you aren't standing on, jump + shoot + reset." },
      { name: "Right-Angle Ramp Wrap", how: "Wrap the ramp at a right angle so their crosshair has to travel." },
      { name: "Never Heal in Box 1", how: "Fake-heal in the box you got fried in; re-box and heal in box 2." },
    ],
  },
  {
    layer: "Deep — Pressure & Reads",
    depth: 3,
    color: "#FACC15",
    items: [
      { name: "X-Peeking", how: "Click the exact frame the red X disappears — full damage, near-zero hitbox." },
      { name: "3-Side Box Pressure", how: "Take doubles/space, hit walls from safe right angles, pressure 3 sides to halve their awareness." },
      { name: "Pattern Recognition", how: "Read counter-damage vs tunnel-vision healing vs aggressive re-engage from box behavior." },
      { name: "Tempo Switching", how: "Alternate forcing a mistake and baiting one; never be predictable twice." },
    ],
  },
  {
    layer: "Abyss — Pro-Level Tech",
    depth: 4,
    color: "#A855F7",
    items: [
      { name: "Ramp Phase", how: "Phase through the ramp on edit timing to land inside their box." },
      { name: "1-HP Momentum Phase", how: "Full-sprint AR/shotgun phase when they're 1 HP — commit, don't hesitate." },
      { name: "Crouch-Spam Phase (Below)", how: "Crouch-spam from below to phase up through their floor edit." },
      { name: "Pickaxe Bait", how: "Pull pickaxe for the audio cue, insta-swap to shotgun as they re-peek." },
      { name: "Pre-Fire Bad PB Edits", how: "Track through builds and pre-fire sloppy peanut-butter edits." },
      { name: "Mess-Up Recovery", how: "Missed edit? Fix it and regain awareness instantly — don't panic for -100." },
    ],
  },
];

export const SCRIM_LADDERS = {
  NA: [
    { tier: "Manuscrims Open", req: "~120 pts / Top 15 to promote", lobby: "Open" },
    { tier: "Manuscrims Jade", req: "Consistent Top 15 in Jade", lobby: "Jade" },
    { tier: "Vital Lobby 2", req: "Application + PR / placements", lobby: "Vital" },
    { tier: "Vital Lobby 1", req: "Top Vital L2 performers", lobby: "Vital" },
  ],
  EU: [
    { tier: "Noble Opens", req: "Top 15 to promote", lobby: "Opens" },
    { tier: "Noble Div 3", req: "Consistent Div 3 placements", lobby: "Div 3" },
    { tier: "Noble Div 2", req: "Top Div 3 performers", lobby: "Div 2" },
    { tier: "Noble Div 1 / Pro", req: "Top 1,000 PR", lobby: "Pro" },
  ],
};

export const PRACTICE_MAPS = [
  { name: "Realistic Arena", what: "10-to-1 ladder vs better players — aim for ~2/5 wins in FT5", pillar: "Fighting" },
  { name: "Martoz Box Fights", what: "Pure box-fight reps; practice 2x2 expand + box-2 heals", pillar: "Mechanics" },
  { name: "Raider's Mechanics", what: "Peek isles: X-peek, PB edit, ramp/floor edits", pillar: "Mechanics" },
  { name: "Tokens 1v1s", what: "Wagered 1v1s for pressure-tested fundamentals", pillar: "Fighting" },
  { name: "KovaaK's / Aim Lab", what: "30m daily: click timing, switching, tracking", pillar: "Aim" },
];

export const PR_MILESTONES = [100, 1000, 5000, 10000, 25000, 50000];

export const PRO_TWINS: {
  name: string;
  region: string;
  role: Role;
  input: string;
  style: string;
  strengths: string[];
  study: string;
  dpi: number;
  xSens: number;
}[] = [
  { name: "Peterbot", region: "NAC", role: "Fragger", input: "KBM", style: "Hyper-aggressive fragger with elite X-peeks", strengths: ["X-Peeking", "Tempo Switching", "Off-spawn aggro"], study: "Frame-perfect X-peeks and instant re-peeks after resets", dpi: 800, xSens: 6.5 },
  { name: "Bugha", region: "NAC", role: "IGL", input: "KBM", style: "Smart IGL, efficient endgames", strengths: ["Pattern Recognition", "Zone swaps", "Single-boxing"], study: "Endgame layer management and calm rotates", dpi: 800, xSens: 6.4 },
  { name: "Clix", region: "NAC", role: "Fragger", input: "KBM", style: "Mechanical speed + piece control", strengths: ["Mechanics", "Box pressure", "Edits"], study: "3-side box pressure and right-angle wall hits", dpi: 400, xSens: 9.0 },
  { name: "Mero", region: "NAC", role: "2-in-1", input: "KBM", style: "Unshakeable fighter, best-in-class awareness", strengths: ["100% Awareness", "Mess-Up Recovery", "Aim"], study: "How he never loses opponent awareness mid-edit", dpi: 800, xSens: 5.8 },
  { name: "Queasy", region: "EU", role: "Fragger", input: "KBM", style: "EU fragging, ruthless pressure", strengths: ["Tempo Switching", "Aim", "Box fighting"], study: "Forcing mistakes vs baiting them", dpi: 800, xSens: 6.0 },
  { name: "Pollo", region: "NAC", role: "Fragger", input: "Controller", style: "Controller W-key specialist", strengths: ["Aim", "Movement", "Off-spawn"], study: "Controller movement-aim and slide shots", dpi: 0, xSens: 0 },
  { name: "Cooper", region: "NAC", role: "Support", input: "KBM", style: "Elite support + utility timing", strengths: ["Pattern Recognition", "Support", "Storm Sickness math"], study: "Utility timing and dead-side rotates", dpi: 800, xSens: 7.0 },
  { name: "Veno", region: "EU", role: "3-in-1", input: "KBM", style: "Complete EU all-rounder", strengths: ["Mechanics", "Awareness", "Endgame"], study: "Moving-zone deep rotates and front-side refreshes", dpi: 800, xSens: 6.2 },
];

export const POIS = [
  "Nexus Spire", "Brutal Boxcars", "Shining Span", "Lethal Labs", "Classy Courts",
  "Rebel's Roost", "Ranger's Ruin", "Pleasant Piazza", "Shogun's Solitude", "Twinkle Terrace",
];

export interface CosmeticItem { id: string; name: string; type: "outfit" | "backpack" | "pickaxe" | "wrap"; rarity: string; image: string }

const img = (id: string) => `https://fortnite-api.com/images/cosmetics/br/${id.toLowerCase()}/icon.png`;

// Fallback locker when /api/fortnite/cosmetics cannot reach fortnite-api.com
export const FALLBACK_COSMETICS: CosmeticItem[] = [
  { id: "CID_028_Athena_Commando_F", name: "Renegade Raider", type: "outfit", rarity: "rare", image: img("CID_028_Athena_Commando_F") },
  { id: "CID_017_Athena_Commando_M", name: "Aerial Assault Trooper", type: "outfit", rarity: "rare", image: img("CID_017_Athena_Commando_M") },
  { id: "CID_035_Athena_Commando_M_Medieval", name: "Black Knight", type: "outfit", rarity: "legendary", image: img("CID_035_Athena_Commando_M_Medieval") },
  { id: "CID_313_Athena_Commando_M_KpopFashion", name: "IKONIK", type: "outfit", rarity: "epic", image: img("CID_313_Athena_Commando_M_KpopFashion") },
  { id: "CID_029_Athena_Commando_F_Halloween", name: "Ghoul Trooper", type: "outfit", rarity: "epic", image: img("CID_029_Athena_Commando_F_Halloween") },
  { id: "CID_030_Athena_Commando_M_Halloween", name: "Skull Trooper", type: "outfit", rarity: "epic", image: img("CID_030_Athena_Commando_M_Halloween") },
  { id: "CID_175_Athena_Commando_M_Celestial", name: "Galaxy", type: "outfit", rarity: "legendary", image: img("CID_175_Athena_Commando_M_Celestial") },
  { id: "CID_434_Athena_Commando_F_StealthHonor", name: "Wonder", type: "outfit", rarity: "epic", image: img("CID_434_Athena_Commando_F_StealthHonor") },
  { id: "BID_004_BlackKnight", name: "Black Shield", type: "backpack", rarity: "legendary", image: img("BID_004_BlackKnight") },
  { id: "BID_001_BluePixel", name: "Blue Shield", type: "backpack", rarity: "rare", image: img("BID_001_BluePixel") },
  { id: "Pickaxe_ID_015_HolidayCandyCane", name: "Candy Axe", type: "pickaxe", rarity: "epic", image: img("Pickaxe_ID_015_HolidayCandyCane") },
  { id: "Pickaxe_Lockjaw", name: "Raider's Revenge", type: "pickaxe", rarity: "epic", image: img("Pickaxe_Lockjaw") },
  { id: "Wrap_002_IceCream", name: "Ice Cream", type: "wrap", rarity: "uncommon", image: img("Wrap_002_IceCream") },
];
