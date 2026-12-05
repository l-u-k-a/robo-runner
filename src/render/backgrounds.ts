import { ROWS, TILE, VIEW_W } from "../game/config";
import type { Theme } from "../game/types";
import {
  CRYPT_TORCHES,
  FORTRESS_TORCHES,
  ICE_CRYSTALS,
  ICE_ICICLE_XS,
  MANSION_CANDLES,
  CRYSTAL_CLUSTERS,
  CRYSTAL_HUES,
  DOJO_LANTERNS,
  DOJO_SUN,
  SPACE_BEACONS,
  SPACE_PLANET,
  SPACE_STARS,
  TBILISI_DOMES,
  TBILISI_STARS,
  TBILISI_SWAGS,
  TBILISI_WINDOWS,
  swagPoint,
  SKY_TURBINES,
  iceIcicleLength,
} from "./scenery";
import { rng } from "./sprites";

type Ctx = CanvasRenderingContext2D;
const W = VIEW_W;
const H = ROWS * TILE;

const rect = (
  g: Ctx,
  col: string,
  x: number,
  y: number,
  w: number,
  h: number,
): void => {
  g.fillStyle = col;
  g.fillRect(x, y, w, h);
};

function lerpColor(a: string, b: string, t: number): string {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  const c = pa.map((v, i) => Math.round(v + (pb[i] - v) * t));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

/** Banded (retro) vertical gradient. */
function sky(g: Ctx, top: string, bottom: string): void {
  const band = 8;
  for (let y = 0; y < H; y += band)
    rect(g, lerpColor(top, bottom, y / H), 0, y, W, band);
}

function silhouette(
  g: Ctx,
  col: string,
  base: number,
  amp: number,
  period: number,
  seed: number,
): void {
  const r = rng(seed);
  const phase = r() * 6;
  for (let x = 0; x < W; x += 4) {
    const h = amp * (0.6 + 0.4 * Math.sin(x / period + phase)) + r() * 3;
    rect(g, col, x, base - h, 4, H);
  }
}

function column(
  g: Ctx,
  x: number,
  y: number,
  h: number,
  w: number,
  col: string,
  hi: string,
): void {
  rect(g, col, x, y, w, h);
  rect(g, hi, x, y, 2, h);
  rect(g, col, x - 3, y, w + 6, 5);
  rect(g, hi, x - 3, y, w + 6, 1);
  rect(g, col, x - 3, y + h - 5, w + 6, 5);
}

function bricks(
  g: Ctx,
  col: string,
  line: string,
  y0: number,
  y1: number,
): void {
  rect(g, col, 0, y0, W, y1 - y0);
  for (let y = y0; y < y1; y += 10) {
    rect(g, line, 0, y, W, 1);
    const off = ((y - y0) / 10) % 2 === 0 ? 0 : 10;
    for (let x = off; x < W; x += 20) rect(g, line, x, y, 1, 10);
  }
}

/** The torch stick and a soft glow. The flame itself is drawn, flickering, by `ambient.ts`. */
function torch(g: Ctx, x: number, y: number): void {
  rect(g, "#4a3220", x, y + 6, 3, 9);
  g.globalAlpha = 0.12;
  rect(g, "#ffb347", x - 14, y - 12, 31, 31);
  g.globalAlpha = 1;
}

function temple(g: Ctx): void {
  sky(g, "#f2a65a", "#7d3b2a");
  rect(g, "#ffe3a3", 220, 36, 40, 40);
  rect(g, "#fff4cf", 226, 42, 28, 28);
  silhouette(g, "#a8552f", 200, 40, 40, 3);
  // stepped pyramid
  for (let i = 0; i < 9; i++)
    rect(g, "#7a3a22", 340 - i * 22, 120 + i * 14, 44 + i * 44, 14);
  silhouette(g, "#5a2a1a", 300, 30, 30, 7);
  for (let x = 20; x < W; x += 90)
    column(g, x, 40, 280, 14, "#8a4a2a", "#b36a40");
  const r = rng(5);
  for (let i = 0; i < 60; i++)
    rect(g, "#5a2a1a", Math.floor(r() * W), 60 + Math.floor(r() * 240), 4, 1);
}

function ruins(g: Ctx): void {
  sky(g, "#8fc3e8", "#f0dcb0");
  rect(g, "#fff8e0", 60, 30, 28, 28);
  silhouette(g, "#d9b97a", 210, 50, 60, 9);
  silhouette(g, "#b8935a", 260, 36, 35, 4);
  // broken columns and scaffolding
  for (const [x, h] of [
    [60, 120],
    [150, 70],
    [250, 150],
    [420, 90],
    [500, 140],
  ] as const) {
    column(g, x, 310 - h, h, 16, "#c9b38a", "#e8d9b0");
  }
  for (let x = 330; x < 420; x += 30) rect(g, "#6b4a26", x, 150, 3, 170);
  rect(g, "#6b4a26", 330, 170, 93, 3);
  rect(g, "#6b4a26", 330, 230, 93, 3);
  // tents
  for (const x of [470, 40]) {
    for (let i = 0; i < 14; i++)
      rect(g, "#e8dcc0", x - i, 292 - i * 2, i * 2 + 20, 2);
  }
}

function fortress(g: Ctx): void {
  sky(g, "#12102a", "#3a2a5a");
  const r = rng(13);
  for (let i = 0; i < 70; i++)
    rect(g, "#fff", Math.floor(r() * W), Math.floor(r() * 120), 1, 1);
  rect(g, "#dfe6ff", 480, 30, 22, 22);
  rect(g, "#12102a", 488, 28, 20, 20);
  silhouette(g, "#1a1636", 220, 40, 50, 21);
  bricks(g, "#2c2748", "#1e1a36", 90, H);
  for (let x = 0; x < W; x += 28) rect(g, "#2c2748", x, 76, 16, 16);
  for (const { x } of FORTRESS_TORCHES) {
    torch(g, x, 130);
    rect(g, "#7a1f17", x + 40, 100, 18, 50);
    rect(g, "#d4a017", x + 44, 112, 10, 10);
    rect(g, "#7a1f17", x + 40, 150, 6, 8);
    rect(g, "#7a1f17", x + 52, 150, 6, 8);
  }
}

function crypt(g: Ctx): void {
  sky(g, "#07191c", "#12353a");
  bricks(g, "#14292d", "#0b1b1e", 0, H);
  for (let x = 40; x < W; x += 110) {
    // arches
    rect(g, "#0b1b1e", x, 70, 40, 250);
    for (let i = 0; i < 10; i++)
      rect(g, "#0b1b1e", x + i, 60 + i * 0 + (9 - i), 40 - i * 2, 4);
    rect(g, "#1b4a50", x + 4, 90, 32, 1);
  }
  const r = rng(8);
  for (let i = 0; i < 9; i++) {
    const x = Math.floor(r() * W);
    rect(g, "#4a6a70", x, 0, 1, 40 + Math.floor(r() * 80));
  }
  g.globalAlpha = 0.18;
  rect(g, "#43ffb0", 0, H - 90, W, 90);
  g.globalAlpha = 1;
  for (const { x, y } of CRYPT_TORCHES) torch(g, x, y);
}

function sanctum(g: Ctx): void {
  sky(g, "#1a0b3a", "#5a1f6a");
  const r = rng(77);
  for (let i = 0; i < 50; i++)
    rect(g, "#e8b8ff", Math.floor(r() * W), Math.floor(r() * H), 1, 1);
  // the cogs are drawn, turning, by ambient.ts
  for (let x = 30; x < W; x += 70)
    rect(g, "#b05cff", x, 300 - (x % 3) * 8, 2, 6);
  g.globalAlpha = 0.15;
  rect(g, "#e0a0ff", 0, H - 100, W, 100);
  g.globalAlpha = 1;
}

/** Pixel triangle pointing up (apex at top) or down. */
function tri(
  g: Ctx,
  col: string,
  cx: number,
  y0: number,
  h: number,
  halfW: number,
  down = false,
): void {
  g.fillStyle = col;
  for (let i = 0; i < h; i += 2) {
    const k = down ? h - i : i;
    const w = Math.max(1, Math.round((halfW * k) / h));
    g.fillRect(cx - w, y0 + i, w * 2, 2);
  }
}

function disc(g: Ctx, col: string, cx: number, cy: number, r: number): void {
  g.fillStyle = col;
  g.beginPath();
  g.arc(cx, cy, r, 0, Math.PI * 2);
  g.fill();
}

function jungle(g: Ctx): void {
  sky(g, "#3d8a5a", "#0c2a1c");
  // light shafts
  g.globalAlpha = 0.09;
  for (const x of [80, 200, 330, 470]) {
    g.fillStyle = "#e8ffb0";
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x + 30, 0);
    g.lineTo(x + 90, H);
    g.lineTo(x + 20, H);
    g.fill();
  }
  g.globalAlpha = 1;
  silhouette(g, "#1c5a36", 230, 40, 25, 31);
  // waterfall
  rect(g, "#9fe0e8", 410, 60, 26, 260);
  const r = rng(14);
  for (let i = 0; i < 30; i++)
    rect(
      g,
      "#fff",
      411 + Math.floor(r() * 24),
      60 + Math.floor(r() * 250),
      1,
      8,
    );
  rect(g, "#d8fbff", 400, 300, 46, 20);
  // trunks, canopy, vines
  for (const x of [30, 150, 290, 520]) {
    rect(g, "#4a3220", x, 0, 22, H);
    rect(g, "#6a4a2e", x, 0, 4, H);
    disc(g, "#1f6b3a", x + 11, 30, 46);
    disc(g, "#2a8a48", x + 30, 10, 30);
  }
  for (let i = 0; i < 14; i++) {
    const x = Math.floor(r() * W);
    const len = 40 + Math.floor(r() * 120);
    rect(g, "#2f8a3a", x, 0, 2, len);
    for (let y = 10; y < len; y += 14) rect(g, "#5fd060", x + 2, y, 4, 2);
  }
  silhouette(g, "#0e3a22", 330, 30, 18, 3);
}

