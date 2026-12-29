// Small things the page says, worked out from the state without touching the page.

import { EVOLUTIONS, MAX_LEVEL, WAGONS } from './config.ts';
import { PLAIN } from './rules.ts';
import { canEvolve, dealFor, nextWave, statsOf } from './state.ts';
import type { Rules } from './rules.ts';
import { sideFor, themeFor, waveCounts } from './waves.ts';
import type { GameState } from './state.ts';
import type { Machine, SpecKey, Stats, WagonKey } from './types.ts';

/** What the next wave holds, slowest first, as it will roll on. */
export function preview(state: GameState): { n: number; name: string; groups: { key: WagonKey; count: number; golden: boolean }[] } {
  const n = nextWave(state);
  const deal = dealFor(state, n);
  const { seed, grade } = deal;
  const groups = waveCounts(deal).map((g) => ({ ...g, golden: false })).sort((a, b) => WAGONS[a.key].speed - WAGONS[b.key].speed);
  if (deal.golden) groups.push({ key: 'skate', count: 1, golden: true });
  const side = sideFor(seed, grade);
  return { n, name: `${themeFor(seed, grade).name}${side ? ` + ${side.name.toLowerCase()}` : ''}`, groups };
}

/** The numbers worth telling apart, in words, in the order they are told. */
const TOLD: [string, (s: Stats) => string | null][] = [
  ['damage', (s) => (s.dmg ? String(s.dmg) : null)],
  ['wagons a throw', (s) => (s.targets ? String(s.targets) : null)],
  ['share of strength', (s) => (s.bite ? `${Math.round(s.bite * 100)}%` : null)],
  ['speed left', (s) => (s.slow ? `${Math.round(s.slow * 100)}%` : null)],
  ['holds', (s) => (s.hold ? `${s.hold} s` : null)],
  ['caps waiting', (s) => (s.lay ? String(s.lay) : null)],
  ['plate cracked', (s) => (s.crack ? String(s.crack) : null)],
  ['strikes a minute', (s) => (s.rate ? String(Math.round(s.rate * 60)) : null)],
  ['reach', (s) => s.range.toFixed(1)],
];

/** What a machine's next mark changes, the most telling first. */
export function gains(from: Stats, to: Stats): string {
  const said = TOLD.flatMap(([name, read]) => {
    const [a, b] = [read(from), read(to)];
    return b !== null && a !== null && a !== b ? [`${name} ${a} \u2192 ${b}`] : [];
  });
  const line = said.slice(0, 3).join(', ');
  return line && line[0].toUpperCase() + line.slice(1);
}

/** The stats a machine would have after its next step, `spec` being its choice. */
export function nextStats(m: Machine, spec: SpecKey | null, rules: Rules = PLAIN): Stats | null {
  if (canEvolve(m)) return spec ? statsOf({ key: m.key, spec, level: m.level + 1 }, rules) : null;
  return m.level < MAX_LEVEL ? statsOf({ ...m, level: m.level + 1 }, rules) : null;
}

/** One line about the machine you picked: what its next step brings. */
export function outlook(m: Machine, spec: SpecKey | null, rules: Rules = PLAIN): string {
  if (canEvolve(m)) return spec ? EVOLUTIONS[spec].brief : 'Choose what it becomes. It stays that for good.';
  const next = nextStats(m, spec, rules);
  return next ? gains(statsOf(m, rules), next) : 'As good as it gets.';
}

/** What a machine has done so far, for the panel and the end of a run. */
export const record = (m: Machine): string =>
  m.work > 0 ? `${Math.round(m.work).toLocaleString('en-GB')} damage, ${m.wrecks} wrecked` : 'Nothing done yet';
