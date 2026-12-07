import type { ParsedLevel, ToolKind } from "../game/types";

/**
 * First-time help: a short tutorial on level 1 and a card explaining each tool the first time a
 * level contains it. What has been shown is remembered in the browser (not scores, just help).
 */
export interface TipsSeen {
  /** The level 1 tutorial has been completed. */
  tutorial: boolean;
  /** Tools whose card has been dismissed. */
  tools: ToolKind[];
}

export const DEFAULT_TIPS: TipsSeen = { tutorial: false, tools: [] };
const KEY = "robo-runner.tips";
const ALL_KINDS: ToolKind[] = [
  "shock",
  "decoy",
  "emp",
  "boots",
  "smoke",
  "glue",
  "bomb",
];

type ReadStore = Pick<Storage, "getItem">;
type WriteStore = Pick<Storage, "setItem">;

export function loadTips(store?: ReadStore): TipsSeen {
  try {
    const raw = (store ?? window.localStorage).getItem(KEY);
    if (!raw) return { ...DEFAULT_TIPS, tools: [] };
    const p = JSON.parse(raw) as Partial<TipsSeen>;
    const tools = Array.isArray(p.tools)
      ? p.tools.filter((k): k is ToolKind => ALL_KINDS.includes(k as ToolKind))
      : [];
    return { tutorial: p.tutorial === true, tools: [...new Set(tools)] };
  } catch {
    return { ...DEFAULT_TIPS, tools: [] };
  }
}

export function saveTips(t: TipsSeen, store?: WriteStore): void {
  try {
    (store ?? window.localStorage).setItem(KEY, JSON.stringify(t));
  } catch {
    // Storage unavailable: the tips simply show again next time.
  }
}

export interface ToolTip {
  title: string;
  lines: string[];
}

/** What each tool does, in a few short lines (kept in step with the README tool table). */
export const TOOL_TIPS: Record<ToolKind, ToolTip> = {
  shock: {
    title: "SHOCK TRAP",
    lines: [
      "Press SPACE to lay it on the floor.",
      "A guard that steps on it is",
      "stunned for 5 seconds.",
    ],
  },
  decoy: {
    title: "DECOY HOLOGRAM",
    lines: [
      "Press SPACE to place a fake you.",
      "Guards that can see it chase it",
      "instead of you for 6 seconds.",
    ],
  },
  emp: {
    title: "EMP PULSE",
    lines: [
      "Press SPACE to send out a pulse.",
      "Every guard within 5 tiles",
      "freezes for 3 seconds.",
    ],
  },
  boots: {
    title: "OVERCLOCK BOOTS",
    lines: [
      "Press SPACE to switch them on.",
      "You run 50% faster and your",
      "laser digs faster for 8 seconds.",
    ],
  },
  smoke: {
    title: "SMOKE BOMB",
    lines: [
      "Press SPACE to pop it.",
      "Guards nearby cough and freeze,",
      "and you cannot be caught for 4 s.",
    ],
  },
  glue: {
    title: "GLUE",
    lines: [
      "Press SPACE to spill a puddle.",
      "Guards crossing it crawl at a",
      "third of their speed. You do not.",
    ],
  },
  bomb: {
    title: "BOMB",
    lines: [
      "Press SPACE to light it, then RUN.",
      "It explodes after 2.5 seconds,",
      "blasting guards and floor (and you).",
    ],
  },
};

/** The card text, with "Press SPACE" turned into "Tap TOOL" on touch devices. */
export function toolTipLines(kind: ToolKind, touch: boolean): string[] {
  const lines = TOOL_TIPS[kind].lines;
  return touch ? lines.map((l) => l.replace(/^Press SPACE/, "Tap TOOL")) : lines;
}

/** Tools in this level that the player has not met yet, in a fixed order. */
export function newToolsIn(level: ParsedLevel, seen: TipsSeen): ToolKind[] {
  const here = new Set(level.items.map((i) => i.kind));
  return ALL_KINDS.filter((k) => here.has(k) && !seen.tools.includes(k));
}

// ---- the level 1 tutorial ----------------------------------------------------------------

export interface TutorialFacts {
  /** Tiles the hero has walked or climbed so far. */
  travelled: number;
  /** Pits dug by the hero. */
  digs: number;
  /** The exit portal is open (every coin collected). */
  doorOpen: boolean;
  /** Coins collected so far. */
  coins: number;
}

export interface TutorialStep {
  id: "move" | "dig" | "gold" | "escape";
  lines: string[];
}

/** The hint to show right now; the steps follow each other as the player does what they ask. */
export function tutorialStep(f: TutorialFacts, touch = false): TutorialStep {
  if (f.doorOpen)
    return {
      id: "escape",
      lines: ["THE PORTAL IS OPEN!", "Run to it to escape."],
    };
  if (f.travelled < 3)
    return {
      id: "move",
      lines: touch
        ? ["MOVE: drag the stick in the pad.", "Drag up or down on a ladder to climb."]
        : ["MOVE: arrow keys or A / D.", "Climb ladders with UP / DOWN."],
    };
  if (f.digs < 1)
    return {
      id: "dig",
      lines: [
        touch
          ? "DIG: tap DIG, next to where you stand."
          : "DIG: Z digs down-left, X digs down-right.",
        "Guards fall in pits. Stay out of their reach!",
      ],
    };
  return {
    id: "gold",
    lines: [
      "COLLECT ALL THE GOLD ($).",
      "When it is all yours, the exit portal opens.",
    ],
  };
}
