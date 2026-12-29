// The rules: the calendar and forecast, the three bars and how they pull on
// each other, crops and their two uses, processing, orders (fill, hold,
// deliver, the walk), Blight and the Gale, drafts, strains, the year's occasion,
// the stove, the glasshouses, the hedge, the hand, saves, and that a seed
// always plays out the same.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CARDS, cropAs, CROPS, GOODS, PAGES, PROCESS_MAX, STRAIN_AT, strainLoses, STRAINS } from '../src/cards.ts';
import { dayInfo, daysToGale, forecast, LAST_DAY, makeWeather, RUN_DAYS, SEASON_DAYS, YEAR_DAYS } from '../src/calendar.ts';
import {
  BASKET_MAX, BLIGHT_MAX, BLIGHT_SAFE, BLOOM_GOAL, canStoke, choose, clearHedge, cropOf, deliver, endDay, fillOrder, give, giveable, stoke, STOVE_WARMTH, thisYear, today, tonight, walkCost, PACE, SHARP_GALE, FROST_MAX, FROST_PER_DAY,
  frostAhead, frostRelief, GALE_JUMP, GALE_JUMP_PER_BLIGHT, galeJump, growthToday, harvest, harvestYield, HEDGE_FLOOR, HEDGE_GROWTH,
  hedgeCost, HEDGE_YIELD, HEDGE_POLLEN, supply, hedgeStands, hedgeAvailable, isRipe, needsTarget, newRun, planAhead, PLANTERS_MAX, playCard, playsLeft, blockedReason, targetsFor, digging,
} from '../src/garden.ts';
import type { Planter, Run } from '../src/garden.ts';
import { canFill, emptyLarder, makeOffers, missing, orderBloom, REGULARS, REGULAR_INFO } from '../src/orders.ts';
import { goodsText, hedgeAsk } from '../src/glossary.ts';
import { endsTonight, galeTakes, galeWays, stoveAlone } from '../src/forecast.ts';
import { mulberry32 } from '../src/rng.ts';
import { HOUSE_IDS, HOUSES } from '../src/houses.ts';
import type { StorageLike } from '../src/intro.ts';
import { addBest, isOpen, loadBest, loadRun, RUN_KEY, saveRun, winsOf, WINS_KEY } from '../src/save.ts';
import { playDay } from '../tools/simulate.ts';
import { offerOccasions, OCCASIONS, YEAR_RULES } from '../src/year.ts';

// A run on its first morning with the year's occasion already taken on, without
// a rule, and the two crops on the bench taken away, so the tests start plain.
function fresh(seed = 7, house: Run['house'] = 'walled'): Run {
  const run = newRun(seed, house);
  run.years.push({ id: 'oven', wants: { flour: 5 }, rule: 'none', prize: 'bees', bloom: 10, year: 1, given: {}, state: 'open' });
  run.planters[1] = planter(null);
  run.planters[2] = planter(null);
  return run;
}

const planter = (crop: string | null, growth = 0, extra: Partial<Planter> = {}): Planter =>
  ({ crop, growth, mulch: false, cloche: false, fed: 0, hedge: false, last: null, tired: false, straw: false, ...extra });

// Advance to the morning of `day`, skipping every choice.
function advanceTo(run: Run, day: number): void {
  while (run.day < day && run.phase === 'play') {
    while (run.pending.length) choose(run, run.pending[0].kind === 'draft' ? null : 0);
    endDay(run);
  }
  while (run.pending.length) choose(run, run.pending[0].kind === 'draft' ? null : 0);
}

// ---- the calendar and the forecast

test('three years of Thaw, High summer and Gale', () => {
  assert.equal(YEAR_DAYS, SEASON_DAYS.thaw + SEASON_DAYS.summer + SEASON_DAYS.gale);
  assert.equal(RUN_DAYS, 3 * YEAR_DAYS);
  assert.deepEqual(dayInfo(0), { day: 0, year: 1, season: 'thaw', dayOfSeason: 0, seasonLength: SEASON_DAYS.thaw });
  assert.equal(dayInfo(SEASON_DAYS.thaw).season, 'summer');
  assert.equal(dayInfo(SEASON_DAYS.thaw + SEASON_DAYS.summer).season, 'gale');
  assert.deepEqual([dayInfo(YEAR_DAYS).year, dayInfo(YEAR_DAYS).season], [2, 'thaw']);
  assert.deepEqual([dayInfo(RUN_DAYS - 1).year, dayInfo(RUN_DAYS - 1).season], [3, 'gale']);
});

test('the weather comes from the seed: Gales only in the Gale, none outside it', () => {
  assert.deepEqual(makeWeather(42), makeWeather(42));
  assert.notDeepEqual(makeWeather(42), makeWeather(43));
  for (let seed = 0; seed < 50; seed += 1) {
    makeWeather(seed).forEach((w, d) => assert.equal(w === 'gale', dayInfo(d).season === 'gale', `seed ${seed} day ${d}`));
  }
});

test('the almanac strip shows today and three days ahead, and stops at the last day', () => {
  const weather = makeWeather(5);
  const f = forecast(weather, 3);
  assert.deepEqual(f.map((x) => x.day), [3, 4, 5, 6]);
  assert.equal(f[2].info.season, 'summer');
  assert.equal(forecast(weather, RUN_DAYS - 2).length, 2);
  assert.equal(daysToGale(0), SEASON_DAYS.thaw + SEASON_DAYS.summer);
  assert.equal(daysToGale(SEASON_DAYS.thaw + SEASON_DAYS.summer), 0);
});

// ---- the bars

test('delivering banks Bloom, pushes Frost back one per Bloom (never below 0) and feeds Blight', () => {
  assert.equal(frostRelief(7, 20), 7);
  assert.equal(frostRelief(7, 3), 3);
  const run = fresh();
  run.frost = 10;
  run.blight = 0;
  run.held.push({ id: 99, regular: 'baker', wants: { grain: 4 }, bloom: 6, filledDay: 0 });
  assert.ok(deliver(run, 99));
  assert.deepEqual([run.bloom, run.frost, run.blight, run.held.length], [6, 4, 1, 0]);
  run.held.push({ id: 100, regular: 'baker', wants: { grain: 4 }, bloom: 6, filledDay: 0 });
  deliver(run, 100);
  assert.equal(run.frost, 0, 'Frost does not go below zero; the rest of the warmth is wasted');
});

test('Frost creeps up each day; filling it loses the run, filling Bloom wins it', () => {
  const run = fresh();
  const before = run.frost;
  endDay(run);
  assert.equal(run.frost, before + FROST_PER_DAY);
  const lost = fresh();
  lost.frost = FROST_MAX - 1;
  endDay(lost);
  assert.equal(lost.phase, 'lost');
  const won = fresh();
  won.bloom = BLOOM_GOAL - 3;
  won.held.push({ id: 1, regular: 'florist', wants: { blooms: 3 }, bloom: 4, filledDay: 0 });
  deliver(won, 1);
  assert.equal(won.phase, 'won');
});

test('the third Gale ends the run as it arrives if Bloom is not full: the last day is the last of High summer', () => {
  const run = fresh(3);
  run.frost = -1000; // keep Frost out of the way
  advanceTo(run, LAST_DAY);
  assert.equal(run.phase, 'play');
  assert.deepEqual([today(run).year, today(run).season, daysToGale(run.day)], [3, 'summer', 1]);
  endDay(run);
  assert.equal(run.phase, 'lost');
  assert.ok(run.weather[run.day], 'it still stands on a day the page can draw');
  // A run saved in the last Gale by an older version ends too, without running off the calendar.
  const late = fresh(3);
  late.day = RUN_DAYS - 1;
  endDay(late);
  assert.deepEqual([late.phase, late.day], ['lost', RUN_DAYS - 1]);
});

