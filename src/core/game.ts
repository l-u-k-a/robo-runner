import { Music } from "../audio/music";
import { TRACKS } from "../audio/tracks";
import { Sfx, type SfxName } from "../audio/sfx";
import { SIM_DT, TILE, VIEW_W } from "../game/config";
import { difficultyFor, endlessDifficulty } from "../game/difficulty";
import { parseLevel } from "../game/level";
import type { ParsedLevel } from "../game/types";
import { World, type GameEvent, type HeroInput } from "../game/world";
import { LEVEL_DEFS } from "../levels/all";
import { endlessLevel } from "../levels/generator";
import { GeneratedAssets, type AssetProvider } from "../render/assets";
import { Particles } from "../render/particles";
import {
  CREDITS_DURATION,
  EXIT_ANIM,
  EXIT_TIME,
  Renderer,
  type HudInfo,
  type ResultsView,
  type TitleView,
} from "../render/renderer";
import { ALL_TOOLS, DebugPanel, type DebugState } from "./debug";
import { GameFlow, type GameMode } from "./flow";
import { Input } from "./input";
import { Accumulator } from "./loop";
import { TouchUI } from "../ui/touchControls";
import { canInstall, promptInstall } from "../pwa";
import { Menu } from "./menu";
import {
  loadProgress,
  saveProgress,
  unlockAfter,
  type Progress,
} from "./progress";
import {
  MAX_VOLUME,
  loadSettings,
  saveSettings,
  type Settings,
} from "./settings";
import {
  toolTipLines,
  TOOL_TIPS,
  loadTips,
  newToolsIn,
  saveTips,
  tutorialStep,
  type TipsSeen,
} from "./tips";
import type { ToolKind } from "../game/types";
import { RANK_NOTE, RunStats, formatTime, rankFor } from "./stats";

const INTRO_TIME = 1.4;
/** The victory cinematic advances on its own after this long (Enter skips it). */
const VICTORY_TIME = 14;

const EVENT_SFX: Partial<Record<GameEvent["type"], SfxName>> = {
  laser: "laser",
  dig: "dig",
  denied: "denied",
  pitRefill: "pitRefill",
  climbOut: "climbOut",
  guardTrapped: "guardTrapped",
  guardDied: "guardDied",
  gold: "gold",
  diamond: "diamond",
  tool: "tool",
  toolUse: "toolUse",
  shock: "shock",
  emp: "emp",
  smoke: "smoke",
  glue: "glue",
  bombLit: "bombLit",
  boom: "boom",
  cough: "cough",
  death: "death",
  doorOpen: "doorOpen",
};

type MainId =
  | "continue"
  | "start"
  | "select"
  | "endless"
  | "options"
  | "credits"
  | "install"
  | "fullscreen";
type Screen = "main" | "options" | "select" | "credits";
type PauseScreen = "menu" | "options" | "credits";

const PAUSE_ITEMS = ["RESUME", "OPTIONS", "CREDITS", "EXIT TO TITLE"];

export class Game {
  private levels = LEVEL_DEFS.map(parseLevel);
  private flow = new GameFlow(this.levels.length);
  private input = new Input();
  private sfx = new Sfx();
  private music = new Music(() => this.sfx.context);
  private renderer: Renderer;
  private particles = new Particles();
  private acc = new Accumulator(SIM_DT);
  private world: World | null = null;
  private introT = 0;
  /** Seconds into the portal exit animation (-1 = not playing). */
  private exitT = -1;
  /** First-time help that has been shown (tutorial, tool cards). */
  private tips: TipsSeen = loadTips();
  /** Dev: `?notips` hides the tutorial and tool cards (for screenshots). */
  private tipsOff = false;
  /** Tool cards still to show before this level starts, and how many there were. */
  private toolCards: ToolKind[] = [];
  private toolCardTotal = 0;
  /** What the hero has done so far, for the level 1 tutorial. */
  private tut = { travelled: 0, digs: 0, coins: 0, x: 0, y: 0 };
  /** Debug: force the golden robot on or off (null = follow the player's setting). */
  private goldenOverride: boolean | null = null;
  /** Dev preview (`&freeze`): the level is drawn but nothing moves. */
  private frozen = false;
  private clock = 0;
  private last = 0;

  private debug: DebugPanel;
  private touch!: TouchUI;
  private unlockHandler: (() => void) | null = null;
  private canvas: HTMLCanvasElement;
  private settings: Settings = loadSettings();
  private progress: Progress = loadProgress(undefined, LEVEL_DEFS.length);
  private stats = new RunStats();
  private totalDiamonds = this.levels.reduce(
    (n, l) => n + l.diamonds.length,
    0,
  );
  private endlessCache = new Map<number, ParsedLevel>();
  private screen: Screen = "main";
  private selectLevel = 0;
  private menu = new Menu(1);
  private pauseScreen: PauseScreen = "menu";
  private pauseMenu = new Menu(PAUSE_ITEMS.length);
  /** Seconds the credits screen has been scrolling (title and pause menus). */
  private creditsT = 0;
  /** Seconds spent in the current ending screen. */
  private endT = 0;
  private fireworkT = 0;
  /** True while the results screen belongs to the very first clear of the game. */
  private firstClear = false;

