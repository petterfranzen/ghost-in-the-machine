// The five rare wagons: each asks for another answer, and they come late and by the seed.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GHOSTLY, POWDER_SHARE, RARE, RARE_FROM, SHELTERED, STRAW_HITS, WAGONS } from '../src/config.ts';
import { LEGS, newShift, openLeg, raresOf, signsOf } from '../src/shift.ts';
import { build, dealFor, newGame, sendWave } from '../src/state.ts';
import { sortByAim, step } from '../src/update.ts';
import { ordinary, planWave, rareIn, waveCounts } from '../src/waves.ts';
import type { GameState } from '../src/state.ts';
import type { MachineKey, Wagon, WagonKey } from '../src/types.ts';

let ids = 5000;
const wagon = (key: WagonKey, dist: number, hp = 1000): Wagon => {
  ids += 1;
  return {
    id: ids, key, route: 0, dist, wave: 1, hp, maxHp: hp, armor: 0, slow: 1, golden: false, bangedAt: -Infinity, oiled: false, sheltered: false,
    heldUntil: 0, heldBy: [], lifts: 0, lift: null, by: 0, dealt: {}, heat: 0, pressed: false, dragUntil: 0, shoved: 0, last: null,
    bounty: 1, squeezed: false, stops: 0,
  };
};

/** A yard with these machines, two squares into the rails, and these wagons on it. */
function yard(machines: [MachineKey, number, number][], ...wagons: Wagon[]): GameState {
  const state = newGame('rare');
  state.brass = 9999;
  for (const [key, col, row] of machines) assert.equal(build(state, { col, row }, key), true, `${key} at ${col}, ${row}`);
  assert.ok(sendWave(state));
  for (const t of state.trains) t.next = t.spawns.length;
  state.wagons = wagons;
  return state;
}
const run = (state: GameState, seconds: number): void => {
  for (let i = 0; i < seconds * 60; i += 1) step(state, 1 / 60);
};
/** What a wagon has lost of its strength after a while in front of the same machines. */
const lost = (machines: [MachineKey, number, number][], w: Wagon, seconds: number, ...others: Wagon[]): number => {
  run(yard(machines, w, ...others), seconds);
  return 1 - w.hp / w.maxHp;
};

test('rare wagons come from wave 10 on, all five before one comes again, and more of them later', () => {
  for (const seed of ['a', 'b', 'c', 'd', 'e', 'f']) {
    for (let n = 1; n < RARE_FROM; n += 1) assert.deepEqual(rareIn(seed, n), []);
    assert.equal(rareIn(seed, RARE_FROM).length, 1);
    const met: string[] = [];
    for (let n = RARE_FROM; n < 40; n += 1) for (const g of rareIn(seed, n)) met.push(g.key);
    assert.deepEqual([...met.slice(0, RARE.length)].sort(), [...RARE].sort(), seed);
    const many = (from: number): number => Array.from({ length: 6 }, (_, i) => rareIn(seed, from + i).reduce((s, g) => s + g.count, 0)).reduce((a, b) => a + b);
    assert.ok(many(24) > many(10), `${seed}: ${many(24)} later on, ${many(10)} at first`);
  }
});

test('a wave with rare wagons holds what it says, and is no bigger for them', () => {
  let [withThem, without] = [0, 0];
  for (const seed of ['a', 'b', 'c', 'd', 'e', 'f']) {
    for (let n = RARE_FROM; n < 30; n += 1) {
      const deal = ordinary(seed, n);
      const plan = planWave(deal).filter((s) => !s.golden);
      for (const { key, count } of waveCounts(deal)) assert.equal(plan.filter((s) => s.key === key).length, count, `${seed} ${n} ${key}`);
      const strength = (d: typeof deal): number => waveCounts(d).reduce((s, g) => s + g.count * WAGONS[g.key].hp, 0);
      withThem += strength(deal);
      without += strength({ ...deal, rare: [] });
    }
  }
  assert.ok(withThem < without * 1.03, `${withThem} with them, ${without} without`);
});

