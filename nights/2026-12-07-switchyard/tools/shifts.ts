// Plays whole shifts without a browser, on every core at once: three players, over and
// over, choosing upgrades and promotions as such a player would.
//   node tools/shifts.ts 60              how often each player wins
//   node tools/shifts.ts 60 grades       the same on every grade; 'grade 2' for one of them
//   node tools/shifts.ts 60 growth 0     how many machines and upgrades there is time and brass for
//   node tools/shifts.ts 60 levers       the same with each line of the lever frame thrown
//   node tools/shifts.ts 60 lever        what each lever adds to the ones it needs
//   node tools/shifts.ts 60 builds 48    whole frames of that many tallies, on each grade
//   node tools/shifts.ts 60 career 0     twelve shifts in a row from an empty frame, on that grade; a last number for fewer
//   node tools/shifts.ts 24 upgrades     what each upgrade is worth, held from the first yard on

import { availableParallelism } from 'node:os';
import { Worker, isMainThread } from 'node:worker_threads';

import { EVOLVE_AT, MACHINE_ORDER, MAX_LEVEL } from '../src/config.ts';
import { GRADES, asGrade } from '../src/grades.ts';
import { LEVERS, LEVER_ORDER, LINES, WHOLE, leversOf, mainLine, met, notchesOf, spent, throwLever } from '../src/levers.ts';
import { makeRng, pick } from '../src/rng.ts';
import { payWin, payYard, purse, readCareer } from '../src/save.ts';
import { LEGS, addLever, closeLeg, goesWith, newShift, openLeg, promote, promotions, reroll, suits, take } from '../src/shift.ts';
import { UPGRADES, UPGRADE_ORDER } from '../src/upgrades.ts';
import { playOut } from './players.ts';
import { HABITS, SENSIBLE } from './simulate.ts';
import type { LineKey } from '../src/levers.ts';
import type { Habit } from './players.ts';
import type { Career } from '../src/save.ts';
import type { Shift } from '../src/shift.ts';
import type { MachineKey } from '../src/types.ts';

/** The waves after which the machines are counted. */
const GREW_AT = [3, 6, 9, 12];

export type PlayerKey = 'beginner' | 'average' | 'strong';
interface Player {
  plays: Habit;
  /** 0 takes any ticket; 1 takes one it can use; 2 looks for what goes together. */
  care: 0 | 1 | 2;
}

/** The line a strong player goes for, by the table of whole frames. */
const BEST: LineKey = 'express';

const habit = (name: string): Habit => HABITS.find((h) => h.name.startsWith(name)) as Habit;
export const PLAYERS: Record<PlayerKey, Player> = {
  beginner: { plays: habit('First run'), care: 0 },
  average: { plays: SENSIBLE, care: 1 },
  strong: { plays: habit('Skilled'), care: 2 },
};

/** Build more of what the shift has made better. */
function leaning(h: Habit, shift: Shift, care: number): Habit {
  if (care === 0) return h;
  const order: MachineKey[] = [...h.order];
  const kinds = shift.picks.map((k) => UPGRADES[k].kind).filter((k): k is MachineKey => k !== null && k !== 'brake');
  for (const kind of new Set(kinds)) order.splice(2, 0, kind);
  return { ...h, order };
}

/** The way each line of the lever frame asks to be played. */
function downTheLine(h: Habit, way: LineKey | undefined): Habit {
  switch (way) {
    // A beginner lets the waves come by themselves, but not with a line that pays for sending them.
    case 'express': return { ...h, call: h.casual ? 'when clear' : 'when thin' };
    case 'skeleton': return { ...h, crew: Math.min(h.crew, 5), close: -0.15 };
    case 'gang': return { ...h, crew: h.crew + 2, close: 0.03 };
    // One of each kind, over and over, shoulder to shoulder.
    case 'couplings': return { ...h, order: ['shoe', 'brake', 'crane', 'caps', ...h.order], close: 0.02 };
    default: return h;
  }
}