  constructor(
    canvas: HTMLCanvasElement,
    assets: AssetProvider = new GeneratedAssets(),
  ) {
    this.canvas = canvas;
    this.renderer = new Renderer(canvas, assets);
    this.input.attach(window);
    this.touch = new TouchUI(canvas, this.input, () => this.settings, {
      facing: () => this.world?.hero.facing ?? 1,
      onTap: (x, y) => this.onTap(x, y),
      onLayout: () => {
        this.renderer.hudBottom = this.touch.enabled;
        this.renderer.fit();
      },
    });
    this.renderer.fitProvider = () => this.touch.fitSize();
    // Tablets get the touch layout straight away; a first finger touch also switches it on.
    if (
      window.matchMedia?.("(pointer: coarse)").matches ||
      new URLSearchParams(window.location.search).has("touch")
    )
      this.touch.setEnabled(true);
    // A game in the background must not keep running under the player's thumbs.
    document.addEventListener("visibilitychange", () => {
      if (document.hidden && this.touch.enabled && this.flow.state === "playing") {
        this.flow.togglePause();
        this.openPause();
      }
    });
    this.menu.reset(this.mainEntries().length);
    this.debug = new DebugPanel({
      isSfxOn: () => this.settings.sfx,
      isMusicOn: () => this.settings.music,
      setSfx: (on) => this.changeSettings({ sfx: on }),
      setMusic: (on) => this.changeSettings({ music: on }),
      isTouch: () => this.touch.enabled,
      setTouch: (on) => this.touch.setEnabled(on),
      isGolden: () => this.goldenHero(),
      setGolden: (on) => (this.goldenOverride = on),
      levelNames: this.levels.map((l) => l.name),
      trackNames: Object.keys(TRACKS),
      setTrack: (name) => (this.forcedTrack = name),
      currentLevel: () => this.flow.levelIndex,
      onChange: (s) => this.applyDebug(s),
      jumpToLevel: (i) => {
        this.flow.start("campaign", i);
        this.stats.reset();
        this.loadLevel();
        this.introT = 0;
      },
      restartLevel: () => {
        if (this.world) {
          this.loadLevel();
          this.introT = 0;
        }
      },
      collectAll: () => this.world?.debugCollectAll(),
      giveTool: (kind) => {
        if (this.world) this.world.held = kind;
      },
    });
    this.applySettings();
    this.watchFullscreen();
  }

  // ---- settings, progress ---------------------------------------------------

  private applySettings(): void {
    this.sfx.muted = !this.settings.sfx;
    this.music.setMuted(!this.settings.music);
    this.music.setVolume(this.settings.musicVolume);
    this.debug.sync();
  }

  private changeSettings(patch: Partial<Settings>): void {
    this.settings = { ...this.settings, ...patch };
    saveSettings(this.settings);
    this.applySettings();
    this.touch.refresh();
  }

  private changeProgress(p: Progress): void {
    this.progress = p;
    saveProgress(p);
  }

  /**
   * A page cannot cancel the browser's own Escape-leaves-fullscreen. Where the Keyboard Lock API
   * exists (Chrome, Edge) we lock Escape while in fullscreen: the key then reaches the game (menus
   * and pause use it) and the browser only leaves fullscreen when Escape is held for a moment.
   * Elsewhere (Firefox, Safari) Escape still exits fullscreen; F or the menu item toggles it.
   */
  private watchFullscreen(): void {
    const kb = (
      navigator as Navigator & {
        keyboard?: {
          lock?: (keys: string[]) => Promise<void>;
          unlock?: () => void;
        };
      }
    ).keyboard;
    if (!kb?.lock) return;
    document.addEventListener("fullscreenchange", () => {
      if (document.fullscreenElement)
        void kb.lock?.(["Escape"]).catch(() => undefined);
      else kb.unlock?.();
    });
  }

  private toggleFullscreen(): void {
    if (document.fullscreenElement) void document.exitFullscreen();
    else
      void document.documentElement
        .requestFullscreen?.()
        .catch(() => undefined);
  }

  // ---- title menu ---------------------------------------------------------------

  private mainEntries(): { id: MainId; label: string }[] {
    const p = this.progress;
    const e: { id: MainId; label: string }[] = [];
    if (p.furthest > 0)
      e.push({ id: "continue", label: `CONTINUE: LEVEL ${p.furthest + 1}` });
    e.push({
      id: "start",
      label: p.furthest > 0 ? "START NEW GAME" : "START GAME",
    });
    if (p.furthest > 0 || p.cleared)
      e.push({ id: "select", label: "LEVEL SELECT" });
    if (p.cleared) e.push({ id: "endless", label: "ENDLESS MODE" });
    e.push({ id: "options", label: "OPTIONS" });
    e.push({ id: "credits", label: "CREDITS" });
    // Some tablet browsers cannot take a page fullscreen: do not offer what does nothing.
    if (document.fullscreenEnabled !== false)
      e.push({
        id: "fullscreen",
        label: `FULLSCREEN: ${document.fullscreenElement ? "ON" : "OFF"}`,
      });
    if (canInstall()) e.push({ id: "install", label: "INSTALL APP" });
    return e;
  }

  private touchHint(keys: string, touch: string): string {
    return this.input.mode === "touch" ? touch : keys;
  }

  private optionItems(): string[] {
    const v = this.settings.musicVolume;
    return [
      `MUSIC: ${this.settings.music ? "ON" : "OFF"}`,
      `SOUND FX: ${this.settings.sfx ? "ON" : "OFF"}`,
      `VOLUME ${"\u2588".repeat(v)}${"\u2591".repeat(MAX_VOLUME - v)}`,
      `GOLDEN ROBOT: ${this.progress.cleared ? (this.settings.golden ? "ON" : "OFF") : "LOCKED"}`,
      ...(this.touch.enabled
        ? [
            `STICK: ${this.settings.controlScheme === "float" ? "FLOATING" : "FIXED PAD"}`,
            `DIG BUTTONS: ${this.settings.digMode === "two" ? "TWO" : "ONE"}`,
            `HANDED: ${this.settings.handedness.toUpperCase()}`,
            `CONTROL SIZE: ${["", "SMALL", "MEDIUM", "LARGE"][this.settings.controlSize]}`,
            `CONTROL OPACITY: ${this.settings.controlOpacity}/4`,
            `VIBRATION: ${this.settings.haptics ? "ON" : "OFF"}`,
          ]
        : []),
      "BACK",
    ];
  }

