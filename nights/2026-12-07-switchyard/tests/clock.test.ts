// The clock between waves: every wave comes by itself, and sending one early is a choice.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import { EARLY_BASE, EARLY_PER, FIRST_SECONDS, LEG_SECONDS, OPEN_SECONDS, gapAfter, legGapAfter } from '../src/config.ts';
import { fieldOf } from '../src/field.ts';
import { choose, letGo, reread, tapCell } from '../src/input.ts';
import { readShift } from '../src/save.ts';
import { LEGS, newShift, openLeg } from '../src/shift.ts';
import { allSent, build, canSend, costOf, earlyBonus, earlyShare, newGame, news, nextWave, sayWaiting, sendWave, sureOfNext, untilNext } from '../src/state.ts';
import { step } from '../src/update.ts';
import type { GameState } from '../src/state.ts';

const DT = 1 / 30;
const SPOT = { col: 1, row: 1 };

const run = (state: GameState, seconds: number): void => {
  for (let i = 0; i < Math.round(seconds / DT); i += 1) step(state, DT);
};
/** Step until it is so, for at most this many seconds. */
const until = (state: GameState, so: () => boolean, most = 300): number => {
  let clock = 0;
  for (; !so() && clock < most; clock += DT) step(state, DT);
  assert.ok(so(), `not within ${most} s`);
  return clock;
};
/** A yard whose sheds never fill, with the first wave all on the rails. */
function rolling(levers: string[] = []): GameState {
  const state = openLeg(newShift('clock', false, levers));
  state.condition = 1e9;
  assert.ok(sendWave(state));
  until(state, () => canSend(state));
  return state;
}
/** Take every wagon off the rails. */
const clear = (state: GameState): void => {
  state.wagons = [];
  step(state, DT);
  assert.equal(state.phase, 'rest');
};

test('the first yard waits for its first machine, and only for that', () => {
  const state = openLeg(newShift('first'));
  run(state, 120);
  assert.equal(untilNext(state), null);
  assert.equal(state.trains.length, 0);
  state.brass = 9999;
  assert.ok(build(state, SPOT, 'shoe'));
  assert.equal(untilNext(state), FIRST_SECONDS);
  run(state, 5);
  assert.ok(build(state, fieldOf(state.yard).plots()[3], 'shoe'));
  assert.ok(Math.abs((untilNext(state) as number) - (FIRST_SECONDS - 5)) < 0.1, 'a second machine does not start it again');
  const { brass } = state;
  run(state, FIRST_SECONDS - 5 + 0.1);
  assert.equal(state.phase, 'wave');
  assert.equal(state.brass, brass, 'the first wave pays nothing, sent or not');
});

test('a single yard waits the same way, and the wave may be sent at once', () => {
  const state = newGame('single');
  assert.equal(untilNext(state), null);
  assert.ok(sendWave(state));
});

test('later yards count down from the start, and may be sent at once for nothing', () => {
  const shift = newShift('later');
  shift.leg = 2;
  const state = openLeg(shift);
  assert.equal(untilNext(state), OPEN_SECONDS);
  assert.equal(earlyBonus(state), 0);
  const { brass } = state;
  run(state, OPEN_SECONDS + 0.1);
  assert.equal(state.phase, 'wave', 'with no machine and no tap');
  assert.equal(state.brass, brass);
  const other = openLeg(shift);
  assert.ok(sendWave(other));
  assert.equal(other.brass, brass);
});

test('a wave nobody sends comes when the clock runs out, just as sending it pays nothing', () => {
  const state = rolling();
  const { brass } = state;
  let last = earlyBonus(state);
  assert.ok(last > 0);
  while (state.trains.length === 1) {
    for (const w of state.wagons) w.dist = Math.min(w.dist, 2);
    if (state.trains.length === 1) {
      assert.ok(earlyBonus(state) <= last, 'it only falls');
      last = earlyBonus(state);
      assert.ok(Math.abs((untilNext(state) as number) - (LEG_SECONDS - (state.sinceOut as number))) < 1e-9);
    }
    step(state, DT);
  }
  assert.ok(last <= 1, 'nothing was left to earn');
  assert.equal(state.wave, 2);
  assert.equal(state.brass, brass);
  assert.equal(state.tally.early, 0);
  assert.equal(state.trains[1].sent, false);
});

