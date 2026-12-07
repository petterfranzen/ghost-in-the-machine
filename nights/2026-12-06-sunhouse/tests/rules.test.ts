// The rules: the calendar and forecast, the three bars and how they pull on
// each other, crops and their two uses, processing, orders (fill, hold,
// deliver), Blight and the Gale, drafts, the almanac, the hedge, the hand,
// and that a seed always plays out the same.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CARDS, CROPS, PROCESS_MAX } from '../src/cards.ts';
import { dayInfo, daysToGale, forecast, makeWeather, RUN_DAYS, SEASON_DAYS, YEAR_DAYS } from '../src/calendar.ts';
import {
  BLIGHT_MAX, BLIGHT_SAFE, BLOOM_GOAL, choose, clearHedge, deliver, endDay, fillOrder, FROST_MAX, FROST_PER_DAY,
  frostRelief, GALE_JUMP, GALE_JUMP_PER_BLIGHT, galeJump, growthToday, harvest, harvestYield, HEDGE_FLOOR, HEDGE_GROWTH,
  HEDGE_YIELD, HEDGE_POLLEN, hedgeStands, hedgeAvailable, isRipe, newRun, PLANTERS_MAX, PLANTERS_START, playCard, playsLeft, blockedReason, targetsFor,
} from '../src/garden.ts';
import type { Planter, Run } from '../src/garden.ts';
import { canFill, makeOffers, missing, orderBloom, REGULARS } from '../src/orders.ts';
import { mulberry32 } from '../src/rng.ts';

// A run with its opening choices made (almanac page 0, no draft card), so
// the tests start from a plain hand.
function fresh(seed = 7): Run {
  const run = newRun(seed);
  while (run.pending.length) choose(run, run.pending[0].kind === 'almanac' ? 0 : null);
  run.pages = [];
  return run;
}

const planter = (crop: string | null, growth = 0, extra: Partial<Planter> = {}): Planter =>
  ({ crop, growth, mulch: false, cloche: false, fed: 0, hedge: false, ...extra });

// Advance to the morning of `day`, skipping every choice.
function advanceTo(run: Run, day: number): void {
  while (run.day < day && run.phase === 'play') {
    while (run.pending.length) choose(run, run.pending[0].kind === 'almanac' ? 0 : null);
    endDay(run);
  }
  while (run.pending.length) choose(run, run.pending[0].kind === 'almanac' ? 0 : null);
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

test('the third winter ends the run if Bloom is not full', () => {
  const run = fresh(3);
  run.frost = -1000; // keep Frost out of the way
  advanceTo(run, RUN_DAYS - 1);
  endDay(run);
  assert.equal(run.phase, 'lost');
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
  assert.equal(isRipe(run.planters[0]), false);
  run.planters[0].growth += 1;
  assert.ok(isRipe(run.planters[0]));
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
  assert.match(blockedReason(run, 0) ?? '', /played 2 cards/);
});

test('Water gives 2 growth on a rainy day', () => {
  const run = fresh();
  run.planters[0] = planter('wheat', 0);
  run.hand = ['water'];
  run.weather[run.day] = 'rain';
  playCard(run, 0, 0);
  assert.equal(run.planters[0].growth, 2);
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
  assert.equal(jump, GALE_JUMP + 2 * GALE_JUMP_PER_BLIGHT);
  endDay(run);
  assert.equal(run.frost, FROST_PER_DAY + jump);
  assert.equal(run.planters[0].crop, null, 'the ripe crop rotted');
  assert.equal(run.planters.filter((p) => p.crop).length, 1, 'two growing crops withered (Blight 2)');
  assert.equal(run.planters[3].crop, 'wheat', 'the cloche kept its crop');
  assert.deepEqual(run.larder, { grain: 0, flour: 2, herbs: 0, dried: 1, blooms: 0, pressed: 0 });
  assert.deepEqual([run.stats.rotted, run.stats.withered, run.stats.spoiled], [1, 2, 8]);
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

// ---- drafts and the almanac

test('a new year opens an almanac page, then a seed draft; the drafted card is drawn today', () => {
  const run = newRun(9);
  assert.deepEqual(run.pending.map((c) => c.kind), ['almanac', 'draft']);
  assert.equal(run.hand.length, 0, 'no hand until the choices are made');
  assert.equal(choose(run, null), false, 'an almanac page must be chosen');
  const page = (run.pending[0].options as string[])[1];
  assert.ok(choose(run, 1));
  assert.deepEqual(run.pages, [page]);
  const draft = run.pending[0].options;
  assert.equal(new Set(draft).size, 3);
  assert.ok(draft.filter((id) => CARDS[id].kind === 'seed').length >= 2);
  choose(run, 0);
  assert.ok(run.hand.includes(draft[0]));
  assert.ok(run.deck.includes(draft[0]));
  assert.equal(run.deck.length, 11);
});

test('drafts come every Thaw and High summer, almanac pages every year, never the same page twice', () => {
  const run = newRun(2);
  run.frost = -1000;
  let drafts = 0;
  const pages: string[] = [];
  while (run.phase === 'play' && run.day < RUN_DAYS - 1) {
    while (run.pending.length) {
      const c = run.pending[0];
      if (c.kind === 'draft') drafts += 1;
      else { assert.ok(c.options.every((p) => !pages.includes(p))); pages.push(c.options[0]); }
      choose(run, 0);
    }
    endDay(run);
  }
  assert.equal(drafts, 6);
  assert.equal(pages.length, 3);
});

test('almanac pages with a cost: Many hands raises Blight and its floor; Early thaw eases Frost', () => {
  const run = newRun(1);
  run.pending[0] = { kind: 'almanac', options: ['manyhands', 'earlythaw', 'bees'] };
  choose(run, 0);
  assert.deepEqual([run.blight, run.blightFloor], [2, 1]);
  run.frost = 8;
  run.pending.unshift({ kind: 'almanac', options: ['earlythaw'] });
  choose(run, 0);
  assert.equal(run.frost, 3);
  assert.equal(galeJump(run), GALE_JUMP + run.blight * GALE_JUMP_PER_BLIGHT + 2);
});

// ---- the hedge

test('the hedge: once a year, up to six planters, and old blight comes up with it', () => {
  const run = fresh();
  run.frost = -1000;
  run.blight = 0;
  assert.ok(hedgeAvailable(run));
  assert.ok(clearHedge(run));
  assert.equal(run.planters.length, PLANTERS_START + 1);
  assert.ok(run.planters[PLANTERS_START].hedge);
  assert.deepEqual([run.blight, run.blightFloor], [HEDGE_FLOOR[0], HEDGE_FLOOR[0]]);
  assert.equal(clearHedge(run), false, 'once a year');
  advanceTo(run, YEAR_DAYS);
  assert.ok(clearHedge(run));
  assert.equal(run.blightFloor, HEDGE_FLOOR[0] + HEDGE_FLOOR[1]);
  advanceTo(run, 2 * YEAR_DAYS);
  assert.equal(run.planters.length, PLANTERS_MAX);
  assert.equal(clearHedge(run), false, 'no room for a seventh planter');
});

// ---- determinism

test('the same seed and the same choices play out the same run', () => {
  const play = (seed: number): Run => {
    const run = newRun(seed);
    for (let d = 0; d < 20 && run.phase === 'play'; d += 1) {
      while (run.pending.length) choose(run, 0);
      run.planters.forEach((p, i) => { if (isRipe(p)) harvest(run, i); });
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
