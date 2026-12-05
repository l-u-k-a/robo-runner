/**
 * Chiptune track data. A track is N bars of 16 steps (N = lead.length, usually 4 or 8).
 *  - `lead`: one 16-char string per bar. '.' = rest, otherwise a hex digit = scale degree
 *    (degrees past the scale length wrap into the next octave).
 *  - `bass`: scale degree of the bass root for each bar (same length as `lead`).
 */
export type DrumStyle = "none" | "sparse" | "march" | "drive";

export interface Track {
  bpm: number;
  root: number; // MIDI note of the scale root for the bass; lead plays one octave higher
  scale: number[];
  lead: string[];
  bass: number[];
  drums: DrumStyle;
  leadWave: OscillatorType;
  /** Lead note length in steps. */
  leadLen: number;
  /** Bass plays on every step multiple of this. */
  bassEvery: number;
  /** Repeat each lead note 3 steps later, quieter, for a spacious feel. */
  echo?: boolean;
  /**
   * An optional second voice: same bar format as `lead`, one string per bar. Use it for harmony
   * (a third or fourth below the lead) or for a running arpeggio under the melody.
   */
  lead2?: string[];
  lead2Wave?: OscillatorType;
  /** Volume of the second voice (the lead is 0.07). */
  lead2Vol?: number;
  /** Second-voice note length in steps. */
  lead2Len?: number;
  /** A snare roll on the last beat of the final bar, and a cymbal when the loop restarts. */
  fill?: boolean;
}

/** The same melody moved `by` scale degrees (negative = lower, clamped at the root). */
const shiftBars = (bars: string[], by: number): string[] =>
  bars.map((b) =>
    [...b]
      .map((c) =>
        c === "." ? c : Math.max(0, parseInt(c, 16) + by).toString(16),
      )
      .join(""),
  );
/** Keeps every other step of a bar (an arpeggio at half speed). */
const halfBars = (bars: string[]): string[] =>
  bars.map((b) => [...b].map((c, i) => (i % 2 === 0 ? c : ".")).join(""));
const REST = "................";

const MINOR = [0, 2, 3, 5, 7, 8, 10];

