// The lever frame: what can be thrown, what it does to a shift, and what is kept.

import assert from 'node:assert/strict';
import test from 'node:test';

import { fieldOf } from '../src/field.ts';
import { choose, tapCell } from '../src/input.ts';
import { FRAME, LEVERS, LEVER_ORDER, LINES, PAYS, leversOf, lockedBy, met, putBack, spent, talliesFor, throwLever, trueLevers, withinReach } from '../src/levers.ts';
import { linksAt, linksOf, reachOf, standing } from '../src/pairs.ts';
import { bank, payOwed, payWin, payYard, purse, readCareer, readShift, writeCareer, writeShift } from '../src/save.ts';
import { addLever, closeLeg, heldBack, mayOffer, newShift, openLeg, paidFor, rulesFor } from '../src/shift.ts';
import { build, canSend, nextWave, sendWave } from '../src/state.ts';
import { UPGRADES } from '../src/upgrades.ts';
import { step } from '../src/update.ts';

const ALL = 999;
/** Everything on the way to a lever, and the lever. */
const upTo = (key: string): string[] => {
  const have: string[] = [];
  for (const need of LEVERS[key].needs?.slice(0, LEVERS[key].ofThem ?? 1) ?? []) for (const k of upTo(need)) if (!have.includes(k)) have.push(k);
  return [...have, key];
};

test('six lines, each begun for one tally, with a price printed on every end', () => {
  for (const line of LINES) {
    const list = leversOf(line.key);
    assert.equal(list[0].cost, 1, line.name);
    for (const l of list) {
      assert.ok(l.cost >= 1 && l.cost <= 12, l.key);
      assert.equal(l.cost === 12, Boolean(l.but), l.key);
      for (const n of l.needs ?? []) assert.ok(LEVERS[n].line === l.line && (LEVERS[n].at < l.at || (l.notch ?? 1) > 1), `${l.key} needs ${n}`);
    }
  }
  for (const l of Object.values(LEVERS)) for (const key of l.bars ?? []) assert.ok(UPGRADES[key], `${l.key} bars ${key}`);
});

test('the frame is never full: not every lever can stand at once', () => {
  const most = FRAME.yards + PAYS.firstWin * 4;
  const ends = Object.values(LEVERS).filter((l) => l.but);
  assert.ok(spent(LEVER_ORDER) - ends.reduce((a, l) => a + l.cost, 0) + 12 > most);
  assert.ok(ends.length > FRAME.ends);
});

test('a lever wants what it stands on, a tally to pay with, and only one end stands', () => {
  assert.match(lockedBy([], 'steam', ALL) ?? '', /Whistle up/);
  assert.match(lockedBy([], 'latefare', ALL) ?? '', /Full steam or Swept platforms/);
  for (const side of ['steam', 'swept']) assert.equal(lockedBy(['whistle', side], 'latefare', ALL), null);
  assert.ok(lockedBy(['whistle'], 'steam', 5));
  assert.equal(lockedBy(['whistle'], 'steam', 6), null);
  assert.ok(lockedBy(['coupled', 'sanded'], 'fullset', ALL));
  for (const two of [['sanded', 'capped'], ['hold', 'weight']]) assert.equal(lockedBy(['coupled', ...two], 'fullset', ALL), null);
  const express = ['whistle', 'steam', 'latefare', 'nonstop'];
  assert.match(lockedBy([...express, 'tools', 'corner', 'masterwork'], 'five', ALL) ?? '', /Non-stop/);
  assert.deepEqual(throwLever(express, 'five', ALL), express);
  assert.ok(withinReach([], 1).every((l) => l.cost === 1));
  assert.deepEqual(withinReach([], 0), []);
});

test('putting one back takes along only what stood on it', () => {
  const full = leversOf('gang').map((l) => l.key);
  assert.deepEqual(putBack(full, 'shoulder'), full.filter((k) => k !== 'shoulder'));
  assert.deepEqual(putBack(full.filter((k) => k !== 'daylabour'), 'shoulder'), ['spares']);
  assert.deepEqual(putBack([...full, 'tools'], 'spares').sort(), ['tools']);
  for (const line of LINES) {
    const all = leversOf(line.key).map((l) => l.key);
    for (const key of all) {
      const left = putBack(all, key);
      assert.deepEqual([...trueLevers(left, ALL)].sort(), [...left].sort(), key);
    }
  }
});

test('every lever changes the rules of a shift, and a shift without any plays the plain ones', () => {
  const plain = JSON.stringify(rulesFor(newShift('a')));
  for (const key of LEVER_ORDER) {
    assert.notEqual(JSON.stringify(rulesFor(newShift('a', false, [key]))), plain, key);
    assert.ok(upTo(key).every((k, i, all) => met(LEVERS[k], all.slice(0, i))), key);
  }
  assert.equal(rulesFor(newShift('a', false, upTo('five'))).most, 5);
});