test('Blight never falls below its floor nor rises above its max, and fades each Thaw and High summer', () => {
  const run = fresh();
  run.blightFloor = 2;
  run.blight = 2;
  run.hand = ['prune'];
  assert.match(blockedReason(run, 0) ?? '', /no blight/);
  run.blight = 5;
  playCard(run, 0);
  assert.equal(run.blight, 3);
  for (let i = 0; i < 10; i += 1) {
    run.held.push({ id: 200 + i, regular: 'baker', wants: {}, bloom: 1, filledDay: 0 });
    deliver(run, 200 + i);
  }
  assert.equal(run.blight, BLIGHT_MAX);
  const fade = fresh();
  fade.frost = -1000;
  advanceTo(fade, SEASON_DAYS.thaw - 1);
  fade.blight = 4;
  advanceTo(fade, SEASON_DAYS.thaw);
  assert.equal(fade.blight, 3, 'High summer');
  advanceTo(fade, SEASON_DAYS.thaw + SEASON_DAYS.summer);
  assert.equal(fade.blight, 3, 'not in the Gale');
  advanceTo(fade, YEAR_DAYS);
  assert.equal(fade.blight, 2, 'the next Thaw');
});

// ---- crops, growth and the two uses

test('weather grows crops: fair 1, sun 2, frost and drought 0 unless hardy or mulched, nothing in a Gale', () => {
  const run = fresh();
  const wheat = planter('wheat');
  assert.equal(growthToday(run, wheat, 'fair'), 1);
  assert.equal(growthToday(run, wheat, 'sun'), 2);
  assert.equal(growthToday(run, wheat, 'rain'), 1);
  assert.equal(growthToday(run, wheat, 'frost'), 0);
  assert.equal(growthToday(run, wheat, 'drought'), 0);
  assert.equal(growthToday(run, wheat, 'gale'), 0);
  assert.equal(growthToday(run, planter('rye'), 'frost'), 1, 'rye is hardy');
  assert.equal(growthToday(run, planter('wheat', 0, { mulch: true }), 'drought'), 1);
  assert.equal(growthToday(run, planter('wheat', 0, { hedge: true }), 'fair'), 1 + HEDGE_GROWTH);
  assert.equal(growthToday(run, planter('wheat', CROPS.wheat.days), 'sun'), 0, 'a ripe crop stops growing');
});

test('a crop ripens at its growth and yields its goods, plus Feed and hedge ground, minus Blight above the line', () => {
  const run = fresh();
  run.blight = 0;
  run.stats.cleared = 1; // the hedge is cut, so no wildlife bonus here
  run.planters[0] = planter('wheat', CROPS.wheat.days - 1);
  assert.equal(isRipe(run, run.planters[0]), false);
  run.planters[0].growth += 1;
  assert.ok(isRipe(run, run.planters[0]));
  assert.deepEqual(harvestYield(run, run.planters[0]), { grain: 4 });
  assert.deepEqual(harvestYield(run, planter('wheat', 9, { fed: 1, hedge: true })), { grain: 4 + 1 + HEDGE_YIELD });
  run.blight = BLIGHT_SAFE + 2;
  assert.deepEqual(harvestYield(run, run.planters[0]), { grain: 2 });
  run.blight = 0;
  assert.ok(harvest(run, 0));
  assert.equal(run.larder.grain, 4);
  assert.equal(run.planters[0].crop, null);
  assert.equal(harvest(run, 0), false, 'an empty planter has nothing to harvest');
});

test('while the hedge stands uncut, its wildlife adds to every harvest; the first cut loses it', () => {
  const run = fresh();
  run.blight = 0;
  run.planters[0] = planter('wheat', 9);
  assert.ok(hedgeStands(run));
  assert.deepEqual(harvestYield(run, run.planters[0]), { grain: 4 + HEDGE_POLLEN });
  assert.ok(clearHedge(run));
  assert.equal(hedgeStands(run), false);
  assert.deepEqual(harvestYield(run, run.planters[0]), { grain: 4 });
});

test('every crop has two uses: sell it fresh, or process it into a keeping good worth double', () => {
  for (const crop of Object.values(CROPS)) assert.ok(crop.uses.length > 10, crop.id);
  assert.equal(orderBloom({ grain: 3 }), 4);
  assert.equal(orderBloom({ flour: 3 }), 7);
  const lavender = harvestYield(fresh(), planter('lavender', 99));
  assert.ok(lavender.herbs && lavender.blooms, 'lavender gives herbs and blooms');
});

test('marigolds lower Blight when harvested', () => {
  const run = fresh();
  run.blight = 3;
  run.planters[0] = planter('marigold', 99);
  harvest(run, 0);
  assert.equal(run.blight, 2);
});

test('processing turns up to its limit of a fresh good into the keeping good', () => {
  const run = fresh();
  run.larder.grain = 5;
  run.hand = ['mill', 'dry'];
  assert.match(blockedReason(run, 1) ?? '', /no fresh herbs/);
  assert.ok(playCard(run, 0));
  assert.deepEqual([run.larder.grain, run.larder.flour], [5 - PROCESS_MAX, PROCESS_MAX]);
  run.pages.push('millwheel');
  run.larder = { ...run.larder, herbs: 6 };
  run.hand = ['dry'];
  playCard(run, 0);
  assert.deepEqual([run.larder.herbs, run.larder.dried], [1, 5]);
});

// ---- the hand

test('two plays a day, seeds go in empty planters and practices on growing crops', () => {
  const run = fresh();
  run.hand = ['wheat', 'water', 'chamomile'];
  assert.match(blockedReason(run, 1) ?? '', /Nothing is growing/);
  assert.deepEqual(targetsFor(run, 0), [0, 1, 2, 3]);
  assert.equal(playCard(run, 0), false, 'a seed needs a planter');
  assert.ok(playCard(run, 0, 2));
  assert.equal(run.planters[2].crop, 'wheat');
  assert.deepEqual(targetsFor(run, 0), [2], 'water goes on the growing crop');
  assert.ok(playCard(run, 0, 2));
  assert.equal(run.planters[2].growth, 1);
  assert.equal(playsLeft(run), 0);
  assert.match(blockedReason(run, 0) ?? '', /No plays left/);
});

test('Water gives 2 growth on a rainy day', () => {
  const run = fresh();
  run.planters[0] = planter('wheat', 0);
  run.hand = ['water'];
  run.weather[run.day] = 'rain';
  playCard(run, 0, 0);
  assert.equal(run.planters[0].growth, 2);
});

test('with every planter taken a seed is dug in beside a growing crop: it grows 1, once', () => {
  const run = fresh();
  run.planters = [planter('wheat', 0), planter('wheat', CROPS.wheat.days), planter('wheat', 1), planter(null)];
  run.hand = ['sage', 'sage', 'sage'];
  assert.ok(!digging(run, 0));
  assert.deepEqual(targetsFor(run, 0), [3], 'an empty planter comes first');
  assert.ok(!playCard(run, 0, 0));
  run.planters[3] = planter('wheat', 1);
  assert.ok(digging(run, 0));
  assert.deepEqual(targetsFor(run, 0), [0, 2, 3], 'not the ripe one');
  assert.ok(playCard(run, 0, 0));
  assert.deepEqual([run.planters[0].crop, run.planters[0].growth, run.planters[0].dug], ['wheat', 1, true]);
  assert.deepEqual([run.hand.length, run.discard.includes('sage'), playsLeft(run)], [2, true, 1]);
  assert.deepEqual(targetsFor(run, 0), [2, 3], 'once a crop');
  for (const p of run.planters) p.dug = true;
  assert.match(blockedReason(run, 0) ?? '', /Harvest one first/);
  run.planters[1] = planter('wheat', 0, { dug: true });
  assert.match(blockedReason(run, 0) ?? '', /each crop has had its seed/);
  // A new crop has not had one.
  run.planters[1] = planter('wheat', CROPS.wheat.days, { dug: true });
  assert.ok(harvest(run, 1));
  assert.ok(!run.planters[1].dug);
});

