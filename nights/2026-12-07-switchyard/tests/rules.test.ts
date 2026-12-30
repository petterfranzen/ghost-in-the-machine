// The rules of the yard, checked without a browser. Run with `npm test`.

import assert from 'node:assert/strict';
import test from 'node:test';

import {
  CROWD, EARLY_SECONDS, EVOLUTIONS, MACHINES, MACHINE_ORDER, MAX_LEVEL, MIX_FROM, PAIRS_FROM, SHED_CONDITION, START_BRASS, WAGONS,
  bunchesForWave,
} from '../src/config.ts';
import { fieldOf } from '../src/field.ts';
import { choose, letGo, nextCell, tapCell } from '../src/input.ts';
import {
  build, canEvolve, canSend, costOf, earlyBonus, evolve, machineAt, newGame, nextRun, nextWave, openYard, scrap, scrapValue, sendWave, setAim, upgrade,
  upgradeCostFor, wagonsLeft, wordsOf,
} from '../src/state.ts';
import { pickTargets, step } from '../src/update.ts';
import { ordinary, planWave, sideFor, themeFor, waveCounts } from '../src/waves.ts';
import { YARDS, YARD_ORDER } from '../src/yards.ts';
import { spend } from '../tools/players.ts';
import { HABITS } from '../tools/simulate.ts';
import type { GameState } from '../src/state.ts';
import type { Aim, Cell, Machine, MachineKey, SpecKey, Wagon, WagonKey } from '../src/types.ts';

const DT = 1 / 30;
const SPOT: Cell = { col: 1, row: 1 };

function rich(): GameState {
  const state = newGame('test');
  state.brass = 100_000;
  return state;
}

/** Build a machine and take it all the way to what it should be. */
function place(state: GameState, key: MachineKey, spec: SpecKey | null = null, level = spec ? 3 : 1, cell = SPOT): Machine {
  assert.ok(build(state, cell, key));
  const m = machineAt(state, cell) as Machine;
  while (m.level < Math.min(level, 2)) assert.ok(upgrade(state, m.id));
  if (spec) {
    if (m.level < 2) assert.ok(upgrade(state, m.id));
    assert.ok(evolve(state, m.id, spec));
  }
  while (m.level < level) assert.ok(upgrade(state, m.id));
  return m;
}

let ids = 1000;
function wagon(key: WagonKey, dist: number, hp = WAGONS[key].hp, more: Partial<Wagon> = {}): Wagon {
  ids += 1;
  return {
    id: ids, key, route: 0, dist, wave: 1, hp, maxHp: Math.max(hp, WAGONS[key].hp), armor: WAGONS[key].armor, slow: 1, golden: false, bangedAt: -Infinity,
    oiled: false, heldUntil: 0, heldBy: [], lifts: 0, lift: null, by: 0, dealt: {}, heat: 0, pressed: false, dragUntil: 0, shoved: 0, last: null,
    bounty: 1, squeezed: false, stops: 0, ...more,
  };
}

/** A wave with exactly these wagons in it, placed by hand. */
function roll(state: GameState, ...wagons: Wagon[]): void {
  assert.ok(sendWave(state));
  for (const t of state.trains) t.next = t.spawns.length;
  state.wagons = wagons;
}

const run = (state: GameState, seconds: number): void => {
  for (let i = 0; i < seconds / DT; i += 1) step(state, DT);
};

test('a fresh run opens with brass, full sheds and no machines', () => {
  const state = newGame('test');
  assert.equal(state.brass, START_BRASS);
  assert.equal(state.condition, SHED_CONDITION);
  assert.equal(state.wave, 1);
  assert.equal(state.phase, 'rest');
  assert.deepEqual(state.machines, []);
});

test('building takes the brass, marks the square and refuses a second machine there', () => {
  const state = newGame('test');
  assert.equal(build(state, SPOT, 'shoe'), true);
  assert.equal(state.brass, START_BRASS - MACHINES.shoe.cost);
  assert.equal(machineAt(state, SPOT)?.key, 'shoe');
  assert.equal(build(state, SPOT, 'shoe'), false);
  assert.equal(state.brass, START_BRASS - MACHINES.shoe.cost);
});

test('building is refused when the brass is short', () => {
  const state = newGame('test');
  state.brass = 5;
  assert.equal(build(state, SPOT, 'caps'), false);
  assert.equal(state.machines.length, 0);
});

