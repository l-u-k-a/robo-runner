import { describe, expect, it } from "vitest";
import {
  MENU_MAX_STEP,
  MENU_MIN_STEP,
  menuLayout,
} from "../src/render/menuLayout";
import { VIEW_H } from "../src/game/config";

// The title menu is laid out between these two lines (see Renderer.drawTitle).
const TOP = 150;
const BOTTOM = VIEW_H - 40;

describe("menu layout", () => {
  it("keeps the comfortable spacing when there is room", () => {
    const L = menuLayout(4, TOP, BOTTOM);
    expect(L.step).toBe(MENU_MAX_STEP);
    expect(L.font).toBe(15);
  });

  it("tightens as entries are added, never getting looser", () => {
    let prev = Infinity;
    for (let n = 1; n <= 12; n++) {
      const L = menuLayout(n, TOP, BOTTOM);
      expect(L.step).toBeLessThanOrEqual(prev);
      expect(L.step).toBeLessThanOrEqual(MENU_MAX_STEP);
      expect(L.step).toBeGreaterThanOrEqual(MENU_MIN_STEP);
      expect(L.font).toBeLessThanOrEqual(L.step);
      expect(L.bar).toBeLessThan(L.step);
      prev = L.step;
    }
  });

  it("fits every possible title menu above the hint line", () => {
    // Continue, start, level select, endless, options, credits, fullscreen, install: at most 8.
    for (let n = 1; n <= 8; n++) {
      const L = menuLayout(n, TOP, BOTTOM);
      const lastRowEnd = TOP + (n - 1) * L.step + L.font;
      expect(lastRowEnd, `${n} rows`).toBeLessThanOrEqual(BOTTOM);
    }
  });

  it("copes with no room at all", () => {
    expect(menuLayout(5, 300, 290).step).toBe(MENU_MIN_STEP);
    expect(menuLayout(0, TOP, BOTTOM).step).toBe(MENU_MAX_STEP);
  });
});