test('Compost lowers Blight and takes another card out of the deck for good', () => {
  const run = fresh();
  run.blight = 2;
  run.hand = ['compost', 'water'];
  const waters = run.deck.filter((c) => c === 'water').length;
  assert.ok(playCard(run, 0, 1));
  assert.equal(run.blight, 1);
  assert.equal(run.deck.filter((c) => c === 'water').length, waters - 1);
  assert.deepEqual(run.hand, []);
  assert.ok(run.discard.includes('compost') && !run.discard.includes('water'));
});

test('Rain barrel makes Water free; Many hands gives a third play', () => {
  const run = fresh();
  run.pages = ['barrel', 'manyhands'];
  run.planters[0] = planter('wheat', 0);
  run.hand = ['water', 'water', 'water', 'water'];
  for (let i = 0; i < 4; i += 1) assert.ok(playCard(run, 0, 0));
  assert.equal(playsLeft(run), 3);
});

// ---- orders: fill, hold, deliver

test('each regular writes two orders a season, bigger each year', () => {
  for (const r of REGULARS) {
    const y1 = makeOffers(r, 1, mulberry32(1), 1);
    const y3 = makeOffers(r, 3, mulberry32(1), 1);
    assert.equal(y1.length, 2);
    const size = (o: { wants: object }): number => Object.values(o.wants).reduce((a: number, b) => a + (b as number), 0);
    assert.ok(size(y3[0]) > size(y1[0]) && size(y3[1]) > size(y1[1]), r);
  }
  const run = fresh();
  for (const r of REGULARS) assert.equal(run.offers[r].length, 2);
});

test('filling an order takes the goods and holds it in the basket; the other order stays open', () => {
  const run = fresh();
  const [a, b] = run.offers.baker;
  assert.equal(fillOrder(run, a.id), false, 'an empty larder fills nothing');
  assert.deepEqual(missing(run.larder, a.wants), a.wants);
  for (const [g, n] of Object.entries(a.wants)) run.larder[g as keyof typeof run.larder] += n as number;
  assert.ok(canFill(run.larder, a.wants));
  assert.ok(fillOrder(run, a.id));
  assert.equal(run.held.length, 1);
  assert.deepEqual(run.offers.baker.map((o) => o.id), [b.id]);
  assert.equal(run.bloom, 0, 'Bloom comes on delivery, not on filling');
});

test('a held order keeps through the Gale (nobody trades in it) and can be delivered after', () => {
  const run = fresh(11);
  run.frost = -1000;
  run.held.push({ id: 500, regular: 'apothecary', wants: { dried: 3 }, bloom: 7, filledDay: 0 });
  advanceTo(run, SEASON_DAYS.thaw + SEASON_DAYS.summer);
  assert.equal(dayInfo(run.day).season, 'gale');
  assert.equal(deliver(run, 500), false);
  for (const r of REGULARS) assert.equal(run.offers[r].length, 0);
  advanceTo(run, YEAR_DAYS);
  assert.ok(deliver(run, 500));
  assert.equal(run.stats.heldDeliveries, 1);
});

test('the Gale brings post: a seed draft, next year’s occasion, then the Thaw’s orders, which wait for the Thaw', () => {
  const run = fresh(12);
  run.frost = -1000;
  const gale = SEASON_DAYS.thaw + SEASON_DAYS.summer;
  advanceTo(run, gale - 1);
  endDay(run);
  assert.deepEqual(run.pending.map((c) => c.kind), ['draft']);
  assert.ok(choose(run, 0));
  assert.equal(run.hand.length, 5);
  endDay(run);
  assert.deepEqual(run.pending.map((c) => c.kind), ['occasion']);
  const rule = thisYear(run)?.rule;
  assert.ok(choose(run, 0));
  assert.equal(planAhead(run)?.year, 2);
  assert.equal(thisYear(run)?.rule, rule, 'the old year’s rule holds until the Thaw');
  endDay(run);
  assert.equal(run.pending.length, 0);
  const ids = REGULARS.flatMap((r) => run.offers[r].map((o) => o.id));
  assert.equal(ids.length, 6);
  run.larder = { ...run.larder, ...Object.fromEntries(Object.keys(run.larder).map((g) => [g, 99])) };
  assert.equal(fillOrder(run, ids[0]), false);
  assert.deepEqual(giveable(run), {}, 'nothing is set aside before the Thaw');
  endDay(run);
  assert.equal(today(run).season, 'thaw');
  assert.equal(run.pending.length, 0, 'the Thaw asks nothing again');
  assert.deepEqual(REGULARS.flatMap((r) => run.offers[r].map((o) => o.id)), ids);
  assert.ok(fillOrder(run, ids[0]));
});

test('a run saved in a Gale before it had post gets its draft, occasion and orders in the Thaw', () => {
  const run = fresh(12);
  run.frost = -1000;
  advanceTo(run, YEAR_DAYS - 1);
  delete run.catalogue;
  run.years = run.years.filter((y) => y.year === 1);
  for (const r of REGULARS) run.offers[r] = [];
  endDay(run);
  assert.deepEqual(run.pending.map((c) => c.kind), ['occasion', 'draft']);
  for (const r of REGULARS) assert.equal(run.offers[r].length, 2);
  assert.ok(choose(run, 0) && choose(run, 0));
  assert.equal(run.hand.length, 5);
});

test('the last Gale ends the run and brings nothing', () => {
  const run = fresh(12);
  run.frost = -1000;
  advanceTo(run, LAST_DAY);
  run.bloom = 0;
  endDay(run);
  assert.equal(run.phase, 'lost');
  assert.equal(run.pending.length, 0);
});

test('Patient village pays 2 more for an order held overnight', () => {
  const run = fresh();
  run.pages = ['patience'];
  run.held.push({ id: 1, regular: 'baker', wants: {}, bloom: 5, filledDay: 0 }, { id: 2, regular: 'baker', wants: {}, bloom: 5, filledDay: run.day });
  run.day += 1;
  run.frost = 20;
  deliver(run, 1);
  assert.equal(run.bloom, 7);
  run.day -= 1;
  deliver(run, 2);
  assert.equal(run.bloom, 12);
});

// ---- Blight and the Gale

test('the Gale: Frost jumps by Blight, ripe crops rot, fresh goods spoil, Blight withers growing crops', () => {
  const run = fresh(4);
  run.frost = 0;
  advanceTo(run, SEASON_DAYS.thaw + SEASON_DAYS.summer - 1);
  run.blight = 2;
  run.blightFloor = 0;
  run.frost = 0;
  run.planters = [planter('wheat', 99), planter('wheat', 1), planter('wheat', 1), planter('wheat', 1, { cloche: true })];
  run.larder = { grain: 3, flour: 2, herbs: 1, dried: 1, blooms: 4, pressed: 0 };
  const jump = galeJump(run);
  assert.equal(jump, GALE_JUMP[0] + 2 * GALE_JUMP_PER_BLIGHT);
  endDay(run);
  assert.equal(run.frost, FROST_PER_DAY + jump);
  assert.equal(run.planters[0].crop, null, 'the ripe crop rotted');
  assert.equal(run.planters.filter((p) => p.crop).length, 1, 'two growing crops withered (Blight 2)');
  assert.equal(run.planters[3].crop, 'wheat', 'the cloche kept its crop');
  assert.deepEqual(run.larder, { grain: 0, flour: 2, herbs: 0, dried: 1, blooms: 0, pressed: 0 });
  assert.deepEqual([run.stats.rotted, run.stats.withered, run.stats.spoiled], [1, 2, 8]);
});