test('every machine of a kind makes the next one of that kind dearer, and only that kind', () => {
  const state = rich();
  place(state, 'crane');
  assert.equal(costOf(state, 'crane'), Math.round(MACHINES.crane.cost * (1 + CROWD.crane)));
  assert.equal(costOf(state, 'shoe'), MACHINES.shoe.cost);
  scrap(state, state.machines[0].id);
  assert.equal(costOf(state, 'crane'), MACHINES.crane.cost);
});

test('a machine improves once, then has to choose, then improves once more', () => {
  for (const key of MACHINE_ORDER) {
    for (const spec of MACHINES[key].specs) {
      const state = rich();
      const m = place(state, key);
      assert.ok(!evolve(state, m.id, spec), 'too soon at mark 1');
      assert.ok(upgrade(state, m.id));
      assert.ok(canEvolve(m));
      assert.equal(upgradeCostFor(m), null);
      assert.ok(!upgrade(state, m.id), 'mark 3 has to be chosen');
      const other = MACHINE_ORDER.find((k) => k !== key) as MachineKey;
      assert.ok(!evolve(state, m.id, MACHINES[other].specs[0]), 'not into another machine');
      assert.ok(evolve(state, m.id, spec));
      assert.equal(wordsOf(m).name, EVOLUTIONS[spec].name);
      assert.ok(!evolve(state, m.id, MACHINES[key].specs.find((s) => s !== spec) as SpecKey), 'the choice is for good');
      assert.ok(upgrade(state, m.id));
      assert.equal(m.level, MAX_LEVEL);
      assert.ok(!upgrade(state, m.id));
    }
  }
});

test('evolving is refused when the brass is short, and takes nothing', () => {
  const state = rich();
  const m = place(state, 'crane', null, 2);
  state.brass = EVOLUTIONS.ball.costs[0] - 1;
  assert.ok(!evolve(state, m.id, 'ball'));
  assert.equal(state.brass, EVOLUTIONS.ball.costs[0] - 1);
  assert.equal(m.spec, null);
});

test('scrapping refunds a share of everything that was spent', () => {
  const state = rich();
  const m = place(state, 'caps', 'charge', 4);
  assert.equal(m.spent, MACHINES.caps.cost + MACHINES.caps.up + EVOLUTIONS.charge.costs[0] + EVOLUTIONS.charge.costs[1]);
  const before = state.brass;
  assert.equal(scrap(state, m.id), true);
  assert.equal(state.brass, before + scrapValue(m));
  assert.ok(scrapValue(m) < m.spent);
  assert.equal(state.machines.length, 0);
});

test('the same seed deals the same run, a different run another one', () => {
  const a = newGame('same-seed');
  const b = newGame('same-seed');
  for (const state of [a, b]) {
    place(state, 'shoe');
    sendWave(state);
    run(state, 20);
  }
  assert.deepEqual(a, b);
  const waves = (seed: string): string => JSON.stringify([4, 5, 6, 7].map((n) => planWave(ordinary(seed, n))));
  assert.equal(waves('x|0'), waves('x|0'));
  assert.notEqual(waves('x|0'), waves('x|1'));
});

test('a wave can be shown before it is sent, and holds just what was shown', () => {
  for (let n = 1; n <= 20; n += 1) {
    const plan = planWave(ordinary('yard|0', n));
    for (const { key, count } of waveCounts(ordinary('yard|0', n))) {
      assert.equal(plan.filter((s) => s.key === key && !s.golden).length, count, `wave ${n}: ${key}`);
    }
    if (n > 4) assert.notEqual(themeFor('yard|0', n).name, themeFor('yard|0', n - 1).name, 'no theme follows itself');
  }
});

test('a wave rolls on in bunches, the slowest wagon of each in front, with a lull between', () => {
  const plan = planWave(ordinary('yard|0', 11)).filter((s) => !s.golden);
  const gaps = plan.slice(1).map((s, i) => s.at - plan[i].at);
  assert.ok(gaps.some((g) => g > 2), 'there is a lull');
  assert.ok(gaps.filter((g) => g < 1).length > gaps.length / 2, 'most come close together');
  plan.slice(1).forEach((s, i) => {
    if (gaps[i] < 1) assert.ok(WAGONS[s.key].speed >= WAGONS[plan[i].key].speed);
  });
});

