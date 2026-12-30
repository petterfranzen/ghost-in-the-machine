// The harder settings. Level 1 is the glasshouse as it came and must stay
// exactly as it was; each level above it adds one rule of its own, and each
// glasshouse climbs a ladder of its own. Old saves are level 1 runs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LAST_DAY, SEASON_DAYS } from '../src/calendar.ts';
import { bareFrost, BLOOM_GOAL, choose, deliver, deliveryBloom, endDay, fillOrder, frostAhead, FROST_MAX, GALE_JUMP_PER_BLIGHT, galeJump, newRun, orderBloom, playsLeft, playsPerDay, stoke, today, tonight, walkCost } from '../src/garden.ts';
import type { Run } from '../src/garden.ts';
import { PARTS } from '../src/intro.ts';
import type { StorageLike } from '../src/intro.ts';
import type { SettingId } from '../src/levels.ts';
import { BARE_FROST, LADDERS, PANES_FROST, TURNS_LOSS, levelName, levelNews, levelToTry, levelsOpen, SETTINGS, settingOn, settingsAt, topLevel } from '../src/levels.ts';
import { HOUSE_IDS, HOUSES } from '../src/houses.ts';
import type { HouseId } from '../src/houses.ts';
import { plateSize, renderShell } from '../src/render.ts';
import type { View } from '../src/render.ts';
import { addBest, BEST_KEY, levelFor, loadBest, loadRun, RUN_KEY, saveRun, winsOf, WINS_KEY } from '../src/save.ts';
import { carry, endsTonight, freezesTonight, frostSays, losing, rescue, stoveAlone, tonightAdds, waysToday } from '../src/forecast.ts';
import { inRun, KEYWORDS, levelSheet, orderTip, regularTip, RULES, ruleLines, tipIn } from '../src/glossary.ts';
import { offerOccasions } from '../src/year.ts';
import { emptyLarder, makeOffers, REGULARS } from '../src/orders.ts';
import { mulberry32 } from '../src/rng.ts';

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
  return renderShell({ screen: run.phase, run, sheet: null, toast: null, coach: null, picked: null, selected: null, deckOpen: false, pulse: [], finePointer: true, wide: true, plate: plateSize(1280, 800), ...over });
}



