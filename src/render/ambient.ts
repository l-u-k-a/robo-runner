import type { Theme } from "../game/types";
import {
  CABLE,
  CRATER,
  CRYSTAL_CLUSTERS,
  CRYSTAL_HUES,
  DOJO_LANTERNS,
  DOJO_SUN,
  NARIKALA_FLAG,
  SPACE_BEACONS,
  SPACE_PLANET,
  SPACE_STARS,
  TBILISI_BULBS,
  TBILISI_DOMES,
  TBILISI_STARS,
  TBILISI_WINDOWS,
  CRYPT_TORCHES,
  DESERT_STARS,
  FORTRESS_STARS,
  FORTRESS_TORCHES,
  ICE_CRYSTALS,
  ICE_ICICLE_XS,
  ICE_STARS,
  MANSION_CANDLES,
  MANSION_WINDOWS,
  SANCTUM_GEARS,
  SANCTUM_STARS,
  SCENE_H as H,
  SCENE_W as W,
  SKY_TURBINES,
  TURBINE_BLADE,
  TURBINE_HUB_Y,
  WATERFALL,
  iceIcicleLength,
  type Point,
} from "./scenery";

/**
 * Moving scenery drawn over the still background, every frame, under the tiles and characters.
 *
 * Everything here is a pure function of the clock `t` (seconds): no state, no Math.random, so it is
 * deterministic, costs nothing to keep, and can be unit-tested with a fake canvas. It is meant to be
 * a quiet backdrop: small, slow, dim, and never in the way of ladders, coins or guards.
 * The background itself is darkened after it is drawn, so colours here go through `shade()`.
 */
type Ctx = CanvasRenderingContext2D;

// ---- helpers -------------------------------------------------------------------------

/** Stable pseudo-random number in [0, 1) from an integer. */
function hash(n: number): number {
  let x = Math.imul((n | 0) ^ 0x9e3779b9, 0x85ebca6b);
  x ^= x >>> 13;
  x = Math.imul(x, 0xc2b2ae35);
  x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
}

const wrap = (v: number, span: number): number => ((v % span) + span) % span;
const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

const shaded = new Map<string, string>();
/** Darkens a #rrggbb colour to match the dimmed background (the background gets a 38% black overlay). */
function shade(hex: string, k = 0.66): string {
  const key = hex + k;
  let out = shaded.get(key);
  if (!out) {
    const n = parseInt(hex.slice(1), 16);
    out = `rgb(${Math.round(((n >> 16) & 255) * k)},${Math.round(((n >> 8) & 255) * k)},${Math.round((n & 255) * k)})`;
    shaded.set(key, out);
  }
  return out;
}

/** One crisp rectangle, optionally translucent. */
function px(
  g: Ctx,
  col: string,
  x: number,
  y: number,
  w = 1,
  h = 1,
  a = 1,
): void {
  if (a <= 0) return;
  if (a !== 1) g.globalAlpha = a;
  g.fillStyle = col;
  g.fillRect(Math.round(x), Math.round(y), w, h);
  if (a !== 1) g.globalAlpha = 1;
}

/** Soft round glow. */
function glow(
  g: Ctx,
  col: string,
  x: number,
  y: number,
  r: number,
  a: number,
): void {
  if (a <= 0) return;
  g.globalAlpha = a;
  g.fillStyle = col;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
  g.globalAlpha = 1;
}

/** Four-point sparkle: a bright centre and arms of length `arm`. */
function sparkle(
  g: Ctx,
  x: number,
  y: number,
  arm: number,
  a: number,
  col = "#ffffff",
  armCol = "#bff3ff",
): void {
  px(g, col, x, y, 1, 1, a);
  for (let i = 1; i <= arm; i++) {
    const f = a * (1 - (i - 1) / (arm + 1));
    px(g, armCol, x - i, y, 1, 1, f);
    px(g, armCol, x + i, y, 1, 1, f);
    px(g, armCol, x, y - i, 1, 1, f);
    px(g, armCol, x, y + i, 1, 1, f);
  }
}

// ---- shared things that fly, drift and glitter -------------------------------------------

interface CloudSpec {
  y: number;
  s: number;
  speed: number;
  off: number;
  col: string;
  a: number;
}

/** Clouds sliding across the screen, wrapping around. */
function clouds(g: Ctx, t: number, list: CloudSpec[]): void {
  for (const c of list) {
    const span = W + 110 * c.s;
    const x = Math.round(wrap(c.off + t * c.speed, span) - 70 * c.s);
    const y = Math.round(c.y);
    const col = shade(c.col);
    px(g, col, x, y, 60 * c.s, 8 * c.s, c.a);
    px(g, col, x + 8 * c.s, y - 5 * c.s, 34 * c.s, 7 * c.s, c.a);
    px(g, col, x + 18 * c.s, y - 9 * c.s, 20 * c.s, 6 * c.s, c.a);
    px(g, col, x + 40 * c.s, y - 3 * c.s, 22 * c.s, 5 * c.s, c.a);
  }
}

/** A tiny bird in two wing positions. `flap` in [0, 1): wings up for the first half. */
function bird(
  g: Ctx,
  x: number,
  y: number,
  flap: number,
  col: string,
  s = 1,
): void {
  g.fillStyle = col;
  if (flap < 0.5) {
    g.fillRect(x - 3 * s, y - 2 * s, 2 * s, s);
    g.fillRect(x - s, y - s, s, s);
    g.fillRect(x, y, s, s);
    g.fillRect(x + s, y - s, s, s);
    g.fillRect(x + 2 * s, y - 2 * s, 2 * s, s);
  } else {
    g.fillRect(x - 3 * s, y + s, 2 * s, s);
    g.fillRect(x - s, y, 2 * s, s);
    g.fillRect(x + s, y, s, s);
    g.fillRect(x + 2 * s, y + s, 2 * s, s);
  }
}

/** A bat: chunky wings, beating fast. */
function bat(g: Ctx, x: number, y: number, flap: number, col: string): void {
  g.fillStyle = col;
  g.fillRect(x - 1, y, 3, 2);
  g.fillRect(x - 1, y - 1, 1, 1);
  g.fillRect(x + 1, y - 1, 1, 1);
  if (flap < 0.5) {
    g.fillRect(x - 5, y - 2, 4, 1);
    g.fillRect(x + 2, y - 2, 4, 1);
    g.fillRect(x - 3, y - 1, 2, 1);
    g.fillRect(x + 2, y - 1, 2, 1);
  } else {
    g.fillRect(x - 5, y + 1, 4, 1);
    g.fillRect(x + 2, y + 1, 4, 1);
    g.fillRect(x - 3, y, 2, 1);
    g.fillRect(x + 2, y, 2, 1);
  }
}

interface FlyerSpec {
  /** Seconds for one crossing, including the pause off-screen. */
  period: number;
  off: number;
  y: number;
  amp?: number;
  dir: 1 | -1;
  col: string;
  s?: number;
  kind?: "bird" | "bat";
  /** Wing beats per second. */
  flap?: number;
  /** Height changes by up to this much from one crossing to the next. */
  range?: number;
}