test('a late wave brings two kinds of trouble, and its bunches come in pairs', () => {
  assert.equal(sideFor('yard|0', MIX_FROM - 1), null);
  for (let n = MIX_FROM; n < 24; n += 1) assert.notEqual(sideFor('yard|0', n)?.name, themeFor('yard|0', n).name);
  const lulls = (n: number, routes = 1): number => {
    const plan = planWave(ordinary('yard|0', n), routes).filter((s) => !s.golden);
    return plan.slice(1).filter((s, i) => s.at - plan[i].at > 1).length;
  };
  assert.equal(lulls(PAIRS_FROM - 1), bunchesForWave(PAIRS_FROM - 1) - 1);
  assert.equal(lulls(PAIRS_FROM), Math.ceil(bunchesForWave(PAIRS_FROM) / 2) - 1);
  assert.equal(lulls(6, 2), Math.ceil(bunchesForWave(6) / 2) - 1, 'sooner where there are two ways');
});

test('a grab crane sets every wagon down clear of the others, and further back', () => {
  const habit = { ...HABITS[0], order: ['crane', 'shoe', 'caps', 'brake'] as MachineKey[], into: { ...HABITS[0].into, crane: ['grab'] as SpecKey[] } };
  let landings = 0;
  for (const yard of YARD_ORDER) {
    const state = newGame('grab', 0, { yard });
    const field = fieldOf(yard);
    state.condition = 1e9;
    for (let i = 0; i < 60 * 60 * 6; i += 1) {
      if (i % 15 === 0) spend(state, habit);
      if (state.phase === 'rest') sendWave(state);
      const up = new Map(state.wagons.filter((w) => w.lift).map((w) => [w.id, w.lift?.from ?? 0]));
      step(state, DT);
      for (const w of state.wagons) {
        const from = up.get(w.id);
        if (w.lift || from === undefined) continue;
        landings += 1;
        assert.ok(w.dist < from - 1, 'it lost ground');
        for (const o of state.wagons) {
          const d = o === w || o.lift ? null : field.onto(o, w.route);
          // Skates tumbling off a wrecked well wagon find their own feet.
          if (d !== null && o.key !== 'skate' && w.key !== 'skate') assert.ok(Math.abs(d - w.dist) >= (WAGONS[o.key].len + WAGONS[w.key].len) / 2 - 1e-6, yard);
        }
      }
    }
  }
  assert.ok(landings > 150, String(landings));
});

test('a rack does more to a crowd of light wagons, a derail more to heavy ones', () => {
  const work = (spec: SpecKey, key: WagonKey): number => {
    const state = rich();
    state.condition = 1e9;
    place(state, 'shoe', spec, 4);
    state.wave = 16;
    sendWave(state);
    state.trains[0].spawns = Array.from({ length: 12 }, (_, i) => ({ at: i * 0.55, key, golden: false, route: 0 }));
    for (let i = 0; i < 60 * 60 && state.phase === 'wave'; i += 1) step(state, DT);
    return state.machines[0].work;
  };
  for (const key of ['skate', 'box'] as const) assert.ok(work('twin', key) > work('derail', key), key);
  for (const key of ['plate', 'shop'] as const) assert.ok(work('derail', key) > work('twin', key), key);
});

test('arrow keys go from square to square, over the rails, the way they point on the screen', () => {
  const state = newGame('keys');
  const field = fieldOf('hairpin');
  const from = field.plots()[0];
  assert.deepEqual(nextCell(state, null, 1, 0, false), from);
  for (const wide of [false, true]) {
    const to = nextCell(state, from, 0, 1, wide) as { col: number; row: number };
    assert.ok(field.canPlant(to.col, to.row));
    assert.ok(wide ? to.row === from.row && to.col >= from.col : to.col === from.col && to.row >= from.row);
  }
});

test('wagons never pass through each other: a quick one queues behind a slow one', () => {
  const state = rich();
  roll(state, wagon('plate', 3), wagon('skate', 1.5), wagon('skate', 0.5));
  for (let i = 0; i < 300; i += 1) {
    step(state, DT);
    const line = [...state.wagons].sort((a, b) => b.dist - a.dist);
    for (let k = 1; k < line.length; k += 1) {
      const room = (WAGONS[line[k].key].len + WAGONS[line[k - 1].key].len) / 2;
      assert.ok(line[k - 1].dist - line[k].dist >= room - 1e-6, 'they overlap');
    }
  }
  assert.equal(state.wagons[0].key, 'plate');
});

test('a clamped wagon holds the line up for a moment, not for good', () => {
  const state = rich();
  const m = place(state, 'brake', 'clasp', 4);
  assert.ok(m);
  roll(state, wagon('box', 1, 5000), wagon('box', 0, 5000), wagon('box', -1, 5000));
  run(state, 60);
  assert.ok(state.wagons.every((w) => w.dist > 8 || w.hp <= 0), 'the line got away');
});