export const TRACKS: Record<string, Track> = {
  // Title A, "adventurous march": 16 bars. Fanfare intro, the main theme, a lifted second
  // section in the relative major, then the theme again over a running arpeggio.
  title: {
    bpm: 104,
    root: 45,
    scale: MINOR,
    lead: [
      // intro
      "0.0.4...4.4.7...",
      "7.7.9...7.5.4...",
      "0.0.4...4.4.7...",
      "9.9.7.5.4.2.4...",
      // main theme
      "7...9.7.4...2.4.",
      "5...7.5.4...2...",
      "3.5.7...9.7.5.3.",
      "4...6.4.2...4...",
      // lifted
      "9...b.9.7...9.b.",
      "a...9.7.6...7.9.",
      "9.7.5...7.9.b.c.",
      "b.9.8.7.8.9.b.d.",
      // return
      "7...9.7.4...2.4.",
      "5...7.5.4...2...",
      "3.5.7...9.7.5.3.",
      "9.7.5.4.2.4.0...",
    ],
    bass: [0, 0, 0, 4, 0, 5, 3, 4, 2, 6, 5, 4, 0, 5, 3, 4],
    lead2: [
      ...Array(4).fill(REST),
      ...Array(4).fill(REST),
      ...shiftBars(
        [
          "9...b.9.7...9.b.",
          "a...9.7.6...7.9.",
          "9.7.5...7.9.b.c.",
          "b.9.8.7.8.9.b.d.",
        ],
        -2,
      ),
      "0242024202420242",
      "5025502550255025",
      "3503350335033503",
      "4614461446144614",
    ],
    lead2Wave: "square",
    lead2Vol: 0.03,
    lead2Len: 1,
    drums: "march",
    leadWave: "square",
    leadLen: 2,
    bassEvery: 2,
    fill: true,
  },
  // Title B, "dreamy synth": the same shape, slower and softer. An arpeggio shimmers underneath
  // the whole way, thin in the verse and running in the return.
  title2: {
    bpm: 76,
    root: 50,
    scale: [0, 2, 3, 5, 7, 9, 10], // dorian
    lead: [
      ...Array(4).fill(REST),
      "7.......9...7...",
      "5.......7...5...",
      "8.......a...8...",
      "6...8...7.......",
      "9...b...9...7...",
      "a...c...a...8...",
      "b...d...b...9...",
      "7...8...9...a...",
      "7.......9...7...",
      "5.......7...5...",
      "8...a...b...a...",
      "e.......7.......",
    ],
    bass: [0, 3, 6, 4, 0, 3, 6, 4, 2, 3, 4, 0, 0, 3, 6, 4],
    lead2: [
      "0247742002477420",
      "3575753735757537",
      "68a8a86868a8a868",
      "4686864646868646",
      ...halfBars([
        "0247742002477420",
        "3575753735757537",
        "68a8a86868a8a868",
        "4686864646868646",
      ]),
      "2462642624626426",
      "3575753735757537",
      "4686864646868646",
      "0247742002477420",
      "0247742002477420",
      "3575753735757537",
      "68a8a86868a8a868",
      "4686864646868646",
    ],
    lead2Wave: "sine",
    lead2Vol: 0.05,
    lead2Len: 2,
    drums: "sparse",
    leadWave: "triangle",
    leadLen: 4,
    bassEvery: 8,
    echo: true,
    fill: true,
  },
  space: {
    bpm: 108,
    root: 40,
    scale: MINOR,
    lead: [
      "0.2.4.7.9.7.4.2.",
      "0.3.5.7.a.7.5.3.",
      "2.4.6.9.b.9.6.4.",
      "4.7.9.b.9.7.4...",
    ],
    bass: [0, 3, 5, 4],
    drums: "drive",
    leadWave: "triangle",
    leadLen: 2,
    bassEvery: 2,
    echo: true,
  },
  crystal: {
    bpm: 84,
    root: 52,
    scale: [0, 2, 4, 7, 9], // bell-like pentatonic
    lead: [
      "4...7...9...7...",
      "9...7...4...2...",
      "2...4...7...9...",
      "7...4...2...0...",
    ],
    bass: [0, 3, 2, 1],
    drums: "none",
    leadWave: "triangle",
    leadLen: 3,
    bassEvery: 8,
    echo: true,
  },
  dojo: {
    bpm: 92,
    root: 45,
    scale: [0, 2, 3, 7, 8], // hirajoshi
    lead: [
      "0...2.3.....7...",
      "8...7...3.2.0...",
      "0...3...7.8.7.3.",
      "2...0.......3...",
    ],
    bass: [0, 3, 2, 0],
    drums: "sparse",
    leadWave: "triangle",
    leadLen: 3,
    bassEvery: 4,
    echo: true,
  },
  candy: {
    bpm: 126,
    root: 48,
    scale: [0, 2, 4, 5, 7, 9, 11],
    lead: [
      "0.2.4.5.7...4.2.",
      "5.7.9.a.9...7.5.",
      "4.5.7.9.b.9.7.4.",
      "7.5.4.2.0...4.0.",
    ],
    bass: [0, 3, 4, 0],
    drums: "march",
    leadWave: "square",
    leadLen: 2,
    bassEvery: 2,
  },
  // Georgian folk feel: a drone, a lively dance tune and a second voice a fourth below.
  tbilisoba: {
    bpm: 132,
    root: 50,
    scale: [0, 2, 4, 5, 7, 9, 10], // mixolydian
    lead: [
      "4.5.7.7.9.7.5.4.",
      "5.4.2.4.5...2...",
      "4.5.7.7.9.7.5.4.",
      "5.7.9.a.9...7...",
      "9.9.a.9.7.7.9.7.",
      "5.5.7.5.4.4.5.4.",
      "2.4.5.7.9.a.9.7.",
      "7.5.4.2.4...0...",
    ],
    lead2: shiftBars(
      [
        "4.5.7.7.9.7.5.4.",
        "5.4.2.4.5...2...",
        "4.5.7.7.9.7.5.4.",
        "5.7.9.a.9...7...",
        "9.9.a.9.7.7.9.7.",
        "5.5.7.5.4.4.5.4.",
        "2.4.5.7.9.a.9.7.",
        "7.5.4.2.4...0...",
      ],
      -3,
    ),
    lead2Wave: "triangle",
    lead2Vol: 0.05,
    lead2Len: 2,
    bass: [0, 0, 3, 0, 0, 0, 4, 0],
    drums: "march",
    leadWave: "square",
    leadLen: 2,
    bassEvery: 4,
  },
  matrix: {
    bpm: 118,
    root: 38,
    scale: [0, 3, 5, 6, 7, 10], // minor blues: tense, hacker feel
    lead: [
      "0..3..5..6..3..0",
      "0..3..5..8..7..5",
      "5..6..7..a..8..7",
      "6..5..3..0......",
    ],
    bass: [0, 0, 2, 4],
    drums: "drive",
    leadWave: "square",
    leadLen: 2,
    bassEvery: 2,
    echo: true,
  },
  // Triumphant 8-bar fanfare for the ending, major key with an echo.
  victory: {
    bpm: 112,
    root: 48,
    scale: [0, 2, 4, 5, 7, 9, 11],
    lead: [
      "0...2...4...7...",
      "9...7...9...b...",
      "7...9...b...c...",
      "e.......c.......",
      "9...b...c...e...",
      "f...e...c...b...",
      "9...7...9...b...",
      "c.......0.......",
    ],
    bass: [0, 3, 4, 0, 3, 4, 4, 0],
    drums: "march",
    leadWave: "square",
    leadLen: 3,
    bassEvery: 2,
    echo: true,
  },
  temple: {
    bpm: 108,
    root: 50,
    scale: [0, 1, 4, 5, 7, 8, 10], // phrygian dominant
    lead: [
      "0.1.4.1.0.1.4.5.",
      "4.5.7.5.4.1.0...",
      "7.8.7.5.4.5.4.1.",
      "0.1.0...4...0...",
    ],
    bass: [0, 0, 3, 0],
    drums: "march",
    leadWave: "square",
    leadLen: 2,
    bassEvery: 2,
  },
  ruins: {
    bpm: 124,
    root: 48,
    scale: [0, 2, 4, 7, 9], // major pentatonic
    lead: [
      "0.2.4.2.5.4.2.0.",
      "2.4.5.4.7.5.4.2.",
      "5.7.8.7.5.4.2.4.",
      "5.4.2.0.2.4.2...",
    ],
    bass: [0, 3, 4, 0],
    drums: "drive",
    leadWave: "triangle",
    leadLen: 2,
    bassEvery: 2,
  },
  fortress: {
    bpm: 92,
    root: 40,
    scale: MINOR,
    lead: [
      "0...0.2.3...2.0.",
      "0...0.2.4...3.2.",
      "5...5.4.3...2.0.",
      "2.3.4.3.2...0...",
    ],
    bass: [0, 0, 5, 4],
    drums: "march",
    leadWave: "square",
    leadLen: 3,
    bassEvery: 4,
  },
  crypt: {
    bpm: 70,
    root: 45,
    scale: [0, 1, 3, 5, 7, 8, 10], // phrygian
    lead: [
      "0.......1.......",
      "3.....2.1.......",
      "0.......4.....3.",
      "1.......0.......",
    ],
    bass: [0, 0, 1, 0],
    drums: "sparse",
    leadWave: "triangle",
    leadLen: 4,
    bassEvery: 8,
  },
  sanctum: {
    bpm: 132,
    root: 50,
    scale: MINOR,
    lead: [
      "0235753202357532",
      "0245754202457542",
      "3578a8753578a875",
      "2457975424579754",
    ],
    bass: [0, 0, 3, 4],
    drums: "drive",
    leadWave: "square",
    leadLen: 1,
    bassEvery: 2,
  },
  jungle: {
    bpm: 118,
    root: 48,
    scale: [0, 2, 4, 7, 9], // major pentatonic, tribal feel
    lead: [
      "0.0.2.4.2.0.4.2.",
      "4.4.5.7.5.4.2.0.",
      "7.5.4.5.7.8.7.5.",
      "4.2.0.2.4...0...",
    ],
    bass: [0, 3, 4, 0],
    drums: "march",
    leadWave: "triangle",
    leadLen: 2,
    bassEvery: 2,
  },
  ice: {
    bpm: 84,
    root: 57,
    scale: [0, 2, 4, 5, 7, 9, 11],
    lead: [
      "4...7...9...7...",
      "5...9...b...9...",
      "7...9...c...9...",
      "9...7...4.......",
    ],
    bass: [0, 5, 3, 4],
    drums: "sparse",
    leadWave: "triangle",
    leadLen: 3,
    bassEvery: 8,
  },
  volcano: {
    bpm: 100,
    root: 38,
    scale: [0, 1, 3, 5, 7, 8, 10], // phrygian
    lead: [
      "0.0.1.0.3.0.1.0.",
      "0.0.1.0.5.3.1.0.",
      "7.7.8.7.5.5.3.1.",
      "0.1.3.5.3.1.0...",
    ],
    bass: [0, 0, 1, 0],
    drums: "drive",
    leadWave: "square",
    leadLen: 2,
    bassEvery: 2,
  },
  atlantis: {
    bpm: 76,
    root: 52,
    scale: [0, 2, 4, 6, 7, 9, 11], // lydian
    lead: [
      "0.......4.......",
      "2.......6.....4.",
      "5.......7.......",
      "4.....2.0.......",
    ],
    bass: [0, 3, 4, 0],
    drums: "sparse",
    leadWave: "triangle",
    leadLen: 4,
    bassEvery: 8,
  },
  desert: {
    bpm: 96,
    root: 45,
    scale: [0, 1, 4, 5, 7, 8, 11], // double harmonic
    lead: [
      "0.1.4.5.4.1.0...",
      "4.5.7.8.7.5.4.1.",
      "8.7.5.4.1.0.1.4.",
      "5.4.1.0...0.....",
    ],
    bass: [0, 0, 4, 0],
    drums: "march",
    leadWave: "square",
    leadLen: 2,
    bassEvery: 2,
  },
  cyber: {
    bpm: 138,
    root: 45,
    scale: MINOR,
    lead: [
      "0472047204720472",
      "0572057205720572",
      "3a753a753a753a75",
      "2597259725972597",
    ],
    bass: [0, 0, 3, 4],
    drums: "drive",
    leadWave: "square",
    leadLen: 1,
    bassEvery: 2,
  },
  mansion: {
    bpm: 66,
    root: 43,
    scale: [0, 2, 3, 5, 7, 8, 11], // harmonic minor
    lead: [
      "4.......3.......",
      "2.......0.....1.",
      "4.....5.6.......",
      "7.......4.......",
    ],
    bass: [0, 4, 3, 0],
    drums: "sparse",
    leadWave: "triangle",
    leadLen: 4,
    bassEvery: 8,
  },
  sky: {
    bpm: 128,
    root: 55,
    scale: [0, 2, 4, 5, 7, 9, 11],
    lead: [
      "0.2.4.7.9.7.4.2.",
      "0.2.4.7.9.b.9.7.",
      "5.7.9.b.c.b.9.7.",
      "9.7.4.2.0...4...",
    ],
    bass: [0, 4, 3, 4],
    drums: "drive",
    leadWave: "square",
    leadLen: 2,
    bassEvery: 2,
  },
};
