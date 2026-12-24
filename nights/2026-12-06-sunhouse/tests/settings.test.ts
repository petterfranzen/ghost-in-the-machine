// The harder settings. Level 1 is the glasshouse as it came and must stay
// exactly as it was; each level above it adds one rule of its own, and each
// glasshouse climbs a ladder of its own. Old saves are level 1 runs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SEASON_DAYS } from '../src/calendar.ts';
import { basketCap, basketFull, BLOOM_GOAL, canStoke, choose, deliver, deliveryBloom, endDay, fillOrder, frostAhead, FROST_MAX, GALE_JUMP_PER_BLIGHT, newRun, playsLeft, tonight, walkCost } from '../src/garden.ts';
import type { Run } from '../src/garden.ts';
import type { StorageLike } from '../src/intro.ts';
import { LADDERS, levelName, levelNews, levelToTry, levelsOpen, SETTINGS, settingOn, settingsAt, topLevel } from '../src/levels.ts';
import { HOUSE_IDS } from '../src/houses.ts';
import { plateSize, renderShell } from '../src/render.ts';
import type { View } from '../src/render.ts';
import { addBest, BEST_KEY, loadBest, loadRun, RUN_KEY, saveRun } from '../src/save.ts';

// A run on its first morning with the year's occasion taken on and the crop on
// the bench away, so the tests start plain. `level` is the setting it opens at.
function fresh(seed = 7, house: Run['house'] = 'walled', level = 1): Run {
  const run = newRun(seed, house, level);
  run.years.push({ id: 'oven', wants: { flour: 5 }, rule: 'none', prize: 'bees', bloom: 10, year: 1, given: {}, state: 'open' });
  run.planters[1] = { ...run.planters[1], crop: null, growth: 0 };
  return run;
}

// Advance to the morning of `day`, skipping every choice.
function advanceTo(run: Run, day: number): void {
  while (run.day < day && run.phase === 'play') {
    while (run.pending.length) choose(run, run.pending[0].kind === 'draft' ? null : 0);
    endDay(run);
  }
  while (run.pending.length) choose(run, run.pending[0].kind === 'draft' ? null : 0);
}

const shelf = (): StorageLike & { data: Map<string, string> } => {
  const data = new Map<string, string>();
  return { data, getItem: (k) => data.get(k) ?? null, setItem: (k, v) => { data.set(k, v); } };
};

function draw(run: Run, over: Partial<View> = {}): string {
  return renderShell({ screen: run.phase, run, sheet: null, toast: null, coach: null, selected: null, deckOpen: false, pulse: [], finePointer: true, wide: true, plate: plateSize(1280, 800), wins: [], ...over });
}

// What the rules say each step does, in the order a glasshouse meets them.
const stepsOf = (house: Run['house']): string[] => LADDERS[house].map((id) => SETTINGS[id].text);

test('the ladders: one step each, level 1 holds none of them, and no ladder repeats a house', () => {
  assert.equal(new Set(Object.values(SETTINGS).map((s) => s.id)).size, Object.keys(SETTINGS).length, 'each id once');
  for (const s of Object.values(SETTINGS)) assert.ok(s.name.length > 3 && s.text.length > 20, s.id);
  const ladders = HOUSE_IDS.map((h) => LADDERS[h].join(','));
  assert.equal(new Set(ladders).size, ladders.length, 'no two glasshouses climb the same ladder');
  for (const house of HOUSE_IDS) {
    const steps = LADDERS[house];
    assert.ok(steps.length >= 3 && steps.length <= 4, `${house}: three or four steps`);
    assert.equal(new Set(steps).size, steps.length, `${house}: no step twice`);
    assert.equal(topLevel(house), steps.length + 1);
    assert.deepEqual(settingsAt(house, 1), [], `${house}: level 1 is the glasshouse as it came`);
    assert.deepEqual(settingsAt(house, topLevel(house)).map((s) => s.id), steps, `${house}: the top carries every step`);
    assert.deepEqual(settingsAt(house, 99).map((s) => s.id), steps, 'and nothing beyond it');
    assert.equal(levelNews(house, 1), '');
    for (let level = 2; level <= topLevel(house); level += 1) assert.equal(levelNews(house, level), SETTINGS[steps[level - 2]].text);
    steps.forEach((id, i) => assert.equal(settingOnAtLevel(house, i + 2, id), true, `${house}: ${id} at level ${i + 2}`));
    assert.equal(settingOn({ house, level: 1 }, steps[0]), false, 'a level 1 run has none of them');
  }
  // Each glasshouse's own rule is not offered again as a step, and no step takes
  // away the thing that house cannot do without.
  assert.ok(!LADDERS.sea.includes('salt'), 'the sea wall already has the salt air as its own rule');
  assert.ok(!LADDERS.north.includes('nofuel'), 'the north slope needs its stove on the long nights');
  assert.ok(!LADDERS.ruin.includes('nofuel'), 'and the ruin has three planters already');
  assert.equal(levelName(1), 'The usual setting');
  assert.equal(levelName(4), 'Level 4');
});

