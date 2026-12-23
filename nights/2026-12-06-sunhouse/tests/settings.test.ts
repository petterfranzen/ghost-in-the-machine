// The harder settings. Level 1 is the glasshouse as it came and must stay
// exactly as it was; each level above it adds one rule of its own. Old saves
// are level 1 runs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SEASON_DAYS } from '../src/calendar.ts';
import { BLOOM_GOAL, canStoke, choose, deliver, endDay, fillOrder, frostAhead, FROST_MAX, newRun, playsLeft, tonight, walkCost } from '../src/garden.ts';
import type { Run } from '../src/garden.ts';
import type { StorageLike } from '../src/intro.ts';
import { levelName, levelNews, levelToTry, settingOn, SETTINGS, TOP_LEVEL } from '../src/levels.ts';
import { plateSize, renderShell } from '../src/render.ts';
import type { View } from '../src/render.ts';
import { addBest, BEST_KEY, loadBest, loadRun, RUN_KEY, saveRun } from '../src/save.ts';
import { playDay } from '../tools/simulate.ts';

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

test('the settings: one step each, and level 1 holds none of them', () => {
  assert.equal(TOP_LEVEL, SETTINGS.length + 1);
  assert.equal(new Set(SETTINGS.map((s) => s.id)).size, SETTINGS.length);
  for (const s of SETTINGS) assert.ok(s.name.length > 3 && s.text.length > 20, s.id);
  for (let level = 1; level <= TOP_LEVEL; level += 1) {
    SETTINGS.forEach((s, i) => assert.equal(settingOn(level, s.id), i < level - 1, `${s.id} at level ${level}`));
    assert.equal(settingOn(level, 'cellar'), false, 'a setting that does not exist is never on');
  }
  assert.equal(levelName(1), 'The usual setting');
  assert.equal(levelNews(1), '');
  for (let level = 2; level <= TOP_LEVEL; level += 1) assert.equal(levelNews(level), SETTINGS[level - 2].text);
  assert.deepEqual([0, 1, 2, TOP_LEVEL - 1, TOP_LEVEL, 99].map(levelToTry), [1, 2, 3, TOP_LEVEL, TOP_LEVEL, TOP_LEVEL]);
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
  for (const bad of [0, -1, TOP_LEVEL + 1, 99, 2.5, 'two', null]) {
    store.data.set(RUN_KEY, JSON.stringify({ ...old, level: bad }));
    assert.equal(loadRun(store), null, `level ${bad}`);
  }
});

test('salt in the air: level 2 spoils fresh goods at the turn of a season, wherever it grows', () => {
  const spoil = (level: number, house: Run['house']): number => {
    const run = fresh(3, house, level);
    run.larder.grain = 4;
    advanceTo(run, SEASON_DAYS.thaw);
    return run.larder.grain;
  };
  assert.equal(spoil(1, 'sea'), 0, 'the sea wall has always done this');
  assert.equal(spoil(1, 'walled'), 4, 'and the walled garden never did');
  assert.equal(spoil(2, 'walled'), 0, 'at level 2 it does too');
  assert.equal(spoil(1, 'north'), 4);
  const run = fresh(3, 'north', 2);
  run.frost = -1000;
  run.larder.herbs = 4;
  advanceTo(run, SEASON_DAYS.thaw - 1);
  assert.deepEqual(tonight(run), { rots: [], spoils: 4 }, 'the evening before says so');
});

test('no fuel: the stove will not light at level 3', () => {
  const warm = (level: number): boolean => { const run = fresh(2, 'north', level); run.frost = 5; return canStoke(run); };
  assert.equal(warm(1), true);
  assert.equal(warm(2), true);
  assert.equal(warm(3), false);
});

