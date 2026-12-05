import data from './levels.json';
import type { LevelDef } from './types.js';

/** The hills, in order. Authored as data so the headless check can replay them. */
export const levels = data as unknown as LevelDef[];