function ice(g: Ctx): void {
  sky(g, "#071533", "#3a7aa8");
  const r = rng(22);
  for (let i = 0; i < 60; i++)
    rect(g, "#fff", Math.floor(r() * W), Math.floor(r() * 150), 1, 1);
  // aurora
  g.globalAlpha = 0.28;
  for (let x = 0; x < W; x += 4) {
    const y = 50 + Math.sin(x / 40) * 22;
    rect(g, "#5dffb0", x, y, 4, 70);
    rect(g, "#b05cff", x, y + 30 + Math.sin(x / 25) * 10, 4, 40);
  }
  g.globalAlpha = 1;
  silhouette(g, "#bcd8ee", 240, 50, 55, 3);
  silhouette(g, "#7aa4c8", 290, 34, 38, 8);
  // crystals
  for (const [x, h] of ICE_CRYSTALS) {
    tri(g, "#9fe8ff", x, 320 - h, h, 14);
    tri(g, "#e8fdff", x - 4, 320 - h + 10, h - 10, 4);
  }
  // icicles (they sparkle in ambient.ts)
  for (const x of ICE_ICICLE_XS)
    tri(g, "#cfeaff", x, 0, iceIcicleLength(x), 6, true);
}

function volcano(g: Ctx): void {
  sky(g, "#1c0606", "#9a3008");
  const r = rng(9);
  // volcano cone
  for (let i = 0; i < 20; i++)
    rect(g, "#2a0d0a", 190 + i * 7, 90 + i * 11, 220 - i * 14, 11);
  rect(g, "#ff7a1a", 296, 86, 28, 8);
  rect(g, "#ffd23a", 304, 84, 12, 5);
  g.globalAlpha = 0.25;
  rect(g, "#ff6a00", 270, 20, 80, 70);
  g.globalAlpha = 1;
  silhouette(g, "#1a0808", 290, 40, 30, 5);
  // chains and anvils
  for (const x of [50, 160, 470, 560]) {
    for (let y = 0; y < 150; y += 8)
      rect(g, "#5a5a66", x + (y % 16 === 0 ? 0 : 2), y, 4, 6);
    rect(g, "#3a3a46", x - 8, 150, 20, 8);
    rect(g, "#5a5a66", x - 4, 158, 12, 6);
  }
  // lava river and embers
  for (let y = 290; y < H; y += 6)
    rect(g, y % 12 === 2 ? "#ffb02a" : "#ff5a0a", 0, y, W, 6);
  for (let i = 0; i < 40; i++)
    rect(g, "#ffb02a", Math.floor(r() * W), Math.floor(r() * 280), 2, 2);
}