/** Where a crossing flyer is at time t, or null while it is off-screen between crossings. */
function flyerPos(t: number, f: FlyerSpec): Point | null {
  const c = (t + f.off) / f.period;
  const n = Math.floor(c);
  const k = (c - n) * 1.35; // the last part of the cycle is the pause
  if (k > 1) return null;
  const span = W + 50;
  const x = f.dir > 0 ? -25 + k * span : W + 25 - k * span;
  const y =
    f.y +
    (hash(n * 13 + Math.round(f.y)) - 0.5) * (f.range ?? 24) +
    Math.sin(k * Math.PI * 6 + f.off) * (f.amp ?? 6);
  return { x, y };
}

function flyer(g: Ctx, t: number, f: FlyerSpec): void {
  const p = flyerPos(t, f);
  if (!p) return;
  const flap = wrap(t * (f.flap ?? 5) + f.off, 1);
  if (f.kind === "bat") bat(g, Math.round(p.x), Math.round(p.y), flap, f.col);
  else bird(g, Math.round(p.x), Math.round(p.y), flap, f.col, f.s ?? 1);
}

/** Five birds in a V. */
function flock(g: Ctx, t: number, f: FlyerSpec): void {
  const p = flyerPos(t, f);
  if (!p) return;
  const form: [number, number][] = [
    [0, 0],
    [-9, -5],
    [-9, 5],
    [-18, -10],
    [-18, 10],
  ];
  form.forEach(([dx, dy], i) => {
    const flap = wrap(t * (f.flap ?? 3) + i * 0.17, 1);
    bird(
      g,
      Math.round(p.x + dx * f.dir),
      Math.round(p.y + dy),
      flap,
      f.col,
      f.s ?? 1,
    );
  });
}

/** Stars that now and then flare into a small cross. */
function twinkle(g: Ctx, t: number, stars: Point[], col = "#ffffff"): void {
  for (let i = 0; i < stars.length; i += 2) {
    const s = stars[i];
    const b =
      0.5 + 0.5 * Math.sin(t * (0.9 + hash(i) * 1.8) + hash(i + 500) * 6.28);
    if (b > 0.72)
      sparkle(g, s.x, s.y, b > 0.9 ? 2 : 1, (b - 0.6) * 1.8, col, col);
  }
}

/** Slow drifting specks (dust, pollen, plankton, sparks). Direction is set by `vy`. */
function motes(
  g: Ctx,
  t: number,
  n: number,
  col: string,
  a: number,
  seed: number,
  y0: number,
  y1: number,
  vy: number,
  vx = 4,
): void {
  const span = y1 - y0;
  for (let i = 0; i < n; i++) {
    const x = wrap(hash(seed + i) * W + Math.sin(t * 0.5 + i) * 12 + t * vx, W);
    const y = y0 + wrap(hash(seed + i + 100) * span + t * vy, span);
    const tw = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(t * 1.4 + i * 1.9));
    px(g, col, x, y, 1, 1, a * tw);
  }
}

/** A shooting star: a short bright streak across the upper sky, once per `period` seconds. */
function shootingStar(
  g: Ctx,
  t: number,
  period: number,
  off: number,
  col = "#ffffff",
): void {
  const c = (t + off) / period;
  const n = Math.floor(c);
  const k = (c - n) * period;
  const dur = 0.85;
  if (k > dur) return;
  const u = k / dur;
  const sx = 40 + hash(n * 7 + 1) * (W - 220);
  const sy = 8 + hash(n * 7 + 2) * 70;
  const x = sx + u * 170;
  const y = sy + u * 62;
  for (let i = 0; i < 12; i++) {
    px(
      g,
      col,
      x - i * 3.4,
      y - i * 1.25,
      i < 3 ? 2 : 1,
      i < 3 ? 2 : 1,
      (1 - i / 12) * (1 - u * 0.6),
    );
  }
}

/** A gentle up-and-down wobble for floating things (ghosts, balloons). */
const bob = (t: number, speed: number, amp: number, ph = 0): number =>
  Math.sin(t * speed + ph) * amp;

/** A torch flame that flickers. (x, y) is the same anchor the background uses for the stick. */
function flame(g: Ctx, t: number, x: number, y: number, i: number): void {
  const h =
    6 +
    Math.round(
      1.6 * Math.sin(t * 13 + i * 1.7) + 0.7 * Math.sin(t * 31 + i * 3.1),
    );
  const lean = Math.round(Math.sin(t * 5 + i * 2.3));
  glow(g, "#ffb347", x + 1, y + 3, 17, 0.1 + 0.04 * Math.sin(t * 9 + i));
  px(g, "#ff9a1f", x - 1, y + 7 - h, 5, h);
  px(g, "#ff9a1f", x + 1 + lean, y + 6 - h, 1, 1);
  px(g, "#ffe066", x, y + 7 - (h - 3), 3, h - 3);
  px(g, "#fff6c0", x + 1, y + 6, 1, 1);
}

/** Tiny sparks that float up off a flame. */
function flameSparks(g: Ctx, t: number, x: number, y: number, i: number): void {
  for (let j = 0; j < 2; j++) {
    const u = wrap(t * 0.7 + i * 0.37 + j * 0.5, 1);
    px(
      g,
      "#ffb347",
      x + 1 + Math.sin(u * 9 + i + j) * 4,
      y + 2 - u * 26,
      1,
      1,
      (1 - u) * 0.8,
    );
  }
}

// ---- themes --------------------------------------------------------------------------------

function temple(g: Ctx, t: number): void {
  glow(g, "#fff1c0", 240, 56, 36, 0.07 + 0.03 * Math.sin(t * 1.3));
  clouds(g, t, [
    { y: 36, s: 1.2, speed: 5, off: 40, col: "#f9c48c", a: 0.55 },
    { y: 80, s: 0.9, speed: 3.5, off: 300, col: "#f2a070", a: 0.5 },
    { y: 56, s: 0.7, speed: 7, off: 520, col: "#fbd5a4", a: 0.45 },
  ]);
  flock(g, t, {
    period: 34,
    off: 6,
    y: 70,
    dir: 1,
    col: shade("#3a1a12", 1),
    s: 1,
  });
  flyer(g, t, {
    period: 27,
    off: 19,
    y: 118,
    dir: -1,
    col: shade("#3a1a12", 1),
    s: 1,
  });
  motes(g, t, 16, "#ffd9a0", 0.5, 11, 40, 290, -4);
}

function ruins(g: Ctx, t: number): void {
  clouds(g, t, [
    { y: 40, s: 1.3, speed: 6, off: 100, col: "#ffffff", a: 0.8 },
    { y: 84, s: 0.9, speed: 4, off: 360, col: "#ffffff", a: 0.7 },
    { y: 22, s: 0.7, speed: 8, off: 560, col: "#ffffff", a: 0.6 },
  ]);
  flock(g, t, {
    period: 38,
    off: 4,
    y: 58,
    dir: -1,
    col: shade("#2a2a30", 1),
    s: 1,
  });
  flyer(g, t, {
    period: 29,
    off: 14,
    y: 100,
    dir: 1,
    col: shade("#2a2a30", 1),
  });
  // sand carried along the ground by the wind
  for (let i = 0; i < 14; i++) {
    const x = wrap(hash(i) * W + t * (60 + hash(i + 30) * 50), W + 40) - 20;
    const y = 232 + hash(i + 60) * 80 + Math.sin(t * 2 + i) * 2;
    px(
      g,
      shade("#fff0c8", 0.9),
      x,
      y,
      4 + Math.round(hash(i + 90) * 8),
      1,
      0.3,
    );
  }
}

