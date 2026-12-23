// The balance, played by the simulator's own players on a few seeds. The full table
// is `npm run sim`; this only keeps the promises a player would notice.

import assert from 'node:assert/strict';
import test from 'node:test';

import { HABITS } from '../tools/simulate.ts';
import { play } from '../tools/players.ts';
import { YARD_ORDER } from '../src/yards.ts';
import type { YardKey } from '../src/types.ts';

const SEEDS = 11;
/** Waves cleared by a named player, worst first. */
const waves = (name: string, yard: YardKey = 'hairpin'): number[] => {
  const habit = HABITS.find((h) => h.name.startsWith(name));
  assert.ok(habit, name);
  return Array.from({ length: SEEDS }, (_, i) => play(`yard-${i}`, habit, 30, yard).state.tally.cleared).sort((a, b) => a - b);
};
const middle = (list: number[]): number => list[Math.floor(list.length / 2)];

test('the first waves are friendly, and a first run ends around waves 10 to 15', () => {
  const first = waves('First run');
  assert.ok(first[0] >= 7, String(first));
  assert.ok(middle(first) >= 10 && middle(first) <= 15, String(first));
});

/** Sheds left after wave `n`, worst first; none when the run ended before it. */
const shedsAfter = (name: string, n: number, yard: YardKey = 'hairpin'): number[] => {
  const habit = HABITS.find((h) => h.name.startsWith(name)) as (typeof HABITS)[number];
  return Array.from({ length: SEEDS }, (_, i) => play(`yard-${i}`, habit, n, yard).sheds[n - 1] ?? 0).sort((a, b) => a - b);
};

test('carelessness costs sheds from about wave 5, a little at first', () => {
  const left = middle(shedsAfter('Careless', 6));
  assert.ok(left < 100 && left > 50, String(left));
});

for (const yard of YARD_ORDER) {
  test(`${yard}: a sensible player is stretched, and care, aim and a mix all pay`, () => {
    const [first, careless, sensible, skilled, well, badly, cranes] = ['First run', 'Careless', 'Sensible', 'Skilled', 'Aims well', 'Aims badly', 'Only crane'].map((n) => middle(waves(n, yard)));
    assert.ok(first >= 9 && first <= 13, `first run ${first}`);
    assert.ok(sensible >= 12 && sensible <= 17, `sensible ${sensible}`);
    assert.ok(skilled > first + 2 && skilled <= 23, `skilled ${skilled}`);
    assert.ok(careless + 2 <= sensible, `careless ${careless}, sensible ${sensible}`);
    assert.ok(badly + 2 <= well, `aims well ${well}, badly ${badly}`);
    assert.ok(cranes <= 10, `only cranes ${cranes}`);
    const left = middle(shedsAfter('Sensible', 8, yard));
    assert.ok(left >= 50 && left <= 85, `sheds after wave 8: ${left}`);
  });
}

test('a careless layout at the entrance ends sooner than a sensible one', () => {
  assert.ok(middle(waves('Careless')) + 3 <= middle(waves('Sensible')));
});

test('no single machine will do, and calling every wave at once is a mistake', () => {
  const sensible = middle(waves('Sensible'));
  for (const name of ['Only shoe', 'Only crane', 'Only caps', 'Calls every wave at once']) assert.ok(middle(waves(name)) + 3 <= sensible, name);
});

test('what the machines go for matters', () => {
  assert.ok(middle(waves('Aims well')) >= middle(waves('Aims badly')) + 3);
});

test('the layout that stood at wave 13 no longer coasts through it', () => {
  const habit = HABITS.find((h) => h.name.startsWith('Sixteen')) as (typeof HABITS)[number];
  // Under the old rules it stood at wave 13 with 96 sheds of 100.
  const left = Array.from({ length: SEEDS }, (_, i) => play(`yard-${i}`, habit, 13).state).map((s) => (s.tally.cleared < 13 ? 0 : s.condition));
  assert.ok(middle(left.sort((a, b) => a - b)) <= 70, String(left));
});