test('from High summer on, the Frost gauge knows where the Gale will leave it once it has passed', () => {
  for (const seed of [4, 5, 6]) {
    const run = fresh(seed);
    run.frost = 0;
    assert.equal(frostAhead(run), null, 'the Thaw is too early to say');
    run.day = SEASON_DAYS.thaw + SEASON_DAYS.summer - 3;
    const said = frostAhead(run) as number;
    run.pending = [];
    for (let i = 0; i < 3; i += 1) endDay(run);
    assert.equal(today(run).season, 'gale');
    assert.equal(frostAhead(run), said, 'and still says so while it blows');
    for (let i = 0; i < SEASON_DAYS.gale; i += 1) { while (run.pending.length) choose(run, 0); endDay(run); }
    assert.equal(run.frost, said);
    assert.equal(frostAhead(run), null);
    // The last year has no Gale to live through: it tells the last evening.
    run.day = LAST_DAY - 1;
    run.frost = 3;
    run.pending = [];
    const end = frostAhead(run) as number;
    endDay(run);
    endDay(run);
    assert.equal(run.frost, end);
  }
});

test('the evening before a Gale says what will rot and spoil, and that is what does', () => {
  for (const seed of [4, 5, 6, 7]) {
    const run = fresh(seed);
    run.frost = -1000;
    assert.partialDeepStrictEqual(tonight(run), { rots: [], spoils: 0 });
    advanceTo(run, SEASON_DAYS.thaw + SEASON_DAYS.summer - 1);
    run.blight = 0;
    run.weather[run.day] = 'fair';
    run.planters = [planter('wheat', 6), planter('wheat', 5), planter('wheat', 2), planter('sage', 6, { cloche: true })];
    run.larder = { grain: 2, flour: 3, herbs: 1, dried: 0, blooms: 0, pressed: 0 };
    assert.partialDeepStrictEqual(tonight(run), { rots: [0, 1], spoils: 3 });
    endDay(run);
    assert.deepEqual([run.stats.rotted, run.stats.spoiled], [2, 3]);
    assert.deepEqual(run.planters.map((p) => p.crop), [null, null, 'wheat', 'sage']);
  }
  const sea = fresh(4, 'sea');
  sea.frost = -1000;
  advanceTo(sea, SEASON_DAYS.thaw - 1);
  sea.larder.herbs = 4;
  assert.partialDeepStrictEqual(tonight(sea), { rots: [], spoils: 4 }, 'the salt air, at the end of the Thaw');
});

test('the evening before a Gale names what Blight withers, and asks only when something can be saved', () => {
  for (const seed of [4, 5, 6, 7]) {
    const run = fresh(seed);
    run.frost = -1000;
    assert.equal(galeTakes(run), null, 'an ordinary day');
    advanceTo(run, SEASON_DAYS.thaw + SEASON_DAYS.summer - 1);
    run.weather[run.day] = 'fair';
    run.blight = 2;
    run.planters = [planter('wheat', 6), planter('wheat', 1), planter('sage', 0), planter('wheat', 0), planter('sage', 0, { cloche: true })];
    run.larder = emptyLarder();
    run.offers = {} as Run['offers'];
    for (const id of REGULARS) run.offers[id] = [];
    run.hand = [];
    const night = tonight(run);
    assert.deepEqual([night.rots, night.withers, night.growing], [[0], 2, [1, 2, 3]]);
    assert.equal(galeTakes(run), null, 'nothing would help');
    run.hand = ['compost', 'prune'];
    const says = galeTakes(run);
    assert.match(String(says), /1 ripe crop will rot and Blight will wither 2 growing crops\. Today you can still play .*Prune/);
    run.frost = -1000;
    endDay(run);
    assert.equal(run.planters.filter((p) => p.crop).length, 2, 'one rotted, two withered');
  }
});

test('the sheet before a Gale names picking, and only moves that save something', () => {
  const eve = (): Run => {
    const run = fresh(4);
    advanceTo(run, SEASON_DAYS.thaw + SEASON_DAYS.summer - 1);
    Object.assign(run, { weather: run.weather.map(() => 'fair'), frost: 10, blight: 0, larder: emptyLarder(), hand: [], planters: [planter(null)], held: [], pending: [], plays: 0 });
    run.years[0].state = 'done';
    for (const id of REGULARS) run.offers[id] = [];
    return run;
  };
  const flour: Run['offers']['baker'][number] = { id: 900, regular: 'baker', wants: { flour: 2 }, bloom: 6 };

  // Ripe crops rot, and an order for flour saves none of them.
  const idle = eve();
  idle.planters = [planter('wheat', 6), planter('sage', 9)];
  idle.larder.flour = 2;
  idle.offers.baker = [flour];
  assert.equal(galeTakes(idle), null, 'nothing there would help');

  // Millwheat gives flour as it is picked, and flour keeps.
  const mill = eve();
  mill.strains = { wheat: 'millwheat' };
  mill.planters = [planter('wheat', 6)];
  assert.match(String(galeTakes(mill)), /1 ripe crop will rot\. Today you can still pick the Millwheat\.$/);
  harvest(mill, 0);
  const { flour: kept } = mill.larder;
  endDay(mill);
  assert.ok(kept >= 3 && mill.larder.flour === kept, 'the flour is there in the Gale');

  // Sage picked is herbs that spoil, unless they are dried or handed over the same day.
  const sage = eve();
  sage.planters = [planter('sage', 9)];
  assert.equal(galeTakes(sage), null, 'picked, it would spoil instead');
  sage.hand = ['dry'];
  assert.match(String(galeTakes(sage)), /still pick the Sage, then play Dry\.$/);
  sage.plays = 9;
  assert.equal(galeTakes(sage), null, 'no plays left to dry it');
  sage.offers.apothecary = [{ id: 901, regular: 'apothecary', wants: { herbs: 2 }, bloom: 6 }];
  assert.match(String(galeTakes(sage)), /still pick the Sage, then fill an order\.$/);
});

// The rule for what helps, checked here without the game's own forecast: make the
// move on a copy, let the real night fall, and see what is there in the morning.
interface Try { short: string; exact: string; pick: boolean; go: (r: Run) => boolean }

