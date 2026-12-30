// How far each player gets in an endless yard, and what stands there after waves 6, 9 and 12.
//   node tools/endless.ts 20
import { YARD_ORDER } from '../src/yards.ts';
import { HABITS, SENSIBLE } from './simulate.ts';
import { play } from './players.ts';
import type { Habit } from './players.ts';

const by = (name: string): Habit => HABITS.find((h) => h.name.startsWith(name)) as Habit;
const PLAYERS: [string, Habit][] = [['beginner', by('First run')], ['average', SENSIBLE], ['strong', by('Skilled')]];
const at = (v: number[], q: number): number => [...v].sort((a, b) => a - b)[Math.min(v.length - 1, Math.floor(v.length * q))];

const runs = Number(process.argv[2] ?? 20);
console.log('| Yard | Player | Waves, worst / median / best | Minutes | Past wave 12 |\n| --- | --- | --- | --- | --- |');
for (const yard of YARD_ORDER) for (const [name, h] of PLAYERS) {
  const out = Array.from({ length: runs }, (_, i) => play(`endless-${i}`, h, 60, yard));
  const waves = out.map((o) => o.waves);
  console.log(`| ${yard} | ${name} | ${at(waves, 0)} / ${at(waves, 0.5)} / ${at(waves, 1)} | ${at(out.map((o) => o.minutes), 0.5).toFixed(0)} | ${Math.round((100 * waves.filter((w) => w > 12).length) / runs)}% |`);
}