/** What a player wants from the frame, dearest wish first. Whatever it can pay for is thrown in this order. */
export function planFor(first: LineKey, end = true): string[] {
  const line = (key: LineKey): string[] => leversOf(key).filter((l) => !l.but || (key === first && end)).map((l) => l.key);
  const rest = (['couplings', 'office', 'signals', 'gang', 'express', 'skeleton'] as LineKey[]).filter((k) => k !== first);
  return [...line(first), ...rest.flatMap(line)];
}
export function fill(plan: string[], tallies: number, from: string[] = [], add = (levers: string[], key: string): string[] => throwLever(levers, key, tallies)): string[] {
  let levers = from;
  for (const key of plan) if (!levers.includes(key) && met(LEVERS[key], levers)) {
    // It saves up for the next one on its list.
    if (spent(levers) + LEVERS[key].cost > tallies) break;
    levers = add(levers, key);
  }
  return levers;
}

function choose(shift: Shift, care: number, rng: () => number): void {
  for (let p = promotions(shift); p.length > 0; p = promotions(shift)) promote(shift, pick(rng, p[0].options).key);
  const worth = (key: string): number => (care === 0 ? 0 : (suits(shift, key) ? 2 : 0) + (care === 2 ? 1.5 * goesWith(shift, key).length : 0) + (3 - UPGRADES[key].class) * 0.5) + rng() * (care === 2 ? 0.8 : 1.5);
  const best = (): { key: string; worth: number } => shift.offer.map((key) => ({ key, worth: worth(key) })).sort((a, b) => b.worth - a.worth)[0];
  while (shift.stage === 'choose') {
    let b = best();
    if (care === 2 && b.worth < 3 && reroll(shift)) b = best();
    take(shift, b.key);
  }
}

export interface Job {
  id: number;
  seed: string;
  player: PlayerKey;
  /** Held from the first yard on. */
  given?: string[];
  /** Levers thrown for it. */
  levers?: string[];
  /** How hard the shift is; the day turn if left out. */
  grade?: number;
  /** Shifts in a row, each with the levers the ones before it paid for. */
  career?: number;
  /** The career this shift is part of, which buys levers between its yards too. */
  saved?: Career;
  plan?: string[];
  /** Played the way of this line, whatever is thrown. */
  way?: LineKey;
}
export interface Result {
  id: number;
  won: boolean;
  waves: number;
  yards: number;
  minutes: number;
  picks: string[];
  learned: Record<MachineKey, number>;
  sheds: number[];
  clean: number;
  /** Waves sent for a bonus, and machines standing at the end of each yard. */
  early: number;
  stood: number[];
  /** What stood in each yard as these waves were done with. */
  grew: { yard: number; wave: number; machines: number; steps: number; third: number; fourth: number }[];
  /** Every shift of a career, and the tallies earned by the end of it. */
  row?: { won: boolean; yards: number; tallies: number }[];
}

export function playShift(job: Job): Result {
  const { care } = PLAYERS[job.player];
  const plays = downTheLine(PLAYERS[job.player].plays, job.way ?? mainLine(job.levers ?? [])?.key);
  const shift = newShift(job.seed, false, job.levers, job.grade);
  shift.picks.push(...(job.given ?? []));
  const rng = makeRng(`${job.seed}|choices`);
  let clock = 0;
  const sheds: number[] = [];
  const stood: number[] = [];
  let early = 0;
  const grew: Result['grew'] = [];
  while (shift.stage === 'yard') {
    const state = openLeg(shift);
    let paid = 0;
    let seen = 0;
    clock += playOut(state, leaning(plays, shift, care), Infinity, () => {
      if (state.tally.early > paid) early += 1;
      paid = state.tally.early;
      if (state.tally.cleared === seen) return;
      seen = state.tally.cleared;
      if (!GREW_AT.includes(seen)) return;
      const levels = state.machines.map((m) => m.level);
      grew.push({ yard: shift.leg, wave: seen, machines: levels.length, steps: levels.reduce((a, l) => a + l - 1, 0), third: levels.filter((l) => l >= EVOLVE_AT).length, fourth: levels.filter((l) => l >= MAX_LEVEL).length });
    });
    stood.push(state.machines.length);
    sheds.push(state.condition);
    if (job.saved) payYard(job.saved, state);
    closeLeg(shift, state);
    if (shift.stage === ('choose' as string)) {
      choose(shift, care, rng);
      if (job.saved) {
        const has = purse(job.saved);
        fill(job.plan ?? [], has, shift.levers, (levers, key) => (addLever(shift, key, has) ? [...shift.levers] : levers));
      }
    } else if (job.saved && shift.stage === ('won' as string)) payWin(job.saved, shift.grade);
  }
  return { id: job.id, won: shift.stage === ('won' as string), waves: shift.waves, yards: shift.leg, minutes: clock / 60, picks: shift.picks, learned: shift.learned, sheds, clean: shift.clean, early, grew, stood };
}