  private unlockedMax(): number {
    return this.progress.cleared
      ? this.levels.length - 1
      : Math.min(this.progress.furthest, this.levels.length - 1);
  }

  private selectItems(): string[] {
    return [
      `\u25C0 LEVEL ${this.selectLevel + 1}/${this.levels.length} \u25B6`,
      "PLAY",
      "BACK",
    ];
  }

  private titleView(): TitleView {
    if (this.screen === "options") {
      return {
        heading: "OPTIONS",
        items: this.optionItems(),
        index: this.menu.index,
        soundBlocked: !this.sfx.running,
        hint: this.touchHint("\u2191\u2193 SELECT   \u2190\u2192 ADJUST   ESC BACK", "TAP TO CHANGE   VOLUME: TAP LEFT OR RIGHT"),
      };
    }
    if (this.screen === "select") {
      return {
        heading: this.levels[this.selectLevel].name.toUpperCase(),
        items: this.selectItems(),
        index: this.menu.index,
        soundBlocked: !this.sfx.running,
        hint: this.touchHint("\u2190\u2192 LEVEL   PGUP/PGDN +-10   ENTER PLAY   ESC BACK", "\u25C4 \u25BA CHOOSE A LEVEL   TAP TO PLAY"),
      };
    }
    return {
      heading: "",
      items: this.mainEntries().map((e) => e.label),
      index: this.menu.index,
      soundBlocked: !this.sfx.running,
      hint: this.touchHint("\u2191\u2193 SELECT   ENTER CONFIRM", "TAP AN ITEM"),
    };
  }

  private openMain(focus?: MainId): void {
    this.screen = "main";
    const entries = this.mainEntries();
    this.menu.reset(entries.length);
    const i = focus ? entries.findIndex((e) => e.id === focus) : 0;
    this.menu.index = Math.max(0, i);
  }

  private beginRun(mode: GameMode, startIndex = 0): void {
    this.flow.start(mode, startIndex);
    this.stats.reset();
    this.loadLevel();
    this.sfx.play("start");
  }

  private updateTitle(confirm: boolean, dt: number): void {
    const inp = this.input;
    const up = inp.take("ArrowUp", "KeyW");
    const down = inp.take("ArrowDown", "KeyS");
    const left = inp.take("ArrowLeft", "KeyA");
    const right = inp.take("ArrowRight", "KeyD");
    const pgUp = inp.take("PageUp");
    const pgDown = inp.take("PageDown");
    const ok = confirm || inp.take("Space");
    const back = inp.take("Escape");
    if (this.screen === "credits") {
      this.creditsT += dt;
      if (ok || back || this.creditsT >= CREDITS_DURATION)
        this.openMain("credits");
      return;
    }
    if (this.screen === "main") {
      // Entries can appear while the menu is open (the browser offers installing a moment after
      // the page loads), so keep the cursor range in sync with the list.
      const n = this.mainEntries().length;
      if (this.menu.count !== n) {
        this.menu.count = n;
        this.menu.index = Math.min(this.menu.index, n - 1);
      }
    }
    if (up) this.menu.up();
    if (down) this.menu.down();
    if (up || down) this.sfx.play("menu");

    if (this.screen === "main") {
      if (!ok) return;
      this.sfx.play("menu");
      const entry = this.mainEntries()[this.menu.index];
      switch (entry?.id) {
        case "continue":
          this.beginRun("campaign", this.progress.furthest);
          break;
        case "start":
          this.beginRun("campaign", 0);
          break;
        case "endless":
          this.beginRun("endless");
          break;
        case "select":
          this.screen = "select";
          this.selectLevel = this.unlockedMax();
          this.menu.reset(3);
          break;
        case "options":
          this.screen = "options";
          this.menu.reset(this.optionItems().length);
          break;
        case "credits":
          this.screen = "credits";
          this.creditsT = 0;
          this.particles.clear();
          break;
        case "fullscreen":
          this.toggleFullscreen();
          break;
        case "install":
          // The menu list changes once the browser's dialog has been used, so move the cursor back.
          void promptInstall().finally(() => this.openMain("start"));
          break;
        default:
          break;
      }
      return;
    }

    const step = right ? 1 : left ? -1 : 0;

    if (this.screen === "select") {
      if (back) {
        this.openMain("select");
        return;
      }
      const max = this.unlockedMax();
      const jump = pgUp ? 10 : pgDown ? -10 : 0;
      if (this.menu.index === 0 && (step || jump)) {
        this.selectLevel = Math.max(
          0,
          Math.min(max, this.selectLevel + step + jump),
        );
        this.sfx.play("menu");
      } else if (pgUp || pgDown) {
        this.selectLevel = Math.max(0, Math.min(max, this.selectLevel + jump));
      }
      if (ok && this.menu.index <= 1)
        this.beginRun("campaign", this.selectLevel);
      else if (ok) this.openMain("select");
      return;
    }

    this.handleOptions(ok, step, back, () => this.openMain("options"));
  }

