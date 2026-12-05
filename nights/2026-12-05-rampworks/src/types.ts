/** Shared shapes for Rampworks. */
export interface Vec {
  x: number;
  y: number;
}

/** A ramp the player drew, kept as the two endpoints of its top surface. */
export interface Plank {
  a: Vec;
  b: Vec;
}

/** A solid stone in the pit: a pillar to land on or a wall to avoid. */
export interface Stone {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface LevelDef {
  id: number;
  hint: string;
  budget: number;
  start: Vec;
  goal: Vec;
  ground: Vec[];
  stones?: Stone[];
  /** Solution strokes (each a polyline) the headless check replays to prove the hill is beatable. */
  solution: Vec[][];
}

/** The letterboxed playfield: world coords sit inside it, offset down by worldY. */
export const VIEW = { w: 900, h: 760, worldY: 200 } as const;

export type Phase = 'plan' | 'run' | 'won';
