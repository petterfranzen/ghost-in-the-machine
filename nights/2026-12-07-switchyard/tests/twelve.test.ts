// Twelve waves in a yard: that they have a shape, that two tickets come after each yard, and
// that a yard put away in the middle comes out again just as it was.
import assert from 'node:assert/strict';
import test from 'node:test';
import { SENSIBLE } from '../tools/simulate.ts';
import { playOut } from '../tools/players.ts';
import { WAGONS } from '../src/config.ts';
import { fieldOf } from '../src/field.ts';
import { readShift, writeShift } from '../src/save.ts';
import { LEGS, TEST_AT, TICKETS, TURN_AT, closeLeg, newShift, openLeg, signsOf, take } from '../src/shift.ts';
import { build, dealFor, sendWave } from '../src/state.ts';
import { step } from '../src/update.ts';
import { planWave } from '../src/waves.ts';
import { YARD_ORDER } from '../src/yards.ts';
import { readYard, worthKeeping, writeYard } from '../src/yardsave.ts';
import type { Shift } from '../src/shift.ts';
import type { GameState } from '../src/state.ts';

const DT = 1 / 30;
const at = (leg: number, seed = 'twelve'): Shift => ({ ...newShift(seed), leg });
const run = (s: GameState, seconds: number): void => { for (let t = 0; t < seconds; t += DT) step(s, DT); };

test('the waves of a yard have a shape: a calm start, a test, something new, and the engine last', () => {
  for (let leg = 0; leg < LEGS.length; leg += 1) for (const seed of ['a', 'b', 'c', 'd']) {
    const s = openLeg(at(leg, seed));
    const waves = Array.from({ length: LEGS[leg].waves }, (_, i) => planWave(dealFor(s, i + 1)));
    const where = `${seed}, yard ${leg + 1}`;
    const size = (n: number): number => waves[n - 1].reduce((sum, w) => sum + WAGONS[w.key].hp, 0);
    for (let n = 1; n < TEST_AT; n += 1) assert.ok(size(n) < size(TEST_AT), `${where}: wave ${n} is calmer than the test`);
    assert.ok(size(TEST_AT + 1) < size(TEST_AT), `${where}: there is a breather after it`);
    const before = new Set(waves.slice(0, TURN_AT - 1).flat().map((w) => w.key));
    const news = ({ 'Well wagons': 'well', Oil: 'oil', Workshops: 'shop' } as Record<string, string>)[LEGS[leg].turn!.name];
    if (news) {
      assert.ok(!before.has(news as never), `${where}: ${news} is not seen before its wave`);
      assert.ok(waves[TURN_AT - 1].some((w) => w.key === news), `${where}: and comes with it`);
    }
    assert.ok(waves.slice(0, -1).every((w) => w.every(({ key }) => key !== 'loco')) && waves[waves.length - 1].some(({ key }) => key === 'loco'), where);
  }
});

test('the board tells what is coming while there is time to build for it', () => {
  for (let leg = 0; leg < LEGS.length; leg += 1) for (const yard of YARD_ORDER) {
    const signs = signsOf(leg, yard);
    assert.deepEqual(Object.keys(signs).map(Number), [TEST_AT - 1, TURN_AT - 1, LEGS[leg].waves - 2]);
    for (const text of Object.values(signs)) assert.ok(text.length <= 112, text);
  }
  const s = openLeg(at(1));
  s.condition = 1e9;
  s.seen = Object.keys(WAGONS) as GameState['seen'];
  s.wave = TEST_AT - 2;
  s.phase = 'wave';
  s.sinceOut = 0;
  s.trains = [{ n: s.wave, spawns: [], next: 0, time: 0, stake: 0, sent: true }];
  assert.ok(sendWave(s));
  assert.match(s.hint, /^Wave 3:/);
  run(s, 6);
  assert.equal(s.hint, signsOf(1, s.yard)[TEST_AT - 1]);
});

test('two tickets come after every yard, and the second offer holds nothing you just passed', () => {
  const shift = newShift('two');
  const s = openLeg(shift);
  Object.assign(s, { phase: 'over', built: ['shoe', 'caps'] });
  s.tally.held = true;
  closeLeg(shift, s);
  const first = [...shift.offer];
  assert.ok(take(shift, first[0]));
  assert.equal(shift.stage, 'choose');
  assert.ok(shift.offer.length > 0 && shift.offer.every((k) => !first.includes(k)));
  assert.deepEqual(readShift(writeShift(shift)), shift, 'it can be put away between the two');
  assert.ok(take(shift, shift.offer[0]));
  assert.deepEqual([shift.stage, shift.picks.length], ['yard', TICKETS]);
});

test('a shift saved when there were six yards goes on in the four there are', () => {
  for (let leg = 0; leg < YARD_ORDER.length; leg += 1) {
    const { more: _more, ...old } = newShift('old');
    const order = ['hairpin', ...YARD_ORDER.filter((y) => y !== 'hairpin')];
    const read = readShift(writeShift({ ...old, order, leg } as Shift));
    assert.ok(read, `from yard ${leg + 1}`);
    assert.equal(read.order.length, LEGS.length);
    assert.equal(read.order[read.leg], order[leg], 'in the yard it was in');
    assert.ok(openLeg(read));
  }
});

/** The board without what is only there to be looked at. */
const bare = (s: GameState): unknown => ({ ...s, rules: null, leg: null, paused: null, selected: null, placing: null, reading: null, inspecting: null, marks: null, pops: null });