function atlantis(g: Ctx): void {
  sky(g, "#06527a", "#021c2e");
  g.globalAlpha = 0.1;
  for (const x of [60, 220, 380, 500]) {
    g.fillStyle = "#c8f6ff";
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x + 40, 0);
    g.lineTo(x - 30, H);
    g.lineTo(x - 90, H);
    g.fill();
  }
  g.globalAlpha = 1;
  silhouette(g, "#073a52", 270, 30, 40, 11);
  for (const [x, h] of [
    [40, 140],
    [180, 90],
    [300, 170],
    [450, 110],
    [540, 150],
  ] as const) {
    column(g, x, 320 - h, h, 16, "#1f6a82", "#46a0b8");
  }
  // arch
  rect(g, "#1f6a82", 220, 150, 70, 8);
  const r = rng(31);
  // seaweed
  for (let i = 0; i < 22; i++) {
    const x = Math.floor(r() * W);
    const h = 30 + Math.floor(r() * 60);
    for (let y = 0; y < h; y += 4)
      rect(
        g,
        "#2f9a5a",
        x + Math.round(Math.sin(y / 8 + i) * 3),
        320 - y,
        3,
        4,
      );
  }
  // bubbles
  g.strokeStyle = "#bff3ff";
  for (let i = 0; i < 26; i++) {
    g.beginPath();
    g.arc(
      Math.floor(r() * W),
      Math.floor(r() * H),
      1 + Math.floor(r() * 3),
      0,
      Math.PI * 2,
    );
    g.stroke();
  }
  // the fish swim in ambient.ts
}