  /** The options list, shared by the title menu and the pause menu. */
  private handleOptions(
    ok: boolean,
    step: number,
    back: boolean,
    onBack: () => void,
  ): void {
    if (back) {
      onBack();
      return;
    }
    const s = this.settings;
    switch (this.menu.index) {
      case 0:
        if (ok || step) this.changeSettings({ music: !s.music });
        break;
      case 1:
        if (ok || step) this.changeSettings({ sfx: !s.sfx });
        break;
      case 2:
        if (step)
          this.changeSettings({
            musicVolume: Math.max(
              0,
              Math.min(MAX_VOLUME, s.musicVolume + step),
            ),
          });
        else if (ok)
          this.changeSettings({
            musicVolume: s.musicVolume >= MAX_VOLUME ? 0 : s.musicVolume + 1,
          });
        break;
      case 3:
        if ((ok || step) && this.progress.cleared)
          this.changeSettings({ golden: !s.golden });
        break;
      case 4:
      case 5:
      case 6:
      case 7:
      case 8:
      case 9:
        if (this.touch.enabled && (ok || step)) this.changeTouchOption(this.menu.index, step || 1);
        else if (ok) onBack();
        break;
      default:
        if (ok) onBack();
    }
    if (ok || step) this.sfx.play("menu");
  }

  /** Cycles one of the touch options (rows 4 to 9 of the options list). */
  private changeTouchOption(row: number, dir: number): void {
    const s = this.settings;
    const cycle = <T extends number>(v: T, max: number): T =>
      (((v - 1 + dir + max) % max) + 1) as T;
    switch (row) {
      case 4:
        this.changeSettings({ controlScheme: s.controlScheme === "float" ? "fixed" : "float" });
        break;
      case 5:
        this.changeSettings({ digMode: s.digMode === "two" ? "one" : "two" });
        break;
      case 6:
        this.changeSettings({ handedness: s.handedness === "right" ? "left" : "right" });
        break;
      case 7:
        this.changeSettings({ controlSize: cycle(s.controlSize, 3) });
        break;
      case 8:
        this.changeSettings({ controlOpacity: cycle(s.controlOpacity, 4) });
        break;
      case 9:
        this.changeSettings({ haptics: !s.haptics });
        break;
    }
  }

  /** A tap or click on the picture: pick a menu row, or play the "confirm" key on banners and cards. */
  private onTap(x: number, y: number): void {
    const state = this.flow.state;
    if (state === "playing") {
      if (this.toolCards.length > 0) this.input.press("Enter");
      return;
    }
    const g = this.renderer.menuGeom;
    if (!g) {
      this.input.press("Enter");
      return;
    }
    const row = Math.floor((y - g.top + 3) / g.step);
    if (row < 0 || row >= g.count) return;
    const inPauseMenu = state === "paused" && this.pauseScreen === "menu";
    (inPauseMenu ? this.pauseMenu : this.menu).index = row;
    const options =
      (state === "paused" && this.pauseScreen === "options") ||
      (state === "title" && this.screen === "options");
    // The volume row: the left half turns it down, the right half up.
    if (options && row === 2) this.input.press(x < VIEW_W / 2 ? "ArrowLeft" : "ArrowRight");
    else this.input.press("Enter");
  }

  /** Keeps the touch controls in step with the screen: which buttons show, what pulses, and portrait. */
  private syncTouch(): void {
    this.renderer.touchText = this.input.mode === "touch";
    const t = this.touch;
    if (!t.enabled) return;
    const s = this.flow.state;
    const playing = s === "playing" && this.toolCards.length === 0;
    const subMenu = s === "paused" || (s === "title" && this.screen !== "main");
    t.setMode(playing ? "play" : subMenu ? "menu" : "hidden");
    let hint: "stick" | "dig" | null = null;
    if (playing && this.exitT < 0 && this.tutorialOn && this.world) {
      const id = this.tutorialId();
      hint = id === "move" ? "stick" : id === "dig" ? "dig" : null;
    }
    t.highlight(hint);
    // The game is landscape only: turning the tablet upright pauses it behind the rotate screen.
    if (t.portrait && s === "playing") {
      this.flow.togglePause();
      this.openPause();
    }
  }

  private tutorialId(): string {
    return tutorialStep({
      travelled: this.tut.travelled,
      digs: this.tut.digs,
      coins: this.tut.coins,
      doorOpen: this.world?.doorOpen ?? false,
    }).id;
  }

  // ---- pause menu ---------------------------------------------------------------

  private openPause(): void {
    this.pauseScreen = "menu";
    this.pauseMenu.reset(PAUSE_ITEMS.length);
  }

  private updatePause(dt: number, confirm: boolean): void {
    const inp = this.input;
    const up = inp.take("ArrowUp", "KeyW");
    const down = inp.take("ArrowDown", "KeyS");
    const left = inp.take("ArrowLeft", "KeyA");
    const right = inp.take("ArrowRight", "KeyD");
    const ok = confirm || inp.take("Space");
    const esc = inp.take("Escape");
    const pKey = inp.take("KeyP");
    const back = esc || pKey;

    if (this.pauseScreen === "menu") {
      if (up) this.pauseMenu.up();
      if (down) this.pauseMenu.down();
      if (up || down) this.sfx.play("menu");
      if (back) {
        this.flow.togglePause(); // resume
        return;
      }
      if (!ok) return;
      this.sfx.play("menu");
      switch (this.pauseMenu.index) {
        case 0:
          this.flow.togglePause();
          break;
        case 1:
          this.pauseScreen = "options";
          this.menu.reset(this.optionItems().length);
          break;
        case 2:
          this.pauseScreen = "credits";
          this.creditsT = 0;
          this.particles.clear();
          break;
        default:
          this.backToTitle();
      }
      return;
    }

    if (this.pauseScreen === "options") {
      if (up) this.menu.up();
      if (down) this.menu.down();
      if (up || down) this.sfx.play("menu");
      this.handleOptions(ok, right ? 1 : left ? -1 : 0, back, () => {
        this.pauseScreen = "menu";
        this.pauseMenu.index = 1;
      });
      return;
    }

    this.creditsT += dt;
    if (ok || back || this.creditsT >= CREDITS_DURATION) {
      this.pauseScreen = "menu";
      this.pauseMenu.index = 2;
    }
  }