function fortress(g: Ctx, t: number): void {
  twinkle(g, t, FORTRESS_STARS);
  shootingStar(g, t, 23, 5);
  clouds(g, t, [
    { y: 36, s: 1.4, speed: 6, off: 100, col: "#4a4270", a: 0.5 },
    { y: 62, s: 1, speed: 4, off: 400, col: "#3a3260", a: 0.45 },
  ]);
  flyer(g, t, {
    period: 21,
    off: 3,
    y: 90,
    dir: 1,
    col: "#05030a",
    kind: "bat",
    flap: 7,
    amp: 14,
    range: 40,
  });
  flyer(g, t, {
    period: 29,
    off: 17,
    y: 120,
    dir: -1,
    col: "#05030a",
    kind: "bat",
    flap: 8,
    amp: 12,
    range: 40,
  });
  FORTRESS_TORCHES.forEach((p, i) => {
    flame(g, t, p.x, p.y, i);
    flameSparks(g, t, p.x, p.y, i);
  });
}

function crypt(g: Ctx, t: number): void {
  CRYPT_TORCHES.forEach((p, i) => flame(g, t, p.x, p.y, i + 3));
  // green mist rolling along the floor
  for (let k = 0; k < 3; k++) {
    const x = wrap(t * (5 + k * 3) + k * 210, W + 240) - 240;
    px(g, "#43ffb0", x, H - 62 + k * 14, 240, 12, 0.045);
    px(g, "#43ffb0", x + 40, H - 66 + k * 14, 150, 6, 0.04);
  }
  glow(g, "#43ffb0", W / 2, H - 20, 220, 0.03 + 0.02 * Math.sin(t * 0.7));
  motes(g, t, 18, "#9ff5d0", 0.5, 31, 20, H - 30, -3, 2);
  // spiders let down on a thread
  for (const [x, off] of [
    [300, 0],
    [96, 4.2],
  ] as const) {
    const len = 46 + (0.5 + 0.5 * Math.sin(t * 0.45 + off)) * 56;
    px(g, "#9aaaaa", x, 0, 1, len, 0.4);
    const y = len;
    const legs = Math.floor(t * 3 + off) % 2;
    px(g, "#0a0a0c", x - 1, y, 3, 3);
    px(g, "#0a0a0c", x - 3, y + legs, 2, 1);
    px(g, "#0a0a0c", x + 2, y + legs, 2, 1);
    px(g, "#0a0a0c", x - 3, y + 2 - legs, 2, 1);
    px(g, "#0a0a0c", x + 2, y + 2 - legs, 2, 1);
  }
  // wandering wisps
  for (let i = 0; i < 2; i++) {
    for (let j = 5; j >= 0; j--) {
      const tt = t - j * 0.13;
      const p = tt * 0.35 + i * 3.1;
      const x = 120 + i * 270 + Math.sin(p) * 70;
      const y = 150 + i * 36 + Math.sin(p * 1.7) * 24;
      if (j === 0)
        glow(g, "#7affd8", x, y, 9, 0.12 + 0.05 * Math.sin(t * 3 + i));
      px(
        g,
        "#7affd8",
        x,
        y,
        j === 0 ? 2 : 1,
        j === 0 ? 2 : 1,
        j === 0 ? 0.9 : 0.5 - j * 0.07,
      );
    }
  }
  flyer(g, t, {
    period: 33,
    off: 11,
    y: 70,
    dir: 1,
    col: "#05100f",
    kind: "bat",
    flap: 8,
    amp: 10,
    range: 30,
  });
}

/** A cog turning. `ang` is its rotation; the spokes make the turning visible. */
function gear(
  g: Ctx,
  cx: number,
  cy: number,
  rad: number,
  col: string,
  ang: number,
): void {
  const body = shade(col, 0.62);
  g.fillStyle = body;
  for (let a = 0; a < 12; a++) {
    const th = ang + (a / 12) * Math.PI * 2;
    g.fillRect(
      Math.round(cx + Math.cos(th) * rad) - 3,
      Math.round(cy + Math.sin(th) * rad) - 3,
      7,
      7,
    );
  }
  g.beginPath();
  g.arc(cx, cy, rad - 2, 0, Math.PI * 2);
  g.fill();
  const spoke = shade("#8a50c0", 0.5);
  for (let k = 0; k < 4; k++) {
    const th = ang + (k * Math.PI) / 2;
    for (let d = rad / 2.2; d < rad - 6; d += 3) {
      px(g, spoke, cx + Math.cos(th) * d - 1, cy + Math.sin(th) * d - 1, 3, 3);
    }
  }
  g.fillStyle = shade("#1a0b3a", 0.62);
  g.beginPath();
  g.arc(cx, cy, rad / 2.6, 0, Math.PI * 2);
  g.fill();
  px(g, shade("#b05cff", 0.7), cx - 1, cy - 1, 3, 3);
}

function sanctum(g: Ctx, t: number): void {
  twinkle(g, t, SANCTUM_STARS, "#f0d0ff");
  for (const c of SANCTUM_GEARS) gear(g, c.x, c.y, c.r, c.col, t * c.spin);
  // a comet with a long violet tail
  const period = 13;
  const cyc = (t + 4) / period;
  const n = Math.floor(cyc);
  const k = (cyc - n) * period;
  if (k < 2.4) {
    const u = k / 2.4;
    const sy = 20 + hash(n + 3) * 90;
    const x = W + 20 - u * (W + 80);
    const y = sy + u * 150;
    for (let i = 0; i < 26; i++) {
      px(
        g,
        i < 8 ? "#f0d8ff" : "#b05cff",
        x + i * 3.3,
        y - i * 1.65,
        i < 6 ? 2 : 1,
        i < 6 ? 2 : 1,
        (1 - i / 26) * 0.85,
      );
    }
    glow(g, "#e8c0ff", x, y, 7, 0.25);
    px(g, "#ffffff", x - 1, y - 1, 3, 3);
  }
  // runes pulsing along the floor
  for (let x = 30; x < W; x += 70) {
    const y = 300 - (x % 3) * 8;
    const p = 0.5 + 0.5 * Math.sin(t * 1.8 + x * 0.05);
    px(g, "#b05cff", x - 1, y - 1, 4, 8, 0.12 + 0.2 * p);
    px(g, "#f0d0ff", x, y, 2, 6, 0.2 + 0.45 * p);
  }
  motes(g, t, 14, "#d9a0ff", 0.6, 71, 40, H - 20, -9, 3);
}

