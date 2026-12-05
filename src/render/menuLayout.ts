/** Largest row height (pixels) and font size of a menu: used when there is plenty of room. */
export const MENU_MAX_STEP = 26;
export const MENU_MIN_STEP = 16;

export interface MenuLayout {
  /** Distance from one row to the next. */
  step: number;
  /** Font size in pixels. */
  font: number;
  /** Height of the highlight bar behind the selected row. */
  bar: number;
  /** How far the highlight starts above the text. */
  barTop: number;
}

/**
 * Fits `count` rows between `top` and `bottom`: roomy menus keep the comfortable spacing, long ones
 * (continue, install app and endless mode all showing) tighten up and shrink the font so the last row
 * still ends above `bottom`.
 */
export function menuLayout(
  count: number,
  top: number,
  bottom: number,
): MenuLayout {
  const room = Math.max(0, bottom - top);
  const step = Math.max(
    MENU_MIN_STEP,
    Math.min(MENU_MAX_STEP, Math.floor(room / Math.max(1, count))),
  );
  const font = step >= 24 ? 15 : step >= 21 ? 14 : step >= 18 ? 13 : 12;
  const bar = Math.min(24, step - 1);
  return { step, font, bar, barTop: Math.round((bar - font) / 2) + 1 };
}
