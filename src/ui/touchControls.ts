import type { Input } from "../core/input";
import { computeLayout, type Insets, type Layout } from "../core/layout";
import type { Settings } from "../core/settings";
import { Stick, type Dir } from "../core/touch";
import { VIEW_H, VIEW_W } from "../game/config";

/**
 * Touch controls for tablets: a thumb stick, dig / tool / pause buttons, a back and left/right pair for
 * menus, and a "rotate your device" screen. The controls only press and release the same key codes the
 * keyboard does, so the game itself does not know the difference. Positions come from `computeLayout`.
 */
export type TouchMode = "play" | "menu" | "hidden";
export type Highlight = "stick" | "dig" | "tool" | null;

export interface TouchHooks {
  /** Which way the robot faces (for the one-button dig). */
  facing(): 1 | -1;
  /** A tap or click on the game picture, in game pixels. */
  onTap(x: number, y: number): void;
  /** The layout changed: the renderer should re-measure the canvas. */
  onLayout(): void;
}

const SIZE_MUL = { 1: 0.85, 2: 1, 3: 1.2 } as const;
const OPACITY = { 1: 0.3, 2: 0.5, 3: 0.7, 4: 0.9 } as const;

const CSS = `
body.touch #frame{position:absolute}
body.touch,body.touch html{background:#1e120a}
html:has(body.touch){background:#1e120a}
body.touch{background-image:linear-gradient(rgba(255,233,176,.035) 1px,transparent 1px),linear-gradient(90deg,rgba(255,233,176,.035) 1px,transparent 1px);background-size:20px 20px}
#touch .deck{position:absolute;box-sizing:border-box;pointer-events:none;
  background:
    radial-gradient(circle at 14px 14px,#e0b878 0 2px,#7a5530 2px 4px,#2a1608 4px 5px,transparent 5px) top left/100% 100% no-repeat,
    radial-gradient(circle at calc(100% - 14px) 14px,#e0b878 0 2px,#7a5530 2px 4px,#2a1608 4px 5px,transparent 5px) top left/100% 100% no-repeat,
    radial-gradient(circle at 14px calc(100% - 14px),#e0b878 0 2px,#7a5530 2px 4px,#2a1608 4px 5px,transparent 5px) top left/100% 100% no-repeat,
    radial-gradient(circle at calc(100% - 14px) calc(100% - 14px),#e0b878 0 2px,#7a5530 2px 4px,#2a1608 4px 5px,transparent 5px) top left/100% 100% no-repeat,
    repeating-linear-gradient(0deg,rgba(255,233,176,.035) 0 2px,transparent 2px 6px),
    linear-gradient(#3a2414,#22140a 40%,#170d06);
  border-top:4px solid #a8743a;
  box-shadow:inset 0 3px 0 #5a3a1e,inset 0 -3px 0 #0c0603,0 -4px 0 #1a0f08,0 -14px 30px rgba(0,0,0,.6)}
#touch .logo{position:absolute;pointer-events:none;text-align:center;letter-spacing:3px;font-size:11px;color:#6a4a2a;
  text-shadow:0 1px 0 #0c0603,0 -1px 0 rgba(255,233,176,.12)}
#touch .tray{position:absolute;box-sizing:border-box;pointer-events:none;border-radius:16px;
  background:linear-gradient(#0e0804,#1c1008);border:3px solid #4a2e18;
  box-shadow:inset 0 5px 10px rgba(0,0,0,.75),0 1px 0 rgba(255,233,176,.18)}
#touch .tray[hidden]{display:none}
#touch .zone.pad{border:3px solid #4a2e18;border-radius:22px;
  background:
    url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100' preserveAspectRatio='none' fill='%236a4a2a'><path d='M50 5l6 8H44zM50 95l6-8H44zM5 50l8-6v12zM95 50l-8-6v12z'/></svg>") center/100% 100% no-repeat,
    radial-gradient(circle at 50% 50%,#0c0603 0 38%,#1c1008 72%,#2a1a0e);
  box-shadow:inset 0 6px 14px rgba(0,0,0,.8),0 1px 0 rgba(255,233,176,.18)}
html,body{touch-action:none;overscroll-behavior:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent}
#touch{position:fixed;inset:0;z-index:5;pointer-events:none;--op:.7;font:bold 14px "Courier New",monospace}
#touch[hidden]{display:none}
#touch .zone,#touch .btn{position:absolute;box-sizing:border-box;touch-action:none}
#touch .zone{pointer-events:auto}
#touch .btn{pointer-events:auto;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;line-height:1;
  font:inherit;color:#fff2d8;cursor:pointer;border:3px solid #2a1608;border-radius:50%;
  background:radial-gradient(circle at 35% 28%,#ffb070,#e0642a 45%,#a8380f);
  box-shadow:inset 0 3px 0 rgba(255,255,255,.35),inset 0 -4px 0 rgba(0,0,0,.25),0 5px 0 #4a1a06,0 7px 8px rgba(0,0,0,.6);
  text-shadow:0 2px 0 rgba(0,0,0,.45)}
#touch .btn .g{font-size:calc(var(--bs,64px)*.36);margin-bottom:2px}
#touch .btn .c{font-size:calc(var(--bs,64px)*.17);letter-spacing:1px}
#touch .btn.tool{background:radial-gradient(circle at 35% 28%,#9af0c8,#2fb584 45%,#17694c);box-shadow:inset 0 3px 0 rgba(255,255,255,.35),inset 0 -4px 0 rgba(0,0,0,.25),0 5px 0 #0a3a28,0 7px 8px rgba(0,0,0,.6)}
#touch .btn.small,#touch .btn.wide{border-radius:12px;background:linear-gradient(#8a8a96,#4a4a58);color:#fff;
  box-shadow:inset 0 3px 0 rgba(255,255,255,.35),inset 0 -3px 0 rgba(0,0,0,.3),0 4px 0 #1c1c26,0 6px 8px rgba(0,0,0,.6)}
#touch .btn.nav{border-radius:14px;background:radial-gradient(circle at 35% 28%,#ffe9a0,#d09a20 55%,#7a5010);color:#2a1608;text-shadow:none;
  box-shadow:inset 0 3px 0 rgba(255,255,255,.45),inset 0 -4px 0 rgba(0,0,0,.2),0 5px 0 #3a2408,0 7px 8px rgba(0,0,0,.6)}
#touch .btn.on{transform:translateY(4px);filter:brightness(1.18);box-shadow:inset 0 3px 0 rgba(255,255,255,.35),inset 0 -2px 0 rgba(0,0,0,.25),0 1px 0 #2a1608}
#touch .btn[hidden],#touch .zone[hidden]{display:none}
#touch .base,#touch .knob{position:absolute;border-radius:50%;pointer-events:none;box-sizing:border-box}
#touch .base{border:3px solid #c8a060;background:radial-gradient(circle,rgba(0,0,0,.2),rgba(200,160,96,.12));box-shadow:0 0 0 3px #2a1608,inset 0 0 12px rgba(0,0,0,.6)}
#touch .base.idle{opacity:.8}
#touch .knob{background:radial-gradient(circle at 35% 30%,#fff2b0,#e0a824 50%,#7a5010);border:3px solid #2a1608;box-shadow:0 5px 0 #3a2408,0 8px 8px rgba(0,0,0,.6)}
#touch .pulse{animation:pulse .7s ease-in-out infinite alternate}
@keyframes pulse{from{box-shadow:0 0 0 0 rgba(255,210,58,.0)}to{box-shadow:0 0 0 8px rgba(255,210,58,.7)}}
#rotate{position:fixed;inset:0;z-index:20;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;
  background:#0b0710;color:#ffe9b0;font:bold 20px "Courier New",monospace;text-align:center}
#rotate[hidden]{display:none}
#rotate .phone{width:70px;height:44px;border:5px solid #ffd23a;border-radius:8px;animation:turn 2s ease-in-out infinite}
@keyframes turn{0%,30%{transform:rotate(90deg)}70%,100%{transform:rotate(0)}}
`;

