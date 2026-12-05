import { describe, expect, it } from "vitest";
import { COLS, ROWS, TILE } from "../src/game/config";
import { THEMES, type Tile } from "../src/game/types";
import {
  STARTLE_RANGE,
  SPECIES,
  critterPose,
  drawCritters,
  planCritters,
  type CritterWorld,
} from "../src/render/critters";

const emptyTiles = (): Tile[][] =>
  Array.from({ length: ROWS }, () => Array<Tile>(COLS).fill("empty"));

/** One long floor on row 10, a short one (3 cells) on row 6 and a floor with a ladder on top on row 3. */
function map(): Tile[][] {
  const t = emptyTiles();
  for (let x = 0; x < COLS; x++) t[10][x] = "ground";
  for (let x = 2; x < 5; x++) t[6][x] = "ground";
  for (let x = 0; x < COLS; x++) t[3][x] = "stone";
  for (let x = 0; x < COLS; x++) t[2][x] = "ladder";
  return t;
}

/** A canvas that only counts rectangles. */
function fakeCtx() {
  const rects: { x: number; y: number }[] = [];
  const g = {
    fillStyle: "",
    fillRect: (x: number, y: number) => rects.push({ x, y }),
  };
  return { g: g as unknown as CanvasRenderingContext2D, rects };
}

const worldOf = (
  tiles: Tile[][],
  hero = { x: 0, y: 0, alive: true },
  pits: Set<string> = new Set(),
): CritterWorld => ({
  tileAt: (x, y) => tiles[y]?.[x] ?? "stone",
  pitAt: (x, y) => (pits.has(`${x},${y}`) ? {} : undefined),
  hero,
});

describe("floor critters", () => {
  it("only live on open floor at least four cells long, at most six, and the plan is repeatable", () => {
    const tiles = map();
    const plan = planCritters(tiles, "ice:Glacier");
    expect(plan.length).toBeGreaterThan(0);
    expect(plan.length).toBeLessThanOrEqual(6);
    expect(planCritters(tiles, "ice:Glacier")).toEqual(plan);
    for (const c of plan) {
      expect(c.floorY).toBe(10 * TILE); // not the 3-cell floor, not the one under a ladder
      expect(c.min).toBeGreaterThanOrEqual(0);
      expect(c.max).toBeLessThanOrEqual(COLS * TILE);
    }
  });
  it("different levels pick different spots", () => {
    const tiles = emptyTiles();
    for (const row of [4, 8, 12])
      for (let x = 0; x < COLS; x++) tiles[row][x] = "ground";
    const a = JSON.stringify(planCritters(tiles, "a"));
    const b = JSON.stringify(planCritters(tiles, "b"));
    expect(a).not.toEqual(b);
  });
  it("a critter stays inside its stretch of floor, whatever the time", () => {
    const [c] = planCritters(map(), "x");
    for (let t = 0; t < 200; t += 0.37) {
      const p = critterPose(c, t);
      expect(p.x).toBeGreaterThanOrEqual(c.min);
      expect(p.x).toBeLessThanOrEqual(c.max);
    }
  });
  it("every theme has a rectangular species sprite", () => {
    for (const t of THEMES) {
      const sp = SPECIES[t];
      expect(sp, t).toBeDefined();
      const w = sp.rows[0].length;
      for (const r of sp.rows) expect(r.length, t).toBe(w);
      for (const ch of sp.rows.join(""))
        if (ch !== ".") expect(sp.pal[ch], `${t}: ${ch}`).toBeDefined();
    }
  });
  it("draws something, nothing over a pit, and a '!' when the hero is close", () => {
    const tiles = map();
    const plan = planCritters(tiles, "y");
    const far = fakeCtx();
    drawCritters(
      far.g,
      worldOf(tiles, { x: 27, y: 2, alive: true }),
      plan,
      "jungle",
      5,
    );
    expect(far.rects.length).toBeGreaterThan(0);

    const pits = new Set<string>();
    for (let x = 0; x < COLS; x++) pits.add(`${x},10`);
    const none = fakeCtx();
    drawCritters(
      none.g,
      worldOf(tiles, { x: 27, y: 2, alive: true }, pits),
      plan,
      "jungle",
      5,
    );
    expect(none.rects.length).toBe(0);

    // put the hero right next to the first critter
    const p = critterPose(plan[0], 5);
    const near = fakeCtx();
    drawCritters(
      near.g,
      worldOf(tiles, { x: p.x / TILE - 0.5, y: 9, alive: true }),
      plan,
      "jungle",
      5,
    );
    expect(near.rects.length).toBeGreaterThan(far.rects.length);
    expect(STARTLE_RANGE).toBeGreaterThan(1);
  });
});
