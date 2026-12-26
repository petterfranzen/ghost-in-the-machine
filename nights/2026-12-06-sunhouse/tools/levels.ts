// The settings table: every glasshouse at every level, played by the sensible
// and the skilled player of simulate.ts, over every core the machine has.
//
// Run:  node tools/levels.ts [skilled runs] [sensible runs] [house] [first seed]
import { availableParallelism } from 'node:os';
import { isMainThread, parentPort, Worker } from 'node:worker_threads';
import { HOUSE_IDS } from '../src/houses.ts';
import type { HouseId } from '../src/houses.ts';
import { LADDERS, settingsAt, topLevel } from '../src/levels.ts';
import { playRun } from './simulate.ts';
import type { Style } from './simulate.ts';

interface Job { house: HouseId; level: number; style: Style; seed: number }

if (!isMainThread) {
  // LADDERS can be tried out from the command line, without touching the game.
  if (process.env.LADDERS) Object.assign(LADDERS, JSON.parse(process.env.LADDERS));
  parentPort?.on('message', (j: Job) => parentPort?.postMessage(playRun(j.seed, j.style, j.house, undefined, j.level).won));
} else {
  if (process.env.LADDERS) Object.assign(LADDERS, JSON.parse(process.env.LADDERS));
  const [deep, plain] = [Number(process.argv[2] ?? 48), Number(process.argv[3] ?? 400)];
  const only = process.argv[4];
  const from = Number(process.argv[5] ?? 1000);
  const some = process.env.ROWS?.split(','); // only these, like ROWS=walled5,north4, when trying a rule out
  const rows = HOUSE_IDS.filter((h) => !only || only === 'all' || h === only).flatMap((house) => Array.from({ length: topLevel(house) }, (_, i) => ({ house, level: i + 1 }))).filter((r) => !some || some.includes(r.house + r.level));
  const jobs: Job[] = rows.flatMap((r) => (['skilled', 'sensible'] as Style[]).flatMap((style) =>
    Array.from({ length: style === 'skilled' ? deep : plain }, (_, i) => ({ ...r, style, seed: from + i }))));
  const wins: Record<string, number> = {};
  const key = (j: { house: string; level: number }, style: string): string => `${j.house} ${j.level} ${style}`;
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(availableParallelism(), jobs.length) }, () => new Promise<void>((done, fail) => {
    const worker = new Worker(new URL(import.meta.url));
    let job: Job;
    const more = (): void => { if (next >= jobs.length) { void worker.terminate(); done(); return; } job = jobs[next]; next += 1; worker.postMessage(job); };
    worker.on('message', (won: boolean) => { if (won) wins[key(job, job.style)] = (wins[key(job, job.style)] ?? 0) + 1; more(); });
    worker.on('error', fail);
    more();
  })));
  const pct = (n: number, of: number): string => (of ? `${((n / of) * 100).toFixed(0)}%` : '-');
  console.log(`Seeds from ${from}: ${deep} skilled runs a row, ${plain} sensible.`);
  console.log('| House | Level | New rule | Skilled wins | Sensible wins |\n|---|---|---|---|---|');
  for (const r of rows) {
    console.log(`| ${r.house} | ${r.level} | ${settingsAt(r.house, r.level).at(-1)?.name ?? '-'} | ${pct(wins[key(r, 'skilled')] ?? 0, deep)} | ${pct(wins[key(r, 'sensible')] ?? 0, plain)} |`);
  }
}
