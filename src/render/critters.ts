import { COLS, ROWS, TILE } from "../game/config";
import type { Theme, Tile } from "../game/types";

/**
 * Floor critters: tiny decorative animals that potter about on long stretches
 * of floor. They are pure decoration: a function of the level and the clock, no
 * state, no collision. When the hero comes close they hop and flee a little.
 */

type Ctx = CanvasRenderingContext2D;

interface Species {
  /** Right-facing pixel rows; '.' is transparent. */
  rows: string[];
  pal: Record<string, string>;
}

export const SPECIES: Record<Theme, Species> = {
  temple: {
    // scarab
    rows: ["..bbbb..", ".bBbbbb.", ".bbbbbb.", "k.k..k.k"],
    pal: { b: "#2a6a8a", B: "#6ad0e8", k: "#101820" },
  },
  ruins: {
    // lizard
    rows: [".....gge", "g.gggggg", ".ggggggg", "..d..d.d"],
    pal: { g: "#6aa83a", d: "#3a6a24", e: "#101010" },
  },
  fortress: {
    // rat
    rows: ["....rr..", ".rrrrrrr", "prrrrrre", "..r..r.."],
    pal: { r: "#8a7a6a", p: "#e8a0a0", e: "#101010" },
  },
  crypt: {
    // spider
    rows: [".k.kk.k.", "kkkkkkkk", "k.e..e.k"],
    pal: { k: "#1a1a22", e: "#d03030" },
  },
  sanctum: {
    // rune wisp
    rows: ["..vvvv..", ".vvwwvv.", ".vvwwvv.", "..v..v.."],
    pal: { v: "#b890ff", w: "#ffffff" },
  },
  jungle: {
    // frog
    rows: [".ee..ee.", ".gggggg.", "gggggggg", "d.gddg.d"],
    pal: { g: "#5ac03a", d: "#2a7a20", e: "#f4f4d0" },
  },
  ice: {
    // penguin
    rows: [".kkk..", "kkkko.", "kwwwk.", "kwwwk.", ".o.o.."],
    pal: { k: "#1a2230", w: "#f4f4ff", o: "#f0a020" },
  },
  volcano: {
    // salamander
    rows: ["......oo", "o.oooooy", ".oyooyoo", "..d..d.d"],
    pal: { o: "#f06a20", y: "#ffd040", d: "#8a2a10" },
  },
  atlantis: {
    // crab
    rows: ["r.....r.", "rr.rr.rr", ".rrrrrr.", "r.r..r.r"],
    pal: { r: "#e0503a" },
  },
  desert: {
    // scorpion
    rows: ["tt......", "t.tttttt", "..ttttte", ".t.t.t.t"],
    pal: { t: "#c89a50", e: "#201008" },
  },
  cyber: {
    // robot bug
    rows: ["..gggg..", ".gcccg..", "gggggggg", ".k.kk.k."],
    pal: { g: "#7a8a9c", c: "#40f0ff", k: "#2a3038" },
  },
  mansion: {
    // mouse
    rows: ["...pp...", "..gggg..", "pgggggge", "..g..g.."],
    pal: { g: "#a0a0b0", p: "#f0a8b8", e: "#101010" },
  },
  sky: {
    // ladybug
    rows: ["..rrrr..", ".rkrrkr.", ".rrkkrr.", "k.k..k.k"],
    pal: { r: "#e03030", k: "#181818" },
  },
  matrix: {
    // glitch bug
    rows: ["g.gggg.g", ".gdgdgg.", "gggggggg", ".g.gg.g."],
    pal: { g: "#33ff66", d: "#043a14" },
  },
  space: {
    // tiny alien
    rows: ["a.....a.", ".a.aa.a.", ".gggggg.", "gewggewg", ".g.gg.g."],
    pal: { g: "#7af070", a: "#d0ffd0", e: "#101010", w: "#7af070" },
  },
  crystal: {
    // crystal beetle
    rows: ["..cc....", ".cCcccc.", "ccccccc.", ".k.k.k.k"],
    pal: { c: "#58d0f0", C: "#e8ffff", k: "#20304a" },
  },
  dojo: {
    // cat
    rows: ["..o.o...", "..ooo..o", ".oooooo.", ".oooooo.", ".w.w.w.w"],
    pal: { o: "#e8903a", w: "#f4e8d0" },
  },
  candy: {
    // gummy bear
    rows: [".r.rr.r.", ".rrrrrr.", "..rrrr..", ".rrrrrr.", ".rr..rr."],
    pal: { r: "#ff5a78" },
  },
  tbilisoba: {
    // pigeon
    rows: ["....gg..", "..gggggy", "gggbbbg.", ".gbbbg..", "..y.y..."],
    pal: { g: "#8a94a8", b: "#b8c0d0", y: "#e8a040" },
  },
};

export interface Critter {
  /** Left and right limits of its wander, in pixels. */
  min: number;
  max: number;
  /** Pixel row of the floor it stands on (the top of the tile). */
  floorY: number;
  phase: number;
  speed: number;
}

export interface CritterWorld {
  tileAt(x: number, y: number): Tile;
  pitAt(x: number, y: number): unknown;
  hero: { x: number; y: number; alive: boolean };
}

