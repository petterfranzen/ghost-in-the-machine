import { BLACK, matches, pour } from "./colour.js";
import { JARS } from "./levels.js";
export function waterFor(history) {
    return history.reduce((water, entry) => pour(water, JARS[entry.jar].colour, entry.measures), BLACK);
}
export function isMatched(history, level) {
    return matches(waterFor(history), level.target);
}