test('a shift has three, of three kinds, in its last two yards, and the board says so a wave ahead', () => {
  for (const seed of ['a', 'b', 'c', 'd']) {
    const kinds = LEGS.flatMap((_, leg) => Object.values(raresOf(seed, leg)));
    assert.equal(new Set(kinds).size, 3);
    const shift = newShift(seed, true);
    for (let leg = 0; leg < LEGS.length; leg += 1) {
      shift.leg = leg;
      const state = openLeg(shift);
      const rare = raresOf(seed, leg);
      if (leg < 2) assert.deepEqual(rare, {});
      for (let n = 1; n <= 12; n += 1) assert.deepEqual(dealFor(state, n).rare, rare[n] ? [{ key: rare[n], count: 1 }] : [], `yard ${leg + 1}, wave ${n}`);
      const signs = signsOf(leg, shift.order[leg], rare);
      for (const [at, key] of Object.entries(rare)) assert.match(signs[Number(at) - 1], new RegExp(WAGONS[key].name, 'i'));
      assert.match(signs[10], /engine/);
    }
  }
});

test('a mail van is not slowed by a brake, and a box wagon is', () => {
  const [mail, box] = [wagon('mail', 0.5), wagon('box', 0.5)];
  for (const w of [mail, box]) {
    const state = yard([['brake', 2, 1]], w);
    let least = 1;
    for (let i = 0; i < 500; i += 1) { step(state, 1 / 60); least = Math.min(least, w.slow); }
    assert.equal(least < 1, w === box, w.key);
  }
});

test('a straw wagon loses no more than a twelfth to a hit, so a crane does little', () => {
  const w = wagon('straw', 2, 48);
  const state = yard([['crane', 2, 1]], w);
  let was = w.hp;
  let hits = 0;
  for (let i = 0; i < 700; i += 1) {
    step(state, 1 / 60);
    if (w.hp < was) { hits += 1; assert.ok(was - w.hp <= w.maxHp / STRAW_HITS + 1e-9); }
    was = w.hp;
  }
  assert.ok(hits > 0);
});

test('behind a snow plough a wagon takes half, until the plough is gone', () => {
  const alone = lost([['crane', 2, 1]], wagon('box', 2), 4);
  const behind = lost([['crane', 2, 1]], wagon('box', 2), 4, { ...wagon('plough', 3.2), hp: 1e9 - 1, maxHp: 1e9 });
  assert.ok(alone > 0);
  const w = wagon('box', 2);
  const state = yard([], wagon('plough', 3.2), w);
  step(state, 1 / 60);
  assert.equal(w.sheltered, true);
  state.wagons = [w];
  step(state, 1 / 60);
  assert.equal(w.sheltered, false);
  assert.ok(behind <= alone * SHELTERED + 1e-6 || behind === 0, `${behind} behind it, ${alone} alone`);
});

test('a powder van takes the wagons around it along, and none far away', () => {
  const [van, near, far] = [wagon('powder', 4, 200), wagon('box', 3), wagon('box', 0.5)];
  van.hp = 0;
  const state = yard([], van, near, far);
  step(state, 1 / 60);
  assert.equal(near.hp, near.maxHp - 200 * POWDER_SHARE * 0.6);
  assert.equal(far.hp, far.maxHp);
});

test('a ghost wagon takes a quarter of a hit until a brake has it', () => {
  const at: [MachineKey, number, number][] = [['crane', 2, 1]];
  const box = lost(at, wagon('box', 2), 4);
  const ghost = lost(at, wagon('ghost', 2), 4);
  assert.ok(Math.abs(ghost - box * GHOSTLY) < 0.01, `${ghost} and ${box}`);
  const held = wagon('ghost', 2);
  held.dragUntil = 1000;
  assert.ok(Math.abs(lost(at, held, 4) - box) < 0.01);
});

test('the aim at vans takes a mail van first, then powder, a workshop and oil', () => {
  const all = (['oil', 'box', 'powder', 'shop', 'mail'] as const).map((key, i) => wagon(key, i));
  const state = yard([['shoe', 2, 1]], ...all);
  state.machines[0].aim = 'helper';
  assert.deepEqual(sortByAim(state, state.machines[0], all).map((w) => w.key), ['mail', 'powder', 'shop', 'oil', 'box']);
});
