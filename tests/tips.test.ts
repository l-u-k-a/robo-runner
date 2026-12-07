import { describe, expect, it } from "vitest";
import { parseLevel } from "../src/game/level";
import { LEVEL_DEFS } from "../src/levels/all";
import {
  DEFAULT_TIPS,
  TOOL_TIPS,
  loadTips,
  newToolsIn,
  saveTips,
  tutorialStep,
  type TipsSeen,
} from "../src/core/tips";
import { ALL_TOOLS } from "../src/core/debug";

const memory = (): Pick<Storage, "getItem" | "setItem"> & {
  data: Record<string, string>;
} => {
  const data: Record<string, string> = {};
  return {
    data,
    getItem: (k) => data[k] ?? null,
    setItem: (k, v) => void (data[k] = v),
  };
};

describe("tips: saved help", () => {
  it("defaults to nothing seen, and survives a round trip", () => {
    const m = memory();
    expect(loadTips(m)).toEqual(DEFAULT_TIPS);
    const t: TipsSeen = { tutorial: true, tools: ["bomb", "glue"] };
    saveTips(t, m);
    expect(loadTips(m)).toEqual(t);
  });
  it("ignores garbage", () => {
    const m = memory();
    m.setItem("robo-runner.tips", "{not json");
    expect(loadTips(m)).toEqual(DEFAULT_TIPS);
    m.setItem(
      "robo-runner.tips",
      JSON.stringify({ tutorial: "yes", tools: ["bomb", "nope", "bomb", 3] }),
    );
    expect(loadTips(m)).toEqual({ tutorial: false, tools: ["bomb"] });
  });
  it("every tool has a card of at most three short lines", () => {
    for (const k of ALL_TOOLS) {
      const tip = TOOL_TIPS[k];
      expect(tip.title.length, k).toBeGreaterThan(2);
      expect(tip.lines.length, k).toBeLessThanOrEqual(3);
      for (const l of tip.lines)
        expect(l.length, `${k}: ${l}`).toBeLessThanOrEqual(36);
    }
  });
});

describe("tips: new tools", () => {
  it("lists tools of a level that were not seen yet, once seen they are gone", () => {
    const level = parseLevel(
      LEVEL_DEFS.find((d) => d.map.join("").includes("S"))!,
    );
    const fresh = newToolsIn(level, DEFAULT_TIPS);
    expect(fresh.length).toBeGreaterThan(0);
    expect(newToolsIn(level, { tutorial: false, tools: fresh })).toEqual([]);
  });
  it("level 1 has no tools, so the tutorial has no cards to compete with", () => {
    expect(newToolsIn(parseLevel(LEVEL_DEFS[0]), DEFAULT_TIPS)).toEqual([]);
  });
});

describe("tips: tutorial steps", () => {
  const f = { travelled: 0, digs: 0, coins: 0, doorOpen: false };
  it("goes move, dig, gold, escape", () => {
    expect(tutorialStep(f).id).toBe("move");
    expect(tutorialStep({ ...f, travelled: 5 }).id).toBe("dig");
    expect(tutorialStep({ ...f, travelled: 5, digs: 1 }).id).toBe("gold");
    expect(
      tutorialStep({ ...f, travelled: 5, digs: 1, coins: 3, doorOpen: true })
        .id,
    ).toBe("escape");
  });
  it("the open portal always wins, even if the player skipped digging", () => {
    expect(tutorialStep({ ...f, doorOpen: true }).id).toBe("escape");
  });
  it("hint lines fit the hint box", () => {
    for (const s of [
      f,
      { ...f, travelled: 5 },
      { ...f, travelled: 5, digs: 1 },
      { ...f, doorOpen: true },
    ]) {
      for (const l of tutorialStep(s).lines)
        expect(l.length).toBeLessThanOrEqual(46);
    }
  });
});

describe("tips: touch wording", () => {
  it("tool cards say TAP TOOL instead of SPACE on touch", async () => {
    const { toolTipLines } = await import("../src/core/tips");
    for (const k of ALL_TOOLS) {
      expect(toolTipLines(k, false)[0]).toMatch(/^Press SPACE/);
      expect(toolTipLines(k, true)[0]).toMatch(/^Tap TOOL/);
      expect(toolTipLines(k, true)).toHaveLength(TOOL_TIPS[k].lines.length);
    }
  });
  it("the tutorial has touch lines of the same shape and no key names", () => {
    const f = { travelled: 0, digs: 0, coins: 0, doorOpen: false };
    for (const s of [f, { ...f, travelled: 5 }]) {
      const keys = tutorialStep(s, false);
      const touch = tutorialStep(s, true);
      expect(touch.id).toBe(keys.id);
      expect(touch.lines.join(" ")).not.toMatch(/arrow|Z digs|\bA \/ D\b/i);
      for (const l of touch.lines) expect(l.length).toBeLessThanOrEqual(46);
    }
  });
});