  // ---- audio unlock -----------------------------------------------------------

  private applyDebug(s: DebugState): void {
    if (this.world) this.world.debug = { ...s };
  }

  /**
   * Browsers block sound until the user interacts. Try right away (works when the browser allows
   * autoplay), and otherwise start on the first key press, click or touch of any kind.
   */
  private armAudio(): void {
    this.sfx.unlock();
    if (this.sfx.running) return;
    const events = [
      "keydown",
      "pointerdown",
      "mousedown",
      "touchend",
      "click",
    ] as const;
    this.unlockHandler = () => this.sfx.unlock();
    for (const e of events)
      window.addEventListener(e, this.unlockHandler, true);
  }

  private disarmAudio(): void {
    if (!this.unlockHandler || !this.sfx.running) return;
    for (const e of [
      "keydown",
      "pointerdown",
      "mousedown",
      "touchend",
      "click",
    ]) {
      window.removeEventListener(e, this.unlockHandler, true);
    }
    this.unlockHandler = null;
  }

  // ---- lifecycle ---------------------------------------------------------------

  start(): void {
    this.armAudio();
    // Dev shortcuts: ?level=3 jumps into a level, ?ending[=results|credits] previews the finale.
    const params = new URLSearchParams(window.location.search);
    this.tipsOff = params.has("notips");
    if (params.has("golden")) this.goldenOverride = true; // dev: preview the golden robot
    const lv = Number(params.get("level"));
    if (Number.isInteger(lv) && lv >= 1 && lv <= this.levels.length) {
      this.flow.start("campaign", lv - 1);
      this.loadLevel();
      this.introT = 0;
      if (this.world && params.has("collect")) this.world.debugCollectAll();
      const pause = params.get("pause");
      if (this.world && pause !== null) {
        this.flow.state = "paused";
        this.openPause();
        if (pause === "options") {
          this.pauseScreen = "options";
          this.menu.reset(this.optionItems().length);
        }
      }
      // ?climb=0.2 shows a guard 0.2 s into climbing out of a pit; add &freeze to hold the frame.
      const climb = params.get("climb");
      if (this.world && climb !== null && this.world.guards[0]) {
        this.world.debugPitClimb(
          this.world.guards[0],
          8,
          15,
          Number(climb) || 0,
        );
      }
      // ?exitanim=0.6 holds the portal exit 0.6 s in (the hero is put next to the door); use with &freeze.
      const exitAnim = params.get("exitanim");
      if (this.world && exitAnim !== null) {
        this.world.debugCollectAll();
        const e = this.world.level.exit;
        this.world.hero.x = e.x - 2;
        this.world.hero.y = e.y;
        this.world.status = "won";
        this.exitT = Math.max(0, Number(exitAnim) || 0);
      }
      if (params.has("freeze")) this.frozen = true;
      // ?tool=bomb puts a tool in hand, adding &use fires it straight away.
      const tool = params.get("tool");
      if (this.world && tool && (ALL_TOOLS as string[]).includes(tool)) {
        this.world.held = tool as (typeof ALL_TOOLS)[number];
        if (params.has("use"))
          this.world.update(0, {
            dx: 0,
            dy: 0,
            digLeft: false,
            digRight: false,
            useTool: true,
          });
      }
    } else if (params.has("ending")) {
      const which = params.get("ending");
      this.previewEnding(
        which === "results" || which === "credits" ? which : "win",
      );
    }
    this.last = performance.now();
    requestAnimationFrame((t) => this.frame(t));
  }

  private previewEnding(state: "win" | "results" | "credits"): void {
    this.flow.start("campaign", this.levels.length - 1);
    this.loadLevel();
    this.flow.state = state;
    this.firstClear = true;
    // Preview only (nothing is saved): show the cleared state, including the golden robot.
    this.progress = { furthest: this.levels.length - 1, cleared: true };
    this.settings = { ...this.settings, golden: true };
    this.endT =
      Number(new URLSearchParams(window.location.search).get("at")) || 0;
    Object.assign(this.stats, {
      deaths: 2,
      gold: 600,
      diamonds: 88,
      guardsTrapped: 140,
      toolsUsed: 61,
      seconds: 5461,
      levelsCleared: 60,
    });
  }

  private frame(now: number): void {
    const dt = Math.min(0.25, (now - this.last) / 1000);
    this.last = now;
    const steps = this.acc.add(dt);
    for (let i = 0; i < steps; i++) this.update(SIM_DT);
    this.draw();
    requestAnimationFrame((t) => this.frame(t));
  }

  /** The level for an index. Indices past the campaign are generated on demand (endless mode). */
  private levelFor(index: number): ParsedLevel {
    if (index < this.levels.length) return this.levels[index];
    let l = this.endlessCache.get(index);
    if (!l) {
      l = parseLevel(endlessLevel(index - this.levels.length));
      this.endlessCache.set(index, l);
    }
    return l;
  }

