// What rolls on each wave. A wave has points to spend and a theme that says on
// what; both come from the seed and the wave's number alone, so the page can show
// a wave before it is sent and calling it early never changes what comes.
//
// It rolls on in bunches: the slowest wagon leads and the quick ones run up behind
// it and hide there. Between two bunches there is a lull, later only between two pairs.

import {
  BUNCH_GAP, GOLDEN_EVERY, MIX_FROM, MIX_SHARE, OPENERS, PAIRS_FROM, PAIRS_FROM_TWO_WAYS, POINTS, THEMES, WAGONS, bunchesForWave, hasLoco, lullForWave, wavePoints,
} from './config.ts';
import { makeRng, pick } from './rng.ts';
import type { Theme } from './config.ts';
import type { Spawn, WagonKey } from './types.ts';

export interface Group {
  key: WagonKey;
  count: number;
}

/** Which theme wave `n` has. Worked out from the first themed wave on, so that no
 *  theme can follow itself. */
export function themeFor(seed: string, n: number): Theme {
  if (n <= OPENERS.length) return OPENERS[n - 1];
  let last = -1;
  for (let w = OPENERS.length + 1; w <= n; w += 1) {
    const open = THEMES.map((t, i) => ({ t, i })).filter(({ t, i }) => t.from <= w && i !== last);
    last = open[Math.floor(makeRng(`${seed}|theme|${w}`)() * open.length)].i;
  }
  return THEMES[last];
}

/** The second kind of trouble a later wave brings along, or null. */
export function sideFor(seed: string, n: number): Theme | null {
  if (n < MIX_FROM) return null;
  const main = themeFor(seed, n);
  return pick(makeRng(`${seed}|side|${n}`), THEMES.filter((t) => t !== main));
}

/** Everything that decides what a wave holds. In a single yard `grade` is the wave's
 *  own number; in a shift a yard's first wave can be the fifth of the long count. */
export interface Deal {
  seed: string;
  /** Where the wave stands in its yard. */
  n: number;
  /** How far along the long count it is: how much it holds, and of what. */
  grade: number;
  engines: number;
  golden: boolean;
}

export const ordinary = (seed: string, n: number): Deal => ({ seed, n, grade: n, engines: hasLoco(n) ? 1 : 0, golden: n % GOLDEN_EVERY === 0 });

/** How many of each kind a wave holds, the engine last. */
export function waveCounts(deal: Deal): Group[] {
  const { seed, grade: n } = deal;
  const side = sideFor(seed, n);
  const share = { ...themeFor(seed, n).share };
  if (side) {
    for (const key of Object.keys(share) as WagonKey[]) share[key] = (share[key] ?? 0) * (1 - MIX_SHARE);
    for (const key of Object.keys(side.share) as WagonKey[]) share[key] = (share[key] ?? 0) + (side.share[key] ?? 0) * MIX_SHARE;
  }
  const groups = (Object.keys(share) as WagonKey[]).map((key) => ({
    key,
    count: Math.max(1, Math.round((wavePoints(n) * (share[key] ?? 0)) / POINTS[key])),
  }));
  if (deal.engines > 0) groups.push({ key: 'loco', count: deal.engines });
  return groups;
}

/** Deal the wagons into bunches as evenly as they go, each with a bit of everything. */
function bunches(groups: Group[], count: number, from: number): WagonKey[][] {
  const out: WagonKey[][] = Array.from({ length: count }, () => []);
  let i = from;
  for (const g of groups) {
    for (let k = 0; k < g.count; k += 1) {
      out[i % count].push(g.key);
      i += 1;
    }
  }
  const slowFirst = (a: WagonKey, b: WagonKey): number => WAGONS[a].speed - WAGONS[b].speed;
  return out.filter((b) => b.length > 0).map((b) => b.sort(slowFirst));
}

/** The timetable for a wave: when each wagon rolls on, in seconds, and by which way. */
export function planWave(deal: Deal, routes = 1): Spawn[] {
  const { seed, grade: n } = deal;
  const rng = makeRng(`${seed}|wave|${n}`);
  const dealt = bunches(waveCounts(deal), bunchesForWave(n), Math.floor(rng() * 5));
  const pairs = n >= (routes > 1 ? PAIRS_FROM_TWO_WAYS : PAIRS_FROM);
  const spawns: Spawn[] = [];
  let at = 0;
  dealt.forEach((bunch, b) => {
    const route = (b + deal.n) % routes;
    for (const key of bunch) {
      spawns.push({ at, key, golden: false, route });
      at += BUNCH_GAP * (0.8 + 0.4 * rng());
    }
    if (!pairs || b % 2 === 1) at += lullForWave(n) * (0.8 + 0.4 * rng());
  });
  if (deal.golden) spawns.push({ at: at - 1, key: 'skate', golden: true, route: deal.n % routes });
  return spawns;
}