test('each aim picks the wagon its name promises', () => {
  const state = rich();
  const m = place(state, 'crane', 'ball');
  const [far, big, quick, van] = [wagon('box', 3.2, 60), wagon('plate', 2.2, 400), wagon('skate', 1.2, 10), wagon('shop', 0.6, 100)];
  roll(state, van, quick, far, big);
  const goesFor = (aim: Aim): number => {
    m.aim = aim;
    return pickTargets(state, m)[0].id;
  };
  assert.equal(goesFor('first'), far.id);
  assert.equal(goesFor('last'), van.id);
  assert.equal(goesFor('heavy'), big.id);
  assert.equal(goesFor('weak'), quick.id);
  assert.equal(goesFor('fast'), quick.id);
  assert.equal(goesFor('helper'), van.id);
});

test('an aim is kept for the next machine of its kind, and only offered where it makes sense', () => {
  const state = rich();
  const a = place(state, 'shoe');
  assert.ok(setAim(state, a.id, 'weak'));
  assert.ok(!setAim(state, a.id, 'crowd'), 'a shoe has no use for a crowd');
  assert.equal(place(state, 'shoe', null, 1, { col: 2, row: 1 }).aim, 'weak');
  assert.equal(place(state, 'crane', null, 1, { col: 3, row: 1 }).aim, MACHINES.crane.aims[0]);
  assert.equal(place(state, 'brake', null, 1, { col: 4, row: 1 }).aim, null);
  for (const key of MACHINE_ORDER) for (const w of [MACHINES[key], ...MACHINES[key].specs.map((s) => EVOLUTIONS[s])]) assert.ok(w.aims.length <= 4);
});

test('plate shrugs off a shoe, a crane goes through it, a drop ball cracks it', () => {
  const lost = (key: MachineKey, spec: SpecKey | null): { hp: number; armor: number } => {
    const state = rich();
    place(state, key, spec);
    const w = wagon('plate', 1.5, 5000);
    roll(state, w);
    run(state, 0.1);
    for (let i = 0; i < 300 && w.hp === 5000; i += 1) step(state, DT);
    return { hp: 5000 - w.hp, armor: w.armor };
  };
  assert.ok(lost('shoe', null).hp <= 2, `${lost('shoe', null).hp}`);
  assert.ok(lost('crane', null).hp > 30);
  assert.ok(lost('crane', 'ball').armor < WAGONS.plate.armor);
  assert.ok(lost('shoe', 'derail').hp > 300, 'a derail takes its share of full strength');
});

test('brakes slip on oil and sand does not', () => {
  const slowed = (spec: SpecKey | null, key: WagonKey): number => {
    const state = rich();
    place(state, 'brake', spec);
    const w = wagon(key, 1.5, 9000);
    roll(state, w);
    run(state, 0.1);
    return w.slow;
  };
  assert.ok(slowed(null, 'box') < 1);
  assert.equal(slowed(null, 'oil'), 1);
  assert.ok(slowed('sand', 'oil') < 1);
});

test('a well wagon lets its skates go when it is wrecked', () => {
  const state = rich();
  place(state, 'shoe');
  roll(state, wagon('well', 1.2, 1));
  assert.equal(wagonsLeft(state), 3, 'its riders are counted from the start');
  for (let i = 0; i < 90 && state.wagons.some((w) => w.key === 'well'); i += 1) step(state, DT);
  assert.equal(state.wagons.filter((w) => w.key === 'skate').length, 2);
});

test('a grab sets a wagon down further back, twice at most, and never an engine', () => {
  const state = rich();
  place(state, 'crane', 'grab', 4, { col: 3, row: 1 });
  const w = wagon('box', 13, 100_000);
  roll(state, w);
  let back = 0;
  let last = w.dist;
  for (let i = 0; i < 60 / DT && state.wagons.length > 0; i += 1) {
    step(state, DT);
    if (w.dist < last - 0.5) back += 1;
    last = w.dist;
  }
  assert.ok(back >= 1 && back <= 2, `${back} lifts`);
  const other = rich();
  place(other, 'crane', 'grab', 4, { col: 3, row: 1 });
  const engine = wagon('loco', 13, 100_000);
  roll(other, engine);
  run(other, 5);
  assert.equal(engine.lifts, 0);
});

