// A shift, its tickets, its crews and its save, checked without a browser.

import assert from 'node:assert/strict';
import test from 'node:test';

import { MACHINES, MACHINE_ORDER, WAGONS, cellCentre } from '../src/config.ts';
import { CREW_HABITS, RANK_AT, habitsFor, rankOf } from '../src/crews.ts';
import { fieldOf } from '../src/field.ts';
import { PLAIN, plainRules, statsOf } from '../src/rules.ts';
import { readCareer, readShift, writeCareer, writeShift } from '../src/save.ts';
import { ALL_WAVES, LEGS, TICKETS, closeLeg, engineStrength, engineWord, mayOffer, newShift, openLeg, promote, promotions, reroll, rulesFor, suits, take } from '../src/shift.ts';
import { build, canSend, costOf, dealFor, evolve, machineAt, newGame, sendWave, upgrade } from '../src/state.ts';
import { UPGRADES, UPGRADE_ORDER } from '../src/upgrades.ts';
import { step } from '../src/update.ts';
import { planWave } from '../src/waves.ts';
import { YARD_ORDER } from '../src/yards.ts';
import type { Rules } from '../src/rules.ts';
import type { Shift } from '../src/shift.ts';
import type { GameState } from '../src/state.ts';
import type { MachineKey, SpecKey, Wagon, WagonKey, YardKey } from '../src/types.ts';

const DT = 1 / 30;
const has = (...picks: string[]): Rules => {
  const r = plainRules();
  for (const k of picks) (UPGRADES[k] ?? CREW_HABITS[k]).apply(r);
  return r;
};

let ids = 9000;
const wagon = (key: WagonKey, dist: number, hp: number, more: Partial<Wagon> = {}): Wagon => ({
  id: (ids += 1), key, route: 0, dist, wave: 1, hp, maxHp: hp, armor: WAGONS[key].armor, slow: 1, golden: false, bangedAt: -Infinity, oiled: false, sheltered: false, heldUntil: 0, heldBy: [],
  lifts: 0, lift: null, by: 0, dealt: {}, heat: 0, pressed: false, dragUntil: 0, shoved: 0, last: null, bounty: 1, squeezed: false, stops: 0, ...more,
});

/** A yard with these rules, these machines and exactly these wagons. */
function scene(rules: Rules, machines: [MachineKey, number, number][], ...wagons: Wagon[]): GameState {
  const s = newGame('scene', 0, { rules, brass: 1e5 });
  for (const [key, col, row] of machines) assert.ok(build(s, { col, row }, key), `${key} at ${col},${row}`);
  assert.ok(sendWave(s));
  for (const t of s.trains) t.next = t.spawns.length;
  s.wagons = wagons;
  return s;
}
const run = (s: GameState, seconds: number): GameState => {
  for (let t = 0; t < seconds; t += DT) step(s, DT);
  return s;
};
/** Strength taken off all of these wagons after a while. */
const harm = (rules: Rules, machines: [MachineKey, number, number][], seconds: number, make: () => Wagon[]): number => {
  const ws = make();
  const before = ws.reduce((a, w) => a + w.hp, 0);
  run(scene(rules, machines, ...ws), seconds);
  return before - ws.reduce((a, w) => a + Math.max(0, w.hp), 0);
};

/** Fight nothing: pass a yard as if it had been held. */
function holdYard(shift: Shift, built: MachineKey[] = ['shoe', 'caps'], learned = 30): void {
  const s = openLeg(shift);
  s.phase = 'over';
  s.built = built;
  s.tally.held = true;
  s.tally.cleared = LEGS[shift.leg].waves;
  for (const k of built) s.tally.learned[k] = learned;
  closeLeg(shift, s);
}
function chooseAll(shift: Shift, at = 0): void {
  for (let p = promotions(shift); p.length > 0; p = promotions(shift)) assert.ok(promote(shift, p[0].options[0].key));
  while (shift.stage === 'choose') assert.ok(take(shift, shift.offer[at]));
}