function jungle(g: Ctx, t: number): void {
  // the waterfall: streaks of white water and spray at the foot
  for (let i = 0; i < 10; i++) {
    const x = WATERFALL.x + 1 + hash(i) * (WATERFALL.w - 3);
    const y =
      WATERFALL.y +
      wrap(
        t * (70 + hash(i + 7) * 50) + hash(i + 20) * WATERFALL.h,
        WATERFALL.h - 10,
      );
    px(g, "#ffffff", x, y, 1, 9, 0.55);
  }
  for (let i = 0; i < 5; i++) {
    const u = wrap(t * 0.8 + i * 0.2, 1);
    px(
      g,
      "#e8ffff",
      WATERFALL.x - 4 + hash(i + 40) * 40,
      WATERFALL.y + WATERFALL.h - 6 - u * 14,
      2,
      2,
      (1 - u) * 0.4,
    );
  }
  // birds in the canopy
  flyer(g, t, {
    period: 17,
    off: 2,
    y: 56,
    dir: 1,
    col: shade("#ff5a3a", 1),
    s: 1,
    flap: 6,
    amp: 8,
  });
  flyer(g, t, {
    period: 23,
    off: 12,
    y: 96,
    dir: -1,
    col: shade("#3ac8ff", 1),
    s: 1,
    flap: 6,
    amp: 8,
  });
  // butterflies
  for (let i = 0; i < 3; i++) {
    const x = wrap(hash(i + 3) * W + t * (9 + i * 3), W + 30) - 15;
    const y = 190 + i * 38 + Math.sin(t * 1.7 + i * 2) * 12;
    const open = Math.floor(t * 6 + i) % 2 === 0;
    const col = i === 1 ? "#ffd23a" : i === 0 ? "#ff9a3a" : "#8ad0ff";
    px(g, col, x - (open ? 2 : 1), y, open ? 2 : 1, 2);
    px(g, col, x + 1, y, open ? 2 : 1, 2);
    px(g, "#201010", x, y, 1, 2);
  }
  // fireflies
  for (let i = 0; i < 14; i++) {
    const x = hash(i + 50) * W + Math.sin(t * 0.6 + i * 1.3) * 22;
    const y = 120 + hash(i + 80) * 190 + Math.sin(t * 0.8 + i * 2.1) * 14;
    const a = clamp01(0.5 + 0.7 * Math.sin(t * 1.5 + i * 2.7));
    glow(g, "#d8ff6a", x, y, 5, a * 0.14);
    px(g, "#e8ff8a", x, y, 2, 2, a);
  }
  // eyes watching from the foliage
  const spots: [number, number, number, number][] = [
    [96, 176, 11, 0],
    [262, 226, 14, 5],
    [505, 150, 17, 9],
  ];
  for (const [x, y, period, off] of spots) {
    const u = wrap(t + off, period);
    if (u < 1 || u > period - 2.5) continue;
    if (Math.abs(u - period / 2) < 0.12) continue; // blink
    const a = clamp01((u - 1) * 2) * clamp01((period - 2.5 - u) * 2);
    glow(g, "#ffe04a", x + 3, y + 1, 7, 0.1 * a);
    px(g, "#ffe04a", x, y, 2, 2, a);
    px(g, "#ffe04a", x + 5, y, 2, 2, a);
    px(g, "#2a1a00", x + 1, y, 1, 2, a);
    px(g, "#2a1a00", x + 6, y, 1, 2, a);
  }
  // a few leaves coming down
  for (let i = 0; i < 7; i++) {
    const y = wrap(t * (14 + hash(i) * 10) + hash(i + 9) * H, H + 10) - 5;
    const x = hash(i + 30) * W + Math.sin(t * 1.1 + i * 1.7) * 18;
    px(g, i % 2 ? "#6fcf4a" : "#d89a3a", x, y, 2, 1, 0.8);
    px(g, i % 2 ? "#3a8a2a" : "#a8702a", x + 1, y + 1, 1, 1, 0.8);
  }
}

function ice(g: Ctx, t: number): void {
  twinkle(g, t, ICE_STARS);
  shootingStar(g, t, 19, 8, "#d8f6ff");
  // the aurora shimmering
  for (let x = 0; x < W; x += 6) {
    const y = 50 + Math.sin(x / 40 + t * 0.5) * 22;
    const a = 0.05 + 0.05 * Math.sin(t * 0.9 + x / 55);
    px(g, "#5dffb0", x, y + 4, 6, 18, a);
    px(
      g,
      "#b05cff",
      x,
      y + 34 + Math.sin(x / 25 + t * 0.7) * 10,
      6,
      14,
      a * 0.8,
    );
  }
  // sparkles on the icicle tips and crystal peaks
  const tips: Point[] = [
    ...ICE_CRYSTALS.map(([x, h]) => ({ x, y: 320 - h })),
    ...ICE_ICICLE_XS.map((x) => ({ x, y: iceIcicleLength(x) })),
  ];
  tips.forEach((p, i) => {
    const period = 3.3 + hash(i) * 2.2;
    const u = wrap(t + hash(i + 9) * period, period) / period;
    if (u < 0.2) {
      const s = Math.sin((u / 0.2) * Math.PI);
      sparkle(g, p.x, p.y, 1 + Math.round(2 * s), s);
    }
  });
  // snow
  for (let i = 0; i < 40; i++) {
    const y = wrap(t * (16 + hash(i + 5) * 22) + hash(i + 40) * H, H + 6) - 3;
    const x = hash(i) * W + Math.sin(t * 0.8 + i * 1.7) * 14 - t * 4;
    px(
      g,
      "#ffffff",
      wrap(x, W),
      y,
      i % 3 === 0 ? 2 : 1,
      i % 3 === 0 ? 2 : 1,
      0.85,
    );
  }
}

function volcano(g: Ctx, t: number): void {
  glow(
    g,
    "#ff7a1a",
    CRATER.x,
    CRATER.y + 2,
    46,
    0.09 + 0.06 * Math.sin(t * 3.1),
  );
  // smoke from the crater
  for (let i = 0; i < 7; i++) {
    const u = wrap(t * 0.17 + i / 7, 1);
    const r = 3 + u * 10;
    glow(
      g,
      u < 0.3 ? "#6a2a1a" : "#2c2024",
      CRATER.x + u * 46 + Math.sin(u * 6 + i) * 5,
      CRATER.y - u * 78,
      r,
      (1 - u) * 0.34 * clamp01(u * 8),
    );
  }
  // an eruption every few seconds
  const period = 8.5;
  const k = wrap(t + 2, period);
  if (k < 1.5) {
    const n = Math.floor((t + 2) / period);
    if (k < 0.25)
      glow(g, "#ffd23a", CRATER.x, CRATER.y, 30, 0.25 * (1 - k / 0.25));
    for (let j = 0; j < 16; j++) {
      const vx = (hash(n * 31 + j) - 0.5) * 80;
      const vy = -(80 + hash(n * 31 + j + 50) * 70);
      const x = CRATER.x + vx * k;
      const y = CRATER.y + vy * k + 0.5 * 150 * k * k;
      px(g, j % 3 ? "#ffb02a" : "#ffe066", x, y, 2, 2, 1 - k / 1.5);
    }
  }
  // embers drifting up
  for (let i = 0; i < 34; i++) {
    const y = H - wrap(t * (16 + hash(i) * 30) + hash(i + 40) * H, H + 10);
    const x = hash(i + 80) * W + Math.sin(t * 1.3 + i) * 9;
    const a = clamp01(y / 120) * 0.9;
    px(g, i % 3 === 0 ? "#ffe066" : "#ff8a1a", x, y, 2, 2, a);
  }
  // the lava moving and bubbling
  for (let k2 = 0; k2 < 5; k2++) {
    px(
      g,
      "#ffd23a",
      wrap(t * (12 + k2 * 4) + k2 * 120, W + 90) - 90,
      296 + k2 * 5,
      80,
      2,
      0.2,
    );
  }
  for (let i = 0; i < 6; i++) {
    const period2 = 2.4 + hash(i) * 1.8;
    const u = wrap(t + hash(i + 9) * period2, period2) / period2;
    const x = 30 + hash(i + 20) * (W - 60);
    const y = 300 + hash(i + 30) * 16;
    if (u < 0.8) {
      glow(g, "#ffd23a", x, y, 1 + 3 * u, 0.85);
    } else if (u < 0.95) {
      const s = (u - 0.8) * 40;
      px(g, "#ffe066", x - s, y - s * 0.7, 1, 1);
      px(g, "#ffe066", x + s, y - s * 0.7, 1, 1);
      px(g, "#ffb02a", x, y - s, 1, 1);
    }
  }
}

