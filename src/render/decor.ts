import { TILE } from "../game/config";
import {
  DECOR_VARIANTS,
  TOP_DECOR,
  UNDER_DECOR,
  spriteKeyDecor,
  type TopDecor,
  type UnderDecor,
} from "./surfaces";

/**
 * Small pictures laid on the floors of a theme: things that sit on top of a floor (snow, moss, bones,
 * sprinkles...) and things that hang from its underside (vines, chains, icicles...). Each kind has
 * four variants so neighbouring tiles do not repeat, and some variants are deliberately sparse.
 *
 * Top sprites are 20x10 and drawn with their floor line on row 5 (5 px above the tile). Under sprites
 * are 20x12 and drawn from the bottom edge of the tile downwards.
 */
type Ctx = CanvasRenderingContext2D;
type Rand = () => number;

export const TOP_H = 10;
export const TOP_FLOOR_Y = 5;
export const UNDER_H = 12;

/** A tiny local PRNG: same seed, same pixels. */
function rng(seed: number): Rand {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const px = (g: Ctx, col: string, x: number, y: number, w = 1, h = 1): void => {
  g.fillStyle = col;
  g.fillRect(x, y, w, h);
};
const pick = <T>(r: Rand, list: readonly T[]): T =>
  list[Math.floor(r() * list.length)];
const int = (r: Rand, n: number): number => Math.floor(r() * n);

// ---- on top of the floor (floor line at y = 5) -------------------------------------------

const TOP: Record<TopDecor, (g: Ctx, r: Rand, v: number) => void> = {
  snow(g, r) {
    const ph = r() * 6;
    for (let x = 0; x < TILE; x++) {
      const bump = Math.max(
        0,
        Math.round(
          1.2 +
            1.1 * Math.sin(x * 0.55 + ph) +
            0.7 * Math.sin(x * 1.3 + ph * 2),
        ),
      );
      const top = 5 - Math.min(3, bump);
      const depth = 3 + (r() > 0.55 ? 1 : 0) + (x % 7 === 3 ? 1 : 0);
      for (let y = top; y < 5 + depth; y++)
        px(g, y === 5 + depth - 1 ? "#a9c9de" : "#f4fbff", x, y);
      px(g, "#ffffff", x, top);
    }
    for (let i = 0; i < 3; i++) px(g, "#ffffff", int(r, TILE), 3 + int(r, 3));
  },
  algae(g, r) {
    const cols = ["#1e6a3e", "#2f9a5a", "#4acb7a"];
    px(g, "#1e6a3e", 0, 5, TILE, 1);
    for (let x = 0; x < TILE; x++) {
      if (r() < 0.45) continue;
      const h = 1 + int(r, 4);
      const col = pick(r, cols);
      const lean = r() > 0.5 ? 1 : 0;
      for (let y = 0; y < h; y++) px(g, col, x + (y > 1 ? lean : 0), 4 - y);
      if (r() > 0.85) px(g, "#ffb0c8", x, 4 - h);
    }
  },
  sand(g, r) {
    const ph = r() * 6;
    for (let x = 0; x < TILE; x++) {
      const h = Math.max(0, Math.round(0.9 + 1.1 * Math.sin(x * 0.45 + ph)));
      for (let y = 0; y < h + 1; y++)
        px(g, y === h ? "#fff0b8" : "#e6c878", x, 5 - h + y);
    }
    for (let i = 0; i < 2; i++) px(g, "#a88858", int(r, TILE), 5 + int(r, 3));
    px(g, "#c4a052", int(r, TILE - 4), 4, 3, 1);
  },
  moss(g, r) {
    for (let x = 0; x < TILE; x++) {
      const h = 1 + int(r, 3);
      for (let y = 0; y < h; y++)
        px(g, y === 0 ? "#6fcf4a" : "#4a8a2a", x, 5 - h + y);
      px(g, "#3a6a22", x, 5 + (r() > 0.5 ? 1 : 0));
    }
    for (let i = 0; i < 2; i++)
      if (r() > 0.4)
        px(
          g,
          pick(r, ["#ffe04a", "#ffffff", "#ff9ac8"]),
          int(r, TILE),
          2 + int(r, 2),
        );
  },
  bones(g, r, v) {
    if (v === 3) return;
    const x = 2 + int(r, 10);
    if (v === 0) {
      // a skull
      px(g, "#e8e4d0", x, 2, 5, 3);
      px(g, "#e8e4d0", x + 1, 5, 3, 1);
      px(g, "#1a1618", x + 1, 3, 1, 1);
      px(g, "#1a1618", x + 3, 3, 1, 1);
    } else {
      // a long bone and a rib
      px(g, "#e8e4d0", x, 4, 7, 1);
      px(g, "#e8e4d0", x - 1, 3, 1, 1);
      px(g, "#e8e4d0", x - 1, 5, 1, 1);
      px(g, "#e8e4d0", x + 7, 3, 1, 1);
      px(g, "#e8e4d0", x + 7, 5, 1, 1);
      px(g, "#cfc8b0", x + 9, 3, 3, 2);
    }
  },
  ash(g, r) {
    for (let x = 0; x < TILE; x++) {
      const h = int(r, 3);
      for (let y = 0; y < h; y++)
        px(g, r() > 0.5 ? "#8a8088" : "#6a6068", x, 4 - y);
      if (r() > 0.93) px(g, "#ff7a1a", x, 4 - h);
    }
    px(g, "#4a4248", 0, 5, TILE, 1);
  },
  grass(g, r) {
    for (let x = 0; x < TILE; x++) {
      if (r() < 0.25) continue;
      const h = 1 + int(r, 4);
      for (let y = 0; y < h; y++)
        px(g, y === h - 1 ? "#7fd35a" : "#4fae3a", x, 4 - y);
    }
    for (let i = 0; i < 2; i++)
      if (r() > 0.55)
        px(
          g,
          pick(r, ["#ff5a5a", "#ffe04a", "#ffffff", "#c07aff"]),
          int(r, TILE),
          1 + int(r, 2),
        );
  },
  cactus(g, r, v) {
    if (v < 2) {
      const x = 3 + int(r, 11);
      px(g, "#3f8a3a", x, 0, 3, 5);
      px(g, "#6fcf4a", x, 0, 1, 5);
      px(g, "#3f8a3a", x - 2, 2, 2, 1);
      px(g, "#3f8a3a", x - 2, 1, 1, 2);
      px(g, "#3f8a3a", x + 3, 3, 2, 1);
      px(g, "#3f8a3a", x + 4, 2, 1, 2);
      if (v === 0) px(g, "#ff7ac0", x + 1, -1 + 1, 1, 1);
    } else {
      // dry scrub
      for (let i = 0; i < 4; i++) {
        const x = 2 + int(r, 16);
        px(g, "#c9a458", x, 3, 1, 2);
        px(g, "#a88848", x + 1, 4, 1, 1);
      }
    }
  },
  petals(g, r) {
    const cols = ["#ffb7d0", "#ff8fb5", "#fff0f5"];
    for (let k = 0; k < 3; k++) {
      const x = int(r, 17);
      px(g, pick(r, cols), x, 4, 2, 1);
      px(g, pick(r, cols), x + 1, 3 + int(r, 2), 1, 1);
      px(g, pick(r, cols), x - 1, 4, 1, 1);
    }
  },
  sprinkles(g, r) {
    const cols = [
      "#ff5a8a",
      "#5ad0ff",
      "#ffd23a",
      "#7be88a",
      "#c07aff",
      "#ffffff",
    ];
    for (let i = 0; i < 6; i++) {
      const x = int(r, 17);
      px(g, pick(r, cols), x, 3 + int(r, 3), 2, 1);
    }
    px(g, "#ff9ac8", 0, 5, TILE, 1);
  },
  shards(g, r) {
    const cols = [
      ["#7ff0ff", "#d8ffff"],
      ["#ff7ad8", "#ffd2f0"],
      ["#9a7aff", "#d8caff"],
      ["#ffd23a", "#fff3b0"],
    ] as const;
    for (let k = 0; k < 2 + int(r, 2); k++) {
      const x = 1 + int(r, 15);
      const h = 2 + int(r, 4);
      const [c1, c2] = pick(r, cols);
      for (let i = 0; i < h; i++) {
        px(
          g,
          c1,
          x - Math.floor((h - i) / 3),
          4 - i,
          1 + 2 * Math.floor((h - i) / 3),
          1,
        );
      }
      px(g, c2, x, 4 - h + 1, 1, 1);
    }
  },
  leaves(g, r) {
    const cols = ["#e8731a", "#c8301e", "#f2b81a", "#a85a1a"];
    for (let i = 0; i < 6; i++) {
      const x = int(r, 18);
      px(g, pick(r, cols), x, 3 + int(r, 3), 2, 1);
    }
    if (r() > 0.4) {
      const x = 2 + int(r, 14);
      px(g, "#d8451a", x, 2, 3, 2);
      px(g, "#8a2a10", x + 1, 4, 1, 1);
    }
  },
  rubble(g, r) {
    for (let i = 0; i < 2 + int(r, 2); i++) {
      const x = int(r, 16);
      const w = 2 + int(r, 3);
      px(g, "#6a6a76", x, 4 - 1, w, 2);
      px(g, "#9a9aa8", x, 3, w, 1);
    }
  },
  neon(g, r) {
    const col = "#2af0ff";
    g.globalAlpha = 0.25;
    px(g, col, 0, 3, TILE, 2);
    g.globalAlpha = 1;
    px(g, col, 0, 5, TILE, 1);
    px(g, "#ffffff", 0, 5, TILE, 1);
    const x = int(r, 12);
    px(g, "#ffffff", x, 4, 6, 1);
  },
  data(g, r) {
    g.globalAlpha = 0.3;
    px(g, "#2aff7a", 0, 3, TILE, 2);
    g.globalAlpha = 1;
    for (let x = 0; x < TILE;) {
      const len = 2 + int(r, 5);
      if (r() > 0.4)
        px(
          g,
          pick(r, ["#2aff7a", "#4aff80", "#d8ffe0"]),
          x,
          4 + (r() > 0.5 ? 1 : 0),
          len,
          1,
        );
      x += len + 1 + int(r, 2);
    }
  },
  runes(g, r) {
    for (let k = 0; k < 2; k++) {
      const x = 2 + k * 9 + int(r, 4);
      g.globalAlpha = 0.35;
      px(g, "#b05cff", x - 1, 6, 6, 6);
      g.globalAlpha = 1;
      const shape = int(r, 4);
      px(g, "#f0d0ff", x, 7, 1, 4);
      if (shape === 0) px(g, "#f0d0ff", x, 7, 4, 1);
      if (shape === 1) px(g, "#f0d0ff", x, 10, 4, 1);
      if (shape === 2) px(g, "#f0d0ff", x + 3, 7, 1, 4);
      if (shape === 3) px(g, "#f0d0ff", x, 8, 4, 1);
      px(g, "#f0d0ff", x + 2, 9, 1, 1);
    }
  },
  rug(g, r, v) {
    if (v === 3) return;
    px(g, "#8a1f2a", 0, 3, TILE, 2);
    px(g, "#d4a017", 0, 3, TILE, 1);
    px(g, "#5a0f18", 0, 4, TILE, 1);
    for (let x = 1; x < TILE; x += 4) px(g, "#e8c050", x, 4, 1, 1);
    px(g, "#d4a017", 0, 5, 1, 1);
    px(g, "#d4a017", TILE - 1, 5, 1, 1);
    if (r() > 0.5) px(g, "#d4a017", 0, 5, TILE, 0);
  },
};

// ---- hanging from the floor (tile bottom at y = 0) -------------------------------------------

const UNDER: Record<UnderDecor, (g: Ctx, r: Rand, v: number) => void> = {
  vines(g, r) {
    px(g, "#2a5a24", 0, 0, TILE, 1);
    for (let x = 1; x < TILE - 1; x += 2) {
      if (r() < 0.4) continue;
      const len = 2 + int(r, 8);
      for (let y = 0; y < len; y++)
        px(
          g,
          y % 3 === 2 ? "#5fd060" : "#2f8a3a",
          x + (y > 4 && y % 2 ? 1 : 0),
          1 + y,
        );
      px(g, "#7fe070", x + 1, len);
    }
  },
  chains(g, r, v) {
    if (v === 3) return;
    for (let k = 0; k < 1 + int(r, 2); k++) {
      const x = 3 + int(r, 14);
      const len = 4 + int(r, 6);
      for (let y = 0; y < len; y++) {
        px(g, y % 2 ? "#5a5a66" : "#9a9aa8", x, 1 + y, 1 + (y % 2), 1);
      }
      px(g, "#9a9aa8", x - 1, len + 1, 3, 1);
      px(g, "#5a5a66", x - 1, len + 2, 3, 1);
    }
  },
  webs(g, _r, v) {
    const col = "rgba(214, 210, 232, 0.7)";
    const left = v % 2 === 0;
    for (let i = 0; i <= 6; i++) {
      const x = left ? i : TILE - 1 - i;
      px(g, col, x, 1 + Math.round(i * 0.9), 1, 1);
      px(g, col, left ? 0 : TILE - 1, 1 + i, 1, 1);
      px(
        g,
        col,
        left ? Math.round(i * 0.9) : TILE - 1 - Math.round(i * 0.9),
        1 + Math.round(i * 0.5),
        1,
        1,
      );
    }
    px(g, col, left ? 3 : TILE - 4, 3, 1, 1);
    if (v === 1) {
      px(g, "#8a8aa0", left ? 6 : TILE - 7, 1, 1, 6);
      px(g, "#1a1618", left ? 5 : TILE - 8, 7, 3, 2);
    }
  },
  drips(g, r) {
    for (let k = 0; k < 2 + int(r, 2); k++) {
      const x = 2 + int(r, 16);
      const len = 2 + int(r, 5);
      px(g, "#ff6a00", x, 0, 1, len);
      px(g, "#ffb02a", x - (r() > 0.5 ? 1 : 0), len, 2, 2);
      px(g, "#ffe066", x, len, 1, 1);
    }
  },
  icicles(g, r) {
    for (let x = 1; x < TILE - 1; x += 3 + int(r, 2)) {
      const len = 3 + int(r, 7);
      for (let y = 0; y < len; y++) {
        const w = Math.max(1, 3 - Math.floor((y * 3) / len));
        px(g, "#cfeaff", x - Math.floor(w / 2), y, w, 1);
      }
      px(g, "#ffffff", x, 0, 1, Math.min(3, len));
    }
  },
  garland(g, r) {
    // A string of bunting between two points: red, white and gold flags, with a few small lights.
    const cols = ["#c8102e", "#f4f4f4", "#f2b81a", "#c8102e"];
    const sag = 2 + int(r, 2);
    for (let x = 0; x < TILE; x++) {
      const y = Math.round(Math.sin((x / (TILE - 1)) * Math.PI) * sag);
      px(g, "#3a2a1c", x, y, 1, 1);
      if (x % 4 === 1) {
        const c = cols[(x + int(r, 4)) % cols.length];
        px(g, c, x, y + 1, 3, 1);
        px(g, c, x + (x % 8 === 1 ? 0 : 1), y + 2, 1, 1);
        px(g, c, x, y + 2, 2, 1);
        px(g, c, x + 1, y + 3, 1, 1);
      }
    }
    for (let k = 0; k < 2; k++)
      px(g, "#fff3b0", 2 + int(r, 16), 1 + int(r, 3), 1, 1);
  },
  stalactites(g, r) {
    for (let x = 1; x < TILE - 1; x += 3 + int(r, 3)) {
      const len = 3 + int(r, 7);
      for (let y = 0; y < len; y++) {
        const w = Math.max(1, 4 - Math.floor((y * 4) / len));
        px(g, y % 2 ? "#5a5468" : "#6a647a", x - Math.floor(w / 2), y, w, 1);
      }
      if (r() > 0.5)
        px(g, pick(r, ["#7ff0ff", "#ff7ad8", "#ffd23a"]), x, len - 1, 1, 1);
    }
  },
  wires(g, r, v) {
    for (let k = 0; k < 2 + int(r, 2); k++) {
      const x = 2 + int(r, 15);
      const len = 3 + int(r, 7);
      for (let y = 0; y < len; y++)
        px(g, "#1a1f26", x + (y > len / 2 ? 1 : 0), y, 1, 1);
      px(g, "#4a5360", x + 1 - (len % 2), len, 2, 1);
      if (v % 2 === 0) px(g, "#2af0ff", x + 1 - (len % 2), len + 1, 1, 1);
    }
  },
  syrup(g, r) {
    for (let x = 1; x < TILE - 1; x += 3 + int(r, 3)) {
      const len = 2 + int(r, 6);
      px(g, "#8a4a1a", x, 0, 2, len);
      px(g, "#c97a3a", x - 1, len, 4, 2);
      px(g, "#ffd8a0", x, len, 1, 1);
    }
  },
  lanterns(g, r, v) {
    if (v === 3) return;
    const x = 4 + int(r, 10);
    px(g, "#3a2a1c", x + 2, 0, 1, 3);
    px(g, "#d83a3a", x, 3, 5, 5);
    px(g, "#ffcf70", x + 1, 4, 3, 3);
    px(g, "#f4d4a0", x, 3, 5, 1);
    px(g, "#f4d4a0", x, 7, 5, 1);
    px(g, "#8a1a1a", x + 2, 8, 1, 2);
    if (v === 0) {
      // a second, smaller one
      px(g, "#3a2a1c", x + 9, 0, 1, 2);
      px(g, "#d83a3a", x + 8, 2, 3, 4);
      px(g, "#ffcf70", x + 9, 3, 1, 2);
    }
  },
};

// ---- registration ------------------------------------------------------------------------

function draw(w: number, h: number, fn: (g: Ctx) => void): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;
  g.imageSmoothingEnabled = false;
  fn(g);
  return c;
}

/** All floor-decoration sprites, keyed by `spriteKeyDecor`. */
export function buildDecorSprites(): Map<string, HTMLCanvasElement> {
  const out = new Map<string, HTMLCanvasElement>();
  let seed = 4000;
  for (const name of TOP_DECOR) {
    for (let v = 0; v < DECOR_VARIANTS; v++, seed += 17) {
      out.set(
        spriteKeyDecor(name, v),
        draw(TILE, TOP_H, (g) => TOP[name](g, rng(seed), v)),
      );
    }
  }
  for (const name of UNDER_DECOR) {
    for (let v = 0; v < DECOR_VARIANTS; v++, seed += 17) {
      out.set(
        spriteKeyDecor(name, v),
        draw(TILE, UNDER_H, (g) => UNDER[name](g, rng(seed), v)),
      );
    }
  }
  return out;
}