test('a shift goes through every yard once, two tickets between each, and is won at the end', () => {
  const shift = newShift('whole');
  assert.equal(shift.order.length, LEGS.length);
  assert.equal(new Set(shift.order).size, LEGS.length);
  assert.ok(shift.order.every((y) => YARD_ORDER.includes(y)));
  assert.equal(shift.order[0], 'hairpin', 'the plainest yard first');
  for (let leg = 0; leg < LEGS.length; leg += 1) {
    assert.equal(shift.leg, leg);
    holdYard(shift);
    if (leg < LEGS.length - 1) chooseAll(shift);
  }
  assert.equal(shift.stage, 'won');
  assert.equal(shift.picks.length, TICKETS * (LEGS.length - 1));
  assert.equal(shift.waves, 48);
  assert.equal(ALL_WAVES, 48);
});

test('the sheds filling up ends the shift, and the waves still count', () => {
  const shift = newShift('lost');
  const s = openLeg(shift);
  s.condition = 1;
  assert.ok(sendWave(s));
  run(s, 60);
  assert.equal(s.phase, 'over');
  assert.equal(s.tally.held, false);
  closeLeg(shift, s);
  assert.equal(shift.stage, 'lost');
});

test('a yard in a shift ends after its last wave, engine and all, and leaves the yard\u2019s own best alone', () => {
  const shift = newShift('ends');
  shift.leg = 1;
  const s = openLeg(shift);
  const { waves } = LEGS[1];
  assert.ok(planWave(dealFor(s, waves)).some((x) => x.key === 'loco'), 'the last wave brings an engine');
  assert.ok(!planWave(dealFor(s, waves - 1)).some((x) => x.key === 'loco'));
  for (let n = 1; n <= waves; n += 1) {
    assert.ok(sendWave(s));
    for (const t of s.trains) t.next = t.spawns.length;
    run(s, 0.1);
  }
  assert.equal(s.phase, 'over');
  assert.ok(s.tally.held);
  assert.equal(s.best, 0);
  assert.equal(canSend(s), false);
});

test('coming back to a yard finds the same waves', () => {
  const shift = newShift('same');
  const plan = (runNo: number): string => JSON.stringify(planWave(dealFor(openLeg(shift, { run: runNo }), 3)));
  assert.equal(plan(1), plan(7));
});

test('there are plenty of tickets, every one changes something, and says what', () => {
  assert.ok(UPGRADE_ORDER.length >= 30, String(UPGRADE_ORDER.length));
  const plain = JSON.stringify({ ...plainRules(), cache: 0 });
  for (const key of UPGRADE_ORDER) {
    const u = UPGRADES[key];
    assert.notEqual(JSON.stringify({ ...has(key), cache: 0 }), plain, key);
    assert.ok(u.text.length <= 112 && (u.but ?? '').length <= 60, `${key} fits its ticket`);
    for (const other of [...u.pairs, ...(u.not ?? []), ...(u.needs ?? [])]) assert.ok(UPGRADES[other], `${key} names ${other}`);
    for (const other of u.not ?? []) assert.ok(UPGRADES[other].not?.includes(key), `${key} and ${other} agree`);
  }
  for (const c of [1, 2, 3]) assert.ok(UPGRADE_ORDER.filter((k) => UPGRADES[k].class === c).length >= 5, `class ${c}`);
});