/** A small fish: facing right when dir is 1. */
function fish(
  g: Ctx,
  x: number,
  y: number,
  dir: 1 | -1,
  col: string,
  t: number,
): void {
  const wag = Math.floor(t * 8 + x * 0.05) % 2;
  const c = shade(col, 0.85);
  const f = (dx: number, dy: number, w: number, h: number, cc = c): void =>
    px(g, cc, x + (dir > 0 ? dx : -dx - w + 1), y + dy, w, h);
  f(-4, 0, 8, 4);
  f(-3, -1, 5, 1);
  f(-8, 1 + wag, 3, 2);
  f(-3, 3, 6, 1, shade("#ffffff", 0.7));
  f(2, 1, 1, 1, "#001018");
}

function atlantis(g: Ctx, t: number): void {
  // shimmering light from the surface
  for (const x of [60, 220, 380, 500]) {
    const sway = Math.sin(t * 0.3 + x) * 10;
    g.globalAlpha = 0.025 + 0.025 * (0.5 + 0.5 * Math.sin(t * 0.8 + x));
    g.fillStyle = "#c8f6ff";
    g.beginPath();
    g.moveTo(x + sway, 0);
    g.lineTo(x + 40 + sway, 0);
    g.lineTo(x - 30 + sway * 1.6, H);
    g.lineTo(x - 90 + sway * 1.6, H);
    g.fill();
    g.globalAlpha = 1;
  }
  // schools of fish
  const schools: {
    y: number;
    dir: 1 | -1;
    speed: number;
    col: string;
    n: number;
    off: number;
  }[] = [
    { y: 88, dir: 1, speed: 26, col: "#ffb02a", n: 4, off: 0 },
    { y: 150, dir: -1, speed: 20, col: "#5df0ff", n: 3, off: 260 },
    { y: 230, dir: 1, speed: 32, col: "#ffe066", n: 3, off: 400 },
  ];
  for (const s of schools) {
    for (let i = 0; i < s.n; i++) {
      const base = wrap(s.off + t * s.speed - i * 15, W + 80) - 40;
      const x = s.dir > 0 ? base : W - base;
      const y = s.y + (i % 2) * 7 + Math.sin(t * 1.2 + i * 1.4 + s.off) * 4;
      fish(g, Math.round(x), Math.round(y), s.dir, s.col, t);
    }
  }
  // jellyfish
  for (let i = 0; i < 2; i++) {
    const x = 150 + i * 300 + Math.sin(t * 0.3 + i) * 30;
    const y = 100 + i * 70 + Math.sin(t * 0.5 + i * 2) * 25;
    const r = 8 + 2 * Math.sin(t * 2.2 + i);
    g.globalAlpha = 0.5;
    g.fillStyle = "#ff9aff";
    g.beginPath();
    g.arc(x, y, r, Math.PI, 0);
    g.fill();
    g.globalAlpha = 1;
    for (let k = -2; k <= 2; k++) {
      for (let j = 0; j < 9; j++) {
        px(
          g,
          "#ffc8ff",
          x + k * 3 + Math.sin(t * 2 + k + j * 0.5 + i) * 1.6,
          y + 1 + j,
          1,
          1,
          0.55 - j * 0.05,
        );
      }
    }
  }
  // bubbles rising
  for (let i = 0; i < 18; i++) {
    const y = H - wrap(t * (14 + hash(i) * 20) + hash(i + 40) * H, H + 12) + 4;
    const x = hash(i + 70) * W + Math.sin(t * 1.5 + i * 1.3) * 5;
    const r = 1 + (i % 3);
    px(g, "#bff3ff", x, y, r + 1, 1, 0.55);
    px(g, "#bff3ff", x, y + r, r + 1, 1, 0.55);
    px(g, "#bff3ff", x, y, 1, r + 1, 0.55);
    px(g, "#bff3ff", x + r, y, 1, r + 1, 0.55);
  }
  motes(g, t, 16, "#bff3ff", 0.4, 91, 10, H - 10, -3, 3);
}

function desert(g: Ctx, t: number): void {
  twinkle(g, t, DESERT_STARS);
  shootingStar(g, t, 15, 3);
  glow(g, "#fff3c0", 90, 60, 34, 0.06 + 0.025 * Math.sin(t * 0.9));
  // blown sand
  for (let i = 0; i < 16; i++) {
    const x = wrap(hash(i) * W + t * (70 + hash(i + 30) * 60), W + 50) - 25;
    const y = 250 + hash(i + 60) * 66 + Math.sin(t * 2.2 + i) * 2;
    px(g, shade("#e0b080", 1), x, y, 3 + Math.round(hash(i + 90) * 9), 1, 0.25);
  }
  // a tumbleweed rolling by
  const period = 17;
  const c = (t + 5) / period;
  const k = (c - Math.floor(c)) * 1.25;
  if (k < 1) {
    const x = -14 + k * (W + 28);
    const y = 300 - Math.abs(Math.sin(k * Math.PI * 13)) * 9;
    const ang = k * 60;
    const col = shade("#b08a5a", 0.9);
    for (let i = 0; i < 8; i++) {
      const th = ang + (i / 8) * Math.PI * 2;
      px(g, col, x + Math.cos(th) * 5, y + Math.sin(th) * 5, 2, 2);
    }
    px(g, col, x - 1, y - 1, 3, 3);
  }
  flyer(g, t, {
    period: 41,
    off: 20,
    y: 110,
    dir: -1,
    col: "#0a0614",
    kind: "bat",
    flap: 6,
    amp: 6,
    range: 30,
  });
}

