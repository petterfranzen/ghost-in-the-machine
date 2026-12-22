// The words and the screen: explanations for every bar and card, the
// walkthrough's storage, the HTML the page is built from, and the simulator's
// balance targets on a small sample.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CARDS, PAGES, STRAINS } from '../src/cards.ts';
import { choose, deliver, fillOrder, newRun, PACE, thisYear } from '../src/garden.ts';
import { HOUSE_IDS, HOUSES } from '../src/houses.ts';
import { OCCASIONS, YEAR_RULES } from '../src/year.ts';
import { barTip, cardTipById, KEYWORDS, occasionTip, orderTip, pageTip, SEASON_TIP } from '../src/glossary.ts';
import { getStorage, INTRO_KEY, INTRO_STEPS, introSeen, markIntroSeen } from '../src/intro.ts';
import type { StorageLike } from '../src/intro.ts';
import { harvestIcons } from '../src/motion.ts';
import { cardHtml, cardShort, plateSize, renderShell } from '../src/render.ts';
import type { View } from '../src/render.ts';
import { emptyLarder, REGULAR_INFO } from '../src/orders.ts';
import type { HouseId } from '../src/houses.ts';
import { playRun, simulate } from '../tools/simulate.ts';
import type { Style } from '../tools/simulate.ts';

// ---- explanations

test('every card, bar, season and almanac page explains itself', () => {
  for (const id of Object.keys(CARDS)) {
    const tip = cardTipById(id);
    assert.ok(tip.title && tip.body.length > 20, id);
  }
  assert.ok(cardTipById('wheat').keywords?.some(([k]) => k === 'Growth'));
  for (const bar of ['bloom', 'frost', 'blight'] as const) assert.ok(barTip(bar).body.length > 40, bar);
  assert.match(barTip('frost').body, /pushes it back/);
  assert.match(barTip('blight').body, /Gale/);
  for (const s of ['thaw', 'summer', 'gale'] as const) assert.ok(SEASON_TIP[s].body.length > 20);
  for (const id of Object.keys(PAGES)) assert.ok(pageTip(id).body.length > 10);
  assert.match(KEYWORDS.Hedge, /floor/);
  assert.match(orderTip({ id: 1, regular: 'baker', wants: { flour: 2 }, bloom: 5 }, true).body, /Frost falls/);
});

// ---- the walkthrough's storage

const memory = (): StorageLike & { data: Map<string, string> } => {
  const data = new Map<string, string>();
  return { data, getItem: (k) => data.get(k) ?? null, setItem: (k, v) => { data.set(k, v); } };
};
const throwing: StorageLike = {
  getItem: () => { throw new Error('SecurityError'); },
  setItem: () => { throw new Error('QuotaExceededError'); },
};

test('the walkthrough points at the three bars, the year, the planters, the regulars and the hand', () => {
  assert.deepEqual(INTRO_STEPS.map((s) => s.target), ['bloom', 'frost', 'blight', 'year', 'garden', 'village', 'hand']);
});

test('the walkthrough is remembered once seen', () => {
  const store = memory();
  assert.equal(introSeen(store), false);
  assert.equal(markIntroSeen(store), true);
  assert.equal(store.data.get(INTRO_KEY), '1');
  assert.equal(introSeen(store), true);
});

test('without storage the walkthrough falls back to showing, and nothing throws', () => {
  assert.equal(getStorage(() => { throw new Error('blocked'); }), null);
  assert.equal(getStorage(() => undefined), null);
  assert.equal(introSeen(null), false);
  assert.equal(markIntroSeen(null), false);
  assert.equal(introSeen(throwing), false);
  assert.equal(markIntroSeen(throwing), false);
});

// ---- the screen

const viewOf = (over: Partial<View> = {}): View => {
  const run = newRun(5);
  while (run.pending.length) choose(run, 0);
  return { screen: 'play', run, sheet: null, toast: null, coach: null, selected: null, deckOpen: false, pulse: [], finePointer: false, ...over };
};