test('an offer is three different tickets, at most one of them for a machine you do not build', () => {
  for (let i = 0; i < 300; i += 1) {
    const shift = newShift(`offer-${i}`);
    while (shift.stage === 'yard') {
      holdYard(shift, i % 2 ? ['shoe'] : ['crane', 'caps']);
      if (shift.stage !== ('choose' as string)) break;
      for (const again of [false, true]) {
        const before = [...shift.offer];
        if (again) assert.ok(reroll(shift));
        assert.equal(new Set(shift.offer).size, 3);
        assert.ok(shift.offer.every((k) => mayOffer(shift, k)), 'nothing you have, cannot use yet, or that goes against what you have');
        assert.ok(shift.offer.filter((k) => !suits(shift, k)).length <= 1, String(shift.offer));
        if (again) assert.ok(shift.offer.every((k) => !before.includes(k)), 'the second deal is all new');
      }
      assert.equal(reroll(shift), false, 'one deal more, not two');
      chooseAll(shift, i % 3);
    }
  }
});

test('the rare tickets are rare, and come more often later in a shift', () => {
  const seen = LEGS.slice(1).map(() => ({ first: 0, all: 0 }));
  for (let i = 0; i < 400; i += 1) {
    const shift = newShift(`rare-${i}`);
    for (let leg = 0; leg < LEGS.length - 1; leg += 1) {
      holdYard(shift, [...MACHINE_ORDER]);
      for (const k of shift.offer) {
        seen[leg].all += 1;
        if (UPGRADES[k].class === 1) seen[leg].first += 1;
      }
      chooseAll(shift);
    }
  }
  const share = seen.map((s) => s.first / s.all);
  assert.ok(share[0] > 0.02 && share[0] < 0.15, String(share));
  assert.ok(share[share.length - 1] > share[0] * 1.3, String(share));
});

test('a crew learns from what its machines wreck, and choosing comes before the ticket', () => {
  const shift = newShift('crew');
  holdYard(shift, ['shoe'], RANK_AT[1]);
  assert.equal(rankOf(shift.learned.shoe), 1);
  assert.deepEqual(promotions(shift).map((p) => p.kind), ['shoe']);
  assert.equal(take(shift, shift.offer[0]), false, 'the promotion first');
  assert.equal(promote(shift, 'winch'), false, 'only what is on offer');
  assert.ok(promote(shift, 'quick'));
  assert.equal(promotions(shift).length, 0);
  assert.ok(rulesFor(shift).kind.shoe.rate > 0);
  for (const kind of MACHINE_ORDER) for (const rank of [1, 3]) assert.equal(habitsFor(kind, rank).length, 2);

  const s = run(scene(plainRules(), [['shoe', 1, 1]], wagon('skate', 1.5, 8), wagon('skate', 0.7, 8)), 4);
  assert.equal(s.tally.learned.shoe, 2);
  assert.equal(s.tally.learned.crane, 0);
});

test('foremen build the first machine of their kind better, once a yard', () => {
  const shift = newShift('foremen');
  shift.learned.caps = RANK_AT[2];
  const s = openLeg(shift);
  s.brass = 1000;
  for (const col of [1, 2]) assert.ok(build(s, { col, row: 1 }, 'caps'));
  assert.deepEqual([1, 2].map((col) => machineAt(s, { col, row: 1 })?.level), [2, 1]);
});

test('a single yard plays by the plain rules, whatever tickets there are', () => {
  assert.equal(newGame('x').rules, PLAIN);
  assert.deepEqual(statsOf({ key: 'shoe', spec: null, level: 1 }), statsOf({ key: 'shoe', spec: null, level: 1 }, plainRules()));
});

// ---- what the tickets do on the rails

const two = (): Wagon[] => [wagon('box', 2.4, 400), wagon('box', 1.4, 400)];

test('a skipping shoe hits a second wagon, and a hot one goes on burning through plate', () => {
  const ws = two();
  run(scene(has('skip'), [['shoe', 1, 1]], ...ws), 1);
  assert.ok(ws.every((w) => w.hp < 400), ws.map((w) => w.hp).join());

  const plate = wagon('plate', 1.6, 400);
  const s = scene(has('hotbox'), [['shoe', 1, 1]], plate);
  run(s, 1);
  assert.ok(plate.heat > 0);
  s.machines = [];
  const then = plate.hp;
  run(s, 2);
  assert.ok(plate.hp < then, 'with nothing striking it');
});