const MAX_CRITTERS = 6;
const MIN_RUN = 4;
/** How close the hero must be (in tiles) to startle a critter. */
export const STARTLE_RANGE = 3;

function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++)
    h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

const solid = (t: Tile): boolean => t === "ground" || t === "stone";

/** Picks the stretches of open floor critters live on. Deterministic per level. */
export function planCritters(tiles: Tile[][], seedText: string): Critter[] {
  let s = hashStr(seedText) || 1;
  const rand = (): number => {
    s ^= s << 13;
    s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5;
    s >>>= 0;
    return s / 4294967296;
  };
  const runs: { y: number; x0: number; x1: number }[] = [];
  for (let y = 1; y < ROWS; y++) {
    let x = 0;
    while (x < COLS) {
      const ok = (cx: number): boolean =>
        solid(tiles[y][cx]) && tiles[y - 1][cx] === "empty";
      if (!ok(x)) {
        x++;
        continue;
      }
      const x0 = x;
      while (x < COLS && ok(x)) x++;
      if (x - x0 >= MIN_RUN) runs.push({ y, x0, x1: x - 1 });
    }
  }
  // Fisher-Yates with the seeded generator, so each level picks different spots.
  for (let i = runs.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [runs[i], runs[j]] = [runs[j], runs[i]];
  }
  const out: Critter[] = [];
  for (const r of runs) {
    const n = r.x1 - r.x0 + 1 >= 10 ? 2 : 1;
    for (let k = 0; k < n && out.length < MAX_CRITTERS; k++) {
      out.push({
        min: r.x0 * TILE + 3,
        max: (r.x1 + 1) * TILE - 3,
        floorY: r.y * TILE,
        phase: rand() * 100,
        speed: 0.25 + rand() * 0.35,
      });
    }
    if (out.length >= MAX_CRITTERS) break;
  }
  return out;
}

/** Where a critter is at time `t`: a slow back-and-forth walk with pauses. Returns x of its centre and direction. */
export function critterPose(
  c: Critter,
  t: number,
): { x: number; face: 1 | -1; walking: boolean } {
  const mid = (c.min + c.max) / 2;
  const span = Math.min(30, (c.max - c.min) / 2 - 4);
  const a = t * c.speed + c.phase;
  const wave = Math.sin(a);
  // Flatten the ends of the wave so it rests for a moment before turning.
  const eased = Math.max(-1, Math.min(1, wave * 1.6));
  const vel = Math.cos(a) * (Math.abs(wave * 1.6) < 1 ? 1 : 0);
  return {
    x: mid + eased * span,
    face: Math.cos(a) >= 0 ? 1 : -1,
    walking: vel !== 0,
  };
}

function drawSprite(
  g: Ctx,
  sp: Species,
  cx: number,
  bottom: number,
  face: 1 | -1,
  lift: number,
): void {
  const h = sp.rows.length;
  const w = sp.rows[0].length;
  const left = Math.round(cx - w / 2);
  const top = Math.round(bottom - h - lift);
  for (let ry = 0; ry < h; ry++) {
    const row = sp.rows[ry];
    let rx = 0;
    while (rx < w) {
      const ch = row[rx];
      if (ch === "." || ch === undefined) {
        rx++;
        continue;
      }
      let end = rx;
      while (end + 1 < w && row[end + 1] === ch) end++;
      const x0 = face === 1 ? rx : w - 1 - end;
      g.fillStyle = sp.pal[ch] ?? "#fff";
      g.fillRect(left + x0, top + ry, end - rx + 1, 1);
      rx = end + 1;
    }
  }
}

/** Draws the level's critters. `t` is the (possibly frozen) animation clock. */
export function drawCritters(
  g: Ctx,
  world: CritterWorld,
  plan: Critter[],
  theme: Theme,
  t: number,
): void {
  const sp = SPECIES[theme];
  for (const c of plan) {
    const p = critterPose(c, t);
    const tx = Math.floor(p.x / TILE);
    const ty = Math.round(c.floorY / TILE);
    if (!solid(world.tileAt(tx, ty)) || world.pitAt(tx, ty)) continue;
    if (world.tileAt(tx, ty - 1) !== "empty") continue;
    const hx = world.hero.x + 0.5;
    const hy = world.hero.y + 0.5;
    const dx = hx - p.x / TILE;
    const dy = hy - (ty - 0.5);
    const scared = world.hero.alive && Math.hypot(dx, dy) < STARTLE_RANGE;
    let face = p.face;
    let lift = 0;
    let x = p.x;
    if (scared) {
      face = dx > 0 ? -1 : 1;
      lift = Math.abs(Math.sin(t * 16 + c.phase)) * 3;
      x = Math.max(c.min, Math.min(c.max, x + face * 3));
    } else if (p.walking) {
      lift = Math.sin(t * 9 + c.phase) > 0.6 ? 1 : 0;
    }
    drawSprite(g, sp, x, c.floorY, face, lift);
    if (scared) {
      const top = c.floorY - sp.rows.length - 7;
      g.fillStyle = "#ffe060";
      g.fillRect(Math.round(x), top, 1, 3);
      g.fillRect(Math.round(x), top + 4, 1, 1);
    }
  }
}