test('a cap layer keeps its caps on the rail between waves', () => {
  const state = rich();
  const m = place(state, 'caps', 'row');
  run(state, 30);
  assert.equal(state.phase, 'rest');
  assert.equal(state.caps.length, EVOLUTIONS.row.marks[0].lay);
  scrap(state, m.id);
  assert.equal(state.caps.length, 0);
});

test('the next wave may be sent once the last is all on the rails, for less and less', () => {
  const state = rich();
  assert.equal(earlyBonus(state), 0, 'nothing for the first wave');
  sendWave(state);
  assert.ok(!canSend(state), 'not while it is still rolling on');
  assert.equal(earlyBonus(state), 0);
  while (!canSend(state)) step(state, DT);
  const most = earlyBonus(state);
  assert.ok(most > 0);
  run(state, 5);
  assert.ok(earlyBonus(state) < most);
  const before = state.brass;
  const bonus = earlyBonus(state);
  assert.ok(sendWave(state));
  assert.equal(state.brass, before + bonus);
  assert.equal(state.wave, 2);
  assert.ok(!sendWave(state), 'and not two at once');
});

test('the early bonus runs out by the clock, so holding a wave back earns nothing', () => {
  const state = rich();
  roll(state, wagon('box', 0, 1e9));
  state.sinceOut = 0;
  for (let i = 0; i < EARLY_SECONDS / DT + 2; i += 1) {
    step(state, DT);
    state.wagons[0].dist = 1;
  }
  assert.equal(state.phase, 'wave');
  assert.equal(earlyBonus(state), 0);
});

test('overlapping waves are each cleared and paid once, and rest comes after the last', () => {
  const state = rich();
  sendWave(state);
  while (!canSend(state)) step(state, DT);
  sendWave(state);
  while (!canSend(state)) step(state, DT);
  state.condition = 1e6;
  assert.equal(nextWave(state), 3);
  let paid = 0;
  for (let i = 0; i < 200 / DT && state.phase === 'wave'; i += 1) {
    const { cleared } = state.tally;
    step(state, DT);
    paid += state.tally.cleared - cleared;
  }
  assert.equal(state.phase, 'rest');
  assert.equal(paid, 2);
  assert.equal(state.wave, 3);
  assert.equal(wagonsLeft(state), 0);
});

test('an undefended yard fills the sheds, the run ends and says so, and a new one starts clean', () => {
  const state = newGame('wipe');
  for (let wave = 0; wave < 60 && state.phase !== 'over'; wave += 1) {
    sendWave(state);
    for (let i = 0; i < 12_000 && state.phase === 'wave'; i += 1) step(state, DT);
  }
  assert.equal(state.phase, 'over');
  assert.equal(state.condition, 0);
  assert.ok(Object.keys(state.tally.through).length > 0);
  assert.ok(!sendWave(state) && !build(state, SPOT, 'shoe'), 'nothing more can be done');
  const { best } = state;
  nextRun(state);
  assert.equal(state.phase, 'rest');
  assert.equal(state.run, 1);
  assert.equal(state.wave, 1);
  assert.equal(state.condition, SHED_CONDITION);
  assert.equal(state.best, best);
  assert.deepEqual(state.wagons, []);
});

test('where two ways meet, wagons take turns and never overlap', () => {
  for (const yard of ['points', 'corners'] as const) {
    const state = newGame('meet', 0, { yard });
    state.condition = 1e9;
    const field = fieldOf(yard);
    let met = 0;
    for (let n = 0; n < 6; n += 1) {
      while (!canSend(state)) step(state, DT);
      sendWave(state);
      for (let i = 0; i < 700; i += 1) {
        step(state, DT);
        const last = state.wagons.filter((w) => w.dist > 0).map((w) => ({ w, left: field.routes[w.route].length - w.dist })).filter((o) => o.left < 3.5);
        for (const a of last) {
          for (const b of last) {
            if (a.w.id >= b.w.id || a.w.route === b.w.route) continue;
            if (field.onto(a.w, b.w.route) === null || field.onto(b.w, a.w.route) === null) continue;
            met += 1;
            assert.ok(Math.abs(a.left - b.left) >= (WAGONS[a.w.key].len + WAGONS[b.w.key].len) / 2 - 1e-6, yard);
          }
        }
      }
    }
    if (yard === 'points') assert.ok(met > 0, 'they did meet');
  }
});