test('a flash point turns heat into a bang that jumps from one hot wagon to the next', () => {
  const ws = [wagon('box', 2.2, 300, { heat: 60 }), wagon('box', 1.35, 300, { heat: 60 })];
  const s = run(scene(has('hotbox', 'flashpoint'), [['shoe', 1, 1]], ...ws), 1.2);
  assert.ok(s.marks.some((m) => m.kind === 'bang') || ws[1].hp < 250);
  assert.ok(ws[1].hp < 260, `the one behind felt it: ${ws[1].hp}`);
});

test('second hook, swing and drag chain change what a crane does to a bunch', () => {
  const seen = (rules: Rules): Wagon[] => {
    const ws = two();
    run(scene(rules, [['crane', 2, 1]], ...ws), 1.2);
    return ws;
  };
  assert.equal(seen(has()).filter((w) => w.hp < 400).length, 1);
  assert.equal(seen(has('secondhook')).filter((w) => w.hp < 400).length, 2);
  assert.ok(seen(has('dragback')).some((w) => w.shoved > 0));
  const close = (): Wagon[] => [wagon('box', 2.4, 400), wagon('box', 1.54, 400)];
  assert.ok(harm(has('swing'), [['crane', 2, 1]], 1.2, close) > harm(has(), [['crane', 2, 1]], 1.2, close) * 1.4);
});

test('a chain runs down a queue: one wreck sets off the next', () => {
  const queue = (): Wagon[] => [0, 1, 2, 3].map((i) => wagon('box', 4 - i * 0.87, i === 0 ? 5 : 30, { maxHp: 100 }));
  const left = (rules: Rules): number => run(scene(rules, [['caps', 3, 1]], ...queue()), 1.4).wagons.length;
  assert.ok(left(has('chain')) < left(has()), `${left(has('chain'))} against ${left(has())}`);
});

test('no wagon can be shoved or stopped for good', () => {
  const machines: [MachineKey, number, number][] = [1, 2, 3, 4, 5].flatMap((col) => [['crane', col, 1], ['shoe', col, 3]] as [MachineKey, number, number][]);
  const w = wagon('box', 1, 1e7);
  const s = run(scene(has('dragback', 'fourth', 'shove', 'bell'), machines, w), 60);
  assert.ok(s.wagons.length === 0 || w.dist > 20, `it got ${w.dist.toFixed(1)} squares in a minute`);
});

test('double beams add up, long beams reach further, and dry sand grips oil', () => {
  const slow = (rules: Rules, key: WagonKey = 'box'): number => {
    const w = wagon(key, 3.5, 400);
    run(scene(rules, [['brake', 2, 1], ['brake', 3, 1]], w), 0.1);
    return w.slow;
  };
  assert.ok(slow(has('stacked')) < slow(has()) - 0.15);
  assert.equal(slow(has(), 'oil'), 1);
  assert.ok(slow(has('drysand'), 'oil') < 0.7);
});

test('the buffers stop two wagons a wave and pay for them, but not an engine', () => {
  const end = fieldOf('hairpin').routes[0].length - 0.2;
  const s = run(scene(has('buffers'), [], wagon('box', end, 50), wagon('box', end - 1, 50), wagon('box', end - 2, 50)), 4);
  assert.equal(s.condition, 100 - WAGONS.box.leak);
  assert.equal(run(scene(has('buffers'), [], wagon('loco', end, 50)), 3).condition, 100 - WAGONS.loco.leak);
});

test('prices follow the tickets: a big crew is not dearer, a crate of shoes is half', () => {
  const s = newGame('p', 0, { rules: has('bigcrew', 'bulk'), brass: 1000 });
  const first = costOf(s, 'shoe');
  assert.equal(first, 13);
  build(s, { col: 1, row: 1 }, 'shoe');
  assert.equal(costOf(s, 'shoe'), first);
});

