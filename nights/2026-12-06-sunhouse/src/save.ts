// What the browser remembers: which houses have been won, and the run in
// hand. Both are plain JSON. Anything missing, old, damaged or refused reads
// as nothing saved, so the worst an odd save can do is start you afresh.
import { CARDS, CROPS, GOODS, PAGES, STRAINS } from './cards.ts';
import { RUN_DAYS } from './calendar.ts';
import { deal } from './garden.ts';
import { HOUSE_IDS, HOUSES } from './houses.ts';
import { levelToTry, topLevel } from './levels.ts';
import type { HouseId } from './houses.ts';
import type { Choice, Run } from './garden.ts';
import type { StorageLike } from './intro.ts';
import { REGULARS } from './orders.ts';
import type { Order } from './orders.ts';
import { mulberry32 } from './rng.ts';
import { OCCASIONS, YEAR_RULES } from './year.ts';
import type { OccasionOffer } from './year.ts';

export const RUN_KEY = 'sunhouse.run.v4';
export const WINS_KEY = 'sunhouse.wins.v4';
// The best level won in each glasshouse (level 1 is the glasshouse as it came).
export const BEST_KEY = 'sunhouse.best.v1';

function read(storage: StorageLike | null, key: string): unknown {
  try {
    return JSON.parse(storage?.getItem(key) ?? 'null');
  } catch {
    return null;
  }
}
function write(storage: StorageLike | null, key: string, value: unknown): void {
  try {
    storage?.setItem(key, JSON.stringify(value));
  } catch { /* full or refused: play on without it */ }
}

// What has been won: the best level beaten in each glasshouse, and nothing for
// one never won. This is the only account of it the game keeps. Two slots feed
// it: a win from before the levels existed is only in WINS_KEY, and counts as
// level 1. A level past what the glasshouse has now is trimmed to its hardest.
export type Best = Partial<Record<HouseId, number>>;

export function loadBest(storage: StorageLike | null): Best {
  const won = read(storage, WINS_KEY);
  const raw = read(storage, BEST_KEY);
  const at = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const out: Best = {};
  for (const id of HOUSE_IDS) {
    const n = at[id];
    if (typeof n === 'number' && Number.isInteger(n) && n >= 1) out[id] = Math.min(topLevel(id), n);
    else if (Array.isArray(won) && won.includes(id)) out[id] = 1;
  }
  return out;
}

// `mine` is what this tab knew: another tab may have won more since it looked,
// and storage may be refusing to remember anything.
export function addBest(storage: StorageLike | null, mine: Best, house: HouseId, level: number): Best {
  const kept = loadBest(storage);
  const out: Best = {};
  for (const id of HOUSE_IDS) {
    const n = Math.max(mine[id] ?? 0, kept[id] ?? 0, id === house ? Math.min(topLevel(id), level) : 0);
    if (n) out[id] = n;
  }
  write(storage, BEST_KEY, out);
  write(storage, WINS_KEY, winsOf(out));
  return out;
}

export const winsOf = (best: Best): HouseId[] => HOUSE_IDS.filter((id) => (best[id] ?? 0) > 0);
export const isOpen = (house: HouseId, best: Best): boolean => winsOf(best).length >= HOUSES[house].needs;
// The hardest level open to this player, and the one a glasshouse is offered
// at: a win opens exactly one step more.
export const levelFor = (house: HouseId, best: Best): number => levelToTry(house, best[house] ?? 0);

// The slot as it is, so a tab can tell when another one has written to it.
export function savedText(storage: StorageLike | null): string | null {
  try {
    return storage?.getItem(RUN_KEY) ?? null;
  } catch {
    return null;
  }
}

// A run that is over, or not begun, clears the slot.
export function saveRun(storage: StorageLike | null, run: Run | null): void {
  if (!run || run.phase !== 'play') return write(storage, RUN_KEY, null);
  const { rng, ...rest } = run;
  write(storage, RUN_KEY, { ...rest, rngState: rng.state() });
}

const known = (ids: unknown, table: object): boolean => Array.isArray(ids) && ids.every((id) => typeof id === 'string' && id in table);
const wants = (w: unknown): boolean => typeof w === 'object' && w !== null && Object.entries(w).every(([g, n]) => (GOODS as string[]).includes(g) && num(n));
const order = (o: Order): boolean => num(o.id) && REGULARS.includes(o.regular) && num(o.bloom) && wants(o.wants);
const offer = (o: OccasionOffer): boolean => o.id in OCCASIONS && o.rule in YEAR_RULES && num(o.bloom) && wants(o.wants) && (o.prize === null || o.prize in PAGES);
const choice = (c: Choice): boolean => Array.isArray(c.options) && c.options.length > 0 && (c.kind === 'occasion' ? c.options.every(offer)
  : c.kind === 'draft' ? known(c.options, CARDS) : c.kind === 'strain' && c.crop in STRAINS && c.options.every((id) => STRAINS[c.crop].some((s) => s.id === id)));
const num = (n: unknown): boolean => typeof n === 'number' && Number.isFinite(n);

export function loadRun(storage: StorageLike | null): Run | null {
  const raw = read(storage, RUN_KEY) as (Run & { rngState: number }) | null;
  if (!raw || typeof raw !== 'object') return null;
  try {
    const ok = raw.house in HOUSES && raw.phase === 'play' && num(raw.rngState) && num(raw.day) && raw.day >= 0 && raw.day < RUN_DAYS
      && [raw.bloom, raw.frost, raw.blight, raw.blightFloor, raw.plays, raw.nextId, raw.walkedDay, raw.stokedDay, raw.clearedYear, raw.seed].every(num)
      && [raw.deck, raw.draw, raw.hand, raw.discard].every((pile) => known(pile, CARDS)) && known(raw.pages, PAGES)
      && raw.planters.every((p) => (p.crop === null || p.crop in CROPS) && num(p.growth))
      && raw.years.every((y) => offer(y) && wants(y.given))
      && Object.entries(raw.strains).every(([crop, s]) => STRAINS[crop]?.some((x) => x.id === s))
      && REGULARS.every((r) => Array.isArray(raw.offers[r]) && raw.offers[r].every(order) && num(raw.stats.deliveredTo[r].count)) && raw.held.every((o) => order(o) && num(o.filledDay))
      && (raw.level === undefined || (num(raw.level) && Number.isInteger(raw.level) && raw.level >= 1))
      && (raw.catalogue === undefined || num(raw.catalogue))
      && (raw.lastServed === undefined || raw.lastServed === null || REGULARS.includes(raw.lastServed))
      && raw.pending.every(choice) && Array.isArray(raw.notes) && raw.weather.length === RUN_DAYS && GOODS.every((g) => num(raw.larder[g])) && Object.values(raw.picked).every(num);
    if (!ok) return null;
    const { rngState, ...run } = raw;
    // A run saved before the harder settings existed is a level 1 run.
    // A level past this glasshouse's hardest (a ladder has changed since) is trimmed to it.
    const back: Run = { ...run, lastServed: run.lastServed ?? null, level: Math.min(run.level ?? 1, topLevel(run.house)), rng: mulberry32(rngState) };
    if (!back.dealt) deal(back); // saved before hands were dealt ahead of the choices
    return back;
  } catch {
    return null;
  }
}