function cyber(g: Ctx, t: number): void {
  // search lights sweeping the sky
  for (const [sx, ph] of [
    [60, 0],
    [500, 2],
  ] as const) {
    const a = -Math.PI / 2 + Math.sin(t * 0.45 + ph) * 0.55;
    g.globalAlpha = 0.07;
    g.fillStyle = "#aef4ff";
    g.beginPath();
    g.moveTo(sx, H);
    g.lineTo(sx + Math.cos(a - 0.06) * 340, H + Math.sin(a - 0.06) * 340);
    g.lineTo(sx + Math.cos(a + 0.06) * 340, H + Math.sin(a + 0.06) * 340);
    g.fill();
    g.globalAlpha = 1;
  }
  // neon signs, humming and now and then dropping out
  const drop = hash(Math.floor(t * 9)) < 0.05;
  const hum = 0.5 + 0.5 * Math.sin(t * 7);
  px(g, "#ff2ad4", 66, 36, 98, 41, drop ? 0 : 0.04 + 0.03 * hum);
  px(g, "#2af0ff", 396, 56, 78, 48, drop ? 0 : 0.03 + 0.02 * hum);
  if (drop) {
    for (const [x, y, w, h] of [
      [70, 40, 90, 3],
      [70, 70, 90, 3],
      [70, 40, 3, 33],
      [157, 40, 3, 33],
    ] as const)
      px(g, "#150834", x, y, w, h, 0.85);
  }
  // windows switching on and off
  for (let i = 0; i < 18; i++) {
    const wx =
      28 * Math.floor(hash(i) * 20) + 3 + 6 * Math.floor(hash(i + 7) * 4);
    const wy = 190 + Math.floor(hash(i + 13) * 9) * 10;
    if (Math.sin(t * (0.5 + hash(i + 20)) + hash(i + 30) * 6.28) > 0.25) {
      px(g, hash(i + 40) > 0.5 ? "#ff2ad4" : "#2af0ff", wx, wy, 3, 4, 0.9);
    }
  }
  // traffic: flying cars with lights
  const cars: { y: number; dir: 1 | -1; speed: number; off: number }[] = [
    { y: 96, dir: 1, speed: 46, off: 0 },
    { y: 128, dir: -1, speed: 74, off: 200 },
    { y: 160, dir: 1, speed: 58, off: 420 },
  ];
  for (const c of cars) {
    const base = wrap(c.off + t * c.speed, W + 120) - 60;
    const x = c.dir > 0 ? base : W - base;
    const y = c.y + Math.sin(t * 1.3 + c.off) * 2;
    px(g, "#2af0ff", x - 4 * c.dir, y + 2, 9, 1, 0.3);
    px(g, "#0a0a1e", x - 3, y, 7, 2);
    px(g, "#ffffff", x + (c.dir > 0 ? 3 : -3), y, 1, 1);
    if (Math.floor(t * 3 + c.off) % 2 === 0)
      px(g, "#ff3a2a", x + (c.dir > 0 ? -3 : 3), y, 1, 1);
  }
}

function mansion(g: Ctx, t: number): void {
  // lightning outside, twice in quick succession every ~11 seconds
  const m = wrap(t + 3, 11);
  const flash =
    m < 0.07
      ? 1
      : m < 0.14
        ? 0.15
        : m < 0.26
          ? 0.9
          : m < 0.5
            ? 0.9 * (1 - (m - 0.26) / 0.24)
            : 0;
  for (const wx of MANSION_WINDOWS) {
    if (flash > 0) {
      px(g, "#eef2ff", wx + 4, 64, 22, 142, flash * 0.55);
      px(g, "#eef2ff", wx + 30, 64, 22, 142, flash * 0.55);
      g.globalAlpha = flash * 0.55;
      g.fillStyle = "#eef2ff";
      g.beginPath();
      g.arc(wx + 28, 60, 24, Math.PI, 0);
      g.fill();
      g.globalAlpha = 1;
    }
    // rain running down the panes
    for (let i = 0; i < 7; i++) {
      const x = wx + 5 + hash(wx + i) * 46;
      const y =
        62 +
        wrap(t * (110 + hash(wx + i + 9) * 70) + hash(wx + i + 20) * 150, 140);
      px(g, "#cfd8ff", x, y, 1, 5, 0.35);
    }
  }
  if (flash > 0) px(g, "#c8d4ff", 0, 0, W, H, flash * 0.1);
  // candle flames
  MANSION_CANDLES.forEach((p, i) => {
    const h = 3 + Math.round(Math.sin(t * 11 + i * 2.1) * 0.7 + 0.6);
    glow(g, "#ffb02a", p.x + 1, p.y - 1, 15, 0.1 + 0.04 * Math.sin(t * 8 + i));
    px(g, "#ffb02a", p.x, p.y - h, 3, h);
    px(g, "#fff0a0", p.x + 1, p.y - h + 1, 1, h - 1);
  });
  // a ghost drifting by
  const gx = wrap(t * 9 + 120, W + 100) - 50;
  const gy = 150 + bob(t, 0.7, 18) + bob(t, 1.9, 3);
  const ga = 0.18 + 0.06 * Math.sin(t * 1.3);
  px(g, "#e8eaff", gx - 6, gy, 13, 12, ga);
  px(g, "#e8eaff", gx - 4, gy - 3, 9, 3, ga);
  for (let i = 0; i < 4; i++)
    px(
      g,
      "#e8eaff",
      gx - 6 + i * 4,
      gy + 12,
      3,
      2 + Math.floor(Math.sin(t * 3 + i) + 1),
      ga,
    );
  px(g, "#10101c", gx - 3, gy + 3, 2, 3, 0.6);
  px(g, "#10101c", gx + 2, gy + 3, 2, 3, 0.6);
  motes(g, t, 12, "#c8c0ff", 0.4, 51, 20, H - 20, -3, 2);
  flyer(g, t, {
    period: 27,
    off: 9,
    y: 56,
    dir: -1,
    col: "#05030a",
    kind: "bat",
    flap: 8,
    amp: 10,
    range: 30,
  });
}

function sky(g: Ctx, t: number): void {
  glow(g, "#fffbd0", 500, 60, 34, 0.07 + 0.03 * Math.sin(t * 1.1));
  // two layers of clouds sliding by at different speeds
  clouds(g, t, [
    { y: 44, s: 0.9, speed: 3, off: 30, col: "#ffffff", a: 0.55 },
    { y: 122, s: 0.8, speed: 4, off: 260, col: "#ffffff", a: 0.55 },
    { y: 240, s: 1, speed: 3.5, off: 100, col: "#ffffff", a: 0.55 },
    { y: 70, s: 1.4, speed: 9, off: 420, col: "#ffffff", a: 0.8 },
    { y: 168, s: 1.3, speed: 11, off: 80, col: "#ffffff", a: 0.8 },
    { y: 262, s: 1.5, speed: 8, off: 330, col: "#ffffff", a: 0.8 },
  ]);
  flock(g, t, {
    period: 30,
    off: 7,
    y: 70,
    dir: 1,
    col: shade("#243044", 1),
    s: 1,
  });
  flock(g, t, {
    period: 44,
    off: 25,
    y: 190,
    dir: -1,
    col: shade("#243044", 1),
    s: 1,
  });
  // turning rotors
  SKY_TURBINES.forEach((x, i) => {
    const ang = t * (0.9 + i * 0.12) + i * 1.3;
    for (let b = 0; b < 3; b++) {
      const th = ang + (b * Math.PI * 2) / 3;
      for (let d = 3; d <= TURBINE_BLADE; d += 2) {
        px(
          g,
          shade("#e8eef5", 0.8),
          x + 1 + Math.cos(th) * d,
          TURBINE_HUB_Y + Math.sin(th) * d,
          d < 14 ? 2 : 1,
          d < 14 ? 2 : 1,
        );
      }
    }
  });
  // a hot-air balloon
  const bx = wrap(t * 5 + 300, W + 80) - 40;
  const by = 110 + bob(t, 0.4, 6);
  glow(g, "#e8503a", bx, by, 8, 0.95);
  px(g, "#f4e8d0", bx - 1, by - 8, 3, 16, 0.9);
  px(g, "#6a4a2a", bx - 2, by + 13, 5, 3);
  px(g, "#6a4a2a", bx - 5, by + 7, 1, 6, 0.8);
  px(g, "#6a4a2a", bx + 5, by + 7, 1, 6, 0.8);
}

