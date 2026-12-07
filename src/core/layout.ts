import { VIEW_H, VIEW_W } from "../game/config";

/**
 * Where the game and its touch controls go on a tablet (landscape). Pure, so it is unit-tested.
 *
 * The game sits in its frame at the top, as big as it can be while leaving room for the control deck
 * underneath (stick on one side, buttons on the other, pause in the middle). Whatever height is left
 * over goes to the deck, which is kept small. The scale prefers a whole number of device pixels per
 * sprite pixel (k / dpr), which is the sharpest, unless a finer scale makes the game clearly bigger.
 * On screens too small, the game shrinks a little (never below MIN_SCALE) rather than losing its deck.
 */
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface Insets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}
export interface Layout {
  /** CSS pixels per game pixel. */
  scale: number;
  /** The game picture (inside its frame). */
  canvas: Rect;
  /** The control deck under the frame: full width, down to the bottom of the screen. */
  deck: Rect;
  /** Stick side, button side and the strip between them. */
  left: Rect;
  right: Rect;
  center: Rect;
}

/** Frame thickness around the picture (padding, border and its outer ring), in CSS pixels. */
export const FRAME = 18;
/** Gaps above and between the frame and the deck. */
export const TOP = 6;
export const GAP = 6;
/** The deck is never made shorter than this (at control size 1), unless the screen is tiny. */
export const DECK_MIN = 110;
export const MIN_SCALE = 0.6;
const NO_INSETS: Insets = { top: 0, right: 0, bottom: 0, left: 0 };

/** Largest scale (a multiple of 1/dpr, at least 1) whose game fits in w x h, or 0 if even 1 does not. */
export function bestScale(w: number, h: number, dpr: number): number {
  const fit = Math.min(w / VIEW_W, h / VIEW_H);
  const d = Math.max(1, dpr);
  const s = Math.floor(fit * d + 1e-6) / d;
  return s >= 1 ? s : 0;
}

export function computeLayout(
  vw: number,
  vh: number,
  dpr = 1,
  size = 1,
  insets: Insets = NO_INSETS,
): Layout {
  const x0 = insets.left;
  const y0 = insets.top;
  const w = Math.max(0, vw - insets.left - insets.right);
  const h = Math.max(0, vh - insets.top - insets.bottom);
  const deckMin = Math.min(DECK_MIN * size, h * 0.3);

  const availW = w - 2 * FRAME;
  const availH = h - TOP - GAP - 2 * FRAME - deckMin;
  // A whole number of device pixels per sprite pixel is the crispest, but if a finer scale (steps of
  // 0.05) makes the game 12% or more bigger, the bigger game wins: the deck stays small.
  const fit = Math.min(availW / VIEW_W, availH / VIEW_H);
  const loose = Math.floor(fit * 20 + 1e-6) / 20;
  const crisp = bestScale(availW, availH, dpr);
  const scale = crisp >= 1 && crisp >= loose * 0.88 ? crisp : Math.max(MIN_SCALE, loose);

  const cw = VIEW_W * scale;
  const ch = VIEW_H * scale;
  const canvas: Rect = { x: x0 + (w - cw) / 2, y: y0 + TOP + FRAME, w: cw, h: ch };
  const deckY = canvas.y + ch + FRAME + GAP;
  const deck: Rect = { x: x0, y: deckY, w, h: Math.max(0, y0 + h - deckY) };
  const zoneW = w * 0.4;
  return {
    scale,
    canvas,
    deck,
    left: { x: deck.x, y: deck.y, w: zoneW, h: deck.h },
    right: { x: deck.x + w - zoneW, y: deck.y, w: zoneW, h: deck.h },
    center: { x: deck.x + zoneW, y: deck.y, w: w - 2 * zoneW, h: deck.h },
  };
}
