// A headless balance check: play the yard without a browser, over and over, with
// a dozen habits, and print how far each gets.
//   node tools/simulate.ts 40 [yard]

import { play } from './players.ts';
import type { Habit } from './players.ts';
import type { MachineKey, SpecKey, YardKey } from '../src/types.ts';

type Into = Record<MachineKey, SpecKey[]>;
const BOTH: Into = { shoe: ['twin', 'derail'], crane: ['ball', 'grab'], brake: ['sand', 'clasp'], caps: ['charge', 'row'] };
const MIXED: MachineKey[] = ['shoe', 'shoe', 'caps', 'crane', 'brake', 'shoe', 'crane', 'caps'];
export const SENSIBLE: Habit = { name: 'Sensible: a bit of everything', order: MIXED, into: BOTH, where: 0.4, cover: 0.6, crew: 5, pace: 3, call: 'when clear' };
const with_ = (name: string, more: Partial<Habit>): Habit => ({ ...SENSIBLE, name, ...more });
const only = (key: MachineKey): Habit => with_(`Only ${key}`, { order: [key] });
const always = (spec: SpecKey, from: MachineKey): Habit => with_(`Every ${from} becomes ${spec}`, { into: { ...BOTH, [from]: [spec] } });

const put = (key: MachineKey, row: number, col: number): { cell: { col: number; row: number }; key: MachineKey } => ({ cell: { col, row }, key });
/** The yard sent in by a player from wave 13 of the old rules, where it lost 4 sheds in
 *  all: four rows of the same four machines, each in the place of its old kind. */
export const OLD_WAVE_13 = [
  put('shoe', 1, 4), put('caps', 1, 2), put('crane', 1, 3), put('brake', 1, 5),
  put('shoe', 3, 2), put('crane', 3, 3), put('caps', 3, 4), put('brake', 3, 1),
  put('shoe', 5, 4), put('crane', 5, 3), put('caps', 5, 2), put('brake', 5, 5),
  put('shoe', 7, 2), put('crane', 7, 3), put('caps', 7, 4), put('brake', 7, 1),
];

export const HABITS: Habit[] = [
  SENSIBLE,
  with_('First run: any decent square, slow hands, waits for the waves', { casual: true, pace: 5, call: 'never', where: 0.25, cover: 0.4, crew: 7 }),
  with_('Sixteen machines, as sent in from wave 13', { plan: OLD_WAVE_13, crew: 5 }),
  with_('Careless: all at the entrance, never improves', { where: 0, cover: 0, crew: 40, order: ['shoe', 'crane', 'caps', 'shoe', 'brake'] }),
  with_('All at the entrance, improves', { where: 0, cover: 0 }),
  with_('Many machines, late improving', { crew: 11 }),
  with_('Few machines, early improving', { crew: 3 }),
  with_('Calls every wave at once', { call: 'at once' }),
  with_('Calls when only stragglers are left', { call: 'when thin' }),
  with_('Never calls early', { call: 'never' }),
  with_('Aims well', { aims: { shoe: 'first', twin: 'first', derail: 'helper', crane: 'heavy', ball: 'helper', grab: 'first', charge: 'crowd' } }),
  with_('Aims badly', { aims: { shoe: 'fast', twin: 'fast', derail: 'first', crane: 'last', ball: 'last', grab: 'fast', caps: 'last', charge: 'last' } }),
  only('shoe'), only('crane'), only('caps'),
  always('twin', 'shoe'), always('derail', 'shoe'), always('ball', 'crane'), always('grab', 'crane'),
  always('sand', 'brake'), always('clasp', 'brake'), always('charge', 'caps'), always('row', 'caps'),
  with_('Skilled: spread out, aimed, calls early', {
    order: ['shoe', 'caps', 'crane', 'brake', 'shoe', 'crane'], where: 0.12, cover: 0.9, pace: 2, call: 'when thin',
    aims: { shoe: 'first', crane: 'helper', caps: 'crowd', twin: 'weak', derail: 'helper', ball: 'helper', grab: 'first', charge: 'crowd', clasp: 'first' },
  }),
];

const quantile = (v: number[], q: number): number => [...v].sort((a, b) => a - b)[Math.min(v.length - 1, Math.floor(v.length * q))];

if (process.argv[1]?.endsWith('simulate.ts')) {
  const runs = Number(process.argv[2] ?? 40);
  const yard = (process.argv[3] ?? 'hairpin') as YardKey;
  console.log('| Habit | Worst | Median | Best | Minutes | Sheds after wave 3 / 5 / 8 |\n| --- | --- | --- | --- | --- | --- |');
  for (const h of HABITS) {
    if (h.plan && yard !== 'hairpin') continue;
    const out = Array.from({ length: runs }, (_, i) => play(`yard-${i}`, h, 30, yard));
    const waves = out.map((o) => o.waves);
    const left = (n: number): number => quantile(out.map((o) => o.sheds[n - 1] ?? 0), 0.5);
    console.log(`| ${h.name} | ${Math.min(...waves)} | ${quantile(waves, 0.5)} | ${Math.max(...waves)} | ${quantile(out.map((o) => o.minutes), 0.5).toFixed(0)} | ${left(3)} / ${left(5)} / ${left(8)} |`);
  }
}