const everyMove = (run: Run): Try[] => {
  const out: Try[] = [];
  const add = (short: string, exact: string, go: (r: Run) => boolean, pick = false): void => { out.push({ short, exact, go, pick }); };
  const crop = (i: number): string => `the ${cropOf(run, run.planters[i].crop as string).name}`;
  run.planters.forEach((p, i) => { if (isRipe(run, p)) add(`pick ${crop(i)}`, `pick ${crop(i)} in planter ${i + 1}`, (r) => harvest(r, i), true); });
  for (const id of REGULARS) for (const o of run.offers[id]) add('fill an order', `fill ${REGULAR_INFO[id].name}’s order for ${goodsText(o.wants)}`, (r) => fillOrder(r, o.id));
  add('finish the occasion', 'finish the occasion', give);
  add('light the stove', 'light the stove', stoke);
  add('cut back the hedge', 'cut back the hedge', clearHedge);
  for (const o of run.held) add('deliver', `deliver ${o.id}`, (r) => deliver(r, o.id));
  run.hand.forEach((id, c) => {
    if (blockedReason(run, c)) return;
    const name = CARDS[id].name;
    if (!needsTarget(CARDS[id], run, c)) return add(`play ${name}`, `play ${name}`, (r) => playCard(r, c));
    for (const t of targetsFor(run, c)) {
      const bed = CARDS[id].target !== 'hand' && run.planters[t].crop;
      if (!bed) add(`play ${name}`, `play ${name}`, (r) => playCard(r, c, t));
      else if (digging(run, c)) add(`dig in ${name}`, `dig ${name} in beside ${crop(t)} in planter ${t + 1}`, (r) => playCard(r, c, t));
      else add(`play ${name}`, `play ${name} on ${crop(t)} in planter ${t + 1}`, (r) => playCard(r, c, t));
    }
  });
  return out;
};

const copyOf = (run: Run): Run => ({ ...structuredClone({ ...run, rng: null }), rng: mulberry32(5) }) as unknown as Run;

function nextMorning(run: Run, ...moves: ((r: Run) => boolean)[]): { won: boolean; more: number[]; cold: number[]; basket: number } | null {
  const r = copyOf(run);
  const bare = r.planters.map((p) => !p.crop);
  for (const go of moves) { if (!go(r)) return null; r.pending = []; }
  if (r.phase === 'won') return { won: true, more: [], cold: [], basket: 0 };
  // Which crop Blight takes is luck, so a crop sown today is no shield: it counts as lost.
  const sown = r.planters.filter((p, i) => p.crop && bare[i]).length;
  endDay(r);
  const goods = GOODS.map((g) => r.larder[g] + r.held.reduce((n, o) => n + (o.wants[g] ?? 0), 0)
    + REGULARS.reduce((n, id) => n + (r.stats.deliveredTo[id].goods[g] ?? 0), 0)
    + r.years.reduce((n, y) => n + (y.state === 'done' ? y.given[g] ?? 0 : 0), 0));
  return { won: false, more: [...goods, r.planters.filter((p) => p.crop).length - sown, r.bloom], cold: [-r.frost, -r.blight], basket: r.held.length };
}

type Dawn = ReturnType<typeof nextMorning>;
function isBetter(a: Dawn, b: Dawn, pick: boolean): boolean {
  if (!a || !b || b.won) return false;
  if (a.won) return true;
  const more = a.more.map((n, i) => n - b.more[i]);
  const cold = a.cold.map((n, i) => n - b.cold[i]);
  return [...more, ...cold, a.basket - b.basket].every((n) => n >= 0) && [...more, ...(pick ? cold : [])].some((n) => n > 0);
}

test('thousands of Gale eves: everything the sheet names helps, and no single move that helps is left out', () => {
  let eves = 0;
  let spoke = 0;
  let steps = 0;
  const wrong: string[] = [];
  const kinds = new Set<string>();
  const look = (run: Run, where: string): void => {
    const eve = copyOf(run);
    eve.pending = [];
    if (daysToGale(eve.day) !== 1 || eve.phase !== 'play' || endsTonight(eve)) return;
    eves += 1;
    const before = JSON.stringify({ ...eve, rng: 0 });
    const says = galeTakes(eve);
    const ways = galeWays(eve);
    assert.equal(JSON.stringify({ ...eve, rng: 0 }), before, 'looking changes nothing');
    const idle = nextMorning(eve);
    const moves = everyMove(eve);
    if (says) { spoke += 1; assert.doesNotMatch(says, /undefined|null|NaN/); }
    const named = ways.filter((w) => !w.includes(', then '));
    // Every move a name can mean has to help.
    for (const way of ways) {
      const [first, second] = way.split(', then ');
      const starts = moves.filter((m) => (m.short === first || m.exact === first) && nextMorning(eve, m.go));
      if (!starts.length) wrong.push(`${where}: no such move: ${way}`);
      for (const m of starts) {
        if (!second) {
          kinds.add(m.short.split(' ')[0]);
          if (!isBetter(nextMorning(eve, m.go), idle, m.pick)) wrong.push(`${where}: does not help: ${way}`);
          continue;
        }
        const then = copyOf(eve);
        m.go(then);
        then.pending = [];
        const ends = everyMove(then).filter((t) => (t.short === second || t.exact === second || (second === 'pick it' && t.pick && m.exact.endsWith(t.exact.slice(5)))) && nextMorning(eve, m.go, t.go));
        if (!ends.length) wrong.push(`${where}: no such second move: ${way}`);
        for (const t of ends) {
          steps += 1;
          kinds.add(`${m.short.split(' ')[0]} then ${t.short.split(' ')[0]}`);
          if (!isBetter(nextMorning(eve, m.go, t.go), idle, t.pick)) wrong.push(`${where}: does not help: ${way}`);
        }
      }
    }
    // And every single move that helps has to be named.
    for (const m of moves) if (isBetter(nextMorning(eve, m.go), idle, m.pick) && !named.includes(m.short) && !named.includes(m.exact)) wrong.push(`${where}: left out: ${m.exact}`);
    if (!says && ways.length) {
      const { rots, spoils, withers } = tonight(eve);
      if (rots.length + spoils + withers) wrong.push(`${where}: said nothing: ${ways.join()}`);
    }
  };
  for (const house of HOUSE_IDS) for (let level = 1; level <= 5; level += 1) for (let seed = 1; seed <= 12; seed += 1) for (const style of ['careless', 'sensible', 'seeds-only'] as const) {
    const run = newRun(seed * 7 + level, house, level);
    while (run.phase === 'play' && run.day < LAST_DAY) {
      // In the morning, with everything still to do; then as a day of random
      // moves goes on; and in the evening of a player who has a plan.
      const where = `${house} ${level} ${seed} ${style} day ${run.day + 1}`;
      look(run, `${where}, morning`);
      if (daysToGale(run.day) === 1) {
        const loose = copyOf(run);
        const roll = mulberry32(seed * 100 + run.day);
        for (let step = 1; step <= 6 && loose.phase === 'play'; step += 1) {
          loose.pending = [];
          const moves = everyMove(loose);
          moves[Math.floor(roll() * moves.length)].go(loose);
          look(loose, `${where}, after ${step} random moves`);
        }
      }
      playDay(run, style);
      look(run, `${where}, evening`);
      if (run.phase === 'play') endDay(run);
    }
  }
  assert.deepEqual(wrong.slice(0, 12), [], `${wrong.length} wrong in ${eves} eves`);
  assert.ok(eves > 2000 && spoke > 1000 && steps > 200, `${eves} eves, ${spoke} sheets, ${steps} second steps`);
  for (const kind of ['pick', 'fill', 'finish', 'play', 'pick then fill', 'pick then play']) assert.ok(kinds.has(kind), `never saw ${kind}: ${[...kinds].join()}`);
});

test('a bed that grows back takes a seed dug in again', () => {
  const run = fresh(4);
  run.strains = { sage: 'woodysage' };
  run.planters = [planter('sage', 99, { dug: true })];
  assert.ok(harvest(run, 0));
  assert.equal(run.planters[0].crop, 'sage');
  assert.equal(run.planters[0].dug, false);
});

test('the stove forecast does not change while a choice is open', () => {
  const run = fresh(4);
  run.frost = 12;
  run.pending = [];
  const calm = stoveAlone(run);
  run.pending = [{ kind: 'draft', options: ['wheat', 'sage', 'dry'] }] as Run['pending'];
  assert.equal(stoveAlone(run), calm);
});