/** A new player's shifts, one after the other. */
export function playCareer(job: Job): Result {
  const saved = readCareer(null);
  const rng = makeRng(`${job.seed}|frame`);
  const lines = LINES.map((l) => l.key);
  // A beginner throws whatever can be thrown; the others know what they are after.
  const plan = job.player === 'beginner' ? [...LEVER_ORDER].map((k) => ({ k, r: rng() })).sort((a, b) => a.r - b.r).map((o) => o.k)
    : planFor(job.player === 'strong' ? BEST : pick(rng, lines.slice(1)));
  // Levers that stand on others come after them.
  const sorted: string[] = [];
  while (sorted.length < plan.length) {
    const next = plan.find((k) => !sorted.includes(k) && met(LEVERS[k], sorted));
    if (!next) break;
    sorted.push(next);
  }
  const row: NonNullable<Result['row']> = [];
  let last: Result | undefined;
  for (let i = 0; i < (job.career ?? 0); i += 1) {
    const levers = fill(sorted, purse(saved));
    last = playShift({ ...job, seed: `${job.seed}-${i}`, levers, saved, plan: sorted });
    row.push({ won: last.won, yards: last.yards + Number(last.won), tallies: purse(saved) });
  }
  return { ...(last as Result), row };
}

export const playJob = (job: Job): Result => (job.career ? playCareer(job) : playShift(job));

/** Share the shifts out over every core. */
export async function playAll(jobs: Omit<Job, 'id'>[]): Promise<Result[]> {
  const list = jobs.map((j, id) => ({ ...j, id }));
  const out: Result[] = [];
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(availableParallelism(), list.length) }, () => new Promise<void>((done, fail) => {
    const worker = new Worker(new URL('./shift-worker.ts', import.meta.url));
    const feed = (): void => {
      if (next < list.length) worker.postMessage(list[next++]);
      else void worker.terminate().then(() => done());
    };
    worker.on('message', (r: Result) => { out[r.id] = r; feed(); });
    worker.on('error', fail);
    feed();
  })));
  return out;
}

const mean = (v: number[]): number => v.reduce((a, b) => a + b, 0) / Math.max(1, v.length);
const percent = (v: number): string => `${Math.round(v * 100)}%`;

async function winRates(runs: number, grade = 0): Promise<void> {
  const names = Object.keys(PLAYERS) as PlayerKey[];
  const out = await playAll(names.flatMap((player) => Array.from({ length: runs }, (_, i) => ({ seed: `shift-${i}`, player, grade }))));
  console.log(`| Player | Wins | Yards held | Minutes | Lost in yard 1..${LEGS.length} | Learned at the last one |\n| --- | --- | --- | --- | --- | --- |`);
  names.forEach((player, p) => {
    const mine = out.slice(p * runs, (p + 1) * runs);
    const lost = LEGS.map((_, i) => mine.filter((r) => !r.won && r.yards === i).length).join(' ');
    const learned = MACHINE_ORDER.map((k) => `${k} ${Math.round(mean(mine.filter((r) => r.yards === LEGS.length - 1).map((r) => r.learned[k])))}`).join(' ');
    console.log(`| ${player} | ${percent(mean(mine.map((r) => Number(r.won))))} | ${mean(mine.map((r) => r.yards + Number(r.won))).toFixed(1)} | ${mean(mine.filter((r) => r.won).map((r) => r.minutes)).toFixed(0)} | ${lost} | ${learned} |`);
  });
}

/** How far the machines of a yard get: the point of having many waves in it. */
async function growth(runs: number, grade: number): Promise<void> {
  const names = Object.keys(PLAYERS) as PlayerKey[];
  const out = await playAll(names.flatMap((player) => Array.from({ length: runs }, (_, i) => ({ seed: `shift-${i}`, player, grade }))));
  console.log('| Player | Yard | After wave | Machines | Upgrades | At level 3 or 4 | At level 4 |\n| --- | --- | --- | --- | --- | --- | --- |');
  names.forEach((player, p) => {
    const all = out.slice(p * runs, (p + 1) * runs).flatMap((r) => r.grew);
    LEGS.forEach((_, yard) => GREW_AT.forEach((wave) => {
      const mine = all.filter((g) => g.yard === yard && g.wave === wave);
      if (mine.length === 0) return;
      const of = (k: 'machines' | 'steps' | 'third' | 'fourth'): string => mean(mine.map((g) => g[k])).toFixed(1);
      console.log(`| ${player} | ${yard + 1} | ${wave} | ${of('machines')} | ${of('steps')} | ${of('third')} | ${of('fourth')} |`);
    }));
  });
}

