import { describe, expect, it } from "vitest";
import { DECK_MIN, FRAME, MIN_SCALE, bestScale, computeLayout } from "../src/core/layout";
import { DEAD_ZONE, NO_DIR, Stick, stickDirection } from "../src/core/touch";
import { VIEW_H, VIEW_W } from "../src/game/config";

describe("stick direction", () => {
  const R = 50;
  it("ignores the dead zone", () => {
    expect(stickDirection(R * DEAD_ZONE * 0.9, 0, R, NO_DIR)).toEqual(NO_DIR);
  });
  it("reads the four straight directions", () => {
    expect(stickDirection(40, 0, R, NO_DIR)).toEqual({ dx: 1, dy: 0 });
    expect(stickDirection(-40, 2, R, NO_DIR)).toEqual({ dx: -1, dy: 0 });
    expect(stickDirection(1, -40, R, NO_DIR)).toEqual({ dx: 0, dy: -1 });
    expect(stickDirection(0, 40, R, NO_DIR)).toEqual({ dx: 0, dy: 1 });
  });
  it("reads diagonals at about 45 degrees", () => {
    expect(stickDirection(30, -30, R, NO_DIR)).toEqual({ dx: 1, dy: -1 });
  });
  it("hysteresis: an axis already on stays on a little longer than it takes to switch on", () => {
    // 35 degrees: dy is 0.57 of the distance... pick a spot between the stay and enter thresholds
    const v = { x: 40, y: 20 }; // dy / dist = 0.447
    expect(stickDirection(v.x, v.y, R, NO_DIR).dy).toBe(0);
    expect(stickDirection(v.x, v.y, R, { dx: 1, dy: 1 }).dy).toBe(1);
  });
});

describe("Stick", () => {
  it("a floating stick follows a thumb dragged far away, so turning back is quick", () => {
    const s = new Stick(40, true);
    s.down(100, 100);
    expect(s.move(140, 100)).toEqual({ dx: 1, dy: 0 });
    s.move(300, 100); // far right: the centre is dragged along (to within 1.5 radii)
    expect(s.ox).toBeGreaterThan(200);
    expect(s.move(210, 100).dx).toBe(-1); // a short move back already turns
  });
  it("a fixed stick keeps its centre and lifting resets", () => {
    const s = new Stick(40, false);
    s.down(100, 100, 100, 100);
    s.move(300, 100);
    expect(s.ox).toBe(100);
    expect(s.up()).toEqual(NO_DIR);
    expect(s.active).toBe(false);
    expect(s.move(150, 100)).toEqual(NO_DIR);
  });
});

describe("Stick bounds", () => {
  it("a floating stick never puts its centre outside its pad, even when dragged far", () => {
    const s = new Stick(40, true);
    s.bounds = { x0: 100, y0: 100, x1: 200, y1: 200 };
    s.down(30, 300); // lands outside: the centre is pulled to the pad
    expect(s.ox).toBe(100);
    expect(s.oy).toBe(200);
    s.move(900, 900);
    expect(s.ox).toBeLessThanOrEqual(200);
    expect(s.oy).toBeLessThanOrEqual(200);
  });
});

describe("layout", () => {
  it("scales in device pixels so sprites stay sharp", () => {
    expect(bestScale(840, 516, 2)).toBe(1.5);
    expect(bestScale(839, 516, 2)).toBe(1.0); // 1.5 does not fit: next is 1.0 (0.5 steps)
    expect(bestScale(500, 300, 1)).toBe(0); // smaller than 1x: not a whole-pixel fit
  });
  it.each([
    [1180, 820, 2],
    [1280, 800, 2],
    [1024, 768, 2],
    [1366, 1024, 2],
    [1920, 1200, 1],
    [1024, 526, 1],
    [1024, 480, 1],
  ])("%ix%i @%ix: the framed game is on top and the deck fills the rest", (w, h, dpr) => {
    const l = computeLayout(w, h, dpr, 1);
    expect(l.canvas.x).toBeGreaterThanOrEqual(FRAME - 0.01);
    expect(l.canvas.x + l.canvas.w).toBeLessThanOrEqual(w - FRAME + 0.01);
    expect(l.canvas.w).toBeCloseTo(VIEW_W * l.scale);
    expect(l.canvas.h).toBeCloseTo(VIEW_H * l.scale);
    // the deck starts below the frame and ends at the bottom of the screen
    expect(l.deck.y).toBeGreaterThanOrEqual(l.canvas.y + l.canvas.h + FRAME - 0.01);
    expect(l.deck.y + l.deck.h).toBeCloseTo(h);
    // three zones side by side, not overlapping
    expect(l.left.x + l.left.w).toBeLessThanOrEqual(l.center.x + 0.01);
    expect(l.center.x + l.center.w).toBeLessThanOrEqual(l.right.x + 0.01);
  });
  it("leaves the deck at least its minimum height where the screen allows", () => {
    for (const [w, h] of [[1180, 820], [1024, 768], [1366, 1024], [1280, 800]]) {
      expect(computeLayout(w, h, 2, 1).deck.h).toBeGreaterThanOrEqual(DECK_MIN - 0.01);
    }
  });
  it("keeps the deck small: the 16:10 iPad gets a game of about 1.9x and a deck near the minimum", () => {
    const l = computeLayout(1180, 820, 2);
    expect(l.scale).toBeGreaterThan(1.8);
    expect(l.deck.h).toBeLessThan(DECK_MIN * 1.25);
  });
  it("prefers a whole number of device pixels when the finer scale is barely bigger", () => {
    // 1.0 fits exactly at dpr 1 (availW / 560 = 1.0): no reason to go finer
    const l = computeLayout(560 + 2 * FRAME, 6 + 6 + 2 * FRAME + 344 + DECK_MIN, 1);
    expect(l.scale).toBe(1);
  });
  it("a short screen shrinks the game a little instead of losing the deck", () => {
    const l = computeLayout(1024, 480, 1);
    expect(l.scale).toBeLessThan(1);
    expect(l.scale).toBeGreaterThanOrEqual(MIN_SCALE);
    expect(l.deck.h).toBeGreaterThan(100);
  });
  it("respects the safe-area insets", () => {
    const l = computeLayout(1180, 820, 2, 1, { top: 0, right: 0, bottom: 20, left: 0 });
    expect(l.deck.y + l.deck.h).toBeCloseTo(800);
  });
});
