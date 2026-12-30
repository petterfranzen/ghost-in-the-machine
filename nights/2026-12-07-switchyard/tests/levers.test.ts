// The lever frame: what can be thrown, what it does to a shift, and what is kept.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import { fieldOf } from '../src/field.ts';
import { choose, tapCell } from '../src/input.ts';
import { FRAME, LEVERS, LEVER_ORDER, LINES, PAYS, WHOLE, inNotches, leversOf, lockedBy, met, nextNotch, notchesOf, oldTallies, putBack, spent, talliesFor, throwLever, trueLevers, withinReach } from '../src/levers.ts';
import { PLATES } from '../src/pictures.ts';
import { linksAt, linksOf, reachOf, standing } from '../src/pairs.ts';
import { bank, noLess, keepOnly, payOwed, payWin, payYard, purse, readCareer, readShift, throwNow, toldOf, writeCareer, writeShift } from '../src/save.ts';
import { addLever, closeLeg, heldBack, mayOffer, newShift, openLeg, paidFor, rulesFor } from '../src/shift.ts';
import { GRADES } from '../src/grades.ts';
import type { Career } from '../src/save.ts';
import type { Shift } from '../src/shift.ts';
import { YARD_ORDER } from '../src/yards.ts';
import { HEAD_MOST, VETERAN } from '../src/rules.ts';
import { build, canSend, news, nextWave, sayWaiting, sendWave } from '../src/state.ts';
import { UPGRADES, UPGRADE_ORDER } from '../src/upgrades.ts';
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
      assert.ok(l.cost >= 1 && l.cost <= 3, l.key);
      assert.doesNotMatch(l.text + (l.but ?? '') + l.sum, /[{}]|undefined|NaN/, l.key);
      for (const n of l.needs ?? []) assert.ok(LEVERS[n].line === l.line && (LEVERS[n].at < l.at || l.notch > 1), `${l.key} needs ${n}`);
    }
  }
  for (const l of Object.values(LEVERS)) for (const key of l.bars ?? []) assert.ok(UPGRADES[key], `${l.key} bars ${key}`);
});

test('the frame is never full: not every lever can stand at once', () => {
  const most = FRAME.yards + PAYS.firstWin * 4;
  const ends = Object.values(LEVERS).filter((l) => l.but);
  assert.ok(spent(LEVER_ORDER) - ends.reduce((a, l) => a + l.cost, 0) > most);
  assert.ok(new Set(ends.map((l) => l.base)).size > FRAME.ends);
});

test('a lever wants what it stands on, a tally to pay with, and only one end stands', () => {
  assert.match(lockedBy([], 'steam', ALL) ?? '', /Whistle up/);
  assert.match(lockedBy([], 'latefare', ALL) ?? '', /Full steam or Swept platforms/);
  for (const side of ['steam', 'swept']) assert.equal(lockedBy(['whistle', side], 'latefare', ALL), null);
  assert.ok(lockedBy(['whistle'], 'steam', 1));
  assert.equal(lockedBy(['whistle'], 'steam', 2), null);
  assert.match(lockedBy(['whistle'], 'steam2', ALL) ?? '', /step before/);
  assert.equal(nextNotch(['whistle', 'steam'], 'steam').key, 'steam2');
  assert.ok(lockedBy(['coupled', 'sanded'], 'fullset', ALL));
  for (const two of [['sanded', 'capped'], ['hold', 'weight']]) assert.equal(lockedBy(['coupled', ...two], 'fullset', ALL), null);
  const express = ['whistle', 'steam', 'latefare', 'nonstop'];
  assert.match(lockedBy([...express, 'tools', 'corner', 'masterwork'], 'five', ALL) ?? '', /Non-stop/);
  assert.deepEqual(throwLever(express, 'five', ALL), express);
  assert.equal(lockedBy(express, 'nonstop2', ALL), null);
  assert.ok(withinReach([], 1).every((l) => l.cost === 1));
  assert.deepEqual(withinReach([], 0), []);
});

test('putting one back takes along only what stood on it', () => {
  const full = leversOf('gang').map((l) => l.key);
  assert.deepEqual(putBack(full, 'shoulder'), full.filter((k) => LEVERS[k].base !== 'shoulder'));
  assert.deepEqual(putBack(['spares', 'shoulder', 'shoulder2', 'rough'], 'shoulder'), ['spares']);
  assert.deepEqual(putBack(['spares', 'shoulder', 'shoulder2', 'rough'], 'shoulder2'), ['spares', 'shoulder', 'rough']);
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
  assert.equal(rulesFor(newShift('a', false, inNotches(upTo('five')))).most, 5);
});