function matrix(g: Ctx, t: number): void {
  const COLS = 28;
  const TRAIL = 9;
  const GH = 9;
  for (let c = 0; c < COLS; c++) {
    const x = 4 + c * 20 + Math.floor(hash(c) * 8);
    const speed = 42 + hash(c + 100) * 80;
    const span = H + TRAIL * GH + 30;
    const head = wrap(t * speed + hash(c + 200) * span, span) - TRAIL * GH;
    for (let j = 0; j < TRAIL; j++) {
      const y = head - j * GH;
      if (y < -GH || y > H) continue;
      const seed = c * 131 + j * 17 + Math.floor(t * 7 + c);
      const a = j === 0 ? 1 : (1 - j / TRAIL) * 0.75;
      const col = j === 0 ? "#d8ffe0" : j < 3 ? "#4aff80" : "#1fae4a";
      // a glyph: three or four strokes picked from the seed
      px(g, col, x + Math.floor(hash(seed) * 3), y, 2, 1, a);
      px(
        g,
        col,
        x + 1,
        y + 2 + Math.floor(hash(seed + 1) * 2),
        1 + Math.floor(hash(seed + 2) * 3),
        1,
        a,
      );
      px(g, col, x + Math.floor(hash(seed + 3) * 4), y + 4, 1, 3, a);
      if (hash(seed + 4) > 0.5) px(g, col, x, y + 7, 3, 1, a);
    }
  }
  // a scanline creeping down and the odd glitch
  px(g, "#2aff7a", 0, wrap(t * 26, H), W, 1, 0.07);
  const gl = Math.floor(t * 8);
  if (hash(gl) > 0.93)
    px(
      g,
      "#2aff7a",
      0,
      20 + hash(gl + 1) * (H - 40),
      W,
      2 + Math.floor(hash(gl + 2) * 6),
      0.12,
    );
}