test('a yard pays: held, or lost late; and the frame fills up once', () => {
  const career = readCareer(null);
  const state = openLeg(newShift('pay'));
  state.tally.held = true;
  state.condition = 95;
  assert.deepEqual(payYard(career, state), { held: 1, lost: 0 });
  state.condition = 40;
  assert.deepEqual(payYard(career, state), { held: 1, lost: 0 });
  assert.deepEqual([career.yards, career.tallies], [2, 2]);
  career.tallies = FRAME.yards - 1;
  assert.equal(bank(career, 2), 1);
  assert.equal(bank(career, 2), 0);
  assert.deepEqual([payWin(career, 1), payWin(career, 1), purse(career)], [2, 0, FRAME.yards + 2]);
});

test('levers can be added to a shift under way, but not taken from it', () => {
  const shift = newShift('add', false, ['whistle']);
  assert.ok(!addLever(shift, 'steam', 5));
  assert.ok(addLever(shift, 'steam', 6));
  assert.deepEqual(shift.levers, ['whistle', 'steam']);
  assert.equal(heldBack(null, [], 'whistle', 1), null);
});

test('different machines side by side help each other, and a full set reaches further', () => {
  const state = openLeg(newShift('pairs', false, [...upTo('fullset'), 'hold', 'weight', 'sanded', 'capped'].filter((k, i, a) => a.indexOf(k) === i)));
  state.brass = 9999;
  const plots = fieldOf(state.yard).plots();
  const free = (c: number, r: number) => plots.some((p) => p.col === c && p.row === r);
  const at = plots.find((p) => free(p.col + 1, p.row) && free(p.col, p.row + 1) && free(p.col + 1, p.row + 1));
  assert.ok(at, 'there is a block of two by two somewhere');
  const { col, row } = at;
  assert.ok(build(state, at, 'shoe'));
  const alone = reachOf(state, state.machines[0]);
  assert.ok(linksAt(state, { col: col + 1, row }, 'brake').some((l) => l.strong), 'the square shows the link before the machine is built');
  assert.ok(build(state, { col: col + 1, row }, 'brake'));
  assert.ok(standing(state).some((l) => l.strong));
  assert.ok(build(state, { col, row: row + 1 }, 'crane'));
  assert.ok(build(state, { col: col + 1, row: row + 1 }, 'caps'));
  assert.equal(linksOf(state).full.size, 4);
  assert.ok(Math.abs(reachOf(state, state.machines[0]) - alone - 0.4) < 1e-9);
  const plain = openLeg(newShift('pairs'));
  assert.deepEqual(standing(plain), []);
  assert.deepEqual(linksAt(plain, at, 'shoe'), []);
});

test('a ticket of no use beside a lever is never dealt', () => {
  assert.ok(mayOffer(newShift('a'), 'bigcrew'));
  assert.ok(!mayOffer(newShift('a', false, upTo('five')), 'bigcrew'));
});

test('an early wave hurries the machines and sweeps the sheds, a late one does not', () => {
  const state = openLeg(newShift('early', false, ['whistle', 'steam', 'swept']));
  assert.ok(build(state, { col: 3, row: 1 }, 'shoe'));
  state.condition = 50;
  sendWave(state);
  assert.deepEqual([state.condition, state.rushUntil > state.elapsed], [50, false]);
  for (let i = 0; i < 30 * 120 && !(state.phase === 'wave' && canSend(state)); i += 1) step(state, 1 / 30);
  assert.equal(nextWave(state), 2);
  const was = state.condition;
  sendWave(state);
  assert.deepEqual([state.condition, state.rushUntil > state.elapsed], [was + 6, true]);
});

test('an old save is turned into tallies and loses nothing', () => {
  const old = readCareer('{"v":1,"shifts":3,"wins":1,"furthest":30}');
  assert.deepEqual([old.shifts, old.wins, old.levers], [3, 1, []]);
  // The old frame gave a lever at 1, 3, 6, 10, 15, 21, 28 and 36 yards. What stood then can stand now.
  const lists: [number, string[]][] = [[1, ['whistle']], [3, ['tools', 'corner']], [6, ['spares', 'shoulder', 'rough']], [10, ['sandbags', 'sprags', 'redlight', 'slow']],
    [36, ['whistle', 'steam', 'swept', 'latefare', 'nonstop', 'tools', 'corner', 'masterwork']]];
  for (const [yards, levers] of lists) {
    const read = readCareer(JSON.stringify({ v: 1, shifts: 9, wins: 0, furthest: 40, yards, levers }));
    assert.deepEqual([...read.levers].sort(), [...levers].sort(), `${yards} yards`);
    assert.ok(purse(read) >= talliesFor(yards) && purse(read) >= spent(levers));
    assert.deepEqual(readCareer(writeCareer(read)), read);
  }
  // Out of order, unknown, twice, or never paid for.
  assert.deepEqual(readCareer('{"v":1,"shifts":1,"wins":0,"furthest":3,"yards":1,"tallies":1,"firsts":[],"levers":["steam","whistle","__proto__","whistle","tools"]}').levers, ['whistle']);
});

