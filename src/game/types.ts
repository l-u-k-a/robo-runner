export type Tile =
  "empty" | "ground" | "stone" | "ladder" | "rope" | "zipR" | "zipL";
export type ToolKind =
  "shock" | "decoy" | "emp" | "boots" | "smoke" | "glue" | "bomb";
/** Every theme, in the order the generated levels cycle through them. */
export const THEMES = [
  "temple",
  "ruins",
  "fortress",
  "crypt",
  "sanctum",
  "jungle",
  "ice",
  "volcano",
  "atlantis",
  "desert",
  "cyber",
  "mansion",
  "sky",
  "matrix",
  "space",
  "crystal",
  "dojo",
  "candy",
  "tbilisoba",
] as const;
export type Theme = (typeof THEMES)[number];

export interface Pos {
  x: number;
  y: number;
}

export interface LevelDef {
  name: string;
  theme: Theme;
  map: string[];
}

export interface ParsedLevel {
  name: string;
  theme: Theme;
  tiles: Tile[][];
  gold: Pos[];
  diamonds: Pos[];
  items: (Pos & { kind: ToolKind })[];
  hero: Pos;
  guards: Pos[];
  exit: Pos;
}

export const isHang = (t: Tile): boolean =>
  t === "rope" || t === "zipR" || t === "zipL";
export const isZip = (t: Tile): boolean => t === "zipR" || t === "zipL";