function space(g: Ctx, t: number): void {
  twinkle(g, t, SPACE_STARS);
  shootingStar(g, t, 17, 3);
  glow(
    g,
    "#6aa8ff",
    SPACE_PLANET.x,
    SPACE_PLANET.y,
    SPACE_PLANET.r + 14,
    0.05 + 0.02 * Math.sin(t * 0.8),
  );
  // a glint sweeping across the solar panels
  const gx = wrap(t * 50, W + 120) - 60;
  for (const px0 of [30, 210, 390]) {
    for (const y of [150, 208]) {
      const k = gx - px0;
      if (k > 0 && k < 90) px(g, "#cfe0ff", px0 + k, y, 3, 34, 0.35);
    }
  }
  // blinking beacons on the truss
  SPACE_BEACONS.forEach((p, i) => {
    const on = Math.floor(t * 1.4 + i * 0.5) % 3 === 0;
    px(g, on ? "#ff4040" : "#601818", p.x, p.y, 1, 1, on ? 1 : 0.6);
    if (on) glow(g, "#ff4040", p.x, p.y, 7, 0.14);
  });
  // a shuttle crossing
  const sx = wrap(t * 16 + 100, W + 120) - 60;
  const sy = 120 + bob(t, 0.5, 4);
  px(g, shade("#d8dce8", 0.8), sx - 6, sy, 12, 3);
  px(g, shade("#d8dce8", 0.8), sx + 6, sy + 1, 3, 1);
  px(g, shade("#9aa0b0", 0.8), sx - 2, sy - 2, 5, 2);
  px(g, "#58f0ff", sx - 9, sy + 1, 3, 1, 0.5 + 0.4 * Math.sin(t * 20));
  motes(g, t, 10, "#bcd0ff", 0.4, 301, 0, H, 2, 1);
}
function crystal(g: Ctx, t: number): void {
  CRYSTAL_CLUSTERS.forEach((c, i) => {
    const hue = CRYSTAL_HUES[c.hue];
    const a = 0.08 + 0.05 * Math.sin(t * 1.1 + i * 1.7);
    glow(
      g,
      hue,
      c.x,
      c.y === 0 ? c.h * 0.6 : c.y - c.h * 0.5,
      26 + c.h * 0.2,
      a,
    );
    // a sparkle that visits each cluster in turn
    const k = wrap(t * 0.45 + i * 0.37, 1);
    if (k < 0.3) {
      const sy = c.y === 0 ? c.h * 0.5 : c.y - c.h * 0.7;
      sparkle(
        g,
        c.x - 6 + Math.round(hash(i) * 12),
        sy,
        k < 0.15 ? 2 : 1,
        1 - k * 3,
        "#ffffff",
        shade(hue, 1),
      );
    }
  });
  // drips from the ceiling
  for (let i = 0; i < 5; i++) {
    const x = 40 + i * 110 + Math.round(hash(i) * 30);
    const u = wrap(t * 0.5 + hash(i + 9) * 3, 1.6);
    if (u < 0.8) px(g, "#9ac8ff", x, 20 + u * u * 250, 1, 2, 0.6);
  }
  motes(g, t, 22, "#d8a8ff", 0.5, 41, 20, H - 20, -3, 2);
  flyer(g, t, {
    period: 26,
    off: 7,
    y: 70,
    dir: -1,
    col: "#05030a",
    kind: "bat",
    flap: 8,
    amp: 10,
    range: 30,
  });
}
function dojo(g: Ctx, t: number): void {
  glow(
    g,
    "#fff0d0",
    DOJO_SUN.x,
    DOJO_SUN.y,
    DOJO_SUN.r + 12,
    0.07 + 0.03 * Math.sin(t),
  );
  clouds(g, t, [
    { y: 44, s: 1.2, speed: 4, off: 80, col: "#ffd8e0", a: 0.55 },
    { y: 120, s: 0.9, speed: 3, off: 380, col: "#e8c0e0", a: 0.5 },
  ]);
  flock(g, t, {
    period: 36,
    off: 9,
    y: 80,
    dir: 1,
    col: shade("#3a2230", 1),
    s: 1,
  });
  DOJO_LANTERNS.forEach((p, i) =>
    glow(
      g,
      "#ffd070",
      p.x + 1,
      p.y + 7,
      14,
      0.12 + 0.04 * Math.sin(t * 3 + i * 2),
    ),
  );
  // cherry blossom petals tumbling down on the wind
  for (let i = 0; i < 34; i++) {
    const u = wrap(t * (14 + hash(i) * 12) + hash(i + 40) * H, H + 20) - 10;
    const x = wrap(hash(i + 80) * W + t * 12 + Math.sin(t * 1.3 + i) * 14, W);
    const flip = Math.sin(t * 3 + i) > 0;
    px(
      g,
      i % 2 ? "#ffc0d4" : "#ffe0ea",
      x,
      u,
      flip ? 2 : 1,
      flip ? 1 : 2,
      0.85,
    );
  }
}
function candy(g: Ctx, t: number): void {
  clouds(g, t, [
    { y: 40, s: 1.3, speed: 4, off: 60, col: "#ffffff", a: 0.8 },
    { y: 100, s: 1, speed: 6, off: 300, col: "#ffd0f0", a: 0.7 },
    { y: 70, s: 0.8, speed: 8, off: 480, col: "#d0f0ff", a: 0.7 },
  ]);
  // sprinkles snowing down
  const cols = ["#ff3a8a", "#ffe040", "#40c8ff", "#7aff7a", "#ffffff"];
  for (let i = 0; i < 40; i++) {
    const y = wrap(t * (10 + hash(i) * 14) + hash(i + 50) * H, H + 10) - 5;
    const x = wrap(hash(i + 90) * W + Math.sin(t * 0.8 + i) * 8, W);
    const horiz = (i + Math.floor(t * 2)) % 2 === 0;
    px(g, cols[i % 5], x, y, horiz ? 3 : 1, horiz ? 1 : 3, 0.9);
  }
  // gummy balloons floating up
  for (let i = 0; i < 3; i++) {
    const x = 90 + i * 190 + Math.sin(t * 0.6 + i) * 8;
    const y = H + 20 - wrap(t * (9 + i * 3) + i * 90, H + 60);
    glow(g, cols[i], x, y, 6, 0.9);
    px(g, "#ffffff", x - 3, y - 3, 2, 2, 0.7);
    px(g, "#ffffff", x, y + 6, 1, 14, 0.5);
  }
  motes(g, t, 12, "#ffffff", 0.7, 21, 20, H - 20, -4, 3);
}
function tbilisoba(g: Ctx, t: number): void {
  twinkle(g, t, TBILISI_STARS, "#fff4d8");
  // festival lights, chasing red / white / gold
  const cols = ["#ff4a4a", "#fff4d8", "#ffc840"];
  TBILISI_BULBS.forEach((p, i) => {
    const on = 0.55 + 0.45 * Math.sin(t * 2.2 + i * 0.9);
    px(g, cols[i % 3], p.x, p.y, 2, 2, 0.5 + on * 0.5);
    glow(g, cols[i % 3], p.x + 1, p.y + 1, 7, 0.1 * on);
  });
  // lit windows, now and then one goes dark
  TBILISI_WINDOWS.forEach((p, i) => {
    const dark = hash(Math.floor(t / 3) + i * 7) > 0.85;
    if (!dark) px(g, "#ffc860", p.x, p.y, 4, 6, 0.85);
  });
  // steam rising from the bath domes
  TBILISI_DOMES.forEach((d, i) => {
    for (let j = 0; j < 4; j++) {
      const u = wrap(t * 0.35 + j * 0.25 + i * 0.13, 1);
      px(
        g,
        "#f0e8e0",
        d.x + Math.sin(u * 7 + j + i) * 5,
        d.y - 6 - u * 38,
        3 + Math.round(u * 3),
        2 + Math.round(u * 2),
        (1 - u) * 0.28,
      );
    }
  });
  // the flag over Narikala: white with a red cross, rippling
  for (let x = 0; x < 12; x++) {
    const wave = Math.round(Math.sin(t * 5 - x * 0.7) * (x / 6));
    px(g, "#f4f0e8", NARIKALA_FLAG.x + x, NARIKALA_FLAG.y - 12 + wave, 1, 8);
    if (x === 5 || x === 6)
      px(g, "#d02a2a", NARIKALA_FLAG.x + x, NARIKALA_FLAG.y - 12 + wave, 1, 8);
    px(g, "#d02a2a", NARIKALA_FLAG.x + x, NARIKALA_FLAG.y - 9 + wave, 1, 2);
  }
  // the cable car climbing to the ridge and sliding back
  px(g, "#1a1018", CABLE.x0, CABLE.y0, 1, 1);
  for (let i = 0; i <= 40; i++) {
    const u = i / 40;
    px(
      g,
      "#1a1018",
      CABLE.x0 + (CABLE.x1 - CABLE.x0) * u,
      CABLE.y0 + (CABLE.y1 - CABLE.y0) * u,
      1,
      1,
      0.5,
    );
  }
  const k = 0.5 - 0.5 * Math.cos(t * 0.18);
  const cx = CABLE.x0 + (CABLE.x1 - CABLE.x0) * k;
  const cy = CABLE.y0 + (CABLE.y1 - CABLE.y0) * k;
  px(g, "#c8402a", cx - 4, cy + 3, 9, 6);
  px(g, "#ffd070", cx - 2, cy + 5, 5, 2);
  px(g, "#1a1018", cx, cy, 1, 3);
  // a sky lantern or two drifting up
  for (let i = 0; i < 3; i++) {
    const x = 100 + i * 170 + Math.sin(t * 0.5 + i * 2) * 14;
    const y = 240 - wrap(t * 7 + i * 80, 280);
    glow(g, "#ffb050", x, y, 7, 0.22);
    px(g, "#ffc060", x - 2, y - 2, 5, 5, 0.9);
    px(g, "#ff8a30", x - 1, y + 3, 3, 1, 0.9);
  }
  // fireworks over the old town, one burst at a time
  for (let f = 0; f < 2; f++) {
    const period = 6.5;
    const c = (t + f * 3.1) / period;
    const n = Math.floor(c);
    const age = (c - n) * period;
    const bx = 60 + hash(n * 3 + f * 17) * 430;
    const by = 30 + hash(n * 3 + f * 17 + 1) * 40;
    const col = cols[(n + f) % 3];
    if (age < 0.5) {
      px(g, "#fff4d8", bx, by + (0.5 - age) * 90, 1, 3, 0.8);
    } else if (age < 2.3) {
      const u = (age - 0.5) / 1.8;
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * Math.PI * 2;
        const d = 6 + u * 26;
        px(
          g,
          col,
          bx + Math.cos(a) * d,
          by + Math.sin(a) * d + u * u * 10,
          2,
          2,
          (1 - u) * 0.9,
        );
      }
      glow(g, col, bx, by, 24, (1 - u) * 0.1);
    }
  }
  // falling autumn leaves
  const leaf = ["#d8602a", "#e8a030", "#b83a20", "#e8c850"];
  for (let i = 0; i < 24; i++) {
    const y = wrap(t * (12 + hash(i) * 12) + hash(i + 40) * H, H + 20) - 10;
    const x = wrap(
      hash(i + 80) * W + t * 9 + Math.sin(t * 1.6 + i * 1.4) * 16,
      W,
    );
    const flip = Math.sin(t * 3.2 + i) > 0;
    px(g, leaf[i % 4], x, y, flip ? 3 : 2, flip ? 2 : 3, 0.9);
  }
  flock(g, t, {
    period: 40,
    off: 11,
    y: 70,
    dir: -1,
    col: shade("#1a1018", 1),
    s: 1,
  });
}
const AMBIENT: Record<Theme, (g: Ctx, t: number) => void> = {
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
  sky,
  matrix,
  space,
  crystal,
  dojo,
  candy,
  tbilisoba,
};

/** Draws the moving scenery of a theme at time `t` (seconds). */
export function drawAmbient(g: Ctx, theme: Theme, t: number): void {
  AMBIENT[theme](g, t);
  g.globalAlpha = 1;
}
