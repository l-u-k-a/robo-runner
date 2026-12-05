import type { Theme } from "../game/types";

/** Look of the diggable floor ('#'). */
export type GroundStyle =
  | "earth"
  | "mud"
  | "sand"
  | "tile"
  | "tileIce"
  | "tileDark"
  | "redbrick"
  | "iron"
  | "circuit"
  | "circuitGreen"
  | "circuitViolet"
  | "hull"
  | "ore"
  | "planks"
  | "frosting"
  | "cobble";

/** Look of the undiggable floor ('@'). Tech themes get heavy armour plating. */
export type StoneStyle = "stone" | "armor" | "peppermint";

/**
 * Small overlays laid on the floor tiles of a theme. "Top" ones sit on the
 * floor (drawn 5 px above the tile), "under" ones hang from its underside.
 */
export const TOP_DECOR = [
  "snow",
  "algae",
  "sand",
  "moss",
  "bones",
  "ash",
  "grass",
  "cactus",
  "petals",
  "sprinkles",
  "shards",
  "leaves",
  "rubble",
  "neon",
  "data",
  "runes",
  "rug",
] as const;
export const UNDER_DECOR = [
  "vines",
  "chains",
  "webs",
  "drips",
  "icicles",
  "garland",
  "stalactites",
  "wires",
  "syrup",
  "lanterns",
] as const;
export type TopDecor = (typeof TOP_DECOR)[number];
export type UnderDecor = (typeof UNDER_DECOR)[number];
export type Decor = TopDecor | UnderDecor;
export const DECOR_VARIANTS = 4;

export const isUnderDecor = (d: Decor): d is UnderDecor =>
  (UNDER_DECOR as readonly string[]).includes(d);

export interface Surface {
  ground: GroundStyle;
  stone: StoneStyle;
  decor?: Decor[];
}

export const GROUND_STYLES: GroundStyle[] = [
  "earth",
  "mud",
  "sand",
  "tile",
  "tileIce",
  "tileDark",
  "redbrick",
  "iron",
  "circuit",
  "circuitGreen",
  "circuitViolet",
  "hull",
  "ore",
  "planks",
  "frosting",
  "cobble",
];

/** Every theme picks its floor material. The Record type forces new themes to choose one. */
export const THEME_SURFACE: Record<Theme, Surface> = {
  temple: { ground: "sand", stone: "stone", decor: ["sand"] },
  ruins: { ground: "earth", stone: "stone", decor: ["moss", "vines"] },
  fortress: { ground: "redbrick", stone: "stone", decor: ["rubble", "chains"] },
  crypt: { ground: "tileDark", stone: "stone", decor: ["bones", "webs"] },
  sanctum: { ground: "circuitViolet", stone: "armor", decor: ["runes"] },
  jungle: { ground: "mud", stone: "stone", decor: ["grass", "vines"] },
  ice: { ground: "tileIce", stone: "stone", decor: ["snow", "icicles"] },
  volcano: { ground: "iron", stone: "stone", decor: ["ash", "drips"] },
  atlantis: { ground: "tile", stone: "stone", decor: ["algae"] },
  desert: { ground: "sand", stone: "stone", decor: ["sand", "cactus"] },
  cyber: { ground: "circuit", stone: "armor", decor: ["neon", "wires"] },
  mansion: { ground: "tile", stone: "stone", decor: ["rug", "webs"] },
  sky: { ground: "earth", stone: "stone", decor: ["grass"] },
  matrix: { ground: "circuitGreen", stone: "armor", decor: ["data"] },
  space: { ground: "hull", stone: "armor", decor: ["neon", "wires"] },
  crystal: { ground: "ore", stone: "stone", decor: ["shards", "stalactites"] },
  dojo: { ground: "planks", stone: "stone", decor: ["petals", "lanterns"] },
  candy: {
    ground: "frosting",
    stone: "peppermint",
    decor: ["sprinkles", "syrup"],
  },
  tbilisoba: { ground: "cobble", stone: "stone", decor: ["leaves", "garland"] },
};

/** Colours used inside a pit: the cavity wall and the material that refills it. */
export const PIT_COLORS: Record<GroundStyle, { fill: string; cavity: string }> =
  {
    earth: { fill: "#7b4a24", cavity: "#1a0d05" },
    mud: { fill: "#4a3320", cavity: "#150d06" },
    sand: { fill: "#dcbc72", cavity: "#5a4420" },
    tile: { fill: "#d9a85a", cavity: "#3a2810" },
    tileIce: { fill: "#bfe6f5", cavity: "#1a3a4a" },
    tileDark: { fill: "#3e4a4c", cavity: "#080c0c" },
    redbrick: { fill: "#b0442c", cavity: "#2a0e08" },
    iron: { fill: "#5c6672", cavity: "#0c0e12" },
    circuit: { fill: "#1a222c", cavity: "#04080c" },
    circuitGreen: { fill: "#1a2c22", cavity: "#030a06" },
    circuitViolet: { fill: "#241a34", cavity: "#07040c" },
    hull: { fill: "#7d8794", cavity: "#0c0e12" },
    ore: { fill: "#4a4452", cavity: "#0a0810" },
    planks: { fill: "#a8743a", cavity: "#1a0f06" },
    frosting: { fill: "#e8b878", cavity: "#3a2010" },
    cobble: { fill: "#8a8070", cavity: "#1a1612" },
  };

export const spriteKeyGround = (style: GroundStyle, top: boolean): string =>
  `tile.${style}.${top ? "top" : "mid"}`;
export const spriteKeyStone = (style: StoneStyle): string => `tile.${style}`;

/** Sprite key of a floor decoration; `variant` is any integer (it is wrapped). */
export const spriteKeyDecor = (decor: Decor, variant: number): string =>
  `decor.${decor}.${((variant % DECOR_VARIANTS) + DECOR_VARIANTS) % DECOR_VARIANTS}`;
