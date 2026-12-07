import { VIEW_H, VIEW_W } from "../game/config";

/**
 * Where the game and its touch controls go on a tablet (landscape). Pure, so it is unit-tested.
 *
 * Three arrangements are tried and the one that lets the game be drawn biggest wins (ties prefer the
 * earlier one):
 *  - sides: controls in columns left and right of the game
 *  - below: the game on top, a band of controls underneath
 *  - overlay: the game fills the screen and the controls float over its bottom corners
 * The scale is counted in device pixels (k / dpr), so a 1.5x scale on a 2x screen still gives every
 * sprite pixel a whole number of device pixels and stays sharp.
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
  mode: "sides" | "below" | "overlay";
  /** CSS pixels per game pixel. */
  scale: number;
  canvas: Rect;
  /** The two control areas (the left one holds the stick unless left-handed). */
  left: Rect;
  right: Rect;
}

/** Comfortable size of one control area, in CSS pixels, at control size 1. */
export const CONTROL_SIDE = 170;
export const CONTROL_BAND = 150;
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
  const side = CONTROL_SIDE * size;
  const band = CONTROL_BAND * size;

  const sides = bestScale(w - 2 * side, h, dpr);
  const below = bestScale(w, h - band, dpr);
  const over = bestScale(w, h, dpr) || 1;

  const place = (s: number, top: number, usableH: number): Rect => ({
    x: x0 + (w - VIEW_W * s) / 2,
    y: y0 + top + (usableH - VIEW_H * s) / 2,
    w: VIEW_W * s,
    h: VIEW_H * s,
  });

  // Controls outside the game are preferred, unless that would shrink the game a lot.
  const best = Math.max(sides, below);
  const outside = best > 0 && best >= over * 0.7;
  if (outside && sides >= below) {
    const canvas = place(sides, 0, h);
    return {
      mode: "sides",
      scale: sides,
      canvas,
      left: { x: x0, y: y0, w: canvas.x - x0, h },
      right: { x: canvas.x + canvas.w, y: y0, w: x0 + w - (canvas.x + canvas.w), h },
    };
  }
  if (outside) {
    const canvas = place(below, 0, h - band);
    const top = canvas.y + canvas.h;
    const bandH = y0 + h - top;
    return {
      mode: "below",
      scale: below,
      canvas,
      left: { x: x0, y: top, w: w / 2, h: bandH },
      right: { x: x0 + w / 2, y: top, w: w / 2, h: bandH },
    };
  }
  const canvas = place(over, 0, h);
  const zone = Math.min(side * 1.2, w / 3);
  return {
    mode: "overlay",
    scale: over,
    canvas,
    left: { x: x0, y: y0 + h - band * 1.3, w: zone, h: band * 1.3 },
    right: { x: x0 + w - zone, y: y0 + h - band * 1.3, w: zone, h: band * 1.3 },
  };
}