test('a yard pays: held, or lost late; and the frame fills up once', () => {
  const career = readCareer(null);
  const state = openLeg(newShift('pay'));
  state.tally.held = true;
  state.condition = 95;
  assert.deepEqual(payYard(career, state), { held: 2, lost: 0 });
  state.condition = 40;
  assert.deepEqual(payYard(career, state), { held: 2, lost: 0 });
  assert.deepEqual([career.yards, career.tallies], [2, 4]);
  career.tallies = FRAME.yards - 1;
  assert.equal(bank(career, 2), 1);
  assert.equal(bank(career, 2), 0);
  assert.deepEqual([payWin(career, 1), payWin(career, 1), purse(career)], [2, 0, FRAME.yards + 2]);
});

test('levers can be added to a shift under way, but not taken from it', () => {
  const shift = newShift('add', false, ['whistle']);
  assert.ok(!addLever(shift, 'steam', 1));
  assert.ok(addLever(shift, 'steam', 2));
  assert.deepEqual(shift.levers, ['whistle', 'steam']);
  assert.equal(heldBack(null, [], 'whistle', 1), null);
});

test('different machines side by side help each other, and a full set reaches further', () => {
  const state = openLeg(newShift('pairs', false, leversOf('couplings').map((l) => l.key)));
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
  assert.ok(Math.abs(reachOf(state, state.machines[0]) - alone - 0.8) < 1e-9);
  const plain = openLeg(newShift('pairs'));
  assert.deepEqual(standing(plain), []);
  assert.deepEqual(linksAt(plain, at, 'shoe'), []);
});

test('a ticket of no use beside a lever is never dealt', () => {
  assert.ok(mayOffer(newShift('a'), 'bigcrew'));
  assert.ok(!mayOffer(newShift('a', false, upTo('five')), 'bigcrew'));
});

test('an early wave hurries the machines and sweeps the sheds, a late one does not', () => {
  const state = openLeg(newShift('early', false, inNotches(['whistle', 'steam', 'swept'])));
  assert.ok(build(state, { col: 3, row: 1 }, 'shoe'));
  state.condition = 50;
  sendWave(state);
  assert.deepEqual([state.condition, state.rushUntil > state.elapsed], [50, false]);
  for (let i = 0; i < 30 * 120 && !(state.phase === 'wave' && canSend(state)); i += 1) step(state, 1 / 30);
  assert.equal(nextWave(state), 2);
  const was = state.condition;
  sendWave(state);
  assert.deepEqual([state.condition, state.rushUntil > state.elapsed], [was + 4, true]);
});