function desert(g: Ctx): void {
  sky(g, "#07072a", "#6a2e4a");
  const r = rng(45);
  for (let i = 0; i < 90; i++)
    rect(g, "#fff", Math.floor(r() * W), Math.floor(r() * 170), 1, 1);
  disc(g, "#fff3c0", 90, 60, 22);
  disc(g, "#07072a", 100, 54, 20);
  silhouette(g, "#7a3a50", 230, 36, 55, 17);
  // pyramids
  tri(g, "#4a2038", 400, 140, 130, 120);
  tri(g, "#5a2a44", 520, 190, 90, 80);
  // sphinx
  rect(g, "#2f1428", 160, 262, 120, 30);
  rect(g, "#2f1428", 236, 238, 32, 30);
  rect(g, "#2f1428", 230, 230, 14, 14);
  rect(g, "#3a1a32", 226, 236, 8, 3);
  silhouette(g, "#3a1a32", 300, 30, 40, 22);
  silhouette(g, "#240f1e", 330, 22, 30, 5);
}

function cyber(g: Ctx): void {
  sky(g, "#04010c", "#1f0650");
  const r = rng(61);
  // skyline
  for (let x = 0; x < W; x += 28) {
    const h = 60 + Math.floor(r() * 130);
    rect(g, "#120a30", x, 230 - h, 26, h + 90);
    for (let y = 230 - h + 6; y < 300; y += 10) {
      for (let wx = x + 3; wx < x + 22; wx += 6) {
        if (r() > 0.55) rect(g, r() > 0.5 ? "#ff2ad4" : "#2af0ff", wx, y, 3, 4);
      }
    }
  }
  // neon signs
  rect(g, "#ff2ad4", 70, 40, 90, 3);
  rect(g, "#ff2ad4", 70, 70, 90, 3);
  rect(g, "#ff2ad4", 70, 40, 3, 33);
  rect(g, "#ff2ad4", 157, 40, 3, 33);
  rect(g, "#2af0ff", 400, 60, 70, 3);
  rect(g, "#2af0ff", 400, 60, 3, 40);
  // perspective grid floor
  g.strokeStyle = "#7a2aff";
  g.globalAlpha = 0.6;
  for (let i = -10; i <= 10; i++) {
    g.beginPath();
    g.moveTo(W / 2 + i * 12, 250);
    g.lineTo(W / 2 + i * 70, H);
    g.stroke();
  }
  for (let i = 0; i < 6; i++) {
    const y = 250 + i * i * 3 + i * 4;
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(W, y);
    g.stroke();
  }
  g.globalAlpha = 1;
  // circuit traces
  for (let i = 0; i < 6; i++) {
    const y = 20 + i * 10;
    rect(g, "#2af0ff", 300 + i * 20, y, 80, 1);
    rect(g, "#2af0ff", 380 + i * 20, y, 1, 14);
    rect(g, "#fff", 380 + i * 20 - 1, y + 13, 3, 3);
  }
}