test('the ladders: one step each, level 1 holds none of them, and no ladder repeats a house', () => {
  assert.equal(new Set(Object.values(SETTINGS).map((s) => s.id)).size, Object.keys(SETTINGS).length, 'each id once');
  for (const s of Object.values(SETTINGS)) assert.ok(s.name.length > 3 && s.text.length > 20, s.id);
  const ladders = HOUSE_IDS.map((h) => LADDERS[h].join(','));
  assert.equal(new Set(ladders).size, ladders.length, 'no two glasshouses climb the same ladder');
  for (const house of HOUSE_IDS) {
    const steps = LADDERS[house];
    assert.ok(steps.length >= 3, `${house}: at least three steps`);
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
  // Each glasshouse's own rule is not offered again as a step.
  assert.ok(!LADDERS.sea.includes('salt'), 'the sea wall already has the salt air as its own rule');
  assert.equal(levelName(1), 'The usual setting');
  assert.equal(levelName(4), 'Level 4');
});

const settingOnAtLevel = (house: Run['house'], level: number, id: string): boolean =>
  settingsAt(house, level).some((s) => s.id === id);

test('a win opens exactly one harder step, and never past the glasshouse', () => {
  for (const house of HOUSE_IDS) {
    for (let best = 0; best < topLevel(house); best += 1) assert.equal(levelToTry(house, best), best + 1);
    assert.equal(levelToTry(house, 99), topLevel(house));
  }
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
  delete old.lastServed;
  store.data.set(RUN_KEY, JSON.stringify(old));
  assert.equal((loadRun(store) as Run).level, 1, 'an old save is played at the glasshouse as it came');
  assert.equal((loadRun(store) as Run).lastServed, null);
  store.data.set(RUN_KEY, JSON.stringify({ ...old, lastServed: 'milkman' }));
  assert.equal(loadRun(store), null, 'a regular nobody knows');
  // A level this glasshouse no longer has (a ladder has changed) is trimmed to
  // its hardest, never thrown away.
  store.data.set(RUN_KEY, JSON.stringify({ ...old, level: 99 }));
  assert.equal((loadRun(store) as Run).level, topLevel('sea'), 'past the top reads as the top');
  for (const bad of [0, -1, 2.5, 'two', null]) {
    store.data.set(RUN_KEY, JSON.stringify({ ...old, level: bad }));
    assert.equal(loadRun(store), null, `level ${bad}`);
  }
});

// The level at which a glasshouse first has a rule.
const levelWith = (house: Run['house'], id: SettingId): number => { const i = LADDERS[house].indexOf(id); assert.ok(i >= 0, `${house} has ${id}`); return i + 2; };
const stocked = (run: Run): Run => { run.larder = { grain: 99, flour: 99, herbs: 99, dried: 99, blooms: 99, pressed: 99 }; return run; };

test('salt in the air: fresh goods spoil at the end of the Thaw and halfway through High summer, from that level on', () => {
  const at = levelWith('walled', 'salt');
  const spoil = (level: number, house: Run['house']): number => {
    const run = fresh(3, house, level);
    run.larder.grain = 4;
    advanceTo(run, SEASON_DAYS.thaw);
    return run.larder.grain;
  };
  assert.equal(spoil(1, 'sea'), 0, 'the sea wall has always done this');
  assert.equal(spoil(1, 'walled'), 4, 'and the walled garden never did');
  assert.equal(spoil(at - 1, 'walled'), 4, 'nor at the level below');
  assert.equal(spoil(at, 'walled'), 0);
  const run = fresh(3, 'walled', at);
  run.frost = -1000;
  run.larder.herbs = 4;
  advanceTo(run, SEASON_DAYS.thaw - 1);
  assert.partialDeepStrictEqual(tonight(run), { rots: [], spoils: 4 }, 'the evening before says so');

  // And once more halfway through High summer, which the sea wall never does.
  const half = SEASON_DAYS.thaw + SEASON_DAYS.summer / 2;
  for (const [house, level, keeps] of [['walled', at, false], ['walled', at - 1, true], ['sea', topLevel('sea'), true]] as [Run['house'], number, boolean][]) {
    const r = fresh(3, house, level);
    r.frost = -1000;
    advanceTo(r, half - 1);
    r.larder.herbs = 4;
    assert.equal(tonight(r).spoils, keeps ? 0 : 4, `${house} ${level} says so`);
    advanceTo(r, half);
    assert.equal(r.larder.herbs, keeps ? 4 : 0, `${house} ${level}`);
  }
});

test('the long walk: every delivery takes a play, and a year is not offered muddy lanes on top', () => {
  const at = levelWith('ruin', 'longwalk');
  const spent = (level: number): number => {
    const run = stocked(fresh(11, 'ruin', level));
    const ids = Object.values(run.offers).flat().map((o) => o.id).slice(0, 2);
    assert.ok(ids.every((id) => fillOrder(run, id)));
    const before = playsLeft(run);
    assert.ok(deliver(run, ids[0]) && deliver(run, ids[1]));
    return before - playsLeft(run);
  };
  assert.equal(spent(1), 1, 'one walk carries the basket');
  assert.equal(spent(at), 2);
  // Muddy lanes would then change nothing, so that year is never on offer.
  const mud = (had: string[]): boolean => Array.from({ length: 200 }, (_, i) => offerOccasions(2, [], [], had as never, mulberry32(i))).flat().some((o) => o.rule === 'mud');
  assert.equal(mud([]), true);
  assert.equal(mud(['mud']), false);
  for (let seed = 0; seed < 60; seed += 1) {
    const run = newRun(seed, 'ruin', at);
    while (run.day < 3 && run.phase === 'play') { for (const c of run.pending) if (c.kind === 'occasion') assert.ok(c.options.every((o) => o.rule !== 'mud'), `seed ${seed}`); while (run.pending.length) choose(run, 0); endDay(run); }
  }
});

test('fair shares: the second order in a row for one regular earns less, and the page says how much', () => {
  const run = stocked(fresh(9, 'walled', levelWith('walled', 'turns')));
  const [a, b] = run.offers.baker;
  const other = run.offers.florist[0];
  assert.ok([a, b, other].every((o) => fillOrder(run, o.id)));
  const held = (id: number): Run['held'][number] => run.held.find((o) => o.id === id) as Run['held'][number];
  assert.equal(deliveryBloom(run, held(a.id)), a.bloom, 'the first of a run pays in full');
  assert.ok(deliver(run, a.id));
  assert.equal(deliveryBloom(run, held(b.id)), b.bloom - TURNS_LOSS);
  assert.equal(deliveryBloom(run, held(other.id)), other.bloom);
  assert.ok(draw(run).includes(`deliver for ${b.bloom - TURNS_LOSS} Bloom`), 'the basket shows what it would really pay');
  assert.ok(draw(run).includes('served last'), 'and whose turn it is not');
  const before = run.bloom;
  assert.ok(deliver(run, b.id));
  assert.equal(run.bloom - before, b.bloom - TURNS_LOSS, 'and pays that');
  const plain = stocked(fresh(9));
  plain.lastServed = 'baker';
  assert.equal(orderBloom(plain, plain.offers.baker[0]), plain.offers.baker[0].bloom, 'level 1 has no such rule');
  const offer = fresh(9, 'walled', 2);
  offer.lastServed = 'baker';
  assert.ok(draw(offer).includes(`for ${offer.offers.baker[0].bloom - TURNS_LOSS} Bloom`), 'an order on offer shows it too');
});

test('loose panes and bare beds: the Gale takes what the page said it would', () => {
  const at = topLevel('walled');
  const run = fresh(4, 'walled', at);
  run.blight = 2;
  run.planters.forEach((p, i) => { p.crop = i ? 'rye' : null; p.growth = 0; });
  const plain = fresh(4);
  plain.blight = 2;
  assert.equal(galeJump(plain), 9 + 2 * GALE_JUMP_PER_BLIGHT);
  assert.equal(bareFrost(run), BARE_FROST);
  assert.equal(galeJump(run), 9 + 2 * PANES_FROST + BARE_FROST);
  run.frost = -100;
  advanceTo(run, SEASON_DAYS.thaw + SEASON_DAYS.summer - 1);
  run.planters.forEach((p, i) => { p.crop = i ? 'rye' : null; p.growth = 0; });
  run.larder = { grain: 0, flour: 0, herbs: 0, dried: 0, blooms: 0, pressed: 0 };
  run.blight = 2;
  assert.ok(draw(run).replaceAll('\u00a0', ' ').includes(`Gale tonight: bare beds +${BARE_FROST} Frost, 2 wither.`), 'the last evening warns');
  run.blight = 0;
  assert.ok(draw(run).replaceAll('\u00a0', ' ').includes(`Gale tonight: empty planters add ${BARE_FROST} Frost.`), 'alone, in words');
  run.blight = 2;
  const jump = galeJump(run);
  endDay(run);
  assert.ok(run.notes.some((n) => n.includes(`Frost +${jump}, ${BARE_FROST} of it through empty planters`)), run.notes.join(' '));
});

test('the best level won is kept per glasshouse, and opens the next one', () => {
  const store = shelf();
  assert.deepEqual(loadBest(store), {});
  assert.deepEqual(loadBest(null), {});
  assert.deepEqual(addBest(store, {}, 'walled', 2), { walled: 2 });
  assert.deepEqual(addBest(store, {}, 'walled', 1), { walled: 2 }, 'a level already beaten is not a step back');
  assert.deepEqual(addBest(store, {}, 'north', 3), { walled: 2, north: 3 });
  assert.deepEqual(addBest(store, {}, 'walled', 99), { walled: topLevel('walled'), north: 3 }, 'and nothing above the glasshouse is kept');
  store.data.clear();
  store.data.set(BEST_KEY, '{"walled":0,"north":"x","sea":99,"ruin":2}');
  assert.deepEqual(loadBest(store), { sea: topLevel('sea'), ruin: 2 });
  store.data.set(BEST_KEY, '[]');
  assert.deepEqual(loadBest(store), {});
});

test('one account of what is won: an old win, a new one and another tab all read the same everywhere', () => {
  const store = shelf();
  store.data.set(WINS_KEY, '["walled","north"]'); // won before there were levels
  const best = loadBest(store);
  assert.deepEqual(best, { walled: 1, north: 1 }, 'an old win is a win at level 1');
  // What the start page offers is what the button starts, for every record.
  for (const b of [{}, best, { walled: 3 }, { walled: topLevel('walled'), sea: 2 }]) for (const house of HOUSE_IDS) {
    const html = draw(newRun(1), { screen: 'start', house, best: b });
    const picked = [...html.matchAll(/data-level="(\d+)" aria-pressed="true"/g)].map((m) => Number(m[1]));
    assert.deepEqual(picked, levelFor(house, b) > 1 ? [levelFor(house, b)] : [], `${house} ${JSON.stringify(b)}`);
    assert.equal((html.match(/data-level=/g) ?? []).length, levelFor(house, b) > 1 ? levelFor(house, b) : 0);
    if (winsOf(b).includes(house)) assert.ok(html.includes(`Level ${levelFor(house, b)} · best ${b[house as keyof typeof b]}`));
  }
  assert.deepEqual(addBest(store, best, 'walled', 2), { walled: 2, north: 1 }, 'the old win is carried over');
  assert.deepEqual(loadBest(store), { walled: 2, north: 1 });
  assert.deepEqual(addBest(null, { sea: 2 }, 'sea', 3), { sea: 3 }, 'and a refused storage still remembers for the visit');
  // A best with no win beside it is a win all the same: the two can never disagree.
  store.data.set(WINS_KEY, '[]');
  assert.deepEqual(winsOf(loadBest(store)), ['walled', 'north']);
});

test('the pages show the setting: what a glasshouse opens at, what a win unlocks, and what is in force', () => {
  const start = draw(newRun(4), { screen: 'start', house: 'walled', best: { walled: 2 }, plate: plateSize(390, 844), wide: false });
  assert.ok(start.includes('Level 3 · best 2'), 'the pick says where it stands');
  assert.ok(start.includes('data-level="3"') && start.includes('data-level="1"'), 'and every level won is there to pick');
  assert.ok(start.includes(levelNews('walled', 3)) && !start.includes(levelNews('walled', 2)), 'the picked level reads out its newest rule');
  assert.ok(start.includes('data-level-rules') && start.includes('Read all 2 rules'), 'and offers the rest');
  for (const house of HOUSE_IDS) for (let level = 1; level <= topLevel(house); level += 1) {
    const page = draw(newRun(4), { screen: 'start', house, best: { [house]: topLevel(house) }, level });
    assert.equal(page.includes('No special rule'), house === 'walled' && level === 1, `${house} ${level}: only the first level has no special rule`);
    assert.ok(house === 'walled' || page.includes(HOUSES[house].rule), `${house} ${level}: the glasshouse's own rule is told`);
    assert.equal(page.includes('data-level-rules'), level > 2, `${house} ${level}: a button only when there is more to read`);
    const all = levelSheet(house, level);
    assert.deepEqual(all.keywords, settingsAt(house, level).map((s) => [s.name, s.text]), `${house} ${level}: every rule in force is on the sheet`);
  }
  const first = draw(newRun(4), { screen: 'start', house: 'sea', best: {} });
  assert.ok(first.includes('Win 1 more') && !first.includes('best'), 'a glasshouse never won says nothing of levels');
  assert.ok(!first.includes('data-level'), 'and has no level to pick');
  const run = newRun(4, 'walled', 2);
  run.phase = 'won';
  run.bloom = BLOOM_GOAL;
  const end = draw(run, { screen: 'won', best: { walled: 2, sea: 1 } });
  assert.ok(end.includes('Level 3 adds one rule:'), 'the win says what the next setting is');
  assert.ok(end.includes(levelNews('walled', 3)) && end.includes('Try level 3'), 'and offers it');
  run.level = topLevel('walled');
  const top = draw(run, { screen: 'won', best: { walled: topLevel('walled'), sea: 1 } });
  assert.ok(top.includes('Play it again') && !top.includes('adds one rule'), 'the top level has nothing above it');
  const north = newRun(4, 'north', topLevel('north'));
  north.phase = 'won';
  north.bloom = BLOOM_GOAL;
  const short = draw(north, { screen: 'won', best: { north: topLevel('north') } });
  assert.ok(short.includes('Play it again'), 'each glasshouse has its own top level');
});

test('a level in force can be read during the run, from the rules page and the plan', () => {
  const run = fresh(4, 'walled', 4);
  const rules = draw(run, { rulesOpen: true });
  assert.ok(draw(run).includes('data-help') && draw(run).includes('data-plan'), 'both open from the page itself');
  assert.ok(rules.includes('Level 4 in the walled garden'), 'the rules page heads with the level');
  for (const step of settingsAt('walled', 4)) assert.ok(rules.includes(step.text), `${step.id} is on the page`);
  const planned = fresh(4, 'walled', 4);
  planned.years[0].rule = 'mud';            // the plan reads the year's own rule
  const plan = draw(planned, { planOpen: true });
  assert.ok(plan.includes('Level 4') && settingsAt('walled', 4).every((x) => plan.includes(x.text)), 'the three years say the same');
  const plain = draw(fresh(4, 'walled', 1), { rulesOpen: true });
  assert.ok(!plain.includes('in the walled garden'), 'level 1 has no level page');
});

test('the first-time notes tell the spoiling of the house and level being played', () => {
  const note = PARTS.find((p) => p.id === 'village')?.step?.body as string;
  const at = (house: HouseId, level: number): string => inRun(note, { house, level });
  assert.equal(at('walled', 1), note);
  assert.ok(at('walled', topLevel('walled')).includes('spoil when the Thaw ends, halfway through High summer and when a Gale comes'));
  assert.ok(at('sea', 1).includes('spoil when the Thaw ends and when a Gale comes'));
});

test('nothing on the page goes on saying what a level has changed', () => {
  const top = { house: 'walled', level: topLevel('walled') } as const;
  const run = newRun(1, top.house, top.level);
  const all = [...Object.values(KEYWORDS), ...ruleLines(newRun(1)).map(([, d]) => d), regularTip('baker').body].map((t) => inRun(t, top)).join('\n');
  assert.ok(!all.includes('for nothing'), 'no free walk');
  assert.ok(!all.includes(`adds ${GALE_JUMP_PER_BLIGHT} Frost`) && !all.includes(`plus ${GALE_JUMP_PER_BLIGHT} per Blight`));
  assert.ok(all.includes(`adds ${PANES_FROST} Frost`) && all.includes(`plus ${PANES_FROST} per Blight`) && all.includes(`Every empty planter adds ${BARE_FROST} more`));
  assert.ok(all.includes('Every delivery is a walk of its own') && all.includes('when the Thaw ends, halfway through High summer and when a Gale comes'));
  assert.ok(all.includes(`earns ${TURNS_LOSS} less Bloom`) && !all.includes('spoil when a Gale comes.'));
  assert.deepEqual(ruleLines(newRun(1)), RULES, 'level 1 reads as it always did');
  assert.notDeepEqual(ruleLines(run), RULES);
  const o = run.offers.baker[0];
  const [, walk] = (tipIn(orderTip(o, false), run).keywords ?? []).find(([k]) => k === 'Walk') as [string, string];
  assert.ok(walk.startsWith('Every delivery'), 'the words under a tip follow too');
  assert.deepEqual(tipIn(orderTip(o, false), newRun(1)), orderTip(o, false));
});

// High summer of year 1 under fair skies, with these Blooms in the basket.
function summer(frost: number, blight: number, blooms: number[], day = SEASON_DAYS.thaw + 3): Run {
  const run = fresh(5);
  advanceTo(run, day);
  run.weather.fill('fair', 0, SEASON_DAYS.thaw + SEASON_DAYS.summer);
  Object.assign(run, { frost, blight, bloom: 20, plays: 0 });
  const who = ['baker', 'florist', 'apothecary'] as const;
  run.held = blooms.map((bloom, i) => ({ id: 900 + i, regular: who[i % 3], wants: { grain: 3 }, bloom, filledDay: run.day }));
  return run;
}

test('the Frost gauge: what it says about the basket, case by case', () => {
  const says = (frost: number, blight: number, blooms: number[]): string => frostSays(summer(frost, blight, blooms)).text;
  assert.equal(says(4, 0, []), '25 after the Gale');
  // The stove alone would do, and further on it would not: how long there is.
  assert.equal(says(12, 0, []), '33, or 21 with the stove');
  assert.equal(says(22, 0, []), '43 unless you do more');
  assert.match(frostSays(summer(22, 0, [])).how, /There are \d+ days, today included, before the Gale lands\. It takes new deliveries, the stove/);
  // Safe as it is, and lost if the basket goes: nothing to take off, three more Blight.
  assert.equal(says(0, 1, [3, 3, 3]), '24, but 33 if you deliver');
  assert.equal(frostSays(summer(0, 1, [3, 3, 3])).fatal, false);
  // The whole basket is safe and one order out of it is not: say so.
  const lean = summer(0, 0, [0, 14]);
  lean.frost = 28 - (frostSays(summer(0, 0, [])).ahead as number);
  const part = frostSays(lean);
  assert.equal(part.text, `28, but ${28 + GALE_JUMP_PER_BLIGHT} after one order`);
  assert.match(part.how, /Delivering only .+’s order for 3 grain would make it \d+, and 30 loses the run/);
  assert.equal(carry(lean, lean.held).lost, false);
  // A basket that saves the run, and the number it really gives.
  const save = summer(12, 0, [12]);
  assert.equal(frostSays(save).text, `33, or ${33 - 12 + GALE_JUMP_PER_BLIGHT} if you deliver`);
  assert.equal(frostSays(save).fatal, false);
  assert.ok(draw(save).includes(frostSays(save).text));
  // One order saves it and the whole basket would not, so the order is named.
  const one = frostSays(summer(10, 1, [8, 1, 1]));
  assert.equal(one.text, '34, or 29: see how');
  assert.match(one.how, /Delivering .+’s order for 3 grain today makes it 29\.$/);
  // A basket that cannot help.
  assert.equal(says(2, 6, [1]), '41, or 29 with the stove');
  const hopeless = frostSays(summer(4, 6, [1]));
  assert.equal(hopeless.text, '43 unless you do more');
  assert.equal(hopeless.fatal, true);
  assert.match(hopeless.how, /The basket alone does not save it/);
  // A basket that wins outright.
  const win = summer(20, 3, [10]);
  win.bloom = BLOOM_GOAL - 10;
  assert.equal(frostSays(win).text, 'Deliver the basket to win');
});

// The promise itself: play on from thousands of positions, do exactly what the
// gauge names and nothing else, and the run has to be alive on the other side.
test('the Frost gauge never recommends a losing move', () => {
  let named = 0, warned = 0, inPart = 0, warmed = 0;
  for (let seed = 1; seed <= 3000; seed += 1) {
    const rng = mulberry32(seed);
    const pick = (n: number): number => Math.floor(rng() * n);
    const house = HOUSE_IDS[pick(4)];
    const run = fresh(seed, house, 1 + pick(topLevel(house)));
    run.frost = -1000;
    advanceTo(run, (pick(3) * (SEASON_DAYS.thaw + SEASON_DAYS.summer + SEASON_DAYS.gale)) + SEASON_DAYS.thaw + pick(SEASON_DAYS.summer));
    if (run.phase !== 'play' || today(run).season !== 'summer') continue;
    Object.assign(run, { frost: pick(FROST_MAX), blight: Math.max(run.blightFloor, pick(7)), bloom: pick(BLOOM_GOAL), lastServed: [null, 'baker', 'florist'][pick(3)] });
    const all = Object.values(run.offers).flat();
    run.held = all.slice(0, 1 + pick(3)).map((o) => ({ ...o, bloom: seed > 1500 ? pick(3) * 5 : 2 + pick(14), filledDay: run.day - pick(2) }));
    for (const r of Object.keys(run.offers) as (keyof Run['offers'])[]) run.offers[r] = [];
    const says = frostSays(run);
    const plan = rescue(run);
    const year = today(run).year;
    const on = (r: Run, ids: number[], from: number): Run => {
      const todo = [...ids];
      while (r.phase === 'play' && today(r).year === year) {
        while (r.pending.length) choose(r, r.pending[0].kind === 'draft' ? null : 0);
        while (r.day >= from && todo.length && deliver(r, todo[0])) todo.shift();
        if (r.phase === 'play') endDay(r);
      }
      return r;
    };
    const copy = (): Run => { const { rng: g, ...rest } = run; return { ...structuredClone(rest), rng: mulberry32(g.state()) }; };
    if (says.text.endsWith('with the stove')) {
      warmed += 1;
      const r = copy();
      while (r.phase === 'play' && today(r).year === year) {
        while (r.pending.length) choose(r, r.pending[0].kind === 'draft' ? null : 0);
        stoke(r);
        endDay(r);
      }
      assert.ok(r.frost < FROST_MAX, `seed ${seed}: "${says.text}" and the stove alone lost the run at ${r.frost}`);
      assert.ok(stoveAlone(run)! < FROST_MAX);
    }
    // Tonight's sum is the night's sum, both ways.
    const night = copy();
    endDay(night);
    assert.equal(freezesTonight(run), night.frost >= FROST_MAX, `seed ${seed}: tonight adds ${tonightAdds(run)} to ${run.frost} and it came to ${night.frost}`);
    if (/ if you deliver$|see how$|to win$/.test(says.text) && !says.text.includes('but')) {
      named += 1;
      assert.ok(plan, `seed ${seed}`);
      const orders = plan.any && plan.orders.length === run.held.length ? [...run.held].reverse() : plan.orders;
      const end = on(copy(), orders.map((o) => o.id), plan.day);
      assert.ok(end.phase === 'won' || (year < 3 && end.phase === 'play') || (year === 3 && end.frost < FROST_MAX), `seed ${seed}: "${says.text}" led to ${end.phase} at ${end.frost}`);
      if (plan.won) assert.equal(end.phase, 'won', `seed ${seed}: a win was promised`);
    } else if (says.text.includes('but')) {
      warned += 1;
      assert.ok(says.ahead !== null && says.ahead < FROST_MAX);
      if (/ after (one order|some orders)$/.test(says.text)) {
        inPart += 1;
        const end = on(copy(), losing(run)?.orders.map((o) => o.id) ?? [], run.day);
        assert.equal(end.phase, 'lost', `seed ${seed}: "${says.text}" and the run lived at ${end.frost}`);
      }
    } else if (says.ahead !== null && says.ahead < FROST_MAX && !says.text.endsWith('to win')) {
      assert.equal(losing(run), null, `seed ${seed}: part of the basket loses the run and "${says.text}" keeps quiet`);
    }
  }
  assert.ok(warmed > 30, `the stove alone was enough in ${warmed}`);
  assert.ok(named > 100, `the gauge named a delivery in ${named} positions`);
  assert.ok(warned > 10, `and warned against one in ${warned}`);
  assert.ok(inPart > 0, 'and at least once against a part of the basket');
});

test('fair shares never makes an order pay less than nothing', () => {
  let least = Infinity;
  for (let seed = 0; seed < 400; seed += 1) for (const regular of REGULARS) for (const year of [1, 2, 3]) {
    for (const order of makeOffers(regular, year, mulberry32(seed), 1)) least = Math.min(least, order.bloom);
  }
  assert.ok(least >= TURNS_LOSS, `the smallest order pays ${least}, fair shares takes ${TURNS_LOSS}`);
  // And should an order ever be smaller than that, it pays 0 and warms nothing.
  const run = fresh(7, 'walled', 2);
  run.lastServed = 'baker';
  run.frost = 10;
  const small = { id: 1, regular: 'baker' as const, wants: { grain: 1 }, bloom: 2, filledDay: run.day };
  assert.equal(orderBloom(run, small), 0);
  assert.equal(deliveryBloom(run, small), 0);
  run.held.push(small);
  const { bloom } = run;
  assert.ok(deliver(run, 1));
  assert.equal(run.bloom, bloom);
  assert.equal(run.frost, 10);
});

test('the evening that ends a run: said beforehand, with what one move would still do', () => {
  const run = summer(29, 0, [12]);
  assert.ok(freezesTonight(run) && endsTonight(run));
  assert.match(frostSays(run).text, /tonight ends the run/);
  assert.match(draw(run), /at 30 the run is lost/);
  const ways = waysToday(run).map((w) => w.what);
  assert.ok(ways.some((w) => w.startsWith('deliver ')) && ways.includes('light the stove'), ways.join());
  const before = JSON.stringify({ ...run, rng: 0 });
  waysToday(run);
  assert.equal(JSON.stringify({ ...run, rng: 0 }), before, 'looking changes nothing');
  assert.match(frostSays(run).how, /Today you can still deliver .+ or light the stove/);
  // Nothing left to do: it says so and names nothing.
  const spent = summer(29, 0, []);
  spent.plays = playsPerDay(spent);
  spent.offers = { baker: [], apothecary: [], florist: [] };
  assert.deepEqual(waysToday(spent), []);
  assert.doesNotMatch(frostSays(spent).how, /can still/);
  // A crop to pick first, and only then an order to fill: two moves are named as two.
  const two = summer(29, 0, []);
  Object.assign(two, { hand: [], larder: emptyLarder(), stokedDay: two.day, years: [], planters: [{ ...two.planters[0], crop: 'sage', growth: 9 }] });
  two.offers = { baker: [], apothecary: [{ id: 902, regular: 'apothecary', wants: { herbs: 2 }, bloom: 12 }], florist: [] };
  assert.match(waysToday(two).map((w) => w.what).join(), /^pick the Sage, then fill and deliver .+ order$/);
  // On the last day only a win counts.
  const last = summer(5, 0, [12]);
  Object.assign(last, { day: LAST_DAY, bloom: BLOOM_GOAL - 40 });
  assert.ok(endsTonight(last) && !freezesTonight(last));
  assert.deepEqual(waysToday(last), []);
  last.bloom = BLOOM_GOAL - 12;
  assert.deepEqual(waysToday(last).map((w) => w.won), [true]);
});