test('the long walk: at the top level every delivery is its own walk', () => {
  const spent = (level: number): number => {
    const run = fresh(11, 'walled', level);
    run.larder = { grain: 99, flour: 99, herbs: 99, dried: 99, blooms: 99, pressed: 99 };
    const ids = run.offers.baker.map((o) => o.id).filter((id) => fillOrder(run, id));
    assert.ok(ids.length >= 2, 'two orders to carry');
    const before = playsLeft(run);
    assert.ok(deliver(run, ids[0]) && deliver(run, ids[1]));
    return before - playsLeft(run);
  };
  assert.equal(walkCost(fresh(11, 'north', 2)), 1, 'the first walk is a play');
  const run = fresh(11, 'north', 3);
  run.walkedDay = run.day;
  assert.equal(walkCost(run), 0, 'the rest of the basket goes for nothing');
  const top = fresh(11, 'north', 4);
  top.walkedDay = top.day;
  assert.equal(walkCost(top), 1);
  assert.equal(spent(3), 1);
  assert.equal(spent(4), 2);
});

test('the levels stack: the top level carries every rule', () => {
  const run = fresh(2, 'north', TOP_LEVEL);
  run.frost = 5;
  assert.equal(canStoke(run), false);
  run.walkedDay = run.day;
  assert.equal(walkCost(run), 1);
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
  assert.deepEqual(addBest(store, 'walled', 99), { walled: TOP_LEVEL, north: 3 }, 'and nothing above the top is kept');
  store.data.set(BEST_KEY, '{"walled":0,"north":"x","sea":99,"ruin":2}');
  assert.deepEqual(loadBest(store), { sea: TOP_LEVEL, ruin: 2 });
  store.data.set(BEST_KEY, '[]');
  assert.deepEqual(loadBest(store), {});
  const best = loadBest(store);
  assert.deepEqual([1, 2, 3, TOP_LEVEL].map(levelToTry), [2, 3, 4, TOP_LEVEL], 'a step up, and no further than the top');
});

test('the pages show the setting: what a glasshouse opens at, and what a win unlocks', () => {
  const start = draw(newRun(4), { screen: 'start', house: 'walled', wins: ['walled'], best: { walled: 2 }, plate: plateSize(390, 844), wide: false });
  assert.ok(start.includes('Level 3 · best 2'), 'the pick says where it stands and what taps start');
  const first = draw(newRun(4), { screen: 'start', house: 'sea', wins: [], best: {} });
  assert.ok(first.includes('Win 1 more') && !first.includes('best'), 'a glasshouse never won says nothing of levels');
  const run = newRun(4, 'walled', 2);
  run.phase = 'won';
  run.bloom = BLOOM_GOAL;
  const end = draw(run, { screen: 'won', wins: ['walled', 'sea'], best: { walled: 2, sea: 1 } });
  assert.ok(end.includes('Level 3 adds one rule:'), 'the win says what the next setting is');
  assert.ok(end.includes(levelNews(3)) && end.includes('Try level 3'), 'and offers it');
  run.level = TOP_LEVEL;
  const top = draw(run, { screen: 'won', wins: ['walled', 'sea'], best: { walled: TOP_LEVEL, sea: 1 } });
  assert.ok(top.includes('Play it again') && !top.includes('adds one rule'), 'the top level has nothing above it');
});

test('the Frost forecast says what it assumes, and counts what the basket would bring', () => {
  let seen = 0;
  for (let seed = 1000; seed < 1040 && seen < 4; seed += 1) {
    const run = newRun(seed, 'walled');
    while (run.phase === 'play') {
      const ahead = frostAhead(run);
      if (ahead !== null && ahead >= FROST_MAX) {
        const html = draw(run);
        assert.ok(!html.includes('Would end the run'), `day ${run.day + 1}: the forecast does not promise the end`);
        assert.ok(html.includes('without more deliveries') || html.includes('in the basket'), `day ${run.day + 1}: it says what the number assumes`);
        seen += 1;
      }
      playDay(run, 'careless');
      if (run.phase !== 'play') break;
      endDay(run);
    }
  }
  assert.ok(seen > 0, 'a careless run does get into danger');
});