async function upgradeWorth(runs: number): Promise<void> {
  const seeds = Array.from({ length: runs }, (_, i) => `worth-${i}`);
  const sets: string[][] = [[], ...UPGRADE_ORDER.map((k) => [k])];
  const out = await playAll(sets.flatMap((given) => seeds.map((seed) => ({ seed, player: 'average' as PlayerKey, given }))));
  const rows = sets.map((given, i) => {
    const mine = out.slice(i * runs, (i + 1) * runs);
    return { name: given[0] ?? 'nothing', waves: mean(mine.map((r) => r.waves)), wins: mean(mine.map((r) => Number(r.won))) };
  });
  for (const r of rows.sort((a, b) => b.waves - a.waves)) console.log(`${r.waves.toFixed(1).padStart(5)} waves ${percent(r.wins).padStart(4)}  ${r.name}${UPGRADES[r.name] ? ` (${UPGRADES[r.name].class})` : ''}`);
}

/** Each line thrown two levers deep, as after a first shift or two, and to its end. */
async function lineWorth(runs: number): Promise<void> {
  const names = Object.keys(PLAYERS) as PlayerKey[];
  const deep = (process.argv[4] ?? '0,2,5').split(',').map(Number);
  const sets = [{ name: 'No levers', levers: [] as string[], way: undefined as LineKey | undefined }, ...deep.flatMap((n) => LINES.map((l) => ({ name: n === 0 ? `None, but played like ${l.name}` : `${l.name}, ${n} levers`, levers: leversOf(l.key).slice(0, n).map((v) => v.key), way: l.key })))];
  const out = await playAll(sets.flatMap(({ levers, way }) => names.flatMap((player) => Array.from({ length: runs }, (_, i) => ({ seed: `lines-${i}`, player, levers, way })))));
  console.log(`| Levers thrown | ${names.map((n) => `${n} wins`).join(' | ')} | Average: waves | sent early | machines | sheds left |\n| --- | --- | --- | --- | --- | --- | --- | --- |`);
  sets.forEach(({ name }, s) => {
    const of = (p: number): Result[] => out.slice((s * 3 + p) * runs, (s * 3 + p + 1) * runs);
    const mid = of(1);
    console.log(`| ${name} | ${names.map((_, p) => percent(mean(of(p).map((r) => Number(r.won))))).join(' | ')} | ${mean(mid.map((r) => r.waves)).toFixed(1)} | ${percent(mean(mid.map((r) => r.early / Math.max(1, r.waves))))} | ${mean(mid.flatMap((r) => r.stood)).toFixed(1)} | ${mean(mid.flatMap((r) => r.sheds)).toFixed(0)} |`);
  });
}

/** What each lever adds by itself, to the levers it needs. */
async function leverWorth(runs: number): Promise<void> {
  // The cheapest way to it.
  const under = (key: string): string[] => {
    const have: string[] = [];
    const need = (k: string): void => {
      const l = LEVERS[k];
      const by = (l.needs ?? []).slice(0, l.ofThem ?? 1);
      for (const n of by) need(n);
      if (!have.includes(k)) have.push(k);
    };
    need(key);
    return have.filter((k) => k !== key);
  };
  const names: PlayerKey[] = ['average', 'strong'];
  const sets = WHOLE.map(({ key }) => ({ key, levers: under(key), all: [...under(key), ...notchesOf(key).map((l) => l.key)] }));
  const tried = [...new Set(sets.flatMap(({ levers, all }) => [levers, all]).map((l) => l.join()))];
  const out = await playAll(tried.flatMap((l) => names.flatMap((player) => Array.from({ length: runs }, (_, n) => {
    const levers = l ? l.split(',') : [];
    return { seed: `lever-${n}`, player, levers, way: mainLine(levers)?.key, grade: player === 'strong' ? 1 : 0 };
  }))));
  const wins = (levers: string[], p: number): number => {
    const at = (tried.indexOf(levers.join()) * names.length + p) * runs;
    return mean(out.slice(at, at + runs).map((r) => Number(r.won)));
  };
  console.log('| Lever | Costs | Average, day | Strong, late |\n| --- | --- | --- | --- |');
  for (const { key, levers, all } of sets) {
    const cells = names.map((_, p) => `${percent(wins(all, p))} (${Math.round(100 * (wins(all, p) - wins(levers, p)))})`);
    console.log(`| ${key} | ${spent(notchesOf(key).map((l) => l.key))} | ${cells.join(' | ')} |`);
  }
}