test('a wave that comes by itself sets off no lever that asks for an early one', () => {
  const levers = ['whistle', 'steam', 'swept', 'latefare', 'head'];
  const tapped = rolling(levers);
  tapped.condition = 50;
  assert.ok(sendWave(tapped));
  assert.ok(tapped.head > 0 && tapped.rushUntil > tapped.elapsed && tapped.condition > 50);
  until(tapped, () => canSend(tapped));
  tapped.condition = 50;
  const { brass, rushUntil } = tapped;
  assert.ok(sendWave(tapped, true));
  assert.equal(tapped.head, 0, 'the row is broken');
  assert.deepEqual([tapped.brass, tapped.rushUntil, tapped.condition], [brass, rushUntil, 50]);
  assert.equal(tapped.trains[tapped.trains.length - 1].stake, 0);
});

test('empty rails bring the next wave near, soonest after the first ones', () => {
  for (let n = 1; n < 12; n += 1) assert.ok(gapAfter(n) <= gapAfter(n + 1) && gapAfter(n) >= 3 && gapAfter(n) <= 8 && legGapAfter(n) <= gapAfter(n));
  const state = rolling();
  run(state, 2);
  clear(state);
  assert.ok(Math.abs((untilNext(state) as number) - legGapAfter(1)) < 0.05);
  assert.ok(until(state, () => state.phase === 'wave') <= legGapAfter(1) + 0.1);
  // Near the end of the clock it is the clock that counts, and never more than it.
  const late = rolling();
  late.sinceOut = LEG_SECONDS - 1;
  clear(late);
  assert.ok((untilNext(late) as number) <= 1);
});

test('empty rails never make an early wave pay more, and a wave dragged out pays less', () => {
  const most = EARLY_BASE + EARLY_PER * 2;
  for (const levers of [[], ['whistle', 'latefare']]) {
    for (const at of [0, 3, 6, 10, 13]) {
      const state = rolling(levers);
      const { earlySeconds } = state.rules;
      state.sinceOut = at;
      const before = earlyShare(state);
      clear(state);
      let last = before;
      while (state.phase === 'rest') {
        const share = earlyShare(state);
        assert.ok(share <= last + 1e-9 && share <= 1 - (state.sinceOut as number) / earlySeconds + 1e-9, `${levers} at ${at}`);
        last = share;
        step(state, DT);
      }
      assert.ok(last < 0.02 + DT / 3, 'it runs out as the wave comes');
      if (levers.length === 0) assert.ok(before * most <= most * (1 - at / LEG_SECONDS) + 1e-9);
    }
  }
});

test('Late fare gives more seconds before the wave comes, on full rails and empty', () => {
  const [plain, fare] = [rolling(), rolling(['whistle', 'latefare'])];
  assert.ok((untilNext(fare) as number) > (untilNext(plain) as number) + 4);
  clear(plain);
  clear(fare);
  assert.ok((untilNext(fare) as number) > (untilNext(plain) as number));
});

test('a yard rolls through all its waves without a tap, and nothing comes after the last', () => {
  const shift = newShift('through');
  shift.leg = 1;
  const state = openLeg(shift);
  state.condition = 1e9;
  let still = 0;
  let longest = 0;
  for (let i = 0; i < 1200 / DT && state.phase !== 'over'; i += 1) {
    step(state, DT);
    still = state.phase === 'rest' ? still + DT : 0;
    if (state.trains.length > 0 || state.wave > 1) longest = Math.max(longest, still);
    if (allSent(state)) assert.equal(untilNext(state), null);
  }
  assert.equal(state.phase, 'over');
  assert.equal(state.tally.cleared, LEGS[1].waves);
  assert.ok(longest <= 8.1, `the rails lay empty for ${longest.toFixed(1)} s`);
});

test('pausing holds every clock', () => {
  const shift = newShift('held');
  shift.leg = 1;
  const opening = openLeg(shift);
  const between = rolling();
  clear(between);
  for (const state of [opening, between, rolling()]) {
    state.paused = true;
    const left = untilNext(state);
    run(state, 60);
    assert.equal(untilNext(state), left);
    assert.ok(!sendWave(state) && !sendWave(state, true));
    state.paused = false;
    run(state, 1);
    assert.ok((untilNext(state) as number) < (left as number));
  }
});

