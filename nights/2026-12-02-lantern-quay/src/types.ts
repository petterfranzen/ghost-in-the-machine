// Shared shapes for Lantern Quay. Kept tiny and dependency-free.

/** A boat lies along one axis: "h" spans columns, "v" spans rows. */
export type Axis = "h" | "v";

/** A boat on the water. `x`/`y` are the top-left cell of its hull. */
export interface Boat {
  readonly id: number;
  readonly x: number;
  readonly y: number;
  readonly len: number;
  readonly axis: Axis;
  /** The lantern-boat: when it reaches the mouth the quay is cleared. */
  readonly lantern: boolean;
  /** A moored barge never moves; it is a boat-shaped wall. */
  readonly moored: boolean;
}

/** A quay the player solves. The grid is authored as text, one string per row. */
export interface Level {
  readonly name: string;
  /** Rows of a rectangle. `.` water, `#` jetty, a letter a boat (lowercase = moored). */
  readonly grid: readonly string[];
  /** Row of the harbour mouth on the right edge. */
  readonly exit: number;
  /** The single new rule this quay introduces. */
  readonly rule: string;
  /** One line shown once, to teach the rule. */
  readonly hint: string;
}

/** A level compiled into cells and boats. */
export interface Parsed {
  readonly w: number;
  readonly h: number;
  readonly boats: readonly Boat[];
  readonly jetties: ReadonlySet<number>;
  readonly exit: number;
  readonly lanternId: number;
}

/** One reachable position for a boat, `dist` cells away along its lane. */
export interface Slide {
  readonly x: number;
  readonly y: number;
  readonly dist: number;
}