function mansion(g: Ctx): void {
  sky(g, "#0a0814", "#261a3a");
  rect(g, "#1c1430", 0, 0, W, H);
  for (let x = 0; x < W; x += 20) rect(g, "#241a3c", x, 0, 8, H); // wallpaper stripes
  disc(g, "#e8e8ff", 470, 80, 30);
  disc(g, "#241a3c", 482, 72, 26);
  // arched windows
  for (const x of [50, 190, 330]) {
    rect(g, "#0a0814", x, 60, 56, 150);
    disc(g, "#0a0814", x + 28, 60, 28);
    g.globalAlpha = 0.45;
    rect(g, "#9ab0ff", x + 4, 64, 22, 142);
    rect(g, "#9ab0ff", x + 30, 64, 22, 142);
    disc(g, "#9ab0ff", x + 28, 60, 24);
    g.globalAlpha = 1;
    rect(g, "#0a0814", x + 26, 36, 4, 170);
    rect(g, "#0a0814", x, 120, 56, 4);
  }
  // cobwebs
  g.strokeStyle = "#8a86a8";
  for (let i = 0; i < 5; i++) {
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(60 - i * 10, i * 18 + 10);
    g.stroke();
    g.beginPath();
    g.moveTo(W, 0);
    g.lineTo(W - 60 + i * 10, i * 18 + 10);
    g.stroke();
  }
  // floating candles (the flames and their glow are animated in ambient.ts)
  for (const { x, y } of MANSION_CANDLES) rect(g, "#e8e0c0", x, y, 3, 8);
}

function skyCitadel(g: Ctx): void {
  sky(g, "#3a9ae8", "#d8f0ff");
  disc(g, "#fffbd0", 500, 60, 26);
  // the clouds drift in ambient.ts
  // floating islands
  for (const [x, y, w] of [
    [70, 150, 90],
    [260, 90, 70],
    [440, 190, 110],
  ] as const) {
    tri(g, "#7a5a3a", x + w / 2, y + 6, 40, w / 2, true);
    rect(g, "#4aa83a", x, y, w, 8);
    rect(g, "#7fd35a", x, y, w, 2);
    rect(g, "#e8dcc0", x + w / 2 - 8, y - 26, 16, 26); // little tower
    rect(g, "#d4a017", x + w / 2 - 10, y - 30, 20, 4);
  }
  // wind turbine towers (the rotors spin in ambient.ts)
  for (const x of SKY_TURBINES) {
    rect(g, "#e8eef5", x, 180, 3, 140);
    rect(g, "#9aa7b5", x - 1, 177, 5, 5);
  }
  silhouette(g, "#a8d0ec", 320, 20, 40, 4);
}

function matrix(g: Ctx): void {
  sky(g, "#010a04", "#06301a");
  const r = rng(101);
  // Distant, dim rain first, then brighter columns in front.
  const glyph = (x: number, y: number, col: string): void => {
    g.fillStyle = col;
    for (let gy = 0; gy < 7; gy += 1) {
      for (let gx = 0; gx < 5; gx += 1) {
        if (r() > 0.58) g.fillRect(x + gx, y + gy, 1, 1);
      }
    }
  };
  for (let layer = 0; layer < 2; layer++) {
    const step = layer === 0 ? 7 : 12;
    const shades =
      layer === 0
        ? ["#0b3a1c", "#0f5a28", "#14803a"]
        : ["#0f6a2c", "#1fae4a", "#4aff80"];
    for (let x = 2; x < W; x += step) {
      const trail = 6 + Math.floor(r() * 16);
      const head = 20 + Math.floor(r() * (H - 20));
      for (let i = 0; i < trail; i++) {
        const y = head - i * 11;
        if (y < -8) break;
        const fade = i / trail;
        glyph(
          x,
          y,
          i === 0 ? "#d8ffe0" : shades[fade < 0.35 ? 2 : fade < 0.7 ? 1 : 0],
        );
      }
    }
  }
  // Big faint glyphs and a glowing horizon.
  g.globalAlpha = 0.12;
  for (let i = 0; i < 5; i++) {
    g.fillStyle = "#4aff80";
    for (let gy = 0; gy < 9; gy++)
      for (let gx = 0; gx < 6; gx++)
        if (r() > 0.5)
          g.fillRect(40 + i * 110 + gx * 6, 60 + gy * 6 + (i % 2) * 90, 5, 5);
  }
  g.globalAlpha = 0.22;
  rect(g, "#2aff7a", 0, H - 50, W, 50);
  g.globalAlpha = 1;
  // CRT scanlines
  g.globalAlpha = 0.16;
  for (let y = 0; y < H; y += 4) rect(g, "#000", 0, y, W, 1);
  g.globalAlpha = 1;
}