test('whatever is picked, a yard stays sound: no wagon is lost, doubled or stuck', () => {
  for (let i = 0; i < 12; i += 1) {
    const shift = newShift(`mad-${i}`);
    shift.picks = UPGRADE_ORDER.filter((_, k) => (k * 7 + i * 5) % 3 === 0);
    shift.habits = Object.keys(CREW_HABITS).filter((_, k) => (k + i) % 2 === 0);
    shift.leg = 1 + (i % 3);
    const s = openLeg(shift);
    s.brass = 3000;
    fieldOf(s.yard).plots().filter((_, k) => k % 4 === 0).forEach((cell, k) => build(s, cell, MACHINE_ORDER[k % 4]));
    for (let t = 0; t < 900 && s.phase !== 'over'; t += DT) {
      if (canSend(s)) sendWave(s);
      step(s, DT);
      assert.ok(s.wagons.every((w) => Number.isFinite(w.dist) && Number.isFinite(w.hp)));
    }
    assert.equal(s.phase, 'over', `yard ${i} comes to an end`);
    assert.ok(Number.isInteger(s.brass) && s.brass >= 0);
    assert.ok(cellCentre(0, 0).x > 0);
  }
});

// ---- what is kept

test('a shift written down between yards reads back the same', () => {
  const shift = newShift('kept');
  holdYard(shift, ['shoe', 'crane'], 50);
  assert.deepEqual(readShift(writeShift(shift)), shift);
  chooseAll(shift);
  assert.deepEqual(readShift(writeShift(shift)), shift);
});

test('a damaged, forged or older save never breaks the game', () => {
  const good = newShift('bad');
  holdYard(good);
  const text = writeShift(good);
  for (const bad of [null, '', '{', 'null', '[]', '7', '"x"', '{}', '{"v":0}', text.slice(0, 60), text.replace('"v":1', '"v":99'), text.replace('"choose"', '"won"'),
    text.replace(/"order":\[[^\]]*\]/, '"order":["hairpin","hairpin"]'), text.replace(/"leg":\d/, '"leg":-3'), text.replace(/"leg":\d/, '"leg":44'),
    text.replace(/"picks":\[\]/, '"picks":["skip","jam","echo"]')]) assert.equal(readShift(bad), null, String(bad));
  const odd = readShift(text.replace(/"picks":\[\]/, '"picks":["nonsense","__proto__","constructor"]').replace(/"shoe":\d+/, '"shoe":"lots"').replace(/"rerolls":1/, '"rerolls":900'));
  assert.deepEqual([odd?.picks, odd?.learned.shoe, odd?.rerolls], [[], 0, 1]);

  assert.deepEqual(readCareer(writeCareer({ shifts: 4, wins: 1, furthest: 22, yards: 15, tallies: 20, firsts: [0], levers: ['tools', 'corner'] })), { shifts: 4, wins: 1, furthest: 22, yards: 15, tallies: 20, firsts: [0], levers: ['tools', 'corner'] });
  for (const bad of [null, '', '{', '[]', '{"shifts":"many","wins":-2,"furthest":1.5}']) assert.deepEqual(readCareer(bad), { shifts: 0, wins: 0, furthest: 0, yards: 0, tallies: 0, firsts: [], levers: [] });
});

test('a yard says at its start how many engines its last wave really brings', () => {
  for (let leg = 0; leg < LEGS.length; leg += 1) {
    const shift = { ...newShift('engines'), leg };
    const state = openLeg(shift, { seen: [], habits: {}, run: 1 });
    const brought = Array.from({ length: LEGS[leg].waves }, (_, i) => planWave(dealFor(state, i + 1)).filter((w) => w.key === 'loco').length);
    assert.ok(brought.slice(0, -1).every((n) => n === 0), `yard ${leg + 1}: no engine before the last wave`);
    const said = /two engines/.test(engineWord(leg, shift.order[leg])) ? 2 : /an engine/.test(engineWord(leg, shift.order[leg])) ? 1 : 0;
    assert.equal(said, brought[brought.length - 1], `yard ${leg + 1}`);
  }
});