test('Root cellar keeps fresh goods and Hardy stock spares one crop', () => {
  const run = fresh(4);
  run.frost = -1000;
  advanceTo(run, SEASON_DAYS.thaw + SEASON_DAYS.summer - 1);
  run.pages = ['cellar', 'hardy'];
  run.blight = 1;
  run.planters = [planter('wheat', 1)];
  run.larder.grain = 3;
  endDay(run);
  assert.equal(run.larder.grain, 3);
  assert.equal(run.planters[0].crop, 'wheat');
});

// ---- the choices: an occasion, a draft, a strain

test('the first morning deals a hand and asks nothing; the draft comes on day 2, the occasion on day 3', () => {
  const run = newRun(9);
  assert.deepEqual([run.hand.length, run.pending.length], [5, 0]);
  endDay(run);
  assert.deepEqual([run.day, run.pending.map((c) => c.kind).join(), run.hand.length], [1, 'draft', 4]);
  choose(run, null);
  assert.equal(run.hand.length, 5, 'leaving the packets draws one of your own instead');
  endDay(run);
  assert.deepEqual([run.day, run.pending.map((c) => c.kind).join(), run.hand.length], [2, 'occasion', 5]);
});

test('the Gale before a later year asks: a seed draft with the hand already dealt, then one of two occasions', () => {
  const run = newRun(9);
  run.frost = -1000;
  while (run.day < YEAR_DAYS - SEASON_DAYS.gale) { while (run.pending.length) choose(run, 0); endDay(run); }
  const tin = run.deck.length;
  assert.deepEqual(run.pending.map((c) => c.kind), ['draft']);
  assert.equal(run.hand.length, 4, 'the hand is there to choose by, with a place for the drafted card');
  const draft = run.pending[0].options as string[];
  assert.equal(new Set(draft).size, 3);
  assert.ok(draft.filter((id) => CARDS[id].kind === 'seed').length >= 2);
  choose(run, 0);
  assert.ok(run.hand.includes(draft[0]));
  assert.ok(run.deck.includes(draft[0]));
  assert.deepEqual([run.hand.length, run.deck.length], [5, tin + 1]);
  endDay(run);
  assert.equal(choose(run, null), false, 'an occasion must be chosen');
  const offers = run.pending[0].options as { id: string }[];
  assert.equal(offers.length, 2);
  assert.ok(choose(run, 1));
  assert.equal(planAhead(run)?.id, offers[1].id);
});

test('drafts come with every High summer and before every year, occasions every year, never the same one or the same rule twice', () => {
  const run = newRun(2);
  run.frost = -1000;
  let drafts = 0;
  while (run.phase === 'play' && run.day < LAST_DAY) {
    while (run.pending.length) { if (run.pending[0].kind === 'draft') drafts += 1; choose(run, 0); }
    endDay(run);
  }
  assert.equal(drafts, 6);
  assert.equal(new Set(run.years.map((y) => y.id)).size, 3);
  assert.equal(new Set(run.years.map((y) => y.rule)).size, 3);
});

test('the two occasions of a year differ in what they want, what the year is like and what they earn', () => {
  for (let seed = 1; seed < 60; seed += 1) {
    const [a, b] = offerOccasions(1 + (seed % 2), [], [], [], mulberry32(seed));
    assert.ok(a.id !== b.id && a.rule !== b.rule && a.prize !== b.prize && a.prize && b.prize);
    const last = offerOccasions(3, [a.id], [], [a.rule], mulberry32(seed));
    assert.ok(last.every((o) => o.prize === null && o.id !== a.id && o.rule !== a.rule && o.bloom > a.bloom), 'the last year earns more Bloom, not a page');
  }
});

test('setting goods aside: no play and no Blight, a bit at a time; the last of it earns the Bloom and the page', () => {
  const run = fresh();
  Object.assign(run.years[0], { id: 'supper', wants: { grain: 3, flour: 2 }, bloom: 7, prize: 'millwheel' });
  assert.equal(give(run), false, 'nothing to give');
  run.larder.grain = 5;
  assert.deepEqual(giveable(run), { grain: 3 });
  assert.ok(give(run));
  assert.deepEqual([run.larder.grain, run.bloom, thisYear(run)?.state], [2, 0, 'open']);
  run.larder.flour = 2;
  run.frost = 10;
  assert.ok(give(run));
  assert.deepEqual([run.bloom, run.frost, run.blight, run.plays, thisYear(run)?.state], [7, 3, 0, 0, 'done']);
  assert.deepEqual(run.pages, ['millwheel']);
  assert.equal(give(run), false, 'once');
});

test('an occasion still open when the Gale arrives is missed, and its goods with it', () => {
  const run = fresh();
  run.frost = -1000;
  advanceTo(run, SEASON_DAYS.thaw + SEASON_DAYS.summer);
  assert.equal(run.years[0].state, 'missed');
  assert.deepEqual(run.pages, []);
});

test('the prizes with a cost: Many hands and Early thaw make every Gale harder; Long light draws 7', () => {
  const run = fresh();
  const gale = galeJump(run);
  run.pages = ['manyhands', 'earlythaw', 'longlight'];
  assert.equal(galeJump(run), gale + 2 + 3);
  endDay(run);
  choose(run, 0);
  assert.equal(run.hand.length, 5 + 2);
  assert.equal(playsLeft(run), 3);
});

test('what the year is like: every rule does what it says', () => {
  const year = (rule: string): Run => { const run = fresh(); run.years[0].rule = rule; return run; };
  for (const id of Object.keys(YEAR_RULES)) assert.ok(YEAR_RULES[id].text.length > 20, id);
  const mud = year('mud');
  mud.walkedDay = mud.day;
  assert.equal(walkCost(mud), 1);
  const tired = year('tired');
  tired.planters[0] = planter('wheat', 9);
  assert.equal(harvestYield(tired, tired.planters[0]).grain, 4 + HEDGE_POLLEN);
  tired.planters[0].tired = true;
  assert.equal(harvestYield(tired, tired.planters[0]).grain, 4 + HEDGE_POLLEN - 1);
  const p = planter('wheat', 1);
  assert.equal(growthToday(year('lowsun'), p, 'sun'), growthToday(fresh(), p, 'sun') - 1);
  const fussy = year('fussy');
  fussy.larder = { grain: 9, flour: 9, herbs: 9, dried: 9, blooms: 9, pressed: 9 };
  assert.ok(fillOrder(fussy, fussy.offers.baker[0].id));
  assert.deepEqual([fussy.offers.baker.length, fussy.offers.florist.length], [0, 2]);
  const hard = year('hard');
  hard.weather[hard.day] = 'frost';
  endDay(hard);
  assert.equal(hard.frost, FROST_PER_DAY + 2);
  for (let seed = 1; seed < 80; seed += 1) assert.ok(offerOccasions(3, [], [], [], mulberry32(seed)).every((o) => o.rule !== 'sharp'), 'no sharp Gale in the year that has none to live through');
  assert.equal(galeJump(year('sharp')), galeJump(fresh()) + SHARP_GALE);
  const close = year('close');
  close.blight = 1;
  advanceTo(close, SEASON_DAYS.thaw);
  assert.equal(close.blight, 2);
});

// ---- strains: a crop picked twice becomes one of two