const settingOnAtLevel = (house: Run['house'], level: number, id: string): boolean =>
  settingsAt(house, level).some((s) => s.id === id);

test('a win opens exactly one harder step, and never past the glasshouse', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 99].map((n) => levelToTry('walled', n)), [1, 2, 3, 4, 5, 5]);
  assert.deepEqual([0, 2, 3, 9].map((n) => levelToTry('north', n)), [1, 3, 4, 4]);
  assert.deepEqual(levelsOpen('sea', 0), [1]);
  assert.deepEqual(levelsOpen('sea', 1), [1, 2]);
  assert.deepEqual(levelsOpen('walled', 3), [1, 2, 3, 4]);
});

test('a run opens at level 1 unless it is told otherwise, and an old save is a level 1 run', () => {
  assert.deepEqual({ ...newRun(5), rng: null }, { ...newRun(5, 'walled', 1), rng: null });
  const store = shelf();
  const run = newRun(21, 'sea', 3);
  saveRun(store, run);
  const back = loadRun(store) as Run;
  assert.equal(back.level, 3);
  const on = (r: Run): void => { for (let d = 0; d < 6; d += 1) { while (r.pending.length) choose(r, 0); endDay(r); } };
  on(run);
  on(back);
  assert.deepEqual({ ...back, rng: null }, { ...run, rng: null }, 'a harder run carries on exactly as it would have');
  // The save an older build wrote has no level in it at all.
  const old = JSON.parse(store.data.get(RUN_KEY) as string) as Record<string, unknown>;
  delete old.level;
  store.data.set(RUN_KEY, JSON.stringify(old));
  assert.equal((loadRun(store) as Run).level, 1, 'an old save is played at the glasshouse as it came');
  // A level this glasshouse no longer has (a ladder has changed) is trimmed to
  // its hardest, never thrown away.
  store.data.set(RUN_KEY, JSON.stringify({ ...old, level: 99 }));
  assert.equal((loadRun(store) as Run).level, topLevel('sea'), 'past the top reads as the top');
  for (const bad of [0, -1, 2.5, 'two', null]) {
    store.data.set(RUN_KEY, JSON.stringify({ ...old, level: bad }));
    assert.equal(loadRun(store), null, `level ${bad}`);
  }
});

test('salt in the air: the walled garden at level 3 spoils fresh goods at the turn of a season', () => {
  const spoil = (level: number, house: Run['house']): number => {
    const run = fresh(3, house, level);
    run.larder.grain = 4;
    advanceTo(run, SEASON_DAYS.thaw);
    return run.larder.grain;
  };
  assert.equal(spoil(1, 'sea'), 0, 'the sea wall has always done this');
  assert.equal(spoil(1, 'walled'), 4, 'and the walled garden never did');
  assert.equal(spoil(2, 'walled'), 4, 'nor at the level below');
  assert.equal(spoil(3, 'walled'), 0, 'at level 3 it does too');
  assert.equal(spoil(2, 'sea'), 0, 'the sea wall is not offered its own rule again');
  const run = fresh(3, 'walled', 3);
  run.frost = -1000;
  run.larder.herbs = 4;
  advanceTo(run, SEASON_DAYS.thaw - 1);
  assert.deepEqual(tonight(run), { rots: [], spoils: 4 }, 'the evening before says so');
});

test('no fuel: the stove will not light, and only where it can be spared', () => {
  const warm = (house: Run['house'], level: number): boolean => { const run = fresh(2, house, level); run.frost = 5; return canStoke(run); };
  assert.equal(warm('walled', 1), true);
  assert.equal(warm('walled', 4), true);
  assert.equal(warm('walled', topLevel('walled')), false, 'the walled garden ends without it');
  for (let level = 1; level <= topLevel('north'); level += 1) assert.equal(warm('north', level), true, `the north slope keeps its stove at level ${level}`);
  for (let level = 1; level <= topLevel('ruin'); level += 1) assert.equal(warm('ruin', level), true, `and so does the ruin at level ${level}`);
});

