// Looks for the best way to play: thousands of made-up habits, the good ones bred
// on. It answers two questions the fixed table cannot: how far a skilled player
// gets, and whether every good habit ends up using the same machines.
//   node tools/search.ts 24 16 [seed] [yard]

import { EVOLUTIONS, MACHINES, MACHINE_ORDER } from '../src/config.ts';
import { makeRng, pick } from '../src/rng.ts';
import { play } from './players.ts';
import type { Habit } from './players.ts';
import type { Aim, MachineKey, SpecKey, YardKey } from '../src/types.ts';

const SPECS = Object.keys(EVOLUTIONS) as SpecKey[];
const size = Number(process.argv[2] ?? 24);
const rounds = Number(process.argv[3] ?? 16);
const rng = makeRng(process.argv[4] ?? 'search');
const yard = (process.argv[5] ?? 'hairpin') as YardKey;
const TRAIN = Array.from({ length: 5 }, (_, i) => `train-${i}`);
const TEST = Array.from({ length: 12 }, (_, i) => `yard-${i}`);

const rollInto = (key: MachineKey): SpecKey[] => {
  const [a, b] = MACHINES[key].specs;
  return pick(rng, [[a], [b], [a, b]]);
};

function wild(): Habit {
  const aims: Partial<Record<MachineKey | SpecKey, Aim>> = {};
  for (const k of [...MACHINE_ORDER, ...SPECS]) {
    const list = (k in MACHINES ? MACHINES[k as MachineKey] : EVOLUTIONS[k as SpecKey]).aims;
    if (list.length > 0) aims[k] = pick(rng, list);
  }
  return {
    name: 'found', order: Array.from({ length: 4 + Math.floor(rng() * 5) }, () => pick(rng, MACHINE_ORDER)),
    into: { shoe: rollInto('shoe'), crane: rollInto('crane'), brake: rollInto('brake'), caps: rollInto('caps') },
    where: rng(), cover: rng() * 1.5, crew: 2 + Math.floor(rng() * 9), aims, pace: 2, call: pick(rng, ['when thin', 'when clear'] as const),
  };
}

/** A child takes each trait from one parent, and now and then a new one. */
function breed(a: Habit, b: Habit): Habit {
  const c = wild();
  const from = <K extends keyof Habit>(k: K): Habit[K] => (rng() < 0.2 ? c[k] : rng() < 0.5 ? a[k] : b[k]);
  const child: Habit = { name: 'found', order: from('order'), into: from('into'), where: from('where'), cover: from('cover'), crew: from('crew'), aims: from('aims'), pace: 2, call: from('call') };
  if (rng() < 0.4) child.order = child.order.map((k) => (rng() < 0.25 ? pick(rng, MACHINE_ORDER) : k));
  return child;
}

const mean = (h: Habit, seeds: string[]): number => seeds.reduce((s, x) => {
  const o = play(x, h, 40, yard);
  return s + o.waves + o.state.tally.wrecked / 1000;
}, 0) / seeds.length;

let pool = Array.from({ length: size * 3 }, wild).map((h) => ({ h, score: mean(h, TRAIN) }));
for (let r = 0; r < rounds; r += 1) {
  pool = pool.sort((a, b) => b.score - a.score).slice(0, size);
  const young = Array.from({ length: size }, () => breed(pick(rng, pool).h, pick(rng, pool).h));
  pool.push(...young.map((h) => ({ h, score: mean(h, TRAIN) })));
}
pool.sort((a, b) => b.score - a.score);
for (const { h, score } of pool.slice(0, 5)) {
  const waves = TEST.map((s) => play(s, h, 40, yard).waves).sort((a, b) => a - b);
  const into = MACHINE_ORDER.map((k) => h.into[k].join('+')).join(' ');
  console.log(`${score.toFixed(1)} | new seeds ${waves[0]} / ${waves[6]} / ${waves[11]} | ${h.order.join(' ')} | ${into} | where ${h.where.toFixed(2)} cover ${h.cover.toFixed(2)} crew ${h.crew} ${h.call} | ${JSON.stringify(h.aims)}`);
}