test('bunches take the ways in turn, and nothing can touch a wagon inside a hill', () => {
  const routes = [...new Set(planWave(ordinary('yard|0', 9), 2).map((s) => s.route))].sort();
  assert.deepEqual(routes, [0, 1]);
  const field = fieldOf('tunnel');
  for (const cell of field.plots()) {
    for (const q of field.covered(cell, 3)) assert.ok(field.inSight(q));
  }
  assert.ok(field.mouths().length === 6);
  assert.ok(!field.canPlant(3, 3), 'and nothing is built on it');
});

test('each yard keeps its own best, and changing yard starts a clean run', () => {
  const state = rich();
  state.best = 12;
  place(state, 'shoe');
  openYard(state, 'flyover', 4);
  assert.equal(state.yard, 'flyover');
  assert.equal(state.best, 4);
  assert.equal(state.brass, START_BRASS);
  assert.deepEqual(state.machines, []);
  assert.equal(fieldOf(state.yard).bridges().length, 1);
});

test('every yard is sound: rails join up, plots lie off them, and every way ends at the sheds', () => {
  for (const key of YARD_ORDER) {
    const field = fieldOf(key);
    assert.ok(field.plots().length >= 12, key);
    for (const p of field.plots()) assert.ok(!field.isPath(p.col, p.row));
    for (const way of YARDS[key].routes) {
      assert.deepEqual(way[way.length - 1], YARDS[key].sheds);
      way.slice(1).forEach((c, i) => assert.ok(c.col === way[i].col || c.row === way[i].row, 'rails run square'));
    }
  }
});

test('letting go says so, whatever was in hand', () => {
  const state = rich();
  choose(state, 'shoe');
  assert.match(state.hint, /Click a square/);
  letGo(state);
  assert.equal(state.hint, 'Drag shoe put away. Nothing in hand.');
  choose(state, 'crane');
  tapCell(state, SPOT, false, true);
  assert.match(state.hint, /still in hand/);
  letGo(state);
  assert.equal(state.hint, 'Yard crane put away. Nothing in hand.');
  choose(state, 'caps', true);
  choose(state, 'caps', true);
  assert.equal(state.hint, 'Rail caps put away. Nothing in hand.');
  tapCell(state, fieldOf(state.yard).plots().find((c) => !machineAt(state, c))!, false);
  assert.match(state.hint, /Now choose/);
  letGo(state);
  assert.doesNotMatch(state.hint, /choose/);
});

test('a card builds once and is put down; Shift holds on to it', () => {
  const state = newGame('test');
  state.brass = 10_000;
  const [a, b, c] = fieldOf(state.yard).plots();
  choose(state, 'shoe');
  tapCell(state, a, false);
  assert.equal(state.placing, null);
  tapCell(state, b, false);
  assert.equal(state.machines.length, 1, 'the next tap only picks a square');
  letGo(state);

  choose(state, 'shoe');
  tapCell(state, b, false, true);
  assert.equal(state.placing, 'shoe');
  tapCell(state, c, false);
  assert.equal(state.machines.length, 3);
  assert.equal(state.placing, null);
  tapCell(state, a, false);
  assert.equal(state.inspecting, state.machines[0].id, 'and tapping a machine looks at it again');
});

test('a card stays in hand when there is not brass enough to place it', () => {
  const state = newGame('test');
  state.brass = 0;
  choose(state, 'shoe');
  tapCell(state, fieldOf(state.yard).plots()[0], false);
  assert.equal(state.placing, 'shoe');
  choose(state, 'shoe');
  assert.equal(state.placing, null);
});

test('a paused yard stands still, pays no early call, and can still be worked on', () => {
  const state = newGame('test');
  state.brass = 10_000;
  const [a, b] = fieldOf(state.yard).plots();
  assert.ok(build(state, a, 'shoe'));
  assert.ok(sendWave(state));
  for (let i = 0; i < 3000 && state.sinceOut === null; i += 1) step(state, 1 / 30);
  assert.ok(canSend(state));
  const bonus = earlyBonus(state);
  state.paused = true;
  const before = JSON.stringify(state);
  for (let i = 0; i < 3000; i += 1) step(state, 1 / 30);
  assert.equal(JSON.stringify(state), before);
  assert.equal(sendWave(state), false);
  assert.equal(earlyBonus(state), bonus);
  const [m] = state.machines;
  assert.ok(build(state, b, 'shoe'));
  assert.ok(upgrade(state, m.id));
  assert.ok(setAim(state, m.id, wordsOf(m).aims[1]));
  state.paused = false;
  assert.ok(sendWave(state));
});
