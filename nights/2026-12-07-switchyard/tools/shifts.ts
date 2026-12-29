// Plays whole shifts without a browser, on every core at once: three players, over and
// over, choosing upgrades and promotions as such a player would.
//   node tools/shifts.ts 60              how often each player wins
//   node tools/shifts.ts 60 grades       the same on every grade; 'grade 2' for one of them
//   node tools/shifts.ts 60 levers       the same with each line of the lever frame thrown
//   node tools/shifts.ts 24 upgrades     what each upgrade is worth, held from the first yard on

import { availableParallelism } from 'node:os';
import { Worker, isMainThread } from 'node:worker_threads';

import { MACHINE_ORDER } from '../src/config.ts';
import { GRADES, asGrade } from '../src/grades.ts';
import { LEVER_ORDER, LINES, leversOf, mainLine } from '../src/levers.ts';
import { makeRng, pick } from '../src/rng.ts';
import { LEGS, closeLeg, goesWith, newShift, openLeg, promote, promotions, reroll, suits, take } from '../src/shift.ts';
import { UPGRADES, UPGRADE_ORDER } from '../src/upgrades.ts';
import { playOut } from './players.ts';
import { HABITS, SENSIBLE } from './simulate.ts';
import type { LineKey } from '../src/levers.ts';
import type { Habit } from './players.ts';
import type { Shift } from '../src/shift.ts';
import type { MachineKey } from '../src/types.ts';

export type PlayerKey = 'beginner' | 'average' | 'strong';
interface Player {
  plays: Habit;
  /** 0 takes any ticket; 1 takes one it can use; 2 looks for what goes together. */
  care: 0 | 1 | 2;
}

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
    // A beginner never sends early on purpose, but does with a line that pays for it.
    case 'express': return { ...h, call: h.casual ? 'when clear' : 'when thin' };
    case 'skeleton': return { ...h, crew: Math.min(h.crew, 5), close: -0.15 };
    case 'gang': return { ...h, crew: h.crew + 2, close: 0.03 };
    default: return h;
  }
}

function choose(shift: Shift, care: number, rng: () => number): void {
  for (let p = promotions(shift); p.length > 0; p = promotions(shift)) promote(shift, pick(rng, p[0].options).key);
  const worth = (key: string): number => (care === 0 ? 0 : (suits(shift, key) ? 2 : 0) + (care === 2 ? 1.5 * goesWith(shift, key).length : 0) + (3 - UPGRADES[key].class) * 0.5) + rng() * (care === 2 ? 0.8 : 1.5);
  const best = (): { key: string; worth: number } => shift.offer.map((key) => ({ key, worth: worth(key) })).sort((a, b) => b.worth - a.worth)[0];
  let b = best();
  if (care === 2 && b.worth < 3 && reroll(shift)) b = best();
  take(shift, b.key);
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
  while (shift.stage === 'yard') {
    const state = openLeg(shift);
    let paid = 0;
    clock += playOut(state, leaning(plays, shift, care), Infinity, () => {
      if (state.tally.early > paid) early += 1;
      paid = state.tally.early;
    });
    stood.push(state.machines.length);
    sheds.push(state.condition);
    closeLeg(shift, state);
    if (shift.stage === ('choose' as string)) choose(shift, care, rng);
  }
  return { id: job.id, won: shift.stage === ('won' as string), waves: shift.waves, yards: shift.leg, minutes: clock / 60, picks: shift.picks, learned: shift.learned, sheds, clean: shift.clean, early, stood };
}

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
  console.log('| Player | Wins | Yards held | Minutes | Lost in yard 1..6 | Learned |\n| --- | --- | --- | --- | --- | --- |');
  names.forEach((player, p) => {
    const mine = out.slice(p * runs, (p + 1) * runs);
    const lost = LEGS.map((_, i) => mine.filter((r) => !r.won && r.yards === i).length).join(' ');
    const learned = MACHINE_ORDER.map((k) => `${k} ${Math.round(mean(mine.filter((r) => r.yards === 5).map((r) => r.learned[k])))}`).join(' ');
    console.log(`| ${player} | ${percent(mean(mine.map((r) => Number(r.won))))} | ${mean(mine.map((r) => r.yards + Number(r.won))).toFixed(1)} | ${mean(mine.filter((r) => r.won).map((r) => r.minutes)).toFixed(0)} | ${lost} | ${learned} |`);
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
  const jobs = LEVER_ORDER.flatMap((_, i) => Array.from({ length: runs }, (__, n) => ({ seed: `lever-${n}`, player: 'average' as PlayerKey, levers: [LEVER_ORDER[i]] })));
  const out = await playAll([...Array.from({ length: runs }, (_, n) => ({ seed: `lever-${n}`, player: 'average' as PlayerKey })), ...jobs]);
  ['nothing', ...LEVER_ORDER].forEach((name, i) => {
    const mine = out.slice(i * runs, (i + 1) * runs);
    console.log(`${mean(mine.map((r) => r.waves)).toFixed(1).padStart(5)} waves ${percent(mean(mine.map((r) => Number(r.won)))).padStart(4)}  ${name}`);
  });
}

if (isMainThread && process.argv[1]?.endsWith('shifts.ts')) {
  const runs = Number(process.argv[2] ?? 60);
  if (process.argv[3] === 'upgrades') await upgradeWorth(runs);
  else if (process.argv[3] === 'levers') await lineWorth(runs);
  else if (process.argv[3] === 'lever') await leverWorth(runs);
  else if (process.argv[3] === 'grade') await winRates(runs, asGrade(Number(process.argv[4] ?? 1)));
  else if (process.argv[3] === 'grades') {
    for (const [grade, { name }] of GRADES.entries()) {
      console.log(`\n${name}`);
      await winRates(runs, grade);
    }
  } else await winRates(runs);
}