test('the second picking of a crop offers its two strains; the choice holds for every one, sown or in the tin', () => {
  const run = fresh();
  run.planters = Array.from({ length: 4 }, () => planter('wheat', 6));
  harvest(run, 0);
  assert.equal(run.pending.length, 0);
  harvest(run, 1);
  assert.deepEqual(run.pending[0], { kind: 'strain', crop: 'wheat', options: STRAINS.wheat.map((x) => x.id) });
  assert.equal(choose(run, null), false, 'a strain must be chosen');
  assert.ok(choose(run, STRAINS.wheat.findIndex((x) => x.id === 'millwheat')));
  run.larder.flour = 0;
  harvest(run, 2);
  assert.equal(run.larder.flour, 3 + HEDGE_POLLEN, 'Mill wheat already sown gives flour');
  harvest(run, 3);
  assert.equal(run.pending.length, 0, 'once a crop');
});

test('the first morning has two of the house’s crop, one ripe and one two short, so the first strain comes within three days', () => {
  for (const house of HOUSE_IDS) {
    const run = newRun(7, house);
    const { first, deck } = HOUSES[house];
    assert.ok(deck.includes(first), 'more of it is in the tin, so the strain matters');
    assert.deepEqual(run.planters.filter((p) => p.crop).map((p) => [p.crop, CROPS[first].days - p.growth]), [[first, 0], [first, 2]]);
    run.weather.fill('fair');
    harvest(run, 1);
    while (!isRipe(run, run.planters[2])) { endDay(run); while (run.pending.length) choose(run, run.pending[0].kind === 'draft' ? null : 0); }
    assert.equal(run.day, 2);
    harvest(run, 2);
    assert.deepEqual(run.pending[0], { kind: 'strain', crop: first, options: STRAINS[first].map((x) => x.id) });
  }
});

test('every crop has two strains, each different from the plain crop and from the other', () => {
  for (const id of Object.keys(CROPS)) {
    assert.equal(STRAINS[id]?.length, 2, id);
    const [plain, a, b] = [undefined, STRAINS[id][0].id, STRAINS[id][1].id].map((x) => ({ ...cropAs(id, x ? { [id]: x } : {}), name: '', uses: '', text: '' }));
    assert.notDeepEqual(a, plain, id);
    assert.notDeepEqual(b, plain, id);
    assert.notDeepEqual(a, b, id);
  }
  assert.equal(STRAIN_AT, 2);
});

test('strains do what they say', () => {
  const as = (crop: string, strain: string, growth = 99): Run => {
    const run = fresh();
    run.strains = { [crop]: strain };
    run.planters[0] = planter(crop, growth);
    return run;
  };
  const rye = as('rye', 'scatterrye');
  rye.hand = ['rye'];
  playCard(rye, 0, 1);
  assert.equal(playsLeft(rye), 2, 'Scatter rye sows for no play');
  const sage = as('sage', 'woodysage');
  harvest(sage, 0);
  assert.deepEqual([sage.planters[0].crop, sage.planters[0].growth], ['sage', 2], 'Woody sage grows back');
  const pea = as('sweetpea', 'scentedpea');
  const held = pea.hand.length;
  harvest(pea, 0);
  assert.equal(pea.hand.length, held + 2, 'Scented pea draws 2');
  const poppy = as('poppy', 'showpoppy');
  poppy.weather[poppy.day] = 'rain';
  poppy.frost = 9;
  harvest(poppy, 0);
  assert.equal(poppy.bloom, 0);
  poppy.planters[0] = planter('poppy', 99);
  poppy.weather[poppy.day] = 'sun';
  harvest(poppy, 0);
  assert.deepEqual([poppy.bloom, poppy.frost], [4, 5], 'Show poppy blooms in the sun');
  const smoke = as('marigold', 'smokegold');
  smoke.blight = 3;
  harvest(smoke, 0);
  assert.equal(smoke.blight, 1);
  const ember = as('marigold', 'embergold');
  ember.frost = 9;
  harvest(ember, 0);
  assert.equal(ember.frost, 5);
  const daisy = as('chamomile', 'gooddaisy');
  const alone = harvestYield(daisy, daisy.planters[0]).herbs as number;
  daisy.planters[1] = planter('wheat', 1);
  assert.equal(harvestYield(daisy, daisy.planters[0]).herbs, alone + 1);
  const winter = as('rye', 'winterrye', 1);
  winter.blight = 3;
  winter.frost = -100;
  winter.planters[1] = planter('wheat', 1);
  advanceTo(winter, SEASON_DAYS.thaw + SEASON_DAYS.summer);
  assert.equal(winter.planters[0].crop, 'rye', 'Winter rye stands through the Gale');
  assert.equal(growthToday(winter, planter('rye', 1), 'gale'), 1);
});

// ---- priorities: the walk, the basket and the stove

test('the first delivery of a day takes a play, the rest of the basket goes with it', () => {
  const run = fresh();
  for (const id of [1, 2]) run.held.push({ id, regular: 'baker', wants: {}, bloom: 5, filledDay: 0 });
  assert.ok(deliver(run, 1));
  assert.equal(playsLeft(run), 1);
  assert.ok(deliver(run, 2));
  assert.equal(playsLeft(run), 1);
  run.walkedDay = -1;
  run.plays = 2;
  run.held.push({ id: 3, regular: 'baker', wants: {}, bloom: 5, filledDay: 0 });
  assert.equal(deliver(run, 3), false, 'no plays left, no walk');
});

test('the basket holds three', () => {
  const run = fresh();
  run.larder = { grain: 99, flour: 99, herbs: 99, dried: 99, blooms: 99, pressed: 99 };
  const ids = REGULARS.flatMap((r) => run.offers[r].map((o) => o.id));
  assert.deepEqual(ids.map((id) => fillOrder(run, id)), ids.map((_, i) => i < BASKET_MAX));
});

test('the stove takes a play and melts a little Frost, once a day', () => {
  const run = fresh();
  assert.equal(canStoke(run), false, 'no Frost to melt');
  run.frost = 5;
  assert.ok(stoke(run));
  assert.deepEqual([run.frost, playsLeft(run)], [5 - STOVE_WARMTH, 1]);
  assert.equal(stoke(run), false);
});

// ---- the glasshouses

test('four glasshouses, each with its own tin and its own rule; the later ones open with wins', () => {
  assert.equal(new Set(HOUSE_IDS.map((h) => HOUSES[h].deck.join())).size, 4);
  assert.deepEqual(HOUSE_IDS.map((h) => isOpen(h, {})), [true, true, false, false]);
  assert.deepEqual(HOUSE_IDS.map((h) => isOpen(h, { sea: 1 })), [true, true, true, false]);
  assert.ok(isOpen('ruin', { walled: 1, north: 1 }));
  const sea = fresh(3, 'sea');
  sea.larder.grain = 4;
  advanceTo(sea, SEASON_DAYS.thaw);
  assert.equal(sea.larder.grain, 0, 'salt air spoils fresh goods at the end of the Thaw');
  const north = fresh(3, 'north');
  endDay(north);
  assert.equal(north.frost, FROST_PER_DAY + 1);
  const ruin = fresh(3, 'ruin');
  assert.deepEqual([ruin.planters.length, ruin.blight, ruin.blightFloor], [3, 1, 1]);
});

test('Bloom has a mark for every Gale, each further on, the last the goal', () => {
  assert.equal(PACE.length, 3);
  assert.ok(PACE[0] < PACE[1] && PACE[1] < PACE[2] && PACE[2] === BLOOM_GOAL);
  assert.ok(Object.keys(PAGES).length >= 4 && Object.keys(OCCASIONS).length >= 6);
});

// ---- saves

const shelf = (): StorageLike & { data: Map<string, string> } => {
  const data = new Map<string, string>();
  return { data, getItem: (k) => data.get(k) ?? null, setItem: (k, v) => { data.set(k, v); } };
};