test('the page shows three ribbons, four days of almanac, the planters and hedge, the regulars and the hand', () => {
  const v = viewOf();
  const html = renderShell(v);
  for (const bar of ['bloom', 'frost', 'blight']) assert.ok(html.includes(`data-coach="${bar}"`), bar);
  assert.equal((html.match(/class="day /g) ?? []).length, 4);
  assert.equal((html.match(/data-planter="/g) ?? []).length, 4);
  assert.ok(html.includes('data-hedge'));
  assert.equal((html.match(/class="regular"/g) ?? []).length, 3);
  assert.equal((html.match(/data-card="/g) ?? []).length, v.run.hand.length);
  assert.ok(!/combat|enemy|intent|energy/i.test(html), 'no card-duel words on the page');
});

test('the plate leaves the hand its room, and End the day is on the page once, in either layout', () => {
  assert.deepEqual(plateSize(1280, 800), [824, 416]);
  assert.deepEqual(plateSize(390, 844), [358, 256]);
  // header 60, almanac 64, message and hand 224, foot 12
  for (const [w, h] of [[1280, 800], [1440, 900], [1024, 768], [1920, 1080]]) assert.ok(plateSize(w, h)[1] + 360 <= h, `${w}x${h}`);
  for (const wide of [true, false]) {
    const html = renderShell({ ...viewOf(), wide });
    assert.equal((html.match(/data-end/g) ?? []).length, 1);
    assert.equal(html.includes('tally'), !wide);
  }
});

test('a selected seed lights up the empty planters; the choice layers and the end page render', () => {
  const v = viewOf();
  const seed = v.run.hand.findIndex((id) => CARDS[id].kind === 'seed');
  assert.ok(seed >= 0);
  const html = renderShell({ ...v, selected: seed });
  assert.equal((html.match(/class="bed is-target is-empty"/g) ?? []).length, 4);
  assert.ok(renderShell({ ...v, screen: 'won' }).includes('data-restart'));
  assert.ok(cardHtml(CARDS.wheat, { index: 0 }).includes('data-tip="card:wheat"'));
});

test('an order says what you have of what it needs, and offers Fill only when it can be filled', () => {
  const v = viewOf();
  v.run.offers = { baker: [{ id: 901, regular: 'baker', wants: { flour: 5 }, bloom: 6 }], apothecary: [], florist: [{ id: 902, regular: 'florist', wants: { herbs: 3, blooms: 3 }, bloom: 9 }] };
  v.run.larder = { ...v.run.larder, flour: 3, herbs: 4, blooms: 3 };
  for (const wide of [true, false]) {
    const html = renderShell({ ...v, wide });
    const ticket = (id: number): string => html.match(new RegExp(`<button class="order[^>]*data-fill="${id}".*?</button>`, 's'))?.[0] ?? '';
    assert.ok(ticket(901).includes('3\u00a0of\u00a05') && !ticket(901).includes('is-met') && !ticket(901).includes('order__act'));
    assert.ok(ticket(902).includes('4\u00a0of\u00a03') && ticket(902).includes('can-fill') && ticket(902).includes('order__act'));
    assert.equal((ticket(902).match(/is-met/g) ?? []).length, 2);
    assert.equal((html.match(/Nothing more this season/g) ?? []).length, 1);
  }
});

test('on a phone a filled order waits in its regular\'s own column', () => {
  const v = viewOf();
  const id = v.run.offers.apothecary[0].id;
  v.run.larder = { grain: 9, flour: 9, herbs: 9, dried: 9, blooms: 9, pressed: 9 };
  assert.ok(fillOrder(v.run, id));
  const columns = renderShell({ ...v, wide: false }).split('class="regular"').slice(1);
  assert.deepEqual(columns.map((c) => c.includes(`data-deliver="${id}"`)), [false, true, false]);
  const wide = renderShell({ ...v, wide: true });
  assert.ok(wide.indexOf(`data-deliver="${id}"`) > wide.indexOf('class="basket"'));
});

test('a ripe crop says Harvest, also when it gives two goods', () => {
  const v = viewOf();
  Object.assign(v.run.planters[0], { crop: 'lavender', growth: 7 });
  Object.assign(v.run.planters[1], { crop: 'wheat', growth: 6 });
  const states = [...renderShell(v).matchAll(/class="bed__state">(.*?)<\/span>/gs)].map((m) => m[1]);
  assert.match(states[0], /^Harvest \d+<svg/);
  assert.match(states[1], /^Harvest \d+/);
});

test('a harvest sends one icon a unit to the larder, six at most, and every good that came in', () => {
  const none = emptyLarder();
  assert.deepEqual(harvestIcons(none, { ...none, grain: 4 }), ['grain', 'grain', 'grain', 'grain']);
  const two = harvestIcons(none, { ...none, herbs: 5, blooms: 5 });
  assert.equal(two.length, 6);
  assert.equal(two.filter((g) => g === 'herbs').length, 3);
  assert.deepEqual(harvestIcons(none, none), []);
});

test('the end page sums the run up: orders per regular, Bloom by year, one way to play on', () => {
  const played = playRun(1042, 'sensible');
  const end = renderShell({ ...viewOf(), run: played.run, screen: played.run.phase === 'won' ? 'won' : 'lost' });
  assert.ok(end.includes('Orders delivered') && end.includes('Bloom by year'));
  assert.equal((end.match(/class="year" role="img"/g) ?? []).length, 3);
  for (const id of ['baker', 'apothecary', 'florist'] as const) assert.ok(end.includes(REGULAR_INFO[id].name), id);
  assert.equal((end.match(/data-restart/g) ?? []).length, 1);
  // a number never sits loose from its noun, so it cannot wrap away from it
  assert.match(end, /[0-9]\u00a0(order|orders|grain|herbs|Bloom)/);
});

test('a card subtitle keeps each number with the noun after it', () => {
  const chamomile = cardShort(CARDS.chamomile); // "4 growth · 3 herbs"
  assert.ok(chamomile.includes('4\u00A0growth'), chamomile);
  assert.ok(chamomile.includes('3\u00A0herbs'), chamomile);
  assert.ok(!chamomile.includes('3 herbs'), chamomile);
  const lavender = cardShort(CARDS.lavender); // two goods joined by " + "
  assert.ok(lavender.includes('3\u00A0herbs + 3\u00A0blooms'), lavender);
  // The fixed subtitles of the non-crop cards too (Togusa's QA on #104: Water wrapped).
  for (const card of Object.values(CARDS)) {
    const short = cardShort(card);
    // no number with a plain space after it, and no "Blight −2" split before a signed number
    assert.ok(!/[0-9] /.test(short) && !/[A-Za-z] [−-][0-9]/.test(short), `${card.id}: "${short}"`);
  }
});

// ---- where the run is going

test('the year opens on two occasions that say what they want, what the year is like and what they earn', () => {
  const run = newRun(5);
  const html = renderShell({ ...viewOf(), run });
  assert.equal((html.match(/class="invite"/g) ?? []).length, 2);
  const choice = run.pending[0];
  assert.ok(choice.kind === 'occasion');
  if (choice.kind === 'occasion') for (const o of choice.options) {
    for (const text of [OCCASIONS[o.id].name, YEAR_RULES[o.rule].text, PAGES[o.prize as string].text]) assert.ok(html.includes(text), text);
    assert.match(occasionTip(o).body, /Wants/);
  }
});

test('the year\'s occasion stays in view with what is set aside, and offers to give only when there is something', () => {
  const v = viewOf();
  const y = thisYear(v.run)!;
  Object.assign(y, { id: 'oven', wants: { flour: 5 }, given: { flour: 2 }, state: 'open' });
  const at = (wide: boolean): string => renderShell({ ...v, wide }).match(/<button class="occasion.*?<\/button>/s)?.[0] ?? '';
  for (const wide of [true, false]) {
    assert.ok(at(wide).includes('The new oven') && at(wide).includes('2/5') && at(wide).includes('data-plan') && !at(wide).includes('data-give'));
    v.run.larder.flour = 1;
    assert.ok(at(wide).includes('data-give'));
    v.run.larder.flour = 0;
  }
});

test('the plan lays the three years out: the occasion, the mark to aim for and the Gale of each', () => {
  const html = renderShell({ ...viewOf(), planOpen: true });
  assert.equal((html.match(/class="plan__year/g) ?? []).length, 3);
  assert.ok(html.includes(`Aim for ${PACE[0]} Bloom`) && html.includes(`Aim for ${PACE[1]} Bloom`));
  assert.equal((html.match(/class="ribbon__pace/g) ?? []).length, 2);
});

test('a changing crop shows both strains, and the hand shows the one you chose', () => {
  const v = viewOf();
  v.run.pending = [{ kind: 'strain', crop: 'wheat', options: STRAINS.wheat.map((x) => x.id) }];
  const html = renderShell(v);
  for (const x of STRAINS.wheat) assert.ok(html.includes(x.name) && html.includes(x.text), x.id);
  choose(v.run, 1);
  v.run.hand = ['wheat'];
  assert.ok(renderShell(v).includes(`<span class="card__name">${STRAINS.wheat[1].name}</span>`));
  assert.equal(cardTipById('wheat', v.run.strains).title, STRAINS.wheat[1].name);
});

test('the first page offers four glasshouses, locks the later ones until enough are won, and carries a saved run on', () => {
  const start = (over: Partial<View>): string => renderShell({ ...viewOf(), screen: 'start', ...over });
  const fresh = start({});
  assert.equal((fresh.match(/data-house="/g) ?? []).length, 4);
  assert.equal((fresh.match(/ disabled/g) ?? []).length, 2);
  assert.ok(!fresh.includes('data-carry-on'));
  assert.equal((start({ wins: ['walled', 'sea'] }).match(/ disabled/g) ?? []).length, 0);
  for (const id of HOUSE_IDS) assert.ok(start({ house: id, wins: [...HOUSE_IDS] }).includes(HOUSES[id].rule), id);
  assert.match(start({ saved: newRun(3, 'sea') }), /data-carry-on>Carry on: Sea wall, year 1</);
});

test('a delivery wears the mark of a play until you have walked today', () => {
  const v = viewOf();
  for (const id of [1, 2]) v.run.held.push({ id, regular: 'baker', wants: { grain: 1 }, bloom: 5, filledDay: 0 });
  const dots = (): number => (renderShell(v).match(/play-dot/g) ?? []).length;
  assert.equal(dots(), 2);
  deliver(v.run, 1);
  assert.equal(dots(), 0);
});

// ---- balance

test('balance: careless play nearly never wins, sensible play mostly fails, bad habits cost, and each house is harder', () => {
  const N = 300;
  const win = (style: Style, house?: HouseId): number => simulate(N, style, house).winRate;
  const sensible = win('sensible');
  assert.ok(sensible > 0.25 && sensible < 0.47, `sensible ${sensible}`);
  assert.ok(win('careless') < 0.05);
  for (const habit of ['never-deliver', 'deliver-now', 'always-clear', 'seeds-only'] as const) assert.ok(win(habit) < sensible - 0.15, habit);
  assert.ok(win('skip-occasions') < sensible - 0.08, 'the occasions are worth their goods');
  assert.ok(win('sensible', 'ruin') < win('sensible', 'north') + 0.02, 'the ruin is the hardest');
  assert.ok(win('sensible', 'north') < sensible - 0.05, 'the north slope is harder than the walled garden');
});

test('balance: a player who looks ahead wins the walled garden about twice as often as a sensible one', () => {
  const N = 12;
  const skilled = simulate(N, 'skilled').winRate;
  assert.ok(skilled >= 0.58, `skilled ${skilled}`);
});
