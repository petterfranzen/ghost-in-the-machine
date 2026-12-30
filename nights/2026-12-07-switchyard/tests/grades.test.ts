// The grades above the ordinary shift, what the save keeps of them, what a card says
// before it buys, and time running quicker behind a last lonely engine.

import assert from 'node:assert/strict';
import test from 'node:test';

import { LEG_SECONDS, MACHINES, WAGONS } from '../src/config.ts';
import { fieldOf } from '../src/field.ts';
import { GRADES, TOP_GRADE, asGrade, rulesOf, shortOf } from '../src/grades.ts';
import { choose, letGo, tapCell } from '../src/input.ts';
import { makeRng } from '../src/rng.ts';
import { plainRules } from '../src/rules.ts';
import { openedBy, readCareer, readShift, writeCareer, writeShift } from '../src/save.ts';
import { LEGS, closeLeg, newShift, openLeg, rulesFor, shedsAt, take } from '../src/shift.ts';
import { broke, lampSay } from '../src/page.ts';
import { allSent, build, costOf, lampBearer, lit, machineAt, newGame, scrap, sendWave, setAim } from '../src/state.ts';
import { UPGRADES } from '../src/upgrades.ts';
import { engineAlone, pace, step } from '../src/update.ts';
import type { GameState } from '../src/state.ts';
import type { Cell, MachineKey } from '../src/types.ts';

const DT = 1 / 30;
const held = (state: GameState, condition: number): GameState => {
  state.tally.held = true;
  return Object.assign(state, { condition });
};

/** Rules without the way to ask for them again. */
const flat = (r: ReturnType<typeof plainRules>) => ({ ...r, without: null });

