// What rolls on each wave. A wave has points to spend and a theme that says on
// what; both come from the seed and the wave's number alone, so the page can show
// a wave before it is sent and calling it early never changes what comes.
//
// It rolls on in bunches: the slowest wagon leads and the quick ones run up behind
// it and hide there. Between two bunches there is a lull, later only between two pairs.

import {
  BUNCH_GAP, GOLDEN_EVERY, MIX_FROM, MIX_SHARE, OPENERS, PAIRS_FROM, PAIRS_FROM_TWO_WAYS, POINTS, RARE, RARE_FROM, RARE_MORE, RARE_MOST, RARE_STEP, THEMES, WAGONS, LEG_LULL, bunchesForWave, hasLoco, lullForWave, wavePoints,
} from './config.ts';
import { makeRng, pick } from './rng.ts';
import type { Theme } from './config.ts';
import type { RareKey, Spawn, WagonKey } from './types.ts';

export interface Group {
  key: WagonKey;
  count: number;
}

/** The theme a yard in a shift keeps for later, and the wave of the long count it comes with. */
export interface Turn {
  name: string;
  at: number;
}

/** The kind that is new in a yard keeps away until its wave, and those after it on the list
 *  belong to the yards further on. */
const mayCome = (theme: Theme, n: number, turn?: Turn): boolean => {
  if (!turn) return true;
  const first = THEMES.findIndex((t) => t.name === turn.name);
  return THEMES.indexOf(theme) < first || (theme === THEMES[first] && n >= turn.at);
};

/** Which theme wave `n` has. Worked out from the first themed wave on, so that no
 *  theme can follow itself. */
export function themeFor(seed: string, n: number, turn?: Turn): Theme {
  if (n <= OPENERS.length) return OPENERS[n - 1];
  let last = -1;
  for (let w = OPENERS.length + 1; w <= n; w += 1) {
    const open = THEMES.map((t, i) => ({ t, i })).filter(({ t, i }) => t.from <= w && i !== last && mayCome(t, w, turn));
    if (turn && w === turn.at) {
      last = THEMES.findIndex((t) => t.name === turn.name);
      continue;
    }
    last = open[Math.floor(makeRng(`${seed}|theme|${w}`)() * open.length)].i;
  }
  return THEMES[last];
}

/** The second kind of trouble a later wave brings along, or null. */
export function sideFor(seed: string, n: number, turn?: Turn): Theme | null {
  if (n < MIX_FROM) return null;
  const main = themeFor(seed, n, turn);
  return pick(makeRng(`${seed}|side|${n}`), THEMES.filter((t) => t !== main && mayCome(t, n, turn)));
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
  /** How big it is next to others at its place; 1 if left out. */
  size?: number;
  turn?: Turn;
  /** The rare wagons in it. Their points come out of what the rest may cost. */
  rare?: Group[];
}

export const ordinary = (seed: string, n: number): Deal => ({ seed, n, grade: n, engines: hasLoco(n) ? 1 : 0, golden: n % GOLDEN_EVERY === 0, rare: rareIn(seed, n) });

/** The five rare kinds in the order a seed brings them. All five come before one comes again. */
export function rareOrder(seed: string, round = 0): RareKey[] {
  const rng = makeRng(`${seed}|rare|${round}`);
  const left = [...RARE];
  return RARE.map(() => left.splice(Math.floor(rng() * left.length), 1)[0]);
}

/** The rare wagons of wave `n` in Endless: the further, the more often and the more of them. */
export function rareIn(seed: string, n: number): Group[] {
  let dealt = 0;
  for (let w = RARE_FROM; w <= n; w += 1) {
    const past = w - RARE_FROM;
    if (past % 2 === 1 && makeRng(`${seed}|rarely|${w}`)() >= RARE_MORE * past) continue;
    const kinds = Math.min(RARE_MOST, 1 + Math.floor(past / RARE_STEP));
    if (w === n) {
      const keys = Array.from({ length: kinds }, (_, i) => rareOrder(seed, Math.floor((dealt + i) / RARE.length))[(dealt + i) % RARE.length]);
      const count = Math.min(RARE_MOST, 1 + Math.floor(past / (RARE_STEP + 2)));
      return [...new Set(keys)].map((key) => ({ key, count }));
    }
    dealt += kinds;
  }
  return [];
}