  private loadLevel(): void {
    const i = this.flow.levelIndex;
    const diff =
      i < this.levels.length
        ? difficultyFor(i, this.levels.length)
        : endlessDifficulty(i - this.levels.length);
    this.world = new World(this.levelFor(i), diff);
    this.applyDebug(this.debug.state);
    this.debug.sync();
    this.introT = INTRO_TIME;
    this.exitT = -1;
    this.particles.clear();
    const hero = this.world.hero;
    this.tut = { travelled: 0, digs: 0, coins: 0, x: hero.x, y: hero.y };
    this.toolCards =
      this.tipsOff || this.tutorialOn
        ? []
        : newToolsIn(this.world.level, this.tips);
    this.toolCardTotal = this.toolCards.length;
  }

  /** Level 1 of a brand-new player's first run: the hints explain moving, digging and escaping. */
  private get tutorialOn(): boolean {
    return (
      !this.tipsOff &&
      this.flow.mode === "campaign" &&
      this.flow.levelIndex === 0 &&
      !this.tips.tutorial &&
      this.progress.furthest === 0 &&
      !this.progress.cleared
    );
  }

  private goldenHero(): boolean {
    return (
      this.goldenOverride ?? (this.progress.cleared && this.settings.golden)
    );
  }

  private dismissToolCard(): void {
    const kind = this.toolCards.shift();
    if (!kind) return;
    this.tips = { ...this.tips, tools: [...this.tips.tools, kind] };
    saveTips(this.tips);
    this.sfx.play("menu");
  }

  /** The hero is going into the portal: arc, shrink, collapse, then the level-clear screen. */
  private updateExit(dt: number, world: World): void {
    const before = this.exitT;
    this.exitT += dt;
    const collapseAt = EXIT_ANIM.jump + EXIT_ANIM.shrink;
    if (before < collapseAt && this.exitT >= collapseAt) {
      const e = world.level.exit;
      const px = (e.x + 0.5) * TILE;
      const py = (e.y + 0.5) * TILE;
      this.sfx.play("portalCollapse");
      this.particles.burst(
        px,
        py,
        26,
        ["#d0ff70", "#7aff3a", "#f4fff0"],
        110,
        0,
        0.7,
      );
      this.renderer.shake = 0.2;
    }
    if (this.exitT >= EXIT_TIME) {
      // Stay at the end of the animation: the robot is gone and the portal stays collapsed behind
      // the level-clear banner. `loadLevel` resets it for the next level.
      this.exitT = EXIT_TIME;
      this.onLevelWon(world);
    }
  }

  private heroInput(): HeroInput {
    const i = this.input;
    return {
      dx:
        (i.isDown("ArrowRight", "KeyD") ? 1 : 0) -
        (i.isDown("ArrowLeft", "KeyA") ? 1 : 0),
      dy:
        (i.isDown("ArrowDown", "KeyS") ? 1 : 0) -
        (i.isDown("ArrowUp", "KeyW") ? 1 : 0),
      digLeft: i.isDown("KeyZ"),
      digRight: i.isDown("KeyX"),
      useTool: i.take("Space", "KeyC"),
    };
  }

  private update(dt: number): void {
    const inp = this.input;
    this.clock += dt;
    if (inp.take("KeyM")) {
      this.sfx.unlock();
      const anyOn = this.settings.sfx || this.settings.music;
      this.changeSettings({ sfx: !anyOn, music: !anyOn });
    }
    if (inp.take("KeyN")) {
      this.sfx.unlock();
      this.changeSettings({ music: !this.settings.music });
    }
    if (inp.take("KeyF")) this.toggleFullscreen();
    this.disarmAudio();
    this.syncTouch();
    this.updateMusic();
    const confirm = inp.take("Enter");
    if (
      confirm ||
      inp.isDown("ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space")
    )
      this.sfx.unlock();

    switch (this.flow.state) {
      case "title":
        this.updateTitle(confirm, dt);
        return;
      case "levelClear":
        if (confirm) {
          this.flow.nextLevel();
          this.loadLevel();
          this.sfx.play("start");
        }
        return;
      case "gameOver":
        if (confirm) this.backToTitle();
        return;
      case "win":
      case "results":
      case "credits":
        this.updateEnding(dt, confirm);
        return;
      case "paused":
        this.updatePause(dt, confirm);
        return;
      case "playing":
        break;
    }

    if (inp.take("KeyP", "Escape")) {
      this.flow.togglePause();
      this.openPause();
      return;
    }
    const world = this.world;
    if (!world) return;

    this.particles.update(dt);
    this.renderer.shake = Math.max(0, this.renderer.shake - dt * 3);
    this.renderer.flash = Math.max(0, this.renderer.flash - dt);
    if (this.introT > 0) {
      this.introT -= dt;
      inp.take("Space", "KeyC");
      return;
    }

    if (this.toolCards.length > 0) {
      // a card explains a tool this level has: the game waits for Enter
      if (confirm) this.dismissToolCard();
      inp.take("Space", "KeyC");
      return;
    }
    if (this.frozen) return;
    if (this.exitT >= 0) {
      this.updateExit(dt, world);
      return;
    }
    this.stats.tick(dt);
    world.golden = this.goldenHero();
    world.update(dt, this.heroInput());
    for (const e of world.events.splice(0)) {
      this.stats.record(e.type);
      if (e.type === "pitOpen") this.tut.digs++;
      if (e.type === "gold") this.tut.coins++;
      this.onEvent(e);
    }
    this.tut.travelled +=
      Math.abs(world.hero.x - this.tut.x) + Math.abs(world.hero.y - this.tut.y);
    this.tut.x = world.hero.x;
    this.tut.y = world.hero.y;
    if (world.status === "won") {
      this.exitT = 0;
      this.sfx.play("portalIn");
    } else if (world.status === "dead") {
      if (this.flow.heroDied() === "gameOver") this.sfx.play("gameOver");
      else this.loadLevel();
    }
  }

