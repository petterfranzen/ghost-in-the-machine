// What the browser remembers: which houses have been won, and the run in
// hand. Both are plain JSON. Anything missing, old, damaged or refused reads
// as nothing saved, so the worst an odd save can do is start you afresh.
import { CARDS, CROPS, PAGES, STRAINS } from './cards.ts';
import { RUN_DAYS } from './calendar.ts';
import { HOUSE_IDS, HOUSES } from './houses.ts';
import type { HouseId } from './houses.ts';
import type { Run } from './garden.ts';
import type { StorageLike } from './intro.ts';
import { REGULARS } from './orders.ts';
import { mulberry32 } from './rng.ts';
import { OCCASIONS, YEAR_RULES } from './year.ts';

export const RUN_KEY = 'sunhouse.run.v4';
export const WINS_KEY = 'sunhouse.wins.v4';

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

export function loadWins(storage: StorageLike | null): HouseId[] {
  const raw = read(storage, WINS_KEY);
  return Array.isArray(raw) ? HOUSE_IDS.filter((id) => raw.includes(id)) : [];
}
export function addWin(storage: StorageLike | null, wins: HouseId[], house: HouseId): HouseId[] {
  const out = HOUSE_IDS.filter((id) => id === house || wins.includes(id));
  write(storage, WINS_KEY, out);
  return out;
}
export const isOpen = (house: HouseId, wins: HouseId[]): boolean => wins.length >= HOUSES[house].needs;

// A run that is over, or not begun, clears the slot.
export function saveRun(storage: StorageLike | null, run: Run | null): void {
  if (!run || run.phase !== 'play') return write(storage, RUN_KEY, null);
  const { rng, ...rest } = run;
  write(storage, RUN_KEY, { ...rest, rngState: rng.state() });
}

const known = (ids: unknown, table: object): boolean => Array.isArray(ids) && ids.every((id) => typeof id === 'string' && id in table);
const num = (n: unknown): boolean => typeof n === 'number' && Number.isFinite(n);

export function loadRun(storage: StorageLike | null): Run | null {
  const raw = read(storage, RUN_KEY) as (Run & { rngState: number }) | null;
  if (!raw || typeof raw !== 'object') return null;
  try {
    const ok = raw.house in HOUSES && raw.phase === 'play' && num(raw.rngState) && num(raw.day) && raw.day < RUN_DAYS
      && [raw.bloom, raw.frost, raw.blight, raw.blightFloor, raw.plays, raw.nextId, raw.walkedDay, raw.stokedDay, raw.clearedYear, raw.seed].every(num)
      && [raw.deck, raw.draw, raw.hand, raw.discard].every((pile) => known(pile, CARDS)) && known(raw.pages, PAGES)
      && raw.planters.every((p) => (p.crop === null || p.crop in CROPS) && num(p.growth))
      && raw.years.every((y) => y.id in OCCASIONS && y.rule in YEAR_RULES && typeof y.given === 'object')
      && Object.entries(raw.strains).every(([crop, s]) => STRAINS[crop]?.some((x) => x.id === s))
      && REGULARS.every((r) => Array.isArray(raw.offers[r]) && num(raw.stats.deliveredTo[r].count)) && Array.isArray(raw.held)
      && Array.isArray(raw.pending) && Array.isArray(raw.notes) && raw.weather.length === RUN_DAYS && typeof raw.larder === 'object' && typeof raw.picked === 'object';
    if (!ok) return null;
    const { rngState, ...run } = raw;
    return { ...run, rng: mulberry32(rngState) };
  } catch {
    return null;
  }
}
