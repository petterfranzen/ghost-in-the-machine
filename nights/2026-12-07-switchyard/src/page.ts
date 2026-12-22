// Small things the page says, worked out from the state without touching the page.

import { GOLDEN_EVERY } from './config.ts';
import { waveCounts } from './waves.ts';
import type { GameState } from './state.ts';
import type { WagonKey } from './types.ts';

/** Wagons still to deal with this wave: those on the rails and those not yet released. */
export const waveLeft = (state: GameState): number => state.spawns.length - state.spawnIndex + state.wagons.length;

/** A brief as printed on a card: one short sentence after another, no dashes. */
export const sentences = (text: string): string => text.replace(/ \u2014 (.)/g, (_, c: string) => `. ${c.toUpperCase()}`);

/** One kind of wagon due on a wave, and how many of them. */
export interface Due {
  key: WagonKey;
  count: number;
  golden: boolean;
}

/**
 * What the next wave brings: the kinds and their counts from `waveCounts`, which
 * reads the wave's shape without drawing on the seeded random numbers, and the
 * brass special on every fifth. `planWave` must not be used for this — it spends
 * the seed and would send a different run down the rails.
 */
export function dueWagons(wave: number): Due[] {
  const out: Due[] = waveCounts(wave).map(({ key, count }) => ({ key, count, golden: false }));
  if (wave % GOLDEN_EVERY === 0) out.push({ key: 'skate', count: 1, golden: true });
  return out;
}