  private onLevelWon(world: World): void {
    const index = this.flow.levelIndex;
    if (this.tutorialOn) {
      this.tips = { ...this.tips, tutorial: true };
      saveTips(this.tips);
    }
    this.stats.levelsCleared++;
    this.flow.levelCompleted(world.score);
    if (this.flow.mode === "campaign") {
      const wasCleared = this.progress.cleared;
      this.changeProgress(
        unlockAfter(this.progress, index, this.levels.length),
      );
      // Clearing the game for the first time hands the player the golden robot.
      this.firstClear = !wasCleared && this.progress.cleared;
      if (this.firstClear) this.changeSettings({ golden: true });
    }
    if (this.flow.state === "win") {
      this.endT = 0;
      this.fireworkT = 0;
      this.particles.clear();
    } else {
      this.sfx.play("levelClear");
    }
  }

  // ---- ending: cinematic, results, credits ---------------------------------------

  private updateEnding(dt: number, confirm: boolean): void {
    this.endT += dt;
    this.particles.update(dt);
    const state = this.flow.state;

    if (state === "win" || state === "credits") {
      // Fireworks: constant during the cinematic once the hero has arrived, lighter over the credits.
      this.fireworkT -= dt;
      const active = state === "win" ? this.endT > 3 : this.endT > 0.5;
      if (active && this.fireworkT <= 0) {
        this.fireworkT = state === "win" ? 0.45 : 1.1;
        const colors = [
          ["#ffd23a", "#fff3b0"],
          ["#ff6b6b", "#ffd2d2"],
          ["#5aa9ff", "#d2e8ff"],
          ["#7be88a", "#d8ffe0"],
        ];
        const c = colors[Math.floor(Math.random() * colors.length)];
        this.particles.burst(
          40 + Math.random() * (VIEW_W - 80),
          50 + Math.random() * 90,
          26,
          c,
          90,
          70,
          1.1,
        );
        this.sfx.play("start");
      }
    }

    const done =
      (state === "win" && this.endT >= VICTORY_TIME) ||
      (state === "credits" && this.endT >= CREDITS_DURATION);
    if (confirm || done) {
      this.flow.advanceEnding();
      this.endT = 0;
      this.fireworkT = 0;
      this.particles.clear();
      if (this.flow.state === "title") this.backToTitle();
    }
  }

  private resultsView(): ResultsView {
    const s = this.stats;
    const rank = rankFor(s, this.totalDiamonds);
    return {
      rank,
      note: RANK_NOTE[rank],
      unlocked: this.firstClear,
      lines: [
        ["FINAL SCORE", String(this.flow.score).padStart(6, "0")],
        ["LEVELS CLEARED", `${s.levelsCleared}/${this.levels.length}`],
        ["GOLD COLLECTED", String(s.gold)],
        ["DIAMONDS", `${s.diamonds}/${this.totalDiamonds}`],
        ["DEATHS", String(s.deaths)],
        ["GUARDS TRAPPED", String(s.guardsTrapped)],
        ["TOOLS USED", String(s.toolsUsed)],
        ["TIME", formatTime(s.seconds)],
      ],
    };
  }

  private backToTitle(): void {
    this.flow.toTitle();
    this.input.clearPressed(); // drop stale arrow presses from gameplay
    this.openMain();
  }

  /** Title and ending have their own tracks, a level plays its theme, jingle screens are silent. */
  /** Debug: a track picked in the panel overrides the automatic choice. */
  private forcedTrack: string | null = null;
  /** The title screen's tune: "title" (march) or "title2" (dreamy); `?title=b` picks the second. */
  private titleTrack =
    new URLSearchParams(window.location.search).get("title") === "b"
      ? "title2"
      : "title";

  private updateMusic(): void {
    const s = this.flow.state;
    if (this.forcedTrack) this.music.set(this.forcedTrack, s === "paused");
    else if (s === "title") this.music.set(this.titleTrack);
    else if (s === "playing") this.music.set(this.world?.level.theme ?? null);
    else if (s === "paused")
      this.music.set(this.world?.level.theme ?? null, true);
    else if (s === "win" || s === "results" || s === "credits")
      this.music.set("victory");
    else this.music.set(null);
  }