test('a yard put away in the middle of a wave plays on just as it would have', () => {
  for (const [leg, seconds] of [[0, 20], [1, 90], [2, 150], [3, 100]]) {
    const shift: Shift = { ...at(leg), picks: ['skip', 'echo'], levers: ['whistle', 'steam'] };
    const s = openLeg(shift);
    let stop = false;
    playOut(s, SENSIBLE, Infinity, (clock) => {
      if (clock < seconds || stop) return;
      stop = true;
      assert.ok(worthKeeping(s));
      const back = readYard(writeYard(s, shift.levers), shift);
      assert.ok(back, `yard ${leg + 1} after ${seconds} s`);
      assert.deepEqual(back.openedWith, shift.levers);
      assert.equal(back.state.paused, true, 'it waits for the player');
      const same = structuredClone({ ...s, rules: null }) as unknown as GameState;
      same.rules = back.state.rules;
      back.state.paused = false;
      for (const one of [same, back.state]) run(one, 40);
      assert.deepEqual(JSON.parse(JSON.stringify(bare(back.state))), JSON.parse(JSON.stringify(bare(same))));
    });
    assert.ok(stop);
  }
});

test('a yard from before marks said what they hit comes out without those marks, and otherwise the same', () => {
  const shift = at(0);
  const s = openLeg(shift);
  sendWave(s);
  run(s, 5);
  const old = { kind: 'spark', x: 1, y: 1, r: 0, wagon: null, golden: false, age: 0 };
  s.marks = [old as never, { ...old, by: 0, look: null, from: null, hits: [] } as never];
  const left = readYard(writeYard(s, []), shift);
  assert.ok(left);
  assert.equal(left.state.marks.length, 1);
  assert.deepEqual(left.state.marks[0].hits, []);
  assert.equal(left.state.wagons.length, s.wagons.length);
  assert.deepEqual([left.state.wave, left.state.brass, left.state.condition], [s.wave, s.brass, s.condition]);
});

test('a yard put away in its last moment ends as it would have, won or lost', () => {
  for (const lost of [false, true]) {
    const shift = at(0);
    const s = openLeg(shift);
    sendWave(s);
    run(s, 5);
    if (lost) {
      s.condition = 1;
      s.wagons[0].dist = fieldOf(s.yard).routes[s.wagons[0].route].length - 0.3;
    } else {
      const [last] = s.trains;
      s.wave = last.n = s.leg!.waves;
      last.next = last.spawns.length;
      s.wagons = [];
    }
    const left = readYard(writeYard(s, []), shift);
    assert.ok(left, lost ? 'lost' : 'won');
    assert.equal(left.state.phase, 'wave', 'it has not ended yet');
    left.state.paused = false;
    run(left.state, 1);
    assert.equal(left.state.phase, 'over');
    assert.equal(left.state.tally.held, !lost);
  }
});

test('levers bought in the middle of a yard wait for the next one, also after a reload', () => {
  const shift: Shift = { ...at(1), levers: ['whistle'] };
  const s = openLeg(shift);
  s.wave = 2;
  shift.levers.push('steam');
  const back = readYard(writeYard(s, ['whistle']), shift);
  assert.equal(back?.state.rules.rush, 0);
  assert.deepEqual(back?.openedWith, ['whistle']);
});

test('a yard that is damaged, forged or of another shift is let go, and never breaks the game', () => {
  const shift = at(1);
  const s = openLeg(shift);
  assert.ok(build(s, { col: 3, row: 1 }, 'shoe') || build(s, { col: 1, row: 1 }, 'shoe'));
  sendWave(s);
  run(s, 30);
  const text = writeYard(s, []);
  assert.ok(readYard(text, shift));
  assert.equal(readYard(text, { ...shift, seed: 'other' }), null);
  assert.equal(readYard(text, { ...shift, leg: 2 }), null);
  assert.equal(readYard(text, { ...shift, stage: 'choose' }), null);
  const with_ = (edit: (st: Record<string, unknown>) => void): string => {
    const got = JSON.parse(text) as { state: Record<string, unknown> };
    edit(got.state);
    return JSON.stringify(got);
  };
  const first = (st: Record<string, unknown>, key: string): Record<string, unknown> => (st[key] as Record<string, unknown>[])[0];
  for (const bad of [null, '', '{', 'null', '[]', '7', '{}', text.slice(0, 200), text.replace('"v":1', '"v":2'),
    with_((st) => { st.wave = 44; }), with_((st) => { st.brass = null; }), with_((st) => { st.brass = -5; }), with_((st) => { st.condition = 0; }), with_((st) => { delete st.tally; }),
    with_((st) => { st.wagons = null; }), with_((st) => { st.machines = {}; }), with_((st) => { first(st, 'machines').key = 'cannon'; }), with_((st) => { first(st, 'machines').level = 9; }),
    with_((st) => { first(st, 'machines').cell = { col: -1, row: 0 }; }), with_((st) => { delete first(st, 'machines').cell; }), with_((st) => { first(st, 'trains').spawns = 'x'; }),
    with_((st) => { (st.machines as unknown[]).push(first(st, 'machines')); }), with_((st) => { (st.wagons as unknown[]).push({ key: 'skate' }); }),
    with_((st) => { st.phase = 'over'; }), with_((st) => { st.trains = []; })]) assert.equal(readYard(bad, shift), null, String(bad).slice(0, 60));
});
