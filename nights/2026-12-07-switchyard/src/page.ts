// Small things the page says, worked out from the state without touching the page.

import type { GameState } from './state.ts';

/** Wagons still to deal with this wave: those on the rails and those not yet released. */
export const waveLeft = (state: GameState): number => state.spawns.length - state.spawnIndex + state.wagons.length;

/** A brief as printed on a card: one short sentence after another, no dashes. */
export const sentences = (text: string): string => text.replace(/ \u2014 (.)/g, (_, c: string) => `. ${c.toUpperCase()}`);
