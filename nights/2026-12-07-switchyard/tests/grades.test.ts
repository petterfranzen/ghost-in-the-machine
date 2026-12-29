// The grades above the ordinary shift, what the save keeps of them, what a card says
// before it buys, and time running quicker behind a last lonely engine.

import assert from 'node:assert/strict';
import test from 'node:test';

import { MACHINES, WAGONS } from '../src/config.ts';
import { GRADES, TOP_GRADE, asGrade, rulesOf, shortOf } from '../src/grades.ts';
import { choose, letGo, tapCell } from '../src/input.ts';
import { plainRules } from '../src/rules.ts';
import { openedBy, readCareer, readShift, writeCareer, writeShift } from '../src/save.ts';
import { LEGS, closeLeg, newShift, openLeg, rulesFor, shedsAt, take } from '../src/shift.ts';
import { allSent, build, costOf, newGame, sendWave } from '../src/state.ts';
import { UPGRADES } from '../src/upgrades.ts';
import { engineAlone, step } from '../src/update.ts';
import type { GameState } from '../src/state.ts';

const DT = 1 / 30;
const held = (state: GameState, condition: number): GameState => {
  state.tally.held = true;
  return Object.assign(state, { condition });
};

test('a day turn is the shift as it always was', () => {
  const shift = newShift('same');
  assert.equal(shift.grade, 0);
  assert.deepEqual(rulesFor(shift), plainRules());
  closeLeg(shift, held(openLeg(shift), 20));
  assert.equal(shift.worn, 0);
  assert.equal(shedsAt(shift), 100, 'and its sheds are whole again');
});

test('every grade keeps the rules of the one below and adds one it can say', () => {
  assert.equal(GRADES.length, 4);
  assert.equal(new Set(GRADES.map((g) => g.name)).size, 4);
  for (let g = 0; g <= TOP_GRADE; g += 1) {
    assert.equal(rulesOf(g).length, g);
    if (g > 0) assert.deepEqual(rulesOf(g).slice(0, -1), rulesOf(g - 1));
    for (const { rule, short } of rulesOf(g)) {
      assert.ok(rule.length <= 112 && short.length > 0);
      assert.ok(shortOf(g).includes(short));
    }
  }
  const at = (g: number) => rulesFor(newShift('x', false, [], g));
  assert.deepEqual(at(1), plainRules(), 'worn sheds are the whole of the first');
  assert.ok(at(2).speed > 1 && !at(2).unpaid);
  assert.ok(at(3).speed === at(2).speed && at(3).unpaid);
});

test('what the sheds lose lasts, but for a third', () => {
  const shift = newShift('worn', false, [], 1);
  closeLeg(shift, held(openLeg(shift), 70));
  assert.equal(shift.worn, 20);
  while (shift.stage === 'choose') take(shift, shift.offer[0]);
  const next = openLeg(shift);
  assert.equal(next.condition, shedsAt(shift));
  assert.equal(next.condition, next.rules.sheds - 20);
  closeLeg(shift, held(next, next.rules.sheds - 20));
  assert.equal(shift.worn, 14, 'a yard without a scratch mends a third of the rest');
  shift.worn = 1000;
  assert.equal(shedsAt(shift), 1, 'a yard never opens lost');
});

test('with the pay office shut a cleared wave pays only what tickets add, and says no figure for nothing', () => {
  const after = (unpaid: boolean, wavePay = 0): GameState => {
    const s = newGame('pay', 0, { rules: { ...plainRules(), unpaid, wavePay }, brass: 500, leg: { ...LEGS[0] } });
    sendWave(s);
    for (const t of s.trains) t.next = t.spawns.length;
    s.wagons = [];
    for (let i = 0; i < 90; i += 1) step(s, DT);
    return s;
  };
  assert.ok(after(false).brass > 500);
  assert.equal(after(true).brass, 500);
  assert.equal(after(true, 8).brass, 508, 'the Scrap dealer still pays');
  assert.doesNotMatch(after(true).hint, /\b0 brass/);
});

test('a save keeps the grade and the worn sheds, and one from before them is ordinary', () => {
  const shift = newShift('kept', false, [], 2);
  shift.worn = 25;
  const back = readShift(writeShift(shift));
  assert.deepEqual(back, shift);
  const old = JSON.parse(writeShift(newShift('old')));
  delete old.grade;
  delete old.worn;
  const read = readShift(JSON.stringify(old));
  assert.ok(read && read.grade === 0 && read.worn === 0);
  for (const odd of [-1, 1.5, 99, 'two', null]) assert.ok(asGrade(odd) >= 0 && asGrade(odd) <= TOP_GRADE && Number.isInteger(asGrade(odd)));
});

test('a career that won before there were grades has the first one open', () => {
  const career = (more: object) => readCareer(JSON.stringify({ v: 1, shifts: 3, wins: 0, furthest: 30, yards: 12, levers: [], ...more }));
  assert.equal(openedBy(career({})), 0);
  assert.equal(openedBy(career({ wins: 1 })), 1);
  assert.equal(openedBy(career({ wins: 3, opened: 3 })), 3);
  assert.equal(openedBy(career({ wins: 1, opened: 3 })), 1, 'no more than the wins can have opened');
  const kept = career({ wins: 2, opened: 2 });
  assert.deepEqual(readCareer(writeCareer(kept)), kept);
});