test('a saved run carries on exactly as it would have', () => {
  const store = shelf();
  const run = newRun(21, 'sea');
  const on = (r: Run): void => { for (let d = 0; d < 9; d += 1) { while (r.pending.length) choose(r, 0); r.planters.forEach((_, i) => harvest(r, i)); while (r.pending.length) choose(r, 0); endDay(r); } };
  on(run);
  saveRun(store, run);
  const back = loadRun(store) as Run;
  on(run);
  on(back);
  assert.deepEqual({ ...back, rng: null }, { ...run, rng: null });
});

test('an old, damaged or finished save starts you afresh, and nothing throws', () => {
  const store = shelf();
  const good = (): Record<string, unknown> => { saveRun(store, newRun(4)); return JSON.parse(store.data.get(RUN_KEY) as string); };
  assert.ok(good() && loadRun(store));
  for (const bad of ['', '{', '[]', '7', '"x"', '{}', '{"day":3,"bloom":10}',
    JSON.stringify({ ...good(), house: 'cellar' }), JSON.stringify({ ...good(), deck: ['wheat', 'turnip'] }), JSON.stringify({ ...good(), planters: [{ crop: 'triffid', growth: 1 }] }),
    JSON.stringify({ ...good(), strains: { wheat: 'oats' } }), JSON.stringify({ ...good(), weather: [] }), JSON.stringify({ ...good(), offers: null }), JSON.stringify({ ...good(), day: 999 }), JSON.stringify({ ...good(), day: -5 }), JSON.stringify({ ...good(), larder: null }), JSON.stringify({ ...good(), larder: { grain: 1 } }),
    JSON.stringify({ ...good(), held: [null] }), JSON.stringify({ ...good(), held: [{}] }), JSON.stringify({ ...good(), pending: [{}] }), JSON.stringify({ ...good(), pending: [{ kind: 'draft', options: ['turnip'] }] }),
    JSON.stringify({ ...good(), years: [{ id: 'oven', rule: 'mud', given: null }] })]) {
    store.data.set(RUN_KEY, bad);
    assert.equal(loadRun(store), null, bad.slice(0, 60));
  }
  const over = newRun(4);
  over.phase = 'lost';
  saveRun(store, over);
  assert.equal(loadRun(store), null);
  assert.equal(loadRun(null), null);
  store.data.set(WINS_KEY, '{"walled":true}');
  assert.deepEqual(winsOf(loadBest(store)), []);
  assert.deepEqual(winsOf(addBest(store, { walled: 1 }, 'sea', 1)), ['walled', 'sea']);
  assert.deepEqual(winsOf(loadBest(store)), ['walled', 'sea']);
  assert.deepEqual(winsOf(addBest(store, {}, 'north', 1)), ['walled', 'sea', 'north'], 'a win from another tab is kept');
  store.data.clear();
  store.data.set(WINS_KEY, '["sea","attic"]');
  assert.deepEqual(winsOf(loadBest(store)), ['sea']);
});

// ---- the hedge

test('the hedge: once a year, twice a run, up to six planters, and old blight comes up with it', () => {
  const run = fresh();
  run.frost = -1000;
  run.blight = 0;
  assert.ok(hedgeAvailable(run));
  assert.ok(clearHedge(run));
  assert.equal(run.planters.length, HOUSES.walled.planters + 1);
  assert.ok(run.planters[HOUSES.walled.planters].hedge);
  assert.deepEqual([run.blight, run.blightFloor], [HEDGE_FLOOR[0], HEDGE_FLOOR[0]]);
  assert.equal(clearHedge(run), false, 'once a year');
  advanceTo(run, YEAR_DAYS);
  assert.ok(clearHedge(run));
  assert.equal(run.blightFloor, HEDGE_FLOOR[0] + HEDGE_FLOOR[1]);
  advanceTo(run, 2 * YEAR_DAYS);
  assert.equal(run.planters.length, PLANTERS_MAX);
  assert.equal(clearHedge(run), false, 'no room for a seventh planter');
  const ruin = fresh(3, 'ruin');
  for (const year of [1, 2, 3]) { ruin.clearedYear = 0; assert.equal(clearHedge(ruin), year < 3, 'twice a run also where there is room'); }
  assert.deepEqual([ruin.planters.length, ruin.blightFloor], [5, BLIGHT_MAX]);
});

test('the hedge says its price before it is cut, and that is the price', () => {
  const run = fresh();
  run.blight = 0;
  assert.deepEqual(hedgeCost(run), { from: 0, to: 1, floor: 1, less: HEDGE_POLLEN, gale: 3 });
  assert.match(hedgeAsk(run).body, /^You gain a planter.*Blight goes from 0 to 1, and never below 1 again\. The wildlife leaves for good\. Every harvest gives 1 less of each good, and the next Gale adds 3 more Frost\.$/);
  assert.ok(clearHedge(run));
  run.clearedYear = 0;
  const cost = hedgeCost(run);
  assert.deepEqual(cost, { from: 1, to: 5, floor: 5, less: 3, gale: 12 });
  const ask = hedgeAsk(run);
  assert.equal(ask.title, 'Cut the rest, for Blight 5?');
  assert.match(ask.body, /^Blight goes from 1 to 5, and never below 5 again\. Every harvest gives 3 less of each good, and the next Gale adds 12 more Frost\. You gain/);
  const before = harvestYield(run, planter('wheat', 9)).grain!;
  assert.ok(clearHedge(run));
  assert.deepEqual([run.blight, run.blightFloor, before - harvestYield(run, planter('wheat', 9)).grain!], [cost.to, cost.floor, cost.less]);
  run.clearedYear = 0; run.stats.cleared = 1; run.day = 2 * YEAR_DAYS;
  assert.doesNotMatch(hedgeAsk(run).body, /Gale/, 'the third Gale ends the run and adds nothing');
});

test('a strain says which good it ends, and an occasion which good you cannot come by', () => {
  const loses = Object.entries(STRAINS).flatMap(([id, pair]) => pair.map((s) => [s.id, strainLoses(id, s)] as const)).filter(([, g]) => g.length);
  assert.deepEqual(loses, [['atticsage', ['herbs']], ['albumpea', ['blooms']]]);
  const run = fresh();
  run.deck = ['sweetpea', 'press', 'mill'];
  run.planters = [planter(null)];
  assert.deepEqual([...supply(run)].sort(), ['blooms', 'pressed']);
  run.strains = { sweetpea: 'albumpea' };
  assert.deepEqual([...supply(run)], ['pressed']);
  run.planters = [planter('rye', 1)];
  assert.deepEqual([...supply(run)].sort(), ['flour', 'grain', 'pressed']);
});

// ---- determinism

test('the same seed and the same choices play out the same run', () => {
  const play = (seed: number): Run => {
    const run = newRun(seed);
    for (let d = 0; d < 20 && run.phase === 'play'; d += 1) {
      while (run.pending.length) choose(run, 0);
      run.planters.forEach((p, i) => { if (isRipe(run, p)) harvest(run, i); });
      for (let i = run.hand.length - 1; i >= 0; i -= 1) {
        const targets = targetsFor(run, i);
        if (!blockedReason(run, i)) playCard(run, i, targets[0] ?? -1);
      }
      endDay(run);
    }
    return run;
  };
  const strip = (r: Run) => ({ ...r, rng: null });
  assert.deepEqual(strip(play(77)), strip(play(77)));
  assert.notDeepEqual(strip(play(77)).planters, strip(play(78)).planters);
});
