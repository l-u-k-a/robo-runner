import { describe, expect, it } from "vitest";
import { THEMES as ALL_THEMES, type Theme } from "../src/game/types";
import { LEVEL_DEFS } from "../src/levels/all";
import { drawAmbient } from "../src/render/ambient";
import {
  DECOR_VARIANTS,
  THEME_SURFACE,
  TOP_DECOR,
  UNDER_DECOR,
  isUnderDecor,
  spriteKeyDecor,
} from "../src/render/surfaces";
import {
  CRATER,
  SCENE_H,
  SCENE_W,
  SANCTUM_GEARS,
  starPositions,
} from "../src/render/scenery";

const THEMES: readonly Theme[] = ALL_THEMES;

/** A canvas that records every call, so the moving scenery can be checked without a browser. */
function fakeCtx() {
  const calls: string[] = [];
  const problems: string[] = [];
  let alpha = 1;
  const store: Record<string, unknown> = {};
  const ctx = new Proxy(store, {
    get(target, prop: string) {
      if (prop in target) return target[prop];
      return (...args: unknown[]) => {
        calls.push(
          `${prop}(${args.map((a) => (typeof a === "number" ? Math.round(a * 100) / 100 : String(a))).join(",")})@${alpha}`,
        );
        for (const a of args)
          if (typeof a === "number" && !Number.isFinite(a))
            problems.push(`${prop} got ${a}`);
      };
    },
    set(target, prop: string, value) {
      target[prop] = value;
      if (prop === "globalAlpha") {
        alpha = value as number;
        if (!(alpha >= 0 && alpha <= 1)) problems.push(`globalAlpha ${alpha}`);
      }
      if (
        prop === "fillStyle" &&
        (typeof value !== "string" || value.includes("NaN"))
      )
        problems.push(`fillStyle ${String(value)}`);
      return true;
    },
  }) as unknown as CanvasRenderingContext2D;
  return { ctx, calls, problems, alpha: () => alpha };
}

const frame = (theme: Theme, t: number) => {
  const f = fakeCtx();
  drawAmbient(f.ctx, theme, t);
  return f;
};

describe("moving scenery", () => {
  it("every theme has some", () => {
    for (const theme of THEMES)
      expect(frame(theme, 7.3).calls.length, theme).toBeGreaterThan(10);
  });

  it("every level's theme is covered", () => {
    for (const d of LEVEL_DEFS)
      expect(() => frame(d.theme, 1), d.theme).not.toThrow();
  });

  for (const theme of THEMES) {
    describe(theme, () => {
      it("never produces NaN, an invalid alpha or a stray alpha, over a minute of play", () => {
        for (let t = 0; t <= 60; t += 0.37) {
          const f = frame(theme, t);
          expect(f.problems, `t=${t}`).toEqual([]);
          expect(f.alpha(), `t=${t} alpha left on`).toBe(1);
        }
      });

      it("is a pure function of time", () => {
        expect(frame(theme, 12.4).calls).toEqual(frame(theme, 12.4).calls);
      });

      it("actually moves", () => {
        let changed = 0;
        for (const t of [1.1, 5.7, 20.3, 33.9]) {
          if (
            frame(theme, t).calls.join("|") !==
            frame(theme, t + 0.4).calls.join("|")
          )
            changed++;
        }
        expect(changed).toBeGreaterThanOrEqual(3);
      });

      it("stays within a drawing budget (a frame is 16 ms)", () => {
        let worst = 0;
        for (let t = 0; t < 40; t += 0.5)
          worst = Math.max(worst, frame(theme, t).calls.length);
        expect(worst).toBeLessThan(3500);
      });
    });
  }

  it("starts fresh after a long session (time wraps cleanly, no drift into NaN)", () => {
    for (const theme of THEMES) {
      const f = frame(theme, 3 * 3600 + 0.123);
      expect(f.problems, theme).toEqual([]);
    }
  });
});

describe("scenery positions", () => {
  it("star fields keep their counts and stay on screen", () => {
    const stars = starPositions(13, 70, 120);
    expect(stars).toHaveLength(70);
    for (const s of stars) {
      expect(s.x).toBeGreaterThanOrEqual(0);
      expect(s.x).toBeLessThan(SCENE_W);
      expect(s.y).toBeLessThan(120);
    }
    expect(starPositions(13, 70, 120)).toEqual(stars);
  });

  it("the crater and the gears are inside the scene", () => {
    expect(CRATER.x).toBeLessThan(SCENE_W);
    expect(CRATER.y).toBeLessThan(SCENE_H);
    for (const gear of SANCTUM_GEARS) {
      expect(gear.x - gear.r).toBeGreaterThan(-20);
      expect(gear.x + gear.r).toBeLessThan(SCENE_W + 20);
    }
  });
});

describe("floor decorations", () => {
  it("every theme has at least one decoration, from the known lists, none twice", () => {
    for (const t of THEMES) {
      const list = THEME_SURFACE[t].decor ?? [];
      expect(list.length, t).toBeGreaterThan(0);
      expect(new Set(list).size, t).toBe(list.length);
      for (const d of list) {
        expect(
          [...TOP_DECOR, ...UNDER_DECOR] as string[],
          `${t}: ${d}`,
        ).toContain(d);
      }
    }
  });
  it("the old favourites are still there", () => {
    expect(THEME_SURFACE.ice.decor).toContain("snow");
    expect(THEME_SURFACE.jungle.decor).toContain("vines");
    expect(THEME_SURFACE.atlantis.decor).toContain("algae");
  });
  it("top and under decorations are told apart", () => {
    for (const d of TOP_DECOR) expect(isUnderDecor(d)).toBe(false);
    for (const d of UNDER_DECOR) expect(isUnderDecor(d)).toBe(true);
  });
  it("sprite keys wrap into the available variants, including negative numbers", () => {
    const keys = new Set<string>();
    for (let v = -9; v < 40; v++) keys.add(spriteKeyDecor("snow", v));
    expect(keys.size).toBe(DECOR_VARIANTS);
    expect(spriteKeyDecor("vines", -1)).toBe(
      `decor.vines.${DECOR_VARIANTS - 1}`,
    );
  });
});