test('a day turn is the shift as it always was', () => {
  const shift = newShift('same');
  assert.equal(shift.grade, 0);
  assert.deepEqual(flat(rulesFor(shift)), { ...flat(plainRules()), earlySeconds: LEG_SECONDS });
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
  assert.deepEqual(flat(at(1)), flat(at(0)), 'worn sheds are the whole of the first');
  assert.ok(at(2).lamp > 0 && !at(2).halfPay);
  assert.ok(at(3).lamp === at(2).lamp && at(3).halfPay);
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

test('on the Frost shift a cleared wave pays half, and tickets still add all of theirs', () => {
  const after = (halfPay: boolean, wavePay = 0): GameState => {
    const s = newGame('pay', 0, { rules: { ...plainRules(), halfPay, wavePay }, brass: 500, leg: { ...LEGS[0] } });
    sendWave(s);
    for (const t of s.trains) t.next = t.spawns.length;
    s.wagons = [];
    for (let i = 0; i < 90; i += 1) step(s, DT);
    return s;
  };
  const whole = after(false).brass - 500;
  const half = after(true).brass - 500;
  assert.ok(whole > 0);
  assert.equal(half, Math.floor(whole / 2));
  assert.equal(after(true, 8).brass, 500 + half + 8, 'the Scrap dealer still pays in full');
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
  assert.deepEqual([s.placing, s.reading, s.selected], [null, 'shoe', b]);
  assert.ok(s.hint.startsWith(MACHINES.shoe.brief) && /again to build/.test(s.hint));
  tapCell(s, a, false);
  tapCell(s, b, false);
  assert.equal(s.machines.length, 0);
  tapCell(s, b, false);
  assert.deepEqual(s.machines.map((m) => m.cell), [b], 'the square under it again builds there');
  assert.deepEqual([s.placing, s.reading, s.selected], [null, null, null]);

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

test('no order of taps spends brass but the second tap on a card being read, on its square, or a card in hand', () => {
  // The rules again, told only from what was tapped, never from the game's own state.
  const rng = makeRng('taps');
  const pick = <T>(from: readonly T[]): T => from[Math.floor(rng() * from.length)];
  const keys = Object.keys(MACHINES) as MachineKey[];
  const same = (a: Cell | null, b: Cell): boolean => a?.col === b.col && a.row === b.row;
  let bought = 0;
  for (let n = 0; n < 6000; n += 1) {
    const s = newGame(`taps${n}`, 0, { rules: plainRules(), brass: n % 3 ? 5000 : 70 });
    const field = fieldOf(s.yard);
    const plots = field.plots();
    const few = [pick(plots), pick(plots), pick(plots)];
    // Rails and all else you cannot build on, and the space round the board.
    const off = pick([{ col: -1, row: 2 }, ...Array.from({ length: 60 }, (_, i) => ({ col: i % 6, row: Math.floor(i / 6) })).filter((c) => !field.canPlant(c.col, c.row))]);
    let square: Cell | null = null;
    let read: MachineKey | null = null;
    let hand: MachineKey | null = null;
    const down = (): void => { square = null; read = null; hand = null; };
    const did: string[] = [];
    for (let i = 0; i < 14; i += 1) {
      const before = s.brass;
      const stood = s.machines.length;
      let may = false;
      const what = pick(['square', 'square', 'square', 'card', 'card', 'card', 'off', 'escape', 'aim', 'scrap']);
      if (what === 'square') {
        const cell = pick(few);
        did.push(`square ${cell.col},${cell.row}`);
        if (machineAt(s, cell)) down();
        else if (hand || (read && same(square, cell))) { may = true; }
        else square = cell;
        tapCell(s, cell, n % 2 === 0);
        if (s.brass < before) down();
      } else if (what === 'card') {
        const key = pick(keys);
        const terse = rng() < 0.8;
        did.push(`${terse ? 'small' : 'full'} card ${key}`);
        if (square && (terse || read)) {
          may = read === key;
          read = key;
        } else if (square) {
          // It says all it has to say on the card itself: one tap buys, or it goes in hand.
          may = true;
          square = null;
          hand = key;
        } else hand = hand === key ? null : key;
        choose(s, key, terse, terse);
        if (s.brass < before) down();
      } else if (what === 'off') {
        did.push('off the ballast');
        tapCell(s, off, false);
        square = null;
        read = null;
      } else if (what === 'escape') {
        did.push('escape');
        letGo(s);
        down();
      } else if (s.inspecting !== null) {
        did.push(what);
        if (what === 'aim') setAim(s, s.inspecting, 'last');
        else { scrap(s, s.inspecting); down(); }
        continue;
      }
      const spent = s.brass < before;
      const said = did.join(', ');
      assert.ok(!spent || may, `bought without being asked: ${said}`);
      assert.equal(s.machines.length - stood, spent ? 1 : 0, said);
      if (n % 3) assert.equal(spent, may, `asked for, and not bought: ${said}`);
      assert.ok(!(s.placing && s.reading), `in hand and being read at once: ${said}`);
      if (spent) bought += 1;
    }
  }
  assert.ok(bought > 3000, `only ${bought} bought`);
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

test('on a night turn the first machine carries the lamp, and work is slow out of its light', () => {
  const night = (): GameState => newGame('lamp', 0, { rules: { ...plainRules(), lamp: 0.2 }, brass: 5000, leg: { ...LEGS[0] } });
  const s = night();
  assert.equal(lampBearer(s), null);
  assert.ok(lit(s, { col: 0, row: 0 }), 'nothing is dark before there is a lamp');
  // A square, one just in its light and one just out of it.
  const free = fieldOf(s.yard).plots();
  const gap = (a: Cell, b: Cell): number => Math.max(Math.abs(a.col - b.col), Math.abs(a.row - b.row));
  const first = free[0];
  const near = free.find((c) => gap(first, c) === 2) as Cell;
  const far = free.find((c) => gap(first, c) === 3) as Cell;
  for (const cell of [first, near, far]) assert.ok(build(s, cell, 'shoe'));
  const [a, b, c] = s.machines;
  assert.equal(lampBearer(s), a);
  assert.deepEqual([pace(s, a), pace(s, b), pace(s, c)], [1, 1, 0.8]);
  assert.deepEqual([lampSay(s, a), lampSay(s, b), lampSay(s, c)], ['Carries the lamp', '', 'In the dark: 20% slower']);
  scrap(s, a.id);
  assert.equal(lampBearer(s), b, 'scrapped, it hands the lamp to the next oldest');
  assert.match(s.hint, /The lamp goes to your next oldest, drag shoe/);
  const day = newGame('lamp', 0, { rules: plainRules(), brass: 500, leg: { ...LEGS[0] } });
  build(day, first, 'shoe');
  assert.equal(lampBearer(day), null);
  assert.equal(lampSay(day, day.machines[0]), '');
});

test('a lost yard says what broke through, the dearest first', () => {
  const s = newGame('lost', 0, { rules: plainRules(), brass: 500, leg: { ...LEGS[0] } });
  assert.deepEqual(broke(s), []);
  s.wave = 4;
  s.tally.through = { skate: 2, plate: 3 };
  const [what, how] = broke(s);
  assert.equal(what, `Lost on wave 4 of 12. Through in this yard: 3 plate wagons (${3 * WAGONS.plate.leak} of the sheds) and 2 skates (${2 * WAGONS.skate.leak}).`);
  assert.equal(how, WAGONS.plate.answer);
});
