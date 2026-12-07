// What walks on each wave: counts per kind, scrambled a little, spaced out.

import { GOLDEN_EVERY, WAVE_TYPES, gapForWave } from './config.ts';
import type { EnemyKey, Spawn } from './types.ts';
import type { Rng } from './rng.ts';

export interface Group {
  key: EnemyKey;
  count: number;
}

/** How many of each kind a wave holds — kinds unlock as the waves go on. */
export function waveCounts(n: number): Group[] {
  return WAVE_TYPES.filter((t) => t.from <= n).map((t) => ({ key: t.key, count: Math.round(t.base + t.grow * (n - t.from)) }));
}

/** Deal the kinds out round-robin, starting at a seeded offset, so a wave is
 *  mixed rather than sorted. */
function interleave(groups: Group[], offset: number): EnemyKey[] {
  const left = groups.map((g) => ({ key: g.key, left: g.count }));
  const out: EnemyKey[] = [];
  let i = offset;
  while (left.some((g) => g.left > 0)) {
    const g = left[i % left.length];
    if (g.left > 0) {
      out.push(g.key);
      g.left -= 1;
    }
    i += 1;
  }
  return out;
}

/** The schedule for wave `n`: when each enemy walks on, in seconds. */
export function planWave(n: number, rng: Rng): Spawn[] {
  const groups = waveCounts(n);
  const offset = Math.floor(rng() * Math.max(1, groups.length));
  const keys = interleave(groups, offset);
  const gap = gapForWave(n);
  const spawns: Spawn[] = keys.map((key, i) => ({ at: i * gap, key, golden: false }));
  if (n % GOLDEN_EVERY === 0) spawns.push({ at: keys.length * gap + 1.5, key: 'aphid', golden: true });
  return spawns;
}
