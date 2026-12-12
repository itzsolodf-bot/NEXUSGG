"use client";
// TikTok / Reels Grind Card (1080×1920 PNG) — rendered on canvas, shared natively or downloaded.
import type { NexusState, Pillar } from "./types";
import { buildHeatmap, PILLAR_META } from "./fortnite-engine/core";
import { seasonByCode } from "@/data/pro-knowledge/seasons";

const W = 1080, H = 1920;

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!src) return resolve(null);
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
    setTimeout(() => resolve(null), 4000);
  });
}

function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

export async function renderGrindCard(state: NexusState, filter: Pillar | "all" = "all"): Promise<Blob> {
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d")!;
  const season = seasonByCode(state.profile.favorite_season);
  const hm = buildHeatmap(state.grind, filter);
  const st = state.stats[0];
  const p = state.profile;
  try { await document.fonts?.load("700 48px Rajdhani"); } catch { /* optional */ }
  const hud = (size: number) => `700 ${size}px Rajdhani, system-ui, sans-serif`;

  // Background
  ctx.fillStyle = "#0D0E11";
  ctx.fillRect(0, 0, W, H);
  const g = ctx.createLinearGradient(0, 0, W, 700);
  g.addColorStop(0, season.colors[0] + "55");
  g.addColorStop(1, season.colors[1] + "11");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, 760);
  const fade = ctx.createLinearGradient(0, 300, 0, 760);
  fade.addColorStop(0, "#0D0E1100");
  fade.addColorStop(1, "#0D0E11");
  ctx.fillStyle = fade;
  ctx.fillRect(0, 300, W, 460);

  // Brand
  ctx.font = hud(64);
  ctx.fillStyle = "#fff";
  ctx.fillText("NEXUS", 80, 150);
  const nw = ctx.measureText("NEXUS").width;
  ctx.fillStyle = "#B8F83B";
  ctx.fillText("GG", 80 + nw, 150);
  ctx.font = "600 30px system-ui, sans-serif";
  ctx.fillStyle = "#8B90A0";
  ctx.fillText(`${season.code} · ${season.name.toUpperCase()}`, 80, 200);

  // Avatar + identity
  const img = await loadImage(p.equipped_skin_image ?? "");
  rr(ctx, 80, 270, 260, 260, 40);
  ctx.save();
  ctx.clip();
  const ag = ctx.createLinearGradient(80, 270, 340, 530);
  ag.addColorStop(0, "#A855F7");
  ag.addColorStop(1, "#38BDF8");
  ctx.fillStyle = ag;
  ctx.fillRect(80, 270, 260, 260);
  if (img) ctx.drawImage(img, 80, 270, 260, 260);
  else {
    ctx.fillStyle = "#fff";
    ctx.font = hud(120);
    ctx.textAlign = "center";
    ctx.fillText(p.display_name.slice(0, 2).toUpperCase(), 210, 440);
    ctx.textAlign = "left";
  }
  ctx.restore();
  ctx.strokeStyle = "#B8F83B";
  ctx.lineWidth = 6;
  rr(ctx, 80, 270, 260, 260, 40);
  ctx.stroke();

  ctx.fillStyle = "#fff";
  ctx.font = hud(72);
  ctx.fillText(p.display_name.slice(0, 16), 380, 360);
  ctx.font = "500 34px system-ui, sans-serif";
  ctx.fillStyle = "#8B90A0";
  ctx.fillText(`@${p.username}`, 380, 410);
  const chips = [
    [`${(st?.current_pr ?? 0).toLocaleString()} PR`, "#B8F83B"],
    [st?.ranked_tier ?? "Unranked", "#38BDF8"],
  ];
  let cxp = 380;
  ctx.font = "700 30px system-ui, sans-serif";
  for (const [t, col] of chips) {
    const w = ctx.measureText(t).width + 40;
    ctx.fillStyle = col + "33";
    rr(ctx, cxp, 450, w, 56, 28);
    ctx.fill();
    ctx.fillStyle = col;
    ctx.fillText(t, cxp + 20, 489);
    cxp += w + 14;
  }

  // Heatmap card
  const top = 620;
  ctx.fillStyle = "#16181D";
  rr(ctx, 60, top, W - 120, 760, 48);
  ctx.fill();
  ctx.strokeStyle = "#242730";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = "#fff";
  ctx.font = hud(52);
  ctx.fillText(filter === "all" ? "DAILY GRIND" : PILLAR_META[filter].label.toUpperCase(), 110, top + 90);
  ctx.font = "600 28px system-ui";
  ctx.fillStyle = "#8B90A0";
  ctx.fillText("Last 16 weeks", 110, top + 132);

  const shades = ["#22252C", "#B8F83B33", "#B8F83B66", "#B8F83BAA", "#B8F83B"];
  const gx = 150, gy = top + 175, cell = 48, gap = 6;
  "SMTWTFS".split("").forEach((d, i) => {
    ctx.fillStyle = "#8B90A0";
    ctx.font = "600 24px system-ui";
    ctx.fillText(d, 105, gy + i * (cell + gap) + 34);
  });
  hm.columns.forEach((col, ci) =>
    col.forEach((day, ri) => {
      ctx.fillStyle = day.future ? "#22252C55" : shades[day.shade];
      if (day.shade === 4) { ctx.shadowColor = "#B8F83B"; ctx.shadowBlur = 14; }
      rr(ctx, gx + ci * (cell + gap) - 0, gy + ri * (cell + gap), cell, cell, 9);
      ctx.fill();
      ctx.shadowBlur = 0;
    }),
  );

  // Stats
  const stats: [string, string, string][] = [
    ["DAYS", String(hm.daysFinished), "#B8F83B"],
    ["COMPLETED", `${hm.pctCompleted}%`, "#38BDF8"],
    ["HOURS", String(hm.totalHours), "#FACC15"],
  ];
  const sy = top + 580, sw = (W - 120 - 100 - 40) / 3;
  stats.forEach(([label, val, col], i) => {
    const x = 110 + i * (sw + 20);
    ctx.fillStyle = "#22252C";
    rr(ctx, x, sy, sw, 140, 28);
    ctx.fill();
    ctx.fillStyle = "#8B90A0";
    ctx.font = "700 24px system-ui";
    ctx.fillText(label, x + 26, sy + 46);
    ctx.fillStyle = col;
    ctx.font = hud(64);
    ctx.fillText(val, x + 26, sy + 115);
  });

  // Streak + directive
  ctx.fillStyle = "#B8F83B";
  ctx.font = hud(110);
  ctx.fillText(`${hm.streak}`, 80, 1560);
  const sw2 = ctx.measureText(`${hm.streak}`).width;
  ctx.fillStyle = "#fff";
  ctx.font = hud(54);
  ctx.fillText("DAY STREAK", 100 + sw2, 1545);
  ctx.fillStyle = "#8B90A0";
  ctx.font = "500 32px system-ui";
  const focus = `Focus: ${state.memory.active_weekly_directive}`;
  wrap(ctx, focus, 80, 1620, W - 160, 44, 2);

  // Footer attribution
  ctx.fillStyle = "#22252C";
  rr(ctx, 60, 1760, W - 120, 100, 50);
  ctx.fill();
  const pre = "NexusGG  •  Developed by ";
  ctx.font = "600 32px system-ui";
  const preW = ctx.measureText(pre).width;
  ctx.font = "800 32px system-ui";
  const tagW = ctx.measureText("@SELAHH").width;
  const startX = (W - preW - tagW) / 2;
  ctx.font = "600 32px system-ui";
  ctx.fillStyle = "#fff";
  ctx.fillText(pre, startX, 1822);
  ctx.font = "800 32px system-ui";
  ctx.fillStyle = "#B8F83B";
  ctx.fillText("@SELAHH", startX + preW, 1822);

  return new Promise((res) => c.toBlob((b) => res(b!), "image/png"));
}

function wrap(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, max: number, lh: number, lines: number) {
  const words = text.split(" ");
  let line = "", n = 0;
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > max && line) {
      ctx.fillText(n === lines - 1 ? `${line}…` : line, x, y + n * lh);
      if (++n >= lines) return;
      line = w;
    } else line = test;
  }
  if (line) ctx.fillText(line, x, y + n * lh);
}

export async function exportGrindCard(state: NexusState, filter: Pillar | "all" = "all"): Promise<"shared" | "downloaded"> {
  const blob = await renderGrindCard(state, filter);
  const file = new File([blob], `nexusgg-grind-${Date.now()}.png`, { type: "image/png" });
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({ files: [file], title: "My NexusGG Grind", text: "Grinding with NexusGG — Developed by @SELAHH" });
      return "shared";
    } catch { /* user cancelled → download */ }
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  return "downloaded";
}