test('a shift saved before yards were paid one by one is paid what it is owed, once', () => {
  const shift = newShift('kept', false, ['tools', 'oldiron']);
  shift.leg = 3;
  shift.paid = 3;
  const text = writeShift(shift);
  assert.deepEqual(readShift(text)?.levers, ['tools', 'oldiron']);
  assert.equal(readShift(text)?.paid, 3);
  const old = readShift(text.replace(/"paid":3,/, ''));
  assert.ok(old);
  const career = readCareer(null);
  assert.ok(payOwed(career, old));
  assert.ok(!payOwed(career, old));
  assert.deepEqual([career.yards, career.tallies], [3, talliesFor(3)]);
});

test('closing a yard marks it paid, and a lost one pays for its waves', () => {
  const shift = newShift('close');
  const state = openLeg(shift);
  state.tally.held = true;
  state.phase = 'over';
  closeLeg(shift, state);
  assert.deepEqual([shift.leg, shift.paid], [1, 1]);
  const lost = openLeg(newShift('lose'));
  assert.equal(paidFor(lost).lost, 0);
});

test('a sixth machine is refused for the room, not for the brass', () => {
  const state = openLeg(newShift('full', false, upTo('five')));
  state.brass = 5000;
  const plots = fieldOf(state.yard).plots();
  for (const cell of plots.slice(0, 5)) assert.ok(build(state, cell, 'shoe'));
  const free = plots[5];
  const says = /No more than 5 machines/;
  state.hint = '';
  choose(state, 'shoe', false);
  assert.match(state.hint, says);
  assert.equal(state.placing, null);
  // A card already in hand when the yard filled up.
  state.placing = 'shoe';
  state.hint = '';
  tapCell(state, free, false);
  assert.match(state.hint, says);
  // A square first, then a card.
  state.hint = '';
  tapCell(state, free, false);
  assert.match(state.hint, says);
  state.hint = '';
  choose(state, 'crane', false);
  assert.match(state.hint, says);
  assert.equal(state.machines.length, 5);
  // Scrap one, and it is about the brass again.
  state.machines.pop();
  state.brass = 0;
  state.placing = 'shoe';
  tapCell(state, free, false);
  assert.match(state.hint, /costs/);
});

test('Whistle up pays half of its bonus at once, and half for letting nothing through', () => {
  const early = (levers: string[]) => {
    const state = openLeg(newShift('stake', false, levers));
    sendWave(state);
    for (let i = 0; i < 9000 && !canSend(state); i += 1) step(state, 1 / 30);
    const before = state.brass;
    assert.ok(sendWave(state));
    return { state, paid: state.brass - before, stake: state.trains[state.trains.length - 1]?.stake ?? 0 };
  };
  const plain = early([]);
  assert.equal(plain.stake, 0);
  const { state, paid, stake } = early(['whistle']);
  assert.ok(stake > 0 && Math.abs(paid - stake) <= 1);
  assert.ok(Math.abs(paid - plain.paid) <= 1, 'what is paid at once is what is paid without the lever');
  assert.match(state.hint, new RegExp(`${stake} more if no wagon gets through before it is cleared`));
  // Everything sent is gone: the wave is cleared and the rest is paid.
  const clear = structuredClone({ ...state, rules: undefined });
  const clean = { ...clear, rules: state.rules } as typeof state;
  for (const t of clean.trains) t.next = t.spawns.length;
  clean.wagons = [];
  const told = clean.tally.early;
  for (let i = 0; i < 60; i += 1) step(clean, 1 / 30);
  assert.equal(clean.tally.early, told + stake);
  // Nothing stands in the way: the first wagon through takes the rest with it.
  for (let i = 0; i < 9000 && Object.keys(state.tally.through).length === 0 && state.phase !== 'over'; i += 1) step(state, 1 / 30);
  assert.ok(state.trains.every((t) => t.stake === 0));
  assert.match(state.hint, /got through, and with it the \d+ brass/);
});