function space(g: Ctx): void {
  sky(g, "#02030c", "#141450");
  for (const { x, y } of SPACE_STARS)
    rect(g, y % 3 === 0 ? "#bcd0ff" : "#fff", x, y, 1, 1);
  // the planet, banded, with a ring
  const { x: px, y: py, r: pr } = SPACE_PLANET;
  disc(g, "#2a5aa8", px, py, pr);
  g.save();
  g.beginPath();
  g.arc(px, py, pr, 0, Math.PI * 2);
  g.clip();
  const bands = ["#3a78c8", "#2a5aa8", "#4a9ae0", "#2a4a90"];
  for (let i = 0; i < 9; i++)
    rect(g, bands[i % 4], px - pr, py - pr + i * 12, pr * 2, 6);
  rect(g, "#4aa05a", px - 30, py - 14, 22, 9);
  rect(g, "#4aa05a", px + 6, py + 12, 28, 8);
  // night side
  g.globalAlpha = 0.45;
  disc(g, "#02030c", px + 26, py + 10, pr);
  g.globalAlpha = 1;
  g.restore();
  g.strokeStyle = "#b8a888";
  g.lineWidth = 2;
  g.beginPath();
  g.ellipse(px, py + 6, pr + 20, 10, -0.25, Math.PI * 0.05, Math.PI * 0.95);
  g.stroke();
  g.lineWidth = 1;
  disc(g, "#8a8a98", 90, 70, 14);
  disc(g, "#6a6a78", 86, 66, 4);
  // the station's truss and solar panels
  rect(g, "#4a5266", 0, 196, W, 5);
  rect(g, "#7d8794", 0, 196, W, 1);
  for (let x = 12; x < W; x += 30) rect(g, "#3a4256", x, 196, 2, 12);
  for (const x of [30, 210, 390]) {
    for (let k = 0; k < 2; k++) {
      const y = k === 0 ? 150 : 208;
      rect(g, "#1a3a8a", x, y, 90, 34);
      for (let i = 0; i <= 90; i += 10) rect(g, "#4a78d8", x + i, y, 1, 34);
      for (let j = 0; j <= 34; j += 11) rect(g, "#4a78d8", x, y + j, 90, 1);
      rect(g, "#7d8794", x + 44, k === 0 ? y + 34 : y - 12, 3, 12);
    }
  }
  for (const { x, y } of SPACE_BEACONS) rect(g, "#2a2a36", x - 1, y - 1, 3, 3);
}

function crystal(g: Ctx): void {
  sky(g, "#0e0820", "#2a1646");
  silhouette(g, "#1a1034", 250, 30, 45, 61);
  // stalactites
  const r = rng(63);
  for (let x = 6; x < W; x += 24)
    tri(g, "#1a1034", x, 0, 24 + Math.floor(r() * 40), 11, true);
  // distant glowing veins
  g.globalAlpha = 0.25;
  for (let i = 0; i < 6; i++)
    rect(g, CRYSTAL_HUES[i % 3], 20 + i * 90, 40 + (i % 3) * 60, 60, 1);
  g.globalAlpha = 1;
  // crystal clusters
  for (const c of CRYSTAL_CLUSTERS) {
    const hue = CRYSTAL_HUES[c.hue];
    const down = c.y === 0;
    for (const [dx, k, w] of [
      [-9, 0.6, 7],
      [0, 1, 9],
      [9, 0.7, 7],
    ] as const) {
      const h = Math.round(c.h * k);
      const y0 = down ? 0 : c.y - h;
      tri(g, hue, c.x + dx, y0, h, w, down);
      // lit facet
      g.globalAlpha = 0.55;
      tri(
        g,
        "#ffffff",
        c.x + dx - 2,
        down ? y0 : y0 + 4,
        Math.round(h * 0.6),
        2,
        down,
      );
      g.globalAlpha = 1;
    }
  }
  // a mine cart track in the haze
  rect(g, "#3a2a1a", 0, 300, W, 2);
  for (let x = 0; x < W; x += 16) rect(g, "#2a1a10", x, 302, 3, 6);
}

