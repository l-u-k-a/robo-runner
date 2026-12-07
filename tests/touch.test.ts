import { describe, expect, it } from "vitest";
import { CONTROL_BAND, CONTROL_SIDE, bestScale, computeLayout } from "../src/core/layout";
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

describe("layout", () => {
  it("scales in device pixels so sprites stay sharp", () => {
    expect(bestScale(900, 700, 2) * 2).toBe(Math.floor(bestScale(900, 700, 2) * 2));
    expect(bestScale(840, 516, 2)).toBe(1.5);
    expect(bestScale(839, 516, 2)).toBe(1.0); // 1.5 does not fit: next is 1.0 (0.5 steps)
    expect(bestScale(500, 300, 1)).toBe(0); // smaller than 1x: not playable here
  });
  it.each([
    [1180, 820, 2],
    [1280, 800, 2],
    [1024, 768, 2],
    [1366, 1024, 2],
    [1920, 1200, 1],
    [900, 500, 2],
  ])("%ix%i @%ix: the game fits on screen and the controls do not overlap it (unless overlay)", (w, h, dpr) => {
    const l = computeLayout(w, h, dpr, 1);
    expect(l.canvas.x).toBeGreaterThanOrEqual(0);
    expect(l.canvas.y).toBeGreaterThanOrEqual(0);
    expect(l.canvas.x + l.canvas.w).toBeLessThanOrEqual(w + 0.01);
    expect(l.canvas.y + l.canvas.h).toBeLessThanOrEqual(h + 0.01);
    expect(l.canvas.w).toBeCloseTo(VIEW_W * l.scale);
    expect(l.canvas.h).toBeCloseTo(VIEW_H * l.scale);
    if (l.mode === "sides") {
      expect(l.left.w).toBeGreaterThanOrEqual(CONTROL_SIDE - 0.01);
      expect(l.right.w).toBeGreaterThanOrEqual(CONTROL_SIDE - 0.01);
    }
    if (l.mode === "below") expect(l.left.h).toBeGreaterThanOrEqual(CONTROL_BAND - 0.01);
  });
  it("picks sides on a wide tablet and below on a 4:3 one", () => {
    expect(computeLayout(1280, 800, 2).mode).toBe("sides");
    expect(computeLayout(1024, 768, 2).mode).toBe("below");
  });
  it("falls back to overlay when the screen is small", () => {
    expect(computeLayout(700, 400, 2).mode).toBe("overlay");
  });
  it("respects the safe-area insets", () => {
    const l = computeLayout(1180, 820, 2, 1, { top: 0, right: 0, bottom: 20, left: 0 });
    expect(l.canvas.y + l.canvas.h).toBeLessThanOrEqual(800.01);
  });
});