test('a shift the old game wrote opens its yard with a sensible clock, and rolls on', () => {
  const old = JSON.parse(readFileSync(new URL('./old-saves.json', import.meta.url), 'utf8')) as { yards: number; kind: string; shift: string | null }[];
  let [first, later] = [0, 0];
  for (const { yards, kind, shift: text } of old) {
    const shift = readShift(text);
    if (!shift || shift.stage !== 'yard') continue;
    const at = `${yards} yards, ${kind}`;
    const state = openLeg(shift);
    state.condition = 1e9;
    if (shift.leg === 0) {
      first += 1;
      assert.equal(untilNext(state), null, at);
      state.brass = 9999;
      assert.ok(fieldOf(state.yard).plots().some((cell) => build(state, cell, 'shoe')), at);
    } else {
      later += 1;
      assert.equal(untilNext(state), OPEN_SECONDS, at);
    }
    until(state, () => state.wave === 2 && state.phase === 'wave', 200);
  }
  assert.ok(first + later > 10, `${first} first, ${later} later`);
});

test('the seconds it counts never jump: they are said only once nothing can change them', () => {
  for (const levers of [[], ['whistle', 'latefare']]) {
    for (const at of [0, 1, 5, 12, 20, 24, 26, 27.5, 29, 40]) {
      const state = rolling(levers);
      let said: number | null = null;
      let vague = 0;
      for (;;) {
        for (const w of state.wagons) w.dist = Math.min(w.dist, 2);
        if (state.sinceOut !== null && state.sinceOut >= at) state.wagons = [];
        const next = nextWave(state);
        step(state, DT);
        if (nextWave(state) !== next) break;
        const left = untilNext(state) as number;
        if (!sureOfNext(state)) {
          assert.equal(said, null, 'once certain, it stays certain');
          vague += 1;
          continue;
        }
        if (said !== null) assert.ok(Math.abs(said - DT - left) < 1e-6, `${levers} emptied at ${at}: ${said} became ${left}`);
        said = left;
      }
      assert.ok(said !== null && said < 2 * DT, `it counts to nothing (${said})`);
      assert.ok(at < 1 || vague > 0);
    }
  }
});

test('Late fare gives its seconds after empty rails too, all of them', () => {
  const wait = (levers: string[]): number => {
    const state = rolling(levers);
    run(state, 2);
    clear(state);
    return untilNext(state) as number;
  };
  const extra = rolling(['latefare']).rules.earlySeconds - LEG_SECONDS;
  assert.ok(extra >= 5);
  assert.ok(Math.abs(wait(['latefare']) - wait([]) - extra) < 1e-6);
});

test('what the player is reading stays, whatever happens in the yard', () => {
  const state = openLeg(newShift('reading'));
  state.condition = 1e9;
  state.brass = 10;
  tapCell(state, SPOT, false);
  choose(state, 'crane', true, true);
  const read = state.hint;
  assert.match(read, /It costs \d+, you have 10/);
  assert.ok(sendWave(state));
  until(state, () => state.seen.length > 0);
  run(state, 20);
  assert.equal(state.hint, read);
  assert.equal(state.reading, 'crane');
  // Only the price keeps up with the brass.
  state.brass = costOf(state, 'crane');
  reread(state);
  assert.match(state.hint, /Tap again to build\.$/);
  letGo(state);
  step(state, DT);
  assert.equal(state.hint, state.told, 'the new wagon was only waiting');
  // A machine being looked at is left alone too.
  state.brass = 9999;
  assert.ok(build(state, SPOT, 'shoe'));
  tapCell(state, SPOT, false);
  const about = state.hint;
  const { wave } = state;
  until(state, () => state.wave > wave + 1);
  assert.equal(state.hint, about);
});

test('what waited is dropped once something newer has been said', () => {
  const state = newGame('late-news');
  state.brass = 9999;
  assert.ok(build(state, SPOT, 'shoe'));
  tapCell(state, SPOT, false);
  news(state, 'Wave 1: 4 wagons on the way.');
  assert.equal(state.waiting.other, 'Wave 1: 4 wagons on the way.');
  letGo(state);
  news(state, 'Wave 1 cleared: 15 brass.');
  assert.equal(state.waiting.other, undefined);
  sayWaiting(state);
  assert.equal(state.hint, 'Wave 1 cleared: 15 brass.');
  // What was lost, or a new kind of wagon, is still true and still told.
  state.waiting.loss = 'A box car got through.';
  news(state, 'Brass skate wrecked: 9 brass.');
  assert.equal(state.waiting.loss, 'A box car got through.');
});