test('a card with no room for its line says it first and buys on the second tap', () => {
  const s = newGame('cards', 0, { rules: plainRules(), brass: 200 });
  const cell = { col: 3, row: 1 };
  tapCell(s, cell, false);
  choose(s, 'caps', true, true);
  assert.equal(s.brass, 200);
  assert.ok(s.hint.startsWith(MACHINES.caps.brief));
  assert.deepEqual(s.selected, cell, 'the square stays picked');
  choose(s, 'shoe', true, true);
  assert.equal(s.machines.length, 0, 'another card says its own line');
  assert.ok(s.hint.startsWith(MACHINES.shoe.brief));
  choose(s, 'shoe', true, true);
  assert.equal(s.machines[0].key, 'shoe');
  s.brass = 10;
  tapCell(s, { col: 4, row: 1 }, false);
  choose(s, 'crane', true, true);
  choose(s, 'crane', true, true);
  assert.equal(s.machines.length, 1);
  assert.match(s.hint, /costs \d+, you have 10/);
});

test('a card being read moves from square to square, and only the same square or card buys', () => {
  const [a, b] = [{ col: 3, row: 1 }, { col: 4, row: 1 }];
  const s = newGame('moving', 0, { rules: plainRules(), brass: 200 });
  const read = (): void => { tapCell(s, a, false); choose(s, 'shoe', true, true); };
  read();
  tapCell(s, b, false);
  assert.equal(s.brass, 200, 'looking at another square costs nothing');
  assert.deepEqual([s.placing, s.selected], ['shoe', b]);
  assert.ok(s.hint.startsWith(MACHINES.shoe.brief) && /again to build/.test(s.hint));
  tapCell(s, a, false);
  tapCell(s, b, false);
  assert.equal(s.machines.length, 0);
  tapCell(s, b, false);
  assert.deepEqual(s.machines.map((m) => m.cell), [b], 'the square under it again builds there');
  assert.deepEqual([s.placing, s.selected], [null, null]);

  read();
  tapCell(s, { col: 2, row: 1 }, false);
  choose(s, 'shoe', true, true);
  assert.deepEqual(s.machines[1].cell, { col: 2, row: 1 }, 'and so does the card, where it was moved to');

  tapCell(s, a, false);
  choose(s, 'shoe', true, true);
  tapCell(s, a, false, true);
  tapCell(s, { col: 3, row: 3 }, false, true);
  assert.equal(s.machines.length, 4, 'bought with Shift it is in hand, and the next click builds');
  letGo(s);

  tapCell(s, { col: 4, row: 3 }, false);
  choose(s, 'shoe', true, true);
  s.brass = 0;
  tapCell(s, { col: 2, row: 3 }, false);
  assert.match(s.hint, /It costs \d+, you have 0/);
});

test('a card in hand still builds on every square it is held over', () => {
  const s = newGame('row', 0, { rules: plainRules(), brass: 200 });
  choose(s, 'shoe');
  for (const col of [2, 3, 4]) tapCell(s, { col, row: 1 }, false, true);
  assert.equal(s.machines.length, 3, 'one click each while Shift holds it');

  // A square was picked first, but the brass was short: the card is in hand, for any square.
  letGo(s);
  s.brass = 0;
  tapCell(s, { col: 2, row: 3 }, false);
  choose(s, 'shoe');
  s.brass = 200;
  tapCell(s, { col: 3, row: 3 }, false);
  assert.equal(s.machines.length, 4, 'as its line says: click a square to place one');
});

test('Ready made says what a drag shoe really costs with it and without', () => {
  const s = newGame('ready', 0, { rules: plainRules(), brass: 200 });
  const plain = costOf(s, 'shoe');
  UPGRADES.apprentice.apply(s.rules);
  const said = `${UPGRADES.apprentice.text} ${UPGRADES.apprentice.but}`.match(/\d+/g)?.map(Number);
  assert.deepEqual(said, [2, costOf(s, 'shoe'), MACHINES.shoe.cost + MACHINES.shoe.up, 1, plain]);
});

test('time may only run quicker behind an engine nothing can reach', () => {
  const s = newGame('alone', 0, { rules: plainRules(), brass: 5000, leg: { ...LEGS[1], waves: 1 } });
  assert.ok(!engineAlone(s), 'not between waves');
  sendWave(s);
  assert.ok(allSent(s));
  assert.ok(!engineAlone(s), 'not while wagons are still to come');
  for (let i = 0; i < 30 * 200 && !engineAlone(s) && s.phase === 'wave'; i += 1) {
    s.wagons = s.wagons.filter((w) => w.key === 'loco');
    s.condition = 100;
    step(s, DT);
  }
  assert.ok(engineAlone(s));
  const [engine] = s.wagons;
  s.wagons.push({ ...engine, id: 999, key: 'skate' });
  assert.ok(!engineAlone(s), 'not with another wagon on the rails');
  s.wagons.pop();
  for (const [col, row] of [[3, 1], [3, 3], [3, 5]]) assert.ok(build(s, { col, row }, 'crane'));
  let met = false;
  for (let i = 0; i < 30 * 200 && s.phase === 'wave' && !met; i += 1) {
    step(s, DT);
    met = !engineAlone(s);
  }
  assert.ok(met && s.phase === 'wave' && s.wagons.length === 1, 'and the usual pace is back once a crane can reach it');
  assert.ok(WAGONS.loco.leak > 0);
});