  private onEvent(e: GameEvent): void {
    const sfx = EVENT_SFX[e.type];
    if (sfx) this.sfx.play(sfx);
    const px = (e.x + 0.5) * TILE;
    const py = (e.y + 0.5) * TILE;
    const p = this.particles;
    switch (e.type) {
      case "laser":
        p.burst(px, py + TILE, 8, ["#ff2a2a", "#fff"], 50, 0, 0.25);
        break;
      case "pitOpen":
        p.burst(px, py, 12, ["#7b4a24", "#5e3517", "#9a6232"], 60, 200, 0.5);
        this.renderer.shake = 0.15;
        break;
      case "pitRefill":
        p.burst(px, py, 6, ["#7b4a24", "#9a6232"], 30, 150, 0.4);
        break;
      case "climbOut":
        // dirt kicked up at the rim as he heaves himself out
        p.burst(
          px,
          py - TILE / 2,
          7,
          ["#b8a890", "#8a7a68", "#6a5a48"],
          34,
          120,
          0.45,
        );
        break;
      case "climbedOut":
        p.burst(px, py + TILE / 2 - 2, 5, ["#b8a890", "#8a7a68"], 22, 60, 0.35);
        break;
      case "gold":
        p.burst(px, py, 10, ["#ffd23a", "#fff6b0"], 50, 40, 0.5);
        break;
      case "diamond":
        p.burst(px, py, 22, ["#7ff0ff", "#ffffff", "#2ab8e0"], 80, 40, 0.7);
        break;
      case "shock":
        p.burst(px, py, 16, ["#fff36b", "#8ff", "#fff"], 80, 0, 0.5);
        break;
      case "emp":
        p.burst(px, py, 30, ["#b05cff", "#e6c2ff"], 140, 0, 0.6);
        break;
      case "smoke":
        p.burst(px, py, 26, ["#dfe4ea", "#c4cbd3", "#9aa7b5"], 70, -20, 1.2);
        break;
      case "glue":
        p.burst(px, py + 8, 14, ["#8bd13a", "#c8f56a"], 45, 120, 0.6);
        break;
      case "cough":
        p.burst(px, py - 6, 5, ["#cfd3d8"], 25, -30, 0.7);
        break;
      case "boom":
        p.burst(
          px,
          py,
          60,
          ["#ff7a1a", "#ffd23a", "#fff3b0", "#ff3a2a"],
          170,
          90,
          0.9,
        );
        p.burst(px, py, 26, ["#3a3a44", "#6a6a7a"], 80, -10, 1.2);
        this.renderer.shake = 0.9;
        this.renderer.flash = 0.3;
        break;
      case "death":
        p.burst(px, py, 30, ["#5aa9ff", "#ffd23f", "#fff"], 90, 160, 0.9);
        this.renderer.shake = 0.6;
        break;
      case "guardDied":
        p.burst(px, py, 18, ["#c0392b", "#ff9a7a", "#ffd23f"], 70, 160, 0.7);
        break;
      case "doorOpen":
        p.burst(px, py, 20, ["#fff1a8", "#ffe066"], 70, -40, 0.8);
        break;
      default:
        break;
    }
  }

  private hud(): HudInfo {
    return {
      score: this.flow.score,
      lives: this.flow.lives,
      levelIndex: this.flow.levelIndex,
      totalLevels: this.flow.mode === "endless" ? 0 : this.levels.length,
    };
  }

  private draw(): void {
    this.canvas.dataset.audio = this.sfx.context?.state ?? "none";
    this.canvas.dataset.state = this.flow.state;
    const r = this.renderer;
    r.menuGeom = undefined;
    r.goldenHero = this.goldenHero();
    const state = this.flow.state;
    if (state === "win") {
      r.drawVictory(this.endT, this.particles, this.levels.length);
      return;
    }
    if (state === "results") {
      r.drawResults(this.resultsView(), this.endT);
      return;
    }
    if (state === "credits") {
      r.drawCredits(this.endT, this.particles);
      return;
    }
    if (state === "title" || !this.world) {
      if (state === "title" && this.screen === "credits")
        r.drawCredits(this.creditsT, this.particles);
      else r.drawTitle(this.clock, this.titleView());
      return;
    }
    r.drawPlay(
      this.world,
      this.hud(),
      this.particles,
      this.clock,
      this.exitT >= 0 ? this.exitT : undefined,
    );
    if (state === "paused") {
      if (this.pauseScreen === "credits")
        r.drawCredits(this.creditsT, this.particles);
      else if (this.pauseScreen === "options") {
        r.drawPanel(
          "OPTIONS",
          this.optionItems(),
          this.menu.index,
          this.touchHint("\u2191\u2193 SELECT   \u2190\u2192 ADJUST   ESC BACK", "TAP TO CHANGE   VOLUME: TAP LEFT OR RIGHT"),
          this.clock,
        );
      } else {
        r.drawPanel(
          "PAUSED",
          PAUSE_ITEMS,
          this.pauseMenu.index,
          this.touchHint("\u2191\u2193 SELECT   ENTER CONFIRM   ESC RESUME", "TAP AN ITEM   RESUME TO PLAY ON"),
          this.clock,
        );
      }
      return;
    }
    if (state === "playing" && this.introT > 0) {
      r.drawIntro(
        this.world.level.name,
        this.flow.levelIndex,
        this.clock,
        this.world.diff.stars,
      );
    } else if (state === "playing" && this.toolCards.length > 0) {
      const kind = this.toolCards[0];
      r.drawToolCard(
        kind,
        TOOL_TIPS[kind].title,
        toolTipLines(kind, this.input.mode === "touch"),
        this.toolCardTotal - this.toolCards.length,
        this.toolCardTotal,
        this.clock,
      );
    } else if (state === "playing" && this.exitT < 0 && this.tutorialOn) {
      const step = tutorialStep(
        {
          travelled: this.tut.travelled,
          digs: this.tut.digs,
          coins: this.tut.coins,
          doorOpen: this.world.doorOpen,
        },
        this.input.mode === "touch",
      );
      r.drawHint(step.lines, this.clock, this.world, step.id === "escape");
    } else if (state !== "playing") {
      const extra =
        state === "gameOver" && this.flow.mode === "endless"
          ? `ENDLESS: REACHED LEVEL ${this.flow.levelIndex + 1}`
          : this.settings.sfx
            ? ""
            : "SOUND OFF";
      r.drawBanner(state, this.hud(), extra, this.clock);
    }
  }
}