test('the long walk: the rest of the basket goes for nothing until that step', () => {
  const carry = (house: Run['house'], level: number): number => {
    const run = fresh(11, house, level);
    run.larder = { grain: 99, flour: 99, herbs: 99, dried: 99, blooms: 99, pressed: 99 };
    const bakery = run.house === 'sea' ? run.offers.florist : run.offers.baker;
    const ids = bakery.map((o) => o.id).filter((id) => fillOrder(run, id));
    assert.ok(ids.length >= 2, 'two orders to carry');
    const before = playsLeft(run);
    assert.ok(deliver(run, ids[0]) && deliver(run, ids[1]));
    return before - playsLeft(run);
  };
  const run = fresh(11, 'walled', 1);
  run.walkedDay = run.day;
  assert.equal(walkCost(run), 0, 'the first walk is a play, the rest is not');
  const long = fresh(11, 'walled', 2);
  long.walkedDay = long.day;
  assert.equal(walkCost(long), 1, 'at level 2 every delivery is its own walk');
  assert.equal(carry('walled', 1), 1);
  assert.equal(carry('walled', 2), 2);
});

test('one order at a time: the basket takes a single order', () => {
  const run = fresh(9, 'sea', 2);            // the sea wall's first step
  assert.equal(basketCap(run), 1);
  run.larder = { grain: 99, flour: 99, herbs: 99, dried: 99, blooms: 99, pressed: 99 };
  const ids = run.offers.florist.map((o) => o.id);
  assert.ok(ids.length >= 2, 'two orders on offer');
  assert.equal(fillOrder(run, ids[0]), true);
  assert.equal(basketFull(run), true, 'one is a full basket');
  assert.equal(fillOrder(run, ids[1]), false, 'and the second will not go in');
  assert.equal(basketCap(fresh(9, 'walled', 1)), 3, 'level 1 keeps the roomy basket');
  assert.ok(draw(run).includes('1 of 1'), 'and the basket says so');
});

test('the levels stack: the top level carries every rule', () => {
  const run = fresh(2, 'walled', topLevel('walled'));
  run.frost = 5;
  assert.equal(canStoke(run), false);
  run.walkedDay = run.day;
  assert.equal(walkCost(run), 1);
  assert.equal(basketCap(run), 1);
  run.larder.grain = 4;
  advanceTo(run, SEASON_DAYS.thaw);
  assert.equal(run.larder.grain, 0);
});

test('the best level won is kept per glasshouse, and opens the next one', () => {
  const store = shelf();
  assert.deepEqual(loadBest(store), {});
  assert.deepEqual(loadBest(null), {});
  assert.deepEqual(addBest(store, 'walled', 2), { walled: 2 });
  assert.deepEqual(addBest(store, 'walled', 1), { walled: 2 }, 'a level already beaten is not a step back');
  assert.deepEqual(addBest(store, 'north', 3), { walled: 2, north: 3 });
  assert.deepEqual(addBest(store, 'walled', 99), { walled: topLevel('walled'), north: 3 }, 'and nothing above the glasshouse is kept');
  store.data.set(BEST_KEY, '{"walled":0,"north":"x","sea":99,"ruin":2}');
  assert.deepEqual(loadBest(store), { sea: topLevel('sea'), ruin: 2 });
  store.data.set(BEST_KEY, '[]');
  assert.deepEqual(loadBest(store), {});
});