export class TouchUI {
  enabled = false;
  portrait = false;
  mode: TouchMode = "hidden";
  layout: Layout | null = null;

  private root!: HTMLDivElement;
  private rotate!: HTMLDivElement;
  private probe!: HTMLDivElement;
  private deck!: HTMLDivElement;
  private tray!: HTMLDivElement;
  private logo!: HTMLDivElement;
  private stickZone!: HTMLDivElement;
  private base!: HTMLDivElement;
  private knob!: HTMLDivElement;
  private btn: Record<"digL" | "digR" | "dig" | "tool" | "pause" | "back" | "left" | "right", HTMLButtonElement> =
    {} as never;
  private stick = new Stick(56);
  private stickId: number | null = null;
  private stickKeys = new Set<string>();
  private built = false;

  constructor(
    private canvas: HTMLCanvasElement,
    private input: Input,
    private settings: () => Settings,
    private hooks: TouchHooks,
  ) {
    // Taps and clicks on the picture drive menus (the game decides what they mean). A first finger
    // touch also switches the touch layout on by itself.
    canvas.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "touch" || e.pointerType === "pen") {
        this.input.mode = "touch";
        if (!this.enabled) this.setEnabled(true);
      }
      const r = canvas.getBoundingClientRect();
      if (r.width === 0) return;
      this.hooks.onTap(((e.clientX - r.left) / r.width) * VIEW_W, ((e.clientY - r.top) / r.height) * VIEW_H);
    });
    const relayout = (): void => this.relayout();
    window.addEventListener("resize", relayout);
    window.addEventListener("orientationchange", relayout);
    window.visualViewport?.addEventListener("resize", relayout);
    const letGo = (): void => this.releaseAll();
    window.addEventListener("blur", letGo);
    window.addEventListener("pagehide", letGo);
    document.addEventListener("visibilitychange", letGo);
  }

  setEnabled(on: boolean): void {
    if (on) {
      this.build();
      this.input.mode = "touch"; // keys switch it back to "keyboard" if a keyboard is used
    }
    this.enabled = on;
    document.body.classList.toggle("touch", on);
    if (this.built) this.root.hidden = !on;
    if (!on && this.built) {
      this.releaseAll();
      this.rotate.hidden = true;
      const frame = this.canvas.parentElement;
      if (frame) frame.style.cssText = "";
    }
    this.relayout();
    this.hooks.onLayout();
  }

  /** The canvas size the layout wants, in CSS pixels (null = the page's normal sizing). */
  fitSize(): { w: number; h: number } | null {
    return this.enabled && this.layout ? { w: this.layout.canvas.w, h: this.layout.canvas.h } : null;
  }

  setMode(mode: TouchMode): void {
    if (mode === this.mode) return;
    this.mode = mode;
    this.releaseAll();
    this.show();
  }

  highlight(which: Highlight): void {
    if (!this.built) return;
    this.stickZone.classList.toggle("pulse", which === "stick");
    for (const k of ["digL", "digR", "dig"] as const) this.btn[k].classList.toggle("pulse", which === "dig");
    this.btn.tool.classList.toggle("pulse", which === "tool");
  }

  /** Re-reads the settings (size, hand, scheme...) after the player changed one. */
  refresh(): void {
    if (this.built && this.enabled) {
      this.relayout();
      this.hooks.onLayout();
    }
  }

  releaseAll(): void {
    this.input.releaseAll();
    this.stickKeys.clear();
    this.stick.up();
    this.stickId = null;
    if (this.built) {
      this.updateStickVisual();
      for (const b of Object.values(this.btn)) b.classList.remove("on");
    }
  }

  // ---- layout ----------------------------------------------------------------------------

  relayout(): void {
    if (!this.enabled) return;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    this.portrait = vh > vw;
    const dpr = window.devicePixelRatio || 1;
    const s = this.settings();
    this.layout = computeLayout(vw, vh, dpr, SIZE_MUL[s.controlSize], this.insets());
    const c = this.layout.canvas;
    const frame = this.canvas.parentElement;
    if (frame) {
      const snap = (v: number): number => Math.round(v * dpr) / dpr;
      // the frame (10 px padding + 4 px border, as on the desktop) wraps the picture
      frame.style.left = `${snap(c.x - 14)}px`;
      frame.style.top = `${snap(c.y - 14)}px`;
    }
    this.root.style.setProperty("--op", String(OPACITY[s.controlOpacity]));
    this.rotate.hidden = !this.portrait;
    this.arrange();
    this.hooks.onLayout();
  }

  private insets(): Insets {
    const cs = getComputedStyle(this.probe);
    const n = (v: string): number => parseFloat(v) || 0;
    return {
      top: n(cs.paddingTop),
      right: n(cs.paddingRight),
      bottom: n(cs.paddingBottom),
      left: n(cs.paddingLeft),
    };
  }

  private place(el: HTMLElement, x: number, y: number, w: number, h: number): void {
    el.style.left = `${Math.round(x)}px`;
    el.style.top = `${Math.round(y)}px`;
    el.style.width = `${Math.round(w)}px`;
    el.style.height = `${Math.round(h)}px`;
  }

  private arrange(): void {
    if (!this.layout) return;
    const s = this.settings();
    const u = SIZE_MUL[s.controlSize];
    const { left, right, center, deck } = this.layout;
    this.place(this.deck, deck.x, deck.y, deck.w, deck.h);
    // Right-handed: stick on the left. Left-handed: swapped.
    const rightHanded = s.handedness === "right";
    const stickZone = rightHanded ? left : right;
    const btnZone = rightHanded ? right : left;
    const pad = 10 * u;

    // The stick lives in a square pad of its own: the thumb cannot wander over the rest of the screen.
    const size = Math.max(90, Math.min(stickZone.h - 2 * pad, stickZone.w - 2 * pad, 210 * u));
    const px = stickZone.x + (stickZone.w - size) / 2;
    const py = stickZone.y + (stickZone.h - size) / 2;
    this.place(this.stickZone, px, py, size, size);
    this.stick.radius = size * 0.3;
    this.stick.floating = s.controlScheme === "float";
    const half = this.stick.radius * 1.2; // half the ring's diameter
    this.stick.bounds = { x0: px + half, y0: py + half, x1: px + size - half, y1: py + size - half };

    // Buttons in one row, the busiest (TOOL) at the outer edge under the thumb.
    const one = s.digMode === "one";
    const items: HTMLElement[] = one
      ? [this.btn.dig, this.btn.tool]
      : [this.btn.digL, this.btn.digR, this.btn.tool];
    if (!rightHanded) items.reverse();
    const b = Math.max(46, Math.min(80 * u, btnZone.h - 2 * pad - 24, (btnZone.w - (items.length + 1) * pad - 24) / items.length));
    const rowW = items.length * b + (items.length - 1) * pad;
    const bx = btnZone.x + (btnZone.w - rowW) / 2;
    const by = btnZone.y + (btnZone.h - b) / 2;
    items.forEach((el, i) => {
      this.place(el, bx + i * (b + pad), by, b, b);
      el.style.setProperty("--bs", `${b}px`);
    });
    // a recessed tray under the buttons
    this.place(this.tray, bx - 14, by - 12, rowW + 28, b + 28);

    // pause sits in the middle of the deck
    const ps = Math.max(40, Math.min(52 * u, center.w - 2 * pad, center.h - 2 * pad));
    this.place(this.btn.pause, center.x + (center.w - ps) / 2, center.y + (center.h - ps) / 2 + 8, ps, ps);
    this.place(this.logo, center.x, center.y + 12, center.w, 16);
    this.btn.pause.style.setProperty("--bs", `${ps}px`);

    // menu buttons: BACK on the left, the arrows on the right
    const mb = Math.max(46, Math.min(72 * u, left.h - 2 * pad));
    const my = left.y + (left.h - mb) / 2;
    this.place(this.btn.back, left.x + pad, my, Math.min(left.w - 2 * pad, 120 * u), mb);
    this.place(this.btn.right, right.x + right.w - pad - mb, my, mb, mb);
    this.place(this.btn.left, right.x + right.w - 2 * (pad + mb), my, mb, mb);
    this.show();
  }

  private show(): void {
    if (!this.built) return;
    const play = this.mode === "play";
    const menu = this.mode === "menu";
    const one = this.settings().digMode === "one";
    this.stickZone.hidden = !play;
    this.tray.hidden = !play;
    this.btn.tool.hidden = !play;
    this.btn.pause.hidden = !play;
    this.btn.dig.hidden = !(play && one);
    this.btn.digL.hidden = !(play && !one);
    this.btn.digR.hidden = !(play && !one);
    this.btn.back.hidden = !menu;
    this.btn.left.hidden = !menu;
    this.btn.right.hidden = !menu;
    this.updateStickVisual();
  }

  // ---- building the DOM --------------------------------------------------------------------

  private build(): void {
    if (this.built) return;
    this.built = true;
    const style = document.createElement("style");
    style.textContent = CSS;
    document.head.append(style);

    this.probe = document.createElement("div");
    this.probe.style.cssText =
      "position:fixed;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)";
    document.body.append(this.probe);

    this.root = document.createElement("div");
    this.root.id = "touch";
    this.stickZone = document.createElement("div");
    this.stickZone.className = "zone pad";
    this.base = document.createElement("div");
    this.base.className = "base";
    this.knob = document.createElement("div");
    this.knob.className = "knob";
    this.deck = document.createElement("div");
    this.deck.className = "deck";
    this.tray = document.createElement("div");
    this.tray.className = "tray";
    this.logo = document.createElement("div");
    this.logo.className = "logo";
    this.logo.textContent = "ROBO RUNNER";
    this.root.append(this.deck, this.logo, this.tray, this.stickZone, this.base, this.knob);

    const make = (
      id: keyof TouchUI["btn"],
      glyph: string,
      caption: string,
      cls: string,
      label: string,
    ): HTMLButtonElement => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = `btn ${cls}`;
      b.innerHTML = `<span class="g">${glyph}</span>${caption ? `<span class="c">${caption}</span>` : ""}`;
      b.setAttribute("aria-label", label);
      this.btn[id] = b;
      this.root.append(b);
      return b;
    };
    this.hold(make("digL", "\u25C4", "DIG", "dig", "Dig left"), () => "KeyZ");
    this.hold(make("digR", "\u25BA", "DIG", "dig", "Dig right"), () => "KeyX");
    this.hold(make("dig", "\u25C4\u25BA", "DIG", "dig", "Dig"), () => (this.hooks.facing() < 0 ? "KeyZ" : "KeyX"));
    this.hold(make("tool", "\u2726", "TOOL", "tool", "Use tool"), () => "KeyC");
    this.hold(make("pause", "II", "", "small", "Pause"), () => "KeyP");
    this.hold(make("back", "BACK", "", "wide", "Back"), () => "Escape");
    this.hold(make("left", "\u25C4", "", "nav", "Left"), () => "ArrowLeft");
    this.hold(make("right", "\u25BA", "", "nav", "Right"), () => "ArrowRight");

    this.bindStick();
    document.body.append(this.root);

    this.rotate = document.createElement("div");
    this.rotate.id = "rotate";
    this.rotate.hidden = true;
    this.rotate.innerHTML = '<div class="phone"></div><div>ROTATE YOUR DEVICE</div><div style="font-size:13px">Robo Runner plays in landscape</div>';
    document.body.append(this.rotate);
    this.show();
  }

  /** A button that holds `code()` down while a finger is on it. */
  private hold(el: HTMLButtonElement, code: () => string): void {
    let held: string | null = null;
    let id: number | null = null;
    const up = (e: PointerEvent): void => {
      if (e.pointerId !== id) return;
      id = null;
      el.classList.remove("on");
      if (held) this.input.release(held);
      held = null;
    };
    el.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      if (id !== null) return;
      id = e.pointerId;
      el.setPointerCapture(id);
      this.input.mode = "touch";
      held = code();
      this.input.press(held);
      el.classList.add("on");
      if (this.settings().haptics) navigator.vibrate?.(10);
    });
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("lostpointercapture", up);
    el.addEventListener("contextmenu", (e) => e.preventDefault());
  }

  private bindStick(): void {
    const z = this.stickZone;
    z.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      if (this.stickId !== null) return;
      this.stickId = e.pointerId;
      z.setPointerCapture(e.pointerId);
      this.input.mode = "touch";
      const s = this.settings();
      if (s.controlScheme === "fixed") {
        const c = this.fixedCentre();
        this.apply(this.stick.down(e.clientX, e.clientY, c.x, c.y));
      } else this.apply(this.stick.down(e.clientX, e.clientY));
      this.updateStickVisual();
    });
    z.addEventListener("pointermove", (e) => {
      if (e.pointerId !== this.stickId) return;
      this.apply(this.stick.move(e.clientX, e.clientY));
      this.updateStickVisual();
    });
    const end = (e: PointerEvent): void => {
      if (e.pointerId !== this.stickId) return;
      this.stickId = null;
      this.apply(this.stick.up());
      this.updateStickVisual();
    };
    z.addEventListener("pointerup", end);
    z.addEventListener("pointercancel", end);
    z.addEventListener("lostpointercapture", end);
    z.addEventListener("contextmenu", (e) => e.preventDefault());
  }

  private fixedCentre(): { x: number; y: number } {
    const r = this.stickZone.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }

  /** Presses and releases the arrow keys so that they match `dir`. */
  private apply(dir: Dir): void {
    const want = new Set<string>();
    if (dir.dx < 0) want.add("ArrowLeft");
    if (dir.dx > 0) want.add("ArrowRight");
    if (dir.dy < 0) want.add("ArrowUp");
    if (dir.dy > 0) want.add("ArrowDown");
    for (const k of this.stickKeys) if (!want.has(k)) this.input.release(k);
    for (const k of want) if (!this.stickKeys.has(k)) this.input.press(k);
    this.stickKeys = want;
  }

  private updateStickVisual(): void {
    if (!this.built) return;
    const show = this.mode === "play";
    const r = this.stick.radius;
    const circle = (el: HTMLElement, cx: number, cy: number, d: number): void => {
      el.style.left = `${Math.round(cx - d / 2)}px`;
      el.style.top = `${Math.round(cy - d / 2)}px`;
      el.style.width = el.style.height = `${Math.round(d)}px`;
    };
    const active = this.stick.active;
    this.base.hidden = this.knob.hidden = !show;
    if (!show) return;
    this.base.classList.toggle("idle", !active);
    if (active) {
      circle(this.base, this.stick.ox, this.stick.oy, r * 2.4);
      const dx = this.stick.x - this.stick.ox;
      const dy = this.stick.y - this.stick.oy;
      const d = Math.min(Math.hypot(dx, dy), r);
      const k = d === 0 ? 0 : d / Math.hypot(dx, dy);
      circle(this.knob, this.stick.ox + dx * k, this.stick.oy + dy * k, r * 0.9);
    } else {
      // a faint ring shows where to put the thumb
      const zr = this.stickZone.getBoundingClientRect();
      const c = { x: zr.left + zr.width / 2, y: zr.top + zr.height / 2 };
      circle(this.base, c.x, c.y, r * 2.4);
      circle(this.knob, c.x, c.y, r * 0.9);
    }
  }
}
