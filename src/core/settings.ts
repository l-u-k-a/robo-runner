export interface Settings {
  music: boolean;
  sfx: boolean;
  /** 0..10, 5 is the default level. */
  musicVolume: number;
  /** Use the golden robot skin (unlocked by clearing the game). */
  golden: boolean;
  /** Touch controls: stick that starts under the thumb, or a fixed D-pad. */
  controlScheme: "float" | "fixed";
  /** Two dig buttons (left and right), or one that digs the way the robot faces. */
  digMode: "two" | "one";
  /** Which hand holds the stick: the stick is on the left for "right"-handed players. */
  handedness: "right" | "left";
  /** Size of the touch controls, 1 (small) to 3 (large). */
  controlSize: 1 | 2 | 3;
  /** Opacity of the touch controls, 1 (faint) to 4 (solid). */
  controlOpacity: 1 | 2 | 3 | 4;
  /** Short vibration on button presses (Android only). */
  haptics: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  music: true,
  sfx: true,
  musicVolume: 5,
  golden: false,
  controlScheme: "float",
  digMode: "two",
  handedness: "right",
  controlSize: 2,
  controlOpacity: 3,
  haptics: true,
};
export const MAX_VOLUME = 10;
const KEY = "robo-runner.settings";

type ReadStore = Pick<Storage, "getItem">;
type WriteStore = Pick<Storage, "setItem">;

export const clampVolume = (n: number): number =>
  Math.max(0, Math.min(MAX_VOLUME, Math.round(n)));

/** Reads saved options; anything missing or invalid falls back to the defaults. */
export function loadSettings(store?: ReadStore): Settings {
  try {
    const raw = (store ?? window.localStorage).getItem(KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const p = JSON.parse(raw) as Partial<Settings>;
    return {
      music: typeof p.music === "boolean" ? p.music : DEFAULT_SETTINGS.music,
      sfx: typeof p.sfx === "boolean" ? p.sfx : DEFAULT_SETTINGS.sfx,
      musicVolume:
        typeof p.musicVolume === "number" && Number.isFinite(p.musicVolume)
          ? clampVolume(p.musicVolume)
          : DEFAULT_SETTINGS.musicVolume,
      golden:
        typeof p.golden === "boolean" ? p.golden : DEFAULT_SETTINGS.golden,
      controlScheme: p.controlScheme === "fixed" ? "fixed" : "float",
      digMode: p.digMode === "one" ? "one" : "two",
      handedness: p.handedness === "left" ? "left" : "right",
      controlSize: p.controlSize === 1 || p.controlSize === 3 ? p.controlSize : 2,
      controlOpacity:
        p.controlOpacity === 1 || p.controlOpacity === 2 || p.controlOpacity === 4
          ? p.controlOpacity
          : 3,
      haptics:
        typeof p.haptics === "boolean" ? p.haptics : DEFAULT_SETTINGS.haptics,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(s: Settings, store?: WriteStore): void {
  try {
    (store ?? window.localStorage).setItem(KEY, JSON.stringify(s));
  } catch {
    // Storage can be unavailable (private mode); options simply will not persist.
  }
}