function dojo(g: Ctx): void {
  sky(g, "#f4a0a8", "#5a3a6a");
  const { x: sx, y: sy, r: sr } = DOJO_SUN;
  disc(g, "#ffe8c0", sx, sy, sr);
  disc(g, "#fff6e0", sx, sy, sr - 8);
  // distant mountain with a snowy cap
  tri(g, "#6a4a82", 140, 90, 160, 120);
  tri(g, "#f4ecf4", 140, 90, 32, 24);
  silhouette(g, "#4a3262", 270, 22, 50, 66);
  // pagoda
  const cx = 440;
  for (let i = 0; i < 4; i++) {
    const y = 96 + i * 38;
    const w = 52 - i * 6;
    rect(g, "#2a1a30", cx - w / 2 + 6, y + 12, w - 12, 26);
    rect(g, "#8a1e24", cx - w / 2 + 6, y + 12, w - 12, 2);
    tri(g, "#2a1a30", cx, y, 14, w / 2 + 6);
    rect(g, "#2a1a30", cx - w / 2 - 6, y + 12, w + 12, 3);
  }
  rect(g, "#2a1a30", cx - 1, 70, 3, 28);
  // torii gate
  rect(g, "#c4301e", 40, 150, 6, 130);
  rect(g, "#c4301e", 116, 150, 6, 130);
  rect(g, "#c4301e", 30, 146, 102, 8);
  rect(g, "#2a1a30", 30, 144, 102, 3);
  rect(g, "#c4301e", 44, 164, 74, 4);
  // cherry trees
  for (const [x, y, s] of [
    [510, 190, 1],
    [20, 210, 0.8],
    [250, 230, 0.9],
  ] as const) {
    rect(g, "#3a2230", x - 3, y, 6, 110);
    rect(g, "#3a2230", x - 18 * s, y + 20, 22 * s, 3);
    const rr = rng(x);
    for (let i = 0; i < 26; i++) {
      const bx = x + (rr() - 0.5) * 90 * s;
      const by = y - 6 + (rr() - 0.5) * 48 * s;
      disc(g, rr() > 0.5 ? "#ffb4c8" : "#ff8fb0", bx, by, 5 + rr() * 6);
    }
  }
  // paper lanterns on their poles (the glow is animated)
  for (const { x, y } of DOJO_LANTERNS) {
    rect(g, "#2a1a30", x, y - 40, 1, 40);
    rect(g, "#c4301e", x - 5, y, 11, 14);
    rect(g, "#ffd070", x - 3, y + 2, 7, 10);
    rect(g, "#2a1a30", x - 5, y, 11, 1);
    rect(g, "#2a1a30", x - 5, y + 13, 11, 1);
  }
}

function candy(g: Ctx): void {
  sky(g, "#ffd0e8", "#b8e8ff");
  // ice-cream cone mountains
  for (const [x, c] of [
    [90, "#f4c890"],
    [300, "#e8b878"],
    [500, "#f4c890"],
  ] as const) {
    tri(g, c, x, 150, 150, 36, true);
    for (let i = 0; i < 150; i += 10)
      rect(g, "#c89858", x - 30 + Math.round(i * 0.2), 150 + i, 1, 1);
    disc(g, "#ff9ac8", x, 148, 26);
    disc(g, "#fff0f8", x - 8, 128, 16);
    disc(g, "#ff4a6a", x + 4, 106, 5);
  }
  // gumdrop hills
  const hills = ["#7fe0a0", "#ff9ac8", "#ffe070", "#9ac8ff"];
  for (let i = 0; i < 9; i++)
    disc(g, hills[i % 4], 30 + i * 66, 290, 48 + (i % 3) * 8);
  // lollipop trees
  for (const [x, y, c, d] of [
    [170, 130, "#ff4a8a", "#fff"],
    [420, 160, "#4ac8ff", "#fff"],
    [30, 170, "#ffd040", "#fff"],
  ] as const) {
    rect(g, "#fff", x - 1, y, 3, 160);
    disc(g, c, x, y, 20);
    for (let a = 0; a < 3; a++) {
      g.strokeStyle = d;
      g.lineWidth = 3;
      g.beginPath();
      g.arc(x, y, 6 + a * 5, a, a + Math.PI * 1.4);
      g.stroke();
    }
  }
  // candy canes
  for (const x of [250, 360, 540]) {
    for (let y = 150; y < 320; y += 8)
      rect(g, (y / 8) % 2 ? "#ff3a5a" : "#ffffff", x, y, 8, 8);
    g.strokeStyle = "#ff3a5a";
    g.lineWidth = 8;
    g.beginPath();
    g.arc(x + 10, 150, 6, Math.PI, Math.PI * 2);
    g.stroke();
  }
  g.lineWidth = 1;
}

