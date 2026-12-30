// The lever frame: what can be thrown, what it does to a shift, and what is kept.

import assert from 'node:assert/strict';
import test from 'node:test';

import { fieldOf } from '../src/field.ts';
import { choose, tapCell } from '../src/input.ts';
import { LAST, LEVERS, LEVER_AT, LEVER_ORDER, LINES, before, earned, leversOf, lockedBy, putBack, throwLever, toNext, trueLevers } from '../src/levers.ts';
import { readCareer, readShift, writeCareer, writeShift } from '../src/save.ts';
import { mayOffer, newShift, openLeg, rulesFor } from '../src/shift.ts';
import { build, canSend, nextWave, sendWave } from '../src/state.ts';
import { UPGRADES } from '../src/upgrades.ts';
import { step } from '../src/update.ts';

const ALL = LEVER_AT.length;

test('four lines of five, each with a fork and a price at the end', () => {
  for (const line of LINES) {
    const list = leversOf(line.key);
    assert.deepEqual(list.map((l) => l.at), [0, 1, 1, 2, 3], line.name);
    assert.ok(list.every((l) => (l.at === LAST) === Boolean(l.but)), line.name);
  }
  for (const l of Object.values(LEVERS)) for (const key of l.bars ?? []) assert.ok(UPGRADES[key], `${l.key} bars ${key}`);
});

test('levers are earned by yards held, quickly at first', () => {
  assert.deepEqual([0, 1, 2, 3, 6, 35, 36, 999].map(earned), [0, 1, 1, 2, 3, 7, 8, 8]);
  assert.deepEqual([toNext(0), toNext(4), toNext(36)], [1, 2, null]);
  // Enough for two lines at most, and never for all of them.
  assert.ok(ALL < 2 * leversOf('express').length);
});

test('a line is thrown in order, either side of its fork, and only one to its end', () => {
  assert.match(lockedBy([], 'steam', ALL) ?? '', /Whistle up/);
  assert.match(lockedBy([], 'latefare', ALL) ?? '', /Full steam or Swept platforms/);
  for (const side of ['steam', 'swept']) assert.equal(lockedBy(['whistle', side], 'latefare', ALL), null);
  assert.match(lockedBy(['whistle'], 'steam', 1) ?? '', /no lever left/);
  const express = ['whistle', 'steam', 'latefare', 'nonstop'];
  assert.match(lockedBy([...express, 'tools', 'corner', 'masterwork'], 'five', ALL) ?? '', /Put back Non-stop/);
  assert.deepEqual(throwLever(express, 'five', ALL), express);
});

test('putting one back takes along only what stood on it', () => {
  const full = leversOf('gang').map((l) => l.key);
  assert.deepEqual(putBack(full, 'shoulder'), full.filter((k) => k !== 'shoulder'));
  assert.deepEqual(putBack(full.filter((k) => k !== 'daylabour'), 'shoulder'), ['spares']);
  assert.deepEqual(putBack([...full, 'tools'], 'spares').sort(), ['tools']);
  // Whatever is put back, what is left could have been thrown.
  for (const key of full) {
    const left = putBack(full, key);
    assert.deepEqual([...trueLevers(left, ALL)].sort(), [...left].sort(), key);
  }
});

test('every lever changes the rules of a shift, and a shift without any plays the plain ones', () => {
  const plain = JSON.stringify(rulesFor(newShift('a')));
  for (const key of LEVER_ORDER) {
    assert.notEqual(JSON.stringify(rulesFor(newShift('a', false, [key]))), plain, key);
    for (const b of before(LEVERS[key])) assert.equal(b.at, LEVERS[key].at - 1);
  }
  assert.equal(rulesFor(newShift('a', false, ['tools', 'corner', 'masterwork', 'five'])).most, 5);
});

test('a ticket of no use beside a lever is never dealt', () => {
  assert.ok(mayOffer(newShift('a'), 'bigcrew'));
  assert.ok(!mayOffer(newShift('a', false, ['tools', 'corner', 'masterwork', 'five']), 'bigcrew'));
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
  assert.deepEqual([state.condition, state.rushUntil > state.elapsed], [was + 8, true]);
});

test('levers are kept, checked, and missing from an older save without harm', () => {
  const old = readCareer('{"v":1,"shifts":3,"wins":1,"furthest":30}');
  assert.deepEqual([old.shifts, old.wins, old.yards, old.levers], [3, 1, 0, []]);
  const career = { shifts: 2, wins: 0, furthest: 20, yards: 7, levers: ['whistle', 'swept'] };
  assert.deepEqual(readCareer(writeCareer(career)), career);
  // More than were earned, out of order, unknown, or twice.
  assert.deepEqual(readCareer(writeCareer({ ...career, yards: 1, levers: ['steam', 'whistle', '__proto__', 'whistle', 'tools'] })).levers, ['whistle']);
  assert.equal(readCareer(writeCareer({ ...career, yards: 500 })).yards, 12);
  const shift = newShift('kept', false, ['tools', 'oldiron']);
  assert.deepEqual(readShift(writeShift(shift))?.levers, ['tools', 'oldiron']);
  assert.deepEqual(readShift(writeShift(shift).replace(/"levers":\[[^\]]*\],/, ''))?.levers, []);
});

test('a sixth machine is refused for the room, not for the brass', () => {
  const state = openLeg(newShift('full', false, ['tools', 'corner', 'masterwork', 'five']));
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