test('the pages show the setting: what a glasshouse opens at, what a win unlocks, and what is in force', () => {
  const start = draw(newRun(4), { screen: 'start', house: 'walled', wins: ['walled'], best: { walled: 2 }, plate: plateSize(390, 844), wide: false });
  assert.ok(start.includes('Level 3 · best 2'), 'the pick says where it stands');
  assert.ok(start.includes('data-level="3"') && start.includes('data-level="1"'), 'and every level won is there to pick');
  for (const step of settingsAt('walled', 3)) assert.ok(start.includes(step.name) && start.includes(step.text), `the picked level reads out ${step.id}`);
  assert.ok(start.includes('No special rule'), 'and the house line is still read out');
  const first = draw(newRun(4), { screen: 'start', house: 'sea', wins: [], best: {} });
  assert.ok(first.includes('Win 1 more') && !first.includes('best'), 'a glasshouse never won says nothing of levels');
  assert.ok(!first.includes('data-level'), 'and has no level to pick');
  const run = newRun(4, 'walled', 2);
  run.phase = 'won';
  run.bloom = BLOOM_GOAL;
  const end = draw(run, { screen: 'won', wins: ['walled', 'sea'], best: { walled: 2, sea: 1 } });
  assert.ok(end.includes('Level 3 adds one rule:'), 'the win says what the next setting is');
  assert.ok(end.includes(levelNews('walled', 3)) && end.includes('Try level 3'), 'and offers it');
  run.level = topLevel('walled');
  const top = draw(run, { screen: 'won', wins: ['walled', 'sea'], best: { walled: topLevel('walled'), sea: 1 } });
  assert.ok(top.includes('Play it again') && !top.includes('adds one rule'), 'the top level has nothing above it');
  const north = newRun(4, 'north', topLevel('north'));
  north.phase = 'won';
  north.bloom = BLOOM_GOAL;
  const short = draw(north, { screen: 'won', wins: ['walled', 'north'], best: { north: topLevel('north') } });
  assert.ok(short.includes('Play it again'), 'each glasshouse has its own top level');
});

test('a level in force can be read during the run, from the rules page and the plan', () => {
  const run = fresh(4, 'walled', 4);
  const rules = draw(run, { rulesOpen: true });
  assert.ok(rules.includes('Level 4 in the walled garden'), 'the rules page heads with the level');
  for (const step of settingsAt('walled', 4)) assert.ok(rules.includes(step.text), `${step.id} is on the page`);
  assert.ok(rules.includes('room for 1'), 'and the basket is counted as this level counts it');
  const planned = fresh(4, 'walled', 4);
  planned.years[0].rule = 'mud';            // the plan reads the year's own rule
  const plan = draw(planned, { planOpen: true });
  assert.ok(plan.includes('Level 4') && plan.includes(SETTINGS.salt.text), 'the three years say the same');
  const plain = draw(fresh(4, 'walled', 1), { rulesOpen: true });
  assert.ok(!plain.includes('in the walled garden') && !plain.includes('Here the stove will not light'), 'level 1 has no level page');
});

test('the Frost forecast counts what the basket really gives, and the Blight each delivery adds', () => {
  // The run is in High summer, so the year's Gale jump is part of the forecast.
  const summer = (house: Run['house'] = 'walled'): Run => {
    const run = fresh(5, house);
    advanceTo(run, SEASON_DAYS.thaw + 3);
    run.weather.fill('fair');
    return run;
  };
  const hold = (run: Run, bloom: number): void => {
    run.held = [{ id: 900, regular: 'baker', wants: { grain: 3 }, bloom, filledDay: run.day }];
  };
  // Frost already 0: delivering can take nothing off, and each order adds a
  // Blight, which lifts the Gale's jump. The number must go up, not down.
  const dry = summer();
  dry.frost = 0; dry.blight = 3;
  hold(dry, 6);
  const ahead = frostAhead(dry) as number;
  assert.ok(ahead >= FROST_MAX, `a dry basket in High summer reads high (${ahead})`);
  assert.ok(ahead + GALE_JUMP_PER_BLIGHT >= ahead, 'the Blight a delivery adds is counted');
  assert.ok(draw(dry).includes(`${ahead} without delivering`), 'the note does not promise Frost relief there is none of');
  assert.ok(!draw(dry).includes('in the basket'), 'and never offers the basket as a saving');
  // Frost to take off, and a basket worth carrying: the note counts it, and the
  // number it shows is the one the player gets by delivering.
  const full = summer();
  full.frost = 18; full.blight = 0;
  hold(full, 8);
  const high = frostAhead(full) as number;
  const bloom = full.held.reduce((s, o) => s + deliveryBloom(full, o), 0);
  const withBasket = high - Math.min(full.frost, bloom) + full.held.length * GALE_JUMP_PER_BLIGHT;
  assert.ok(withBasket < high, 'the basket is worth carrying');
  if (Math.min(high, withBasket) >= FROST_MAX) assert.ok(draw(full).includes(`${withBasket} if you deliver`), 'the number says what delivering gives');
  else assert.ok(draw(full).includes(`${high} after the Gale`), 'and out of danger it just says where the Gale leaves it');
});
