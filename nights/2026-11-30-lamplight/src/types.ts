export interface Cell {
  kind: "path" | "stone";
  /** A carved count (0-4) on a stone; null for a plain stone or a path. */
  number: number | null;
}

export interface Level {
  name: string;
  hint: string;
  /** One string per row: '.' path, '#' stone, '0'-'4' a carved stone. */
  grid: string[];
  /** A known-good arrangement of lanterns, as "row,col" keys. */
  solution: string[];
}

export interface Ripple {
  x: number;
  y: number;
  age: number;
  life: number;
  size: number;
  warm: boolean;
}
