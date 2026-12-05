import { ROWS, TILE, VIEW_W } from "../game/config";
import { rng } from "./sprites";

/**
 * Positions shared by the still backgrounds (`backgrounds.ts`) and the moving scenery layer
 * (`ambient.ts`), so a torch drawn in one has its flame animated by the other. Change a position
 * here and both follow.
 */
export const SCENE_W = VIEW_W;
export const SCENE_H = ROWS * TILE;

export interface Point {
  x: number;
  y: number;
}

/** Star positions. The seeds, counts and heights match the star loops in `backgrounds.ts`. */
export function starPositions(
  seed: number,
  count: number,
  maxY: number,
): Point[] {
  const r = rng(seed);
  const out: Point[] = [];
  for (let i = 0; i < count; i++)
    out.push({ x: Math.floor(r() * SCENE_W), y: Math.floor(r() * maxY) });
  return out;
}

export const FORTRESS_STARS = starPositions(13, 70, 120);
export const SANCTUM_STARS = starPositions(77, 50, SCENE_H);
export const ICE_STARS = starPositions(22, 60, 150);
export const DESERT_STARS = starPositions(45, 90, 170);

/** Wall torches: the stick is drawn into the background, the flame is animated. */
export const FORTRESS_TORCHES: Point[] = [60, 180, 300, 420, 540].map((x) => ({
  x,
  y: 130,
}));
export const CRYPT_TORCHES: Point[] = [80, 230, 380, 530].map((x) => ({
  x,
  y: 180,
}));

/** Floating candles in the mansion (same random stream as the original background). */
export const MANSION_CANDLES: Point[] = (() => {
  const r = rng(71);
  const out: Point[] = [];
  for (let i = 0; i < 8; i++) {
    const x = 20 + Math.floor(r() * (SCENE_W - 40));
    const y = 120 + Math.floor(r() * 160);
    out.push({ x, y });
  }
  return out;
})();
/** The three arched windows of the mansion (left edge of each). */
export const MANSION_WINDOWS = [50, 190, 330];

/** Wind turbines on the sky level: pole x, rotor hub at (x + 1, 179). */
export const SKY_TURBINES = [190, 360, 560];
export const TURBINE_HUB_Y = 179;
export const TURBINE_BLADE = 23;

/** The cogs of the sanctum: centre, radius, colour, spin in radians per second. */
export const SANCTUM_GEARS = [
  { x: 100, y: 120, r: 60, col: "#3a1a5a", spin: 0.18 },
  { x: 210, y: 200, r: 36, col: "#4a2470", spin: -0.3 },
  { x: 430, y: 110, r: 70, col: "#3a1a5a", spin: -0.15 },
  { x: 520, y: 230, r: 40, col: "#4a2470", spin: 0.27 },
  { x: 330, y: 270, r: 30, col: "#5a2a80", spin: -0.36 },
];

/** Ice theme: crystal peaks (x, height from the floor) and the icicles along the ceiling. */
export const ICE_CRYSTALS: [number, number][] = [
  [70, 110],
  [190, 80],
  [360, 130],
  [480, 90],
  [550, 120],
];
export const ICE_ICICLE_XS: number[] = (() => {
  const out: number[] = [];
  for (let x = 6; x < SCENE_W; x += 22) out.push(x);
  return out;
})();
export const iceIcicleLength = (x: number): number => 20 + ((x * 7) % 30);

/** Volcano crater mouth and jungle waterfall, for the smoke, sparks and falling water. */
export const CRATER = { x: 310, y: 84 };
export const WATERFALL = { x: 410, y: 60, w: 26, h: 260 };

// ---- space station, crystal mine, dojo, candy land, Tbilisoba -------------------------------
export const SPACE_STARS = starPositions(311, 90, SCENE_H);
/** The planet outside the viewport. */
export const SPACE_PLANET = { x: 440, y: 96, r: 52 };
/** Beacon lights along the station's truss. */
export const SPACE_BEACONS: Point[] = [60, 150, 240, 330, 420, 510].map(
  (x) => ({ x, y: 197 }),
);
/** Glowing crystal clusters of the mine (base centre, height, hue index). */
export const CRYSTAL_CLUSTERS: {
  x: number;
  y: number;
  h: number;
  hue: number;
}[] = [
  { x: 40, y: 320, h: 70, hue: 0 },
  { x: 130, y: 320, h: 46, hue: 1 },
  { x: 250, y: 320, h: 84, hue: 2 },
  { x: 370, y: 320, h: 54, hue: 0 },
  { x: 470, y: 320, h: 76, hue: 1 },
  { x: 540, y: 320, h: 40, hue: 2 },
  { x: 90, y: 0, h: 60, hue: 1 },
  { x: 300, y: 0, h: 44, hue: 0 },
  { x: 500, y: 0, h: 66, hue: 2 },
];
export const CRYSTAL_HUES = ["#58d0f0", "#e060ff", "#60ffa8"] as const;
/** Hanging paper lanterns of the dojo. */
export const DOJO_LANTERNS: Point[] = [
  { x: 40, y: 150 },
  { x: 170, y: 120 },
  { x: 300, y: 160 },
  { x: 420, y: 130 },
  { x: 530, y: 160 },
];
export const DOJO_SUN = { x: 330, y: 92, r: 40 };
/** Tbilisoba: swags of festival lights, baths with steam, lit windows, flag and cable car. */
export const TBILISI_SWAGS = [
  { x0: 0, x1: 190, y: 96, sag: 18 },
  { x0: 190, x1: 380, y: 96, sag: 22 },
  { x0: 380, x1: 560, y: 96, sag: 16 },
  { x0: 20, x1: 270, y: 168, sag: 24 },
  { x0: 270, x1: 540, y: 168, sag: 20 },
];
/** Light bulbs along a swag, i = 0..n-1. */
export const swagPoint = (
  s: (typeof TBILISI_SWAGS)[number],
  u: number,
): Point => ({
  x: s.x0 + (s.x1 - s.x0) * u,
  y: s.y + Math.sin(u * Math.PI) * s.sag,
});
export const TBILISI_BULBS: Point[] = TBILISI_SWAGS.flatMap((s) =>
  Array.from({ length: 9 }, (_, i) => swagPoint(s, (i + 0.5) / 9)),
);
/** The sulfur-bath domes (centre x, top y, radius). */
export const TBILISI_DOMES = [
  { x: 60, y: 252, r: 22 },
  { x: 118, y: 258, r: 16 },
  { x: 168, y: 254, r: 20 },
];
export const TBILISI_WINDOWS: Point[] = (() => {
  const r = rng(402);
  const out: Point[] = [];
  for (let i = 0; i < 16; i++)
    out.push({ x: 230 + Math.floor(r() * 310), y: 200 + Math.floor(r() * 90) });
  return out;
})();
export const TBILISI_STARS = starPositions(331, 36, 80);
export const NARIKALA_FLAG = { x: 480, y: 112 };
/** Cable car line: from the river bank up to the ridge. */
export const CABLE = { x0: 330, y0: 300, x1: 500, y1: 130 };
