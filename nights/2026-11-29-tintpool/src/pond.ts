import { BLACK, matches, pour } from "./colour.js";
import { JARS } from "./levels.js";
import type { Level, Pour, RGB } from "./types.js";

export function waterFor(history: Pour[]): RGB {
  return history.reduce((water, entry) => pour(water, JARS[entry.jar].colour, entry.measures), BLACK);
}

export function isMatched(history: Pour[], level: Level): boolean {
  return matches(waterFor(history), level.target);
}