/** How many of each kind a wave holds, the engine last. */
export function waveCounts(deal: Deal): Group[] {
  const { seed, grade: n, size = 1, turn, rare = [] } = deal;
  const points = Math.max(wavePoints(n) * size * 0.4, wavePoints(n) * size - rare.reduce((sum, g) => sum + g.count * POINTS[g.key], 0));
  const side = sideFor(seed, n, turn);
  const share = { ...themeFor(seed, n, turn).share };
  if (side) {
    for (const key of Object.keys(share) as WagonKey[]) share[key] = (share[key] ?? 0) * (1 - MIX_SHARE);
    for (const key of Object.keys(side.share) as WagonKey[]) share[key] = (share[key] ?? 0) + (side.share[key] ?? 0) * MIX_SHARE;
  }
  const groups = (Object.keys(share) as WagonKey[]).map((key) => ({
    key,
    count: Math.max(1, Math.round((points * (share[key] ?? 0)) / POINTS[key])),
  }));
  groups.push(...rare);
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

/** Give the rare wagons the place where they are most trouble: a mail van alone and first,
 *  a plough at the head of a bunch, powder in the middle of one. No plough leads an engine. */
function place(rare: Group[], dealt: WagonKey[][]): void {
  const mail: WagonKey[][] = [];
  let i = 0;
  for (const { key, count } of rare) {
    for (let k = 0; k < count; k += 1) {
      if (key === 'mail') {
        mail.push([key]);
        continue;
      }
      const free = dealt.filter((b) => !b.includes('loco') && !b.includes('plough'));
      const bunch = (key === 'plough' && free.length > 0 ? free : dealt)[i % (key === 'plough' && free.length > 0 ? free : dealt).length];
      i += 1;
      const behind = bunch.findIndex((o) => WAGONS[o].speed >= WAGONS[key].speed);
      const at = key === 'plough' ? 0 : key === 'powder' ? Math.ceil(bunch.length / 2) : behind < 0 ? bunch.length : behind;
      bunch.splice(at, 0, key);
    }
  }
  dealt.unshift(...mail);
}

/** The timetable for a wave: when each wagon rolls on, in seconds, and by which way. */
export function planWave(deal: Deal, routes = 1): Spawn[] {
  const { seed, grade: n, size } = deal;
  // In a shift's yard the bunches follow closer, and in a small wave closer still.
  const lull = lullForWave(n) * (size === undefined ? 1 : LEG_LULL * Math.min(1, size));
  const rng = makeRng(`${seed}|wave|${n}`);
  const rare = deal.rare ?? [];
  const dealt = bunches(waveCounts(deal).filter((g) => !rare.some((r) => r.key === g.key)), bunchesForWave(n), Math.floor(rng() * 5));
  place(rare, dealt);
  const pairs = n >= (routes > 1 ? PAIRS_FROM_TWO_WAYS : PAIRS_FROM);
  const spawns: Spawn[] = [];
  let at = 0;
  dealt.forEach((bunch, b) => {
    const route = (b + deal.n) % routes;
    for (const key of bunch) {
      spawns.push({ at, key, golden: false, route });
      at += BUNCH_GAP * (0.8 + 0.4 * rng());
    }
    if (!pairs || b % 2 === 1) at += lull * (0.8 + 0.4 * rng());
  });
  if (deal.golden) spawns.push({ at: at - 1, key: 'skate', golden: true, route: deal.n % routes });
  return spawns;
}