function tbilisoba(g: Ctx): void {
  sky(g, "#1c2250", "#e0875a");
  for (const { x, y } of TBILISI_STARS) rect(g, "#fff4d8", x, y, 1, 1);
  disc(g, "#fff0c0", 70, 56, 14);
  disc(g, "#e8cf90", 66, 52, 3);
  // the ridge with Narikala fortress
  silhouette(g, "#3a2a3e", 190, 38, 70, 77);
  rect(g, "#3a2a3e", 380, 150, 180, 170);
  rect(g, "#6a5060", 396, 126, 150, 28);
  for (let x = 396; x < 546; x += 10) rect(g, "#6a5060", x, 120, 6, 6);
  for (const [x, h] of [
    [408, 40],
    [470, 52],
    [532, 36],
  ] as const) {
    rect(g, "#7a5c6c", x - 9, 150 - h, 18, h);
    tri(g, "#a0482c", x, 150 - h - 12, 12, 12);
    rect(g, "#2a1a2a", x - 1, 150 - h + 8, 3, 7);
  }
  rect(g, "#2a1a2a", 479, 100, 1, 22); // flag pole (the flag waves in ambient.ts)
  // Old Tbilisi: houses with carved wooden balconies
  const r = rng(404);
  for (let x = 200; x < W; x += 34) {
    const h = 56 + Math.floor(r() * 36);
    const y = 300 - h;
    rect(g, r() > 0.5 ? "#6a4a40" : "#7a5a48", x, y, 32, h);
    rect(g, "#a0482c", x - 2, y - 4, 36, 5);
    for (let by = y + 14; by < 290; by += 28) {
      rect(g, "#3a2018", x + 3, by, 26, 5); // balcony floor
      rect(g, "#4a2a1c", x + 3, by - 10, 26, 10);
      for (let lx = x + 5; lx < x + 28; lx += 4)
        rect(g, "#6a3a24", lx, by - 9, 1, 8);
      rect(g, "#3a2018", x + 3, by - 10, 26, 1);
    }
  }
  for (const { x, y } of TBILISI_WINDOWS) rect(g, "#2a1a14", x, y, 4, 6);
  // sulfur bath domes
  for (const d of TBILISI_DOMES) {
    rect(g, "#6a3a2a", d.x - d.r, d.y + 6, d.r * 2, 40);
    g.fillStyle = "#8a4a34";
    g.beginPath();
    g.arc(d.x, d.y + 6, d.r, Math.PI, 0);
    g.fill();
    rect(g, "#e8cf90", d.x - 1, d.y - 3, 3, 3);
    for (let i = -d.r + 6; i < d.r - 3; i += 8)
      rect(g, "#2a1a14", d.x + i, d.y + 2, 2, 2);
  }
  // string lights and bunting (the bulbs twinkle in ambient.ts)
  for (const s of TBILISI_SWAGS) {
    g.fillStyle = "#1a1018";
    for (let i = 0; i <= 56; i++) {
      const p = swagPoint(s, i / 56);
      g.fillRect(Math.round(p.x), Math.round(p.y), 1, 1);
    }
  }
  rect(g, "#1a1018", 0, 70, 3, 250);
  rect(g, "#1a1018", 189, 70, 3, 250);
  rect(g, "#1a1018", 379, 70, 3, 250);
  // river reflections
  g.globalAlpha = 0.25;
  for (let x = 0; x < W; x += 10) rect(g, "#ffb060", x, 312 + (x % 3), 6, 1);
  g.globalAlpha = 1;
}

const DRAW: Record<Theme, (g: Ctx) => void> = {
  temple,
  ruins,
  fortress,
  crypt,
  sanctum,
  jungle,
  ice,
  volcano,
  atlantis,
  desert,
  cyber,
  mansion,
  sky: skyCitadel,
  matrix,
  space,
  crystal,
  dojo,
  candy,
  tbilisoba,
};

export function buildBackground(theme: Theme): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  g.imageSmoothingEnabled = false;
  DRAW[theme](g);
  // Darken so gameplay tiles stay readable.
  g.globalAlpha = 0.38;
  rect(g, "#000", 0, 0, W, H);
  g.globalAlpha = 1;
  return c;
}