/** Whole frames, each around one line, for every player and grade. */
async function buildWorth(runs: number, tallies: number): Promise<void> {
  const names: PlayerKey[] = ['beginner', 'average', 'strong'];
  const sets = [{ name: 'Nothing', levers: [] as string[] }, ...LINES.slice(1).flatMap((l) => [true, false].map((end) => ({ name: `${l.name}${end ? '' : ', no end'}`, levers: fill(planFor(l.key, end), tallies) })))];
  const out = await playAll(sets.flatMap(({ levers }) => names.flatMap((player) => GRADES.flatMap((_, grade) => Array.from({ length: runs }, (__, n) => ({ seed: `build-${n}`, player, levers, grade }))))));
  console.log(`| Frame of ${tallies} | ${names.map((n) => `${n}: ${GRADES.map((g) => g.name).join(' / ')}`).join(' | ')} |\n| --- | --- | --- | --- |`);
  sets.forEach(({ name }, s) => {
    const cell = (p: number): string => GRADES.map((_, g) => {
      const at = ((s * names.length + p) * GRADES.length + g) * runs;
      return percent(mean(out.slice(at, at + runs).map((r) => Number(r.won))));
    }).join(' / ');
    console.log(`| ${name} | ${names.map((_, p) => cell(p)).join(' | ')} |`);
  });
}

/** Twelve shifts from an empty frame. */
async function careers(runs: number, grade: number): Promise<void> {
  const names = Object.keys(PLAYERS) as PlayerKey[];
  const career = Number(process.argv[5] ?? 12);
  const out = await playAll(names.flatMap((player) => Array.from({ length: runs }, (_, n) => ({ seed: `career-${n}`, player, grade, career }))));
  console.log(`| ${GRADES[grade].name} | ${Array.from({ length: career }, (_, i) => i + 1).join(' | ')} | First win |\n|${' --- |'.repeat(career + 2)}`);
  names.forEach((player, p) => {
    const rows = out.slice(p * runs, (p + 1) * runs).map((r) => r.row ?? []);
    const each = (f: (o: { won: boolean; yards: number; tallies: number }) => number): number[] => Array.from({ length: career }, (_, i) => mean(rows.map((r) => f(r[i]))));
    const firsts = rows.map((r) => r.findIndex((o) => o.won) + 1 || career + 1).sort((a, b) => a - b);
    console.log(`| ${player}, wins | ${each((o) => Number(o.won)).map(percent).join(' | ')} | ${firsts[Math.floor(runs / 2)]} |`);
    console.log(`| ${player}, tallies | ${each((o) => o.tallies).map((v) => v.toFixed(0)).join(' | ')} | |`);
  });
}

if (isMainThread && process.argv[1]?.endsWith('shifts.ts')) {
  const runs = Number(process.argv[2] ?? 60);
  if (process.argv[3] === 'upgrades') await upgradeWorth(runs);
  else if (process.argv[3] === 'growth') await growth(runs, asGrade(Number(process.argv[4] ?? 0)));
  else if (process.argv[3] === 'levers') await lineWorth(runs);
  else if (process.argv[3] === 'lever') await leverWorth(runs);
  else if (process.argv[3] === 'builds') await buildWorth(runs, Number(process.argv[4] ?? 32));
  else if (process.argv[3] === 'career') await careers(runs, asGrade(Number(process.argv[4] ?? 0)));
  else if (process.argv[3] === 'grade') await winRates(runs, asGrade(Number(process.argv[4] ?? 1)));
  else if (process.argv[3] === 'grades') {
    for (const [grade, { name }] of GRADES.entries()) {
      console.log(`\n${name}`);
      await winRates(runs, grade);
    }
  } else await winRates(runs);
}
