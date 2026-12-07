/**
 * Thumb-stick maths for the touch controls. Pure (no DOM), so it is unit-tested.
 *
 * The stick reports eight directions. Two axes can be on at once (up-right), which helps on ladders:
 * the hero slides sideways to the rung while climbing. Each axis has a higher threshold to switch on
 * than to stay on (hysteresis), so a thumb resting near a boundary does not flicker.
 */
export interface Dir {
  dx: -1 | 0 | 1;
  dy: -1 | 0 | 1;
}

export const NO_DIR: Dir = { dx: 0, dy: 0 };
/** Fraction of the stick radius that must be passed before anything registers. */
export const DEAD_ZONE = 0.3;
const ENTER = 0.5;
const STAY = 0.36;

/** Direction of the vector (vx, vy) from the stick centre, given the previous direction. */
export function stickDirection(vx: number, vy: number, radius: number, prev: Dir): Dir {
  const dist = Math.hypot(vx, vy);
  if (dist < radius * DEAD_ZONE) return NO_DIR;
  const on = (c: number, was: boolean): boolean => Math.abs(c) > dist * (was ? STAY : ENTER);
  return {
    dx: on(vx, prev.dx !== 0) ? (Math.sign(vx) as -1 | 1) : 0,
    dy: on(vy, prev.dy !== 0) ? (Math.sign(vy) as -1 | 1) : 0,
  };
}

/** One finger on the stick. A floating stick starts where the thumb lands and follows it when dragged far. */
export class Stick {
  ox = 0;
  oy = 0;
  x = 0;
  y = 0;
  active = false;
  dir: Dir = NO_DIR;
  /** Where the centre may be (a floating stick stays inside its pad). */
  bounds: { x0: number; y0: number; x1: number; y1: number } | null = null;
  constructor(
    /** Radius in CSS pixels. */
    public radius: number,
    /** A floating stick re-centres on the thumb when it is dragged farther than 1.5 radii. */
    public floating = true,
  ) {}

  down(x: number, y: number, originX = x, originY = y): Dir {
    this.active = true;
    this.ox = originX;
    this.oy = originY;
    this.x = x;
    this.y = y;
    this.dir = NO_DIR;
    this.clampOrigin();
    return this.move(x, y);
  }

  private clampOrigin(): void {
    const b = this.bounds;
    if (!b) return;
    this.ox = Math.min(b.x1, Math.max(b.x0, this.ox));
    this.oy = Math.min(b.y1, Math.max(b.y0, this.oy));
  }

  move(x: number, y: number): Dir {
    if (!this.active) return NO_DIR;
    this.x = x;
    this.y = y;
    if (this.floating) {
      const d = Math.hypot(x - this.ox, y - this.oy);
      const max = this.radius * 1.5;
      if (d > max) {
        // drag the centre along so the thumb is always within reach of turning back
        const k = (d - max) / d;
        this.ox += (x - this.ox) * k;
        this.oy += (y - this.oy) * k;
        this.clampOrigin();
      }
    }
    this.dir = stickDirection(x - this.ox, y - this.oy, this.radius, this.dir);
    return this.dir;
  }

  up(): Dir {
    this.active = false;
    this.dir = NO_DIR;
    return NO_DIR;
  }
}