type Form = [MachineKey, SpecKey | null, number];
const FORMS: Form[] = MACHINE_ORDER.flatMap((key): Form[] => [[key, null, 1], [key, null, 2], ...MACHINES[key].specs.flatMap((s): Form[] => [[key, s, 3], [key, s, 4]])]);
const PLACES = [[1, 3], [3, 3], [3, 5], [4, 7], [2, 7], [5, 5], [3, 1], [1, 5]];

/** What one machine takes off a yard's own engine as it rolls by alone, for each brass
 *  it cost, over a handful of places to stand. */
function perBrass(leg: number, yard: YardKey, [key, spec, level]: Form): number {
  let [done, spent] = [0, 0];
  for (const [col, row] of PLACES) {
    const shift = { ...newShift('engines'), leg };
    shift.order = shift.order.map((y, i) => (i === leg ? yard : y));
    const s = openLeg(shift);
    s.brass = 1e5;
    if (!build(s, { col, row }, key)) continue;
    const [m] = s.machines;
    if (level > 1) assert.ok(upgrade(s, m.id));
    if (spec) assert.ok(evolve(s, m.id, spec));
    if (level > 3) assert.ok(upgrade(s, m.id));
    const { waves } = LEGS[leg];
    for (let n = 1; n <= waves; n += 1) {
      assert.ok(sendWave(s));
      const [train] = s.trains.slice(-1);
      train.spawns = n < waves ? [] : [{ ...train.spawns.find((x) => x.key === 'loco')!, at: 0 }];
      step(s, DT);
    }
    const [engine] = s.wagons;
    assert.equal(engine.key, 'loco');
    assert.equal(engine.maxHp, engineStrength(leg, yard), `${yard} as yard ${leg + 1}: its strength is as reckoned`);
    for (let t = 0; t < 200 && engine.hp > 0 && s.wagons.includes(engine); t += DT) step(s, DT);
    done += engine.maxHp - Math.max(0, engine.hp);
    spent += m.spent;
  }
  return done / spent;
}

test('what a yard names against its engine does hit it hardest, whichever yard it is', () => {
  for (let leg = 0; leg < LEGS.length; leg += 1) {
    if (LEGS[leg].engines === 0) continue;
    // The first yard is always the plainest one, and no other yard ever is.
    for (const yard of leg === 0 ? YARD_ORDER.slice(0, 1) : YARD_ORDER.slice(1)) {
      const said = engineWord(leg, yard);
      const where = `${yard} as yard ${leg + 1}`;
      const worth = Object.fromEntries(FORMS.map((f) => [`${f[1] ?? f[0]}${f[2]}`, perBrass(leg, yard, f)]));
      const best = (names: string[]): number => Math.max(...names.map((n) => worth[n]));
      const others = Object.keys(worth).filter((n) => !/^(crane|ball|derail)/.test(n));
      assert.match(said, /Drop ball/, where);
      assert.ok(worth.ball3 > 1.3 * best(others), `${where}: a drop ball beats all but cranes and derails`);
      assert.equal(best(['grab3', 'grab4']), 0, `${where}: a grab crane does nothing to an engine`);
      if (/Derail/.test(said)) assert.ok(worth.derail3 >= worth.crane2 && worth.derail3 > 1.3 * best(others), `${where}: a derail is worth more than a yard crane`);
      else {
        assert.match(said, /Yard crane/, where);
        assert.ok(Math.min(worth.crane1, worth.crane2) > 1.3 * best(others), `${where}: a yard crane beats what is not named`);
        assert.ok(best(['crane1', 'crane2']) > 0.95 * worth.derail3, `${where}: and a derail is not worth more, or hardly`);
      }
    }
  }
});
