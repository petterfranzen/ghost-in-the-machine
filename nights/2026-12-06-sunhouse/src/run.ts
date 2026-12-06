// A run: the seven beds ahead of you, the deck you carry and how you are doing.
import { RARE_POOL, REWARD_POOL, STARTING_DECK } from './cards.ts';
import { BY_TIER, ENEMIES, TIER_PLAN } from './enemies.ts';
import type { EnemyDef } from './enemies.ts';
import { pick, pickN, shuffle } from './rng.ts';
import type { Rng } from './rng.ts';
import type { CombatState } from './combat.ts';

export const VITALITY_MAX = 80;
export const HEAL_PER_BED = 8;
export const BLOOM_GROWTH = 10;
export const BLOOM_SUN = 4;

export interface Run {
  seed: number;
  deck: string[];
  vitality: number;
  beds: EnemyDef[];
  bed: number;
  baseSun: number;
  bloomed: boolean;
  rewards: string[];
}

// One enemy per tier, never the same plant twice in a row.
export function generateBeds(rng: Rng): EnemyDef[] {
  let previous = '';
  return TIER_PLAN.map((tier) => {
    const pool = BY_TIER[tier];
    const fresh = pool.filter((id) => id !== previous);
    const id = pick(fresh.length ? fresh : pool, rng);
    previous = id;
    return ENEMIES[id];
  });
}

export function offerRewards(rng: Rng): string[] {
  if (rng() < 0.18) {
    const picks = pickN(REWARD_POOL, 2, rng);
    return shuffle([...picks, pick(RARE_POOL, rng)], rng);
  }
  return pickN(REWARD_POOL, 3, rng);
}

export function newRun(seed: number, rng: Rng): Run {
  return {
    seed,
    deck: [...STARTING_DECK],
    vitality: VITALITY_MAX,
    beds: generateBeds(rng),
    bed: 0,
    baseSun: 3,
    bloomed: false,
    rewards: offerRewards(rng),
  };
}

export const isLastBed = (run: Run): boolean => run.bed >= run.beds.length - 1;

// After a bed is won: pick a reward, heal a little, and deal the next beds.
export function advance(run: Run, chosen: string, rng: Rng): void {
  run.deck.push(chosen);
  run.vitality = Math.min(VITALITY_MAX, run.vitality + HEAL_PER_BED);
  run.bed += 1;
  run.rewards = offerRewards(rng);
}

// The one-time moment the run quietly changes: ten Growth opens the sunflower.
// The one-time moment the run quietly changes: ten Growth opens the sunflower.
// Pass the fight in and the extra Sun lands this fight too, from its next turn,
// which is what the toast promises.
export function checkBloom(run: Run, growth: number, combat?: CombatState): boolean {
  if (run.bloomed || growth < BLOOM_GROWTH) return false;
  run.bloomed = true;
  run.baseSun = BLOOM_SUN;
  if (combat) combat.sunBase = BLOOM_SUN;
  return true;
}