test('an old save is turned into tallies and loses nothing', () => {
  const old = readCareer('{"v":1,"shifts":3,"wins":1,"furthest":30}');
  assert.deepEqual([old.shifts, old.wins, old.levers], [3, 1, []]);
  // The old frame gave a lever at 1, 3, 6, 10, 15, 21, 28 and 36 yards. What stood then can stand now.
  const lists: [number, string[]][] = [[1, ['whistle']], [3, ['tools', 'corner']], [6, ['spares', 'shoulder', 'rough']], [10, ['sandbags', 'sprags', 'redlight', 'slow']],
    [36, ['whistle', 'steam', 'swept', 'latefare', 'nonstop', 'tools', 'corner', 'masterwork']]];
  for (const [yards, levers] of lists) {
    const read = readCareer(JSON.stringify({ v: 1, shifts: 9, wins: 0, furthest: 40, yards, levers }));
    assert.deepEqual([...read.levers].sort(), inNotches(levers).sort(), `${yards} yards`);
    assert.ok(purse(read) >= talliesFor(yards) && purse(read) >= spent(read.levers));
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
  assert.deepEqual(readShift(text.replace('"notches":true,', ''))?.levers, ['tools', 'oldiron', 'oldiron2', 'oldiron3']);
  assert.equal(readShift(text)?.paid, 3);
  const old = readShift(text.replace(/"paid":3,/, ''));
  assert.ok(old);
  const career = readCareer(null);
  assert.ok(payOwed(career, old));
  assert.ok(!payOwed(career, old));
  assert.deepEqual([career.yards, career.tallies], [3, oldTallies(3)]);
});

test('a shift from when there were six yards is paid for every yard it held, once, in each grade', () => {
  const order = ['hairpin', ...YARD_ORDER.filter((y) => y !== 'hairpin')];
  assert.equal(order.length, 6);
  for (let grade = 0; grade < GRADES.length; grade += 1) for (let leg = 0; leg < 6; leg += 1) for (const before of [0, 1, 5, 18, 35]) for (const stage of ['yard', 'choose'] as const) {
    if (stage === 'choose' && leg === 0) continue; // there is no ticket to choose before the first yard is held
    const at = `yard ${leg + 1}, ${before} before, grade ${grade}, ${stage}`;
    const { more: _more, paid: _paid, ...old } = newShift('six');
    // One ticket for each yard held, as it was then, and the last still to be chosen.
    const plain = UPGRADE_ORDER.filter((k) => !UPGRADES[k].needs && !UPGRADES[k].not);
    const picks = plain.slice(0, stage === 'choose' ? leg - 1 : leg);
    const offer = stage === 'choose' ? plain.slice(leg, leg + 3) : [];
    let shift = readShift(writeShift({ ...old, order, leg, grade, stage, picks, offer } as Shift));
    assert.ok(shift, at);
    assert.equal(shift.grade, grade, at);
    let career = readCareer(JSON.stringify({ v: 1, shifts: 9, wins: 0, furthest: 3, yards: before, levers: [] }));
    assert.equal(payOwed(career, shift), leg > 0, at);
    assert.equal(career.yards, before + leg, at);
    assert.ok(career.tallies >= oldTallies(before + leg), `${at}: ${career.tallies}`);
    career = readCareer(writeCareer(career));
    shift = readShift(writeShift(shift));
    assert.ok(shift && !payOwed(career, shift), at);
    assert.equal(career.yards, before + leg, at);
  }
});

test('what two tabs have earned is never less than either had, whichever writes last', () => {
  const some = (o: Partial<Career>): Career => ({ ...readCareer(null), ...o });
  const one = some({ shifts: 2, wins: 1, furthest: 48, yards: 7, tallies: 9, firsts: [0], levers: ['whistle'], opened: 1 });
  const two = some({ shifts: 3, furthest: 20, yards: 5, tallies: 12, firsts: [1] });
  for (const [saved, mine] of [[one, two], [two, one]]) {
    const both = noLess(saved, mine);
    assert.deepEqual([both.shifts, both.wins, both.furthest, both.yards, both.tallies, both.opened], [3, 1, 48, 7, 12, 1]);
    assert.deepEqual([...both.firsts].sort(), [0, 1]);
    assert.deepEqual(both.levers, saved.levers, 'the frame is as it was left last');
    assert.deepEqual(noLess(both, mine), both);
  }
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
  const state = openLeg(newShift('full', false, inNotches(upTo('five'))));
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

test('news that comes while a card or a machine is open waits until it is put away', () => {
  const state = openLeg(newShift('news'));
  state.placing = 'cannon' as never;
  state.hint = 'the card';
  news(state, 'cleared one'); news(state, 'lost the bonus', 'loss'); news(state, 'cleared two');
  sayWaiting(state);
  assert.equal(state.hint, 'the card');
  state.placing = null;
  state.inspecting = 3;
  sayWaiting(state);
  assert.equal(state.hint, 'the card');
  state.inspecting = null;
  sayWaiting(state);
  assert.equal(state.hint, 'lost the bonus');
  sayWaiting(state);
  assert.equal(state.hint, 'lost the bonus', 'there is time to read it');
  state.elapsed += 5;
  sayWaiting(state);
  assert.equal(state.hint, 'cleared two');
  state.elapsed += 5;
  state.hint = 'something else';
  sayWaiting(state);
  assert.equal(state.hint, 'something else', 'nothing is said twice');
});

test('a lever with every notch thrown does what is written here, and costs what it did in one go', () => {
  // The cost is what it was before there were notches, so that an old career's tallies still go round.
  const was: [string, number, (r: ReturnType<typeof rulesFor>) => number, number][] = [
    ['steam', 5, (r) => r.rush, 0.2], ['swept', 5, (r) => r.sweep, 4], ['latefare', 5, (r) => r.earlySeconds, 8], ['head', 8, (r) => r.head, 0.04],
    ['nonstop', 12, (r) => r.rushSeconds, 24], ['nonstop', 12, (r) => r.kind.shoe.rate, -0.05], ['corner', 5, (r) => r.alone, 0.25], ['oldiron', 5, (r) => r.mark4Cost, -0.3],
    ['masterwork', 5, (r) => r.topDmg, 0.25], ['oldhands', 8, (r) => r.veteran, 0.1], ['five', 12, (r) => r.kind.crane.dmg, 0.2],
    ['shoulder', 5, (r) => r.elbow, 0.03], ['daylabour', 5, (r) => r.crowding, 0.5], ['rough', 5, (r) => r.lowDmg, 0.06], ['across', 8, (r) => r.across, 0.1],
    ['allhands', 12, (r) => r.markCost, 0.3], ['allhands', 12, (r) => r.kind.caps.cost, -0.15], ['sprags', 5, (r) => r.kind.brake.reach, 0.3], ['nightshift', 5, (r) => r.mend, 2],
    ['redlight', 5, (r) => r.signal, 4], ['slow', 12, (r) => r.speed, -0.08], ['sanded', 5, (r) => r.sanded, 0.4], ['hold', 5, (r) => r.hold, 0.4],
    ['weight', 5, (r) => r.weight, 0.4], ['fullset', 8, (r) => r.fullSet, 0.8]];
  for (const [key, cost, of, amount] of was) {
    const all = notchesOf(key).map((l) => l.key);
    assert.equal(spent(all), cost, key);
    const plain = of(rulesFor(newShift('a')));
    const more = key === 'daylabour' || key === 'nonstop' && amount === 24 ? amount : plain + amount;
    assert.ok(Math.abs(of(rulesFor(newShift('a', false, all))) - more) < 1e-9, `${key}: ${of(rulesFor(newShift('a', false, all)))}`);
  }
  assert.equal(new Set(WHOLE.map((l) => l.name)).size, WHOLE.length);
});

test('every number in the words of a lever is what the rules say', () => {
  type R = ReturnType<typeof rulesFor>;
  const less = (n: number) => -100 * n;
  // In the order they are said. Marks, machines and seconds that no lever changes are written out.
  const SAYS: Record<string, (r: R, p: R) => number[]> = {
    float: (r) => [r.brass], timbers: (r, p) => [r.sheds - p.sheds], second: () => [], whistle: () => [],
    steam: (r) => [r.rush * 100, r.rushSeconds], swept: (r) => [r.sweep], latefare: (r, p) => [r.earlySeconds - p.earlySeconds],
    head: (r) => [r.head * 100, r.head * 100 * HEAD_MOST], nonstop: (r) => [r.rush * 100, r.rushSeconds, less(r.kind.crane.rate)],
    tools: (r) => [2, less(r.mark2Cost)], corner: (r) => [r.alone * 100], oldiron: (r) => [4, less(r.mark4Cost)], masterwork: (r) => [4, r.topDmg * 100],
    oldhands: (r) => [VETERAN, r.veteran * 100], five: (r) => [r.kind.shoe.dmg * 100, r.most, ...(r.most > 5 ? [5] : [])],
    spares: (r) => [r.kind.caps.first * 100], shoulder: (r) => [r.elbow * 100, r.elbow * 500], daylabour: (r, p) => [100 * (p.crowding - r.crowding)],
    rough: (r) => [1, 3, r.lowDmg * 100], across: (r) => [r.across * 100], allhands: (r) => [less(r.kind.brake.cost), r.markCost * 100],
    sandbags: (r) => [r.padding], sprags: (r) => [r.kind.brake.reach], nightshift: (r) => [r.mend], redlight: (r) => [r.signal],
    slow: (r, p) => [100 * (p.speed - r.speed), less(r.kind.shoe.dmg)],
    coupled: (r) => [r.coupled * 100], sanded: (r) => [r.sanded * 100], hold: (r) => [r.hold * 100], weight: (r) => [r.weight * 100, 2], capped: (r) => [r.capped * 100], fullset: (r) => [r.fullSet],
  };
  assert.deepEqual(Object.keys(SAYS).sort(), WHOLE.map((l) => l.key).sort());
  const plain = rulesFor(newShift('a'));
  for (const whole of WHOLE) for (const l of notchesOf(whole.key)) {
    const said = (`${l.text} ${l.but ?? ''}`.match(/\d+(\.\d+)?/g) ?? []).map(Number);
    const is = SAYS[l.base](rulesFor(newShift('a', false, notchesOf(l.key).filter((o) => o.notch <= l.notch).map((o) => o.key))), plain);
    assert.deepEqual(said, is.map((n) => Math.round(n * 100) / 100), `${l.key}: ${l.text}`);
  }
});

const OLD = JSON.parse(readFileSync(new URL('./old-saves.json', import.meta.url), 'utf8')) as { yards: number; kind: string; career: string; shift: string | null }[];

test('saves the old game wrote, at 1 to 36 yards, lose no lever: not by a throw, a put back or a reload', () => {
  const has = (list: string[], part: string[]) => part.every((k) => list.includes(k));
  assert.equal(new Set(OLD.map((o) => o.yards)).size, 36);
  let ends = 0;
  for (const { yards, kind, career: text, shift: other } of OLD) {
    const at = `${yards} yards, ${kind}`;
    const thrown = inNotches((JSON.parse(text) as { levers: string[] }).levers);
    let career = readCareer(text);
    let shift = readShift(other);
    assert.equal(shift === null, other === null, at);
    const held = shift ? inNotches((JSON.parse(other as string) as { levers: string[] }).levers) : [];
    assert.deepEqual([...career.levers].sort(), [...thrown].sort(), at);
    assert.deepEqual([...(shift?.levers ?? [])].sort(), [...held].sort(), at);
    if (shift) payOwed(career, shift);
    const load = () => {
      career = readCareer(writeCareer(career));
      shift = shift && readShift(writeShift(shift));
    };
    // Whatever it could have thrown then, it can throw now.
    const could = [...career.levers];
    assert.ok(purse(career) >= spent(could), at);
    bank(career, 3);
    const next = LEVER_ORDER.filter((k) => !career.levers.includes(k) && !heldBack(shift, career.levers, k, purse(career)));
    for (const key of next.slice(0, 6)) {
      const before = { ...career, levers: [...career.levers] };
      const going = shift && readShift(writeShift(shift));
      const after = throwNow(before, going, key);
      assert.ok(after && has(after.levers, [...thrown, key]) && after.levers.length === thrown.length + 1, `${at}: ${key}`);
      const again = readCareer(writeCareer(after));
      assert.deepEqual({ ...again, levers: [...again.levers].sort() }, { ...after, levers: [...after.levers].sort() }, at);
      if (going) {
        assert.ok(has(going.levers, held), `${at}: ${key}`);
        assert.deepEqual([...going.levers].sort(), [...trueLevers(going.levers, ALL)].sort(), at);
        assert.deepEqual([...(readShift(writeShift(going))?.levers ?? [])].sort(), [...going.levers].sort(), at);
        if (!has(going.levers, after.levers)) ends++;
      }
      // Put back again, and nothing else goes with it.
      const back = keepOnly(after, putBack(after.levers, key));
      assert.deepEqual([...back.levers].sort(), [...thrown].sort(), at);
      assert.equal(purse(back), purse(career));
    }
    load();
    assert.ok(has(career.levers, thrown) && has(shift?.levers ?? [], held), `${at}: after a reload`);
  }
  assert.ok(ends > 0, 'some of the shifts have an end that keeps another out');
});

test('a lever thrown last is told of by the first yard that ran with it', () => {
  const mine = { ...readCareer(null), yards: 9, tallies: 9 };
  const first = throwNow(mine, null, 'coupled');
  const both = first && throwNow(first, null, 'sanded');
  assert.ok(both);
  assert.deepEqual(both.newest, ['coupled', 'sanded']);
  toldOf(both, () => false);
  assert.equal(both.told, false);
  toldOf(both, (k) => k === 'coupled');
  assert.deepEqual([both.newest, both.told], [['sanded'], false], 'one thrown while the yard was on still waits');
  toldOf(both, () => true);
  assert.deepEqual([both.newest, both.told], [['sanded'], true], 'and it is told of again until there is a newer one');
  assert.deepEqual(throwNow(both, null, 'float')?.newest, ['float']);
  assert.deepEqual(keepOnly(both, ['coupled']).newest, []);
});

test('every lever has a picture of its own', () => {
  for (const l of WHOLE) assert.ok(PLATES.includes(l.key), l.key);
  assert.equal(PLATES.length, WHOLE.length);
});

test('a tally is nearly always worth something: a lever in reach, or one short of it', () => {
  // Every line followed from its top, throwing the cheapest thing in reach after each yard.
  let levers: string[] = [];
  let idle = 0;
  let yards = 0;
  for (let purse = 1; purse <= FRAME.yards; purse++) {
    yards++;
    const reach = LEVER_ORDER.filter((k) => !levers.includes(k) && lockedBy(levers, k, purse) === null).sort((a, b) => LEVERS[a].cost - LEVERS[b].cost);
    if (reach.length > 0) levers = throwLever(levers, reach[0], purse);
    else if (!LEVER_ORDER.some((k) => !levers.includes(k) && lockedBy(levers, k, purse + 1) === null)) idle++;
  }
  assert.ok(idle <= yards / 8, `${idle} of ${yards} yards leave nothing to look forward to`);
});
