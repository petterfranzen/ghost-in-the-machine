// The words and the screen: explanations for every bar and card, the
// walkthrough's storage, and the HTML the page is built from.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CARDS, PAGES, STRAINS } from '../src/cards.ts';
import { dayInfo, daysToGale } from '../src/calendar.ts';
import { choose, deliver, endDay, fillOrder, newRun, PACE, thisYear } from '../src/garden.ts';
import { HOUSE_IDS, HOUSES } from '../src/houses.ts';
import type { Choice } from '../src/garden.ts';
import { mulberry32 } from '../src/rng.ts';
import { OCCASIONS, offerOccasions, YEAR_RULES } from '../src/year.ts';
import { barTip, cardTipById, KEYWORDS, occasionTip, orderTip, pageTip, SEASON_TIP } from '../src/glossary.ts';
import { getStorage, hiddenParts, INTRO_KEY, INTRO_STEPS, loadSeen, newParts, PARTS, saveSeen } from '../src/intro.ts';
import type { StorageLike } from '../src/intro.ts';
import { harvestIcons } from '../src/motion.ts';
import { cardHtml, cardShort, plateSize, renderShell } from '../src/render.ts';
import type { View } from '../src/render.ts';
import { emptyLarder, REGULAR_INFO } from '../src/orders.ts';
import { playRun } from '../tools/simulate.ts';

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

test('the first morning explains four things; every other part waits until it matters, then shows with one short note', () => {
  assert.deepEqual(INTRO_STEPS.map((s) => s.target), ['bloom', 'frost', 'garden', 'hand']);
  for (const s of [...INTRO_STEPS, ...PARTS.flatMap((p) => p.step ?? [])]) assert.ok(s.body.split(' ').length <= 40, `${s.title} is short`);
  const run = newRun(5);
  assert.deepEqual(hiddenParts(run, []), ['second', 'year', 'blight', 'stove', 'hedge']);
  assert.deepEqual(hiddenParts(run, PARTS.map((p) => p.id)), [], 'a player who has met them sees everything at once');
  assert.deepEqual(newParts(run, []), []);
  const first = renderShell({ ...viewOf(), run, hidden: hiddenParts(run, []) });
  for (const gone of ['data-coach="blight"', 'data-hedge', 'data-stoke', 'class="occasion']) assert.ok(!first.includes(gone), gone);
  assert.equal((first.match(/data-fill="/g) ?? []).length, 3);
  // A whole sensible run meets every one of them, and never more than two in a day.
  const seen: string[] = [];
  playRun(1007, 'sensible', 'walled', (r) => {
    const now = newParts(r, seen).filter((p) => p.step);
    assert.ok(now.length <= 2, now.map((p) => p.id).join());
    seen.push(...newParts(r, seen).map((p) => p.id));
  });
  assert.equal(seen.length, PARTS.length, seen.join());
});

test('the walkthrough is remembered once seen', () => {
  const store = memory();
  assert.deepEqual(loadSeen(store), []);
  assert.equal(saveSeen(store, ['start', 'year']), true);
  assert.deepEqual(loadSeen(store), ['start', 'year']);
  for (const odd of ['1', '{', 'null', '{"start":1}']) { store.data.set(INTRO_KEY, odd); assert.deepEqual(loadSeen(store), []); }
});

test('without storage the walkthrough falls back to showing, and nothing throws', () => {
  assert.equal(getStorage(() => { throw new Error('blocked'); }), null);
  assert.equal(getStorage(() => undefined), null);
  assert.deepEqual(loadSeen(null), []);
  assert.equal(saveSeen(null, ['start']), false);
  assert.deepEqual(loadSeen(throwing), []);
  assert.equal(saveSeen(throwing, ['start']), false);
});

// ---- the screen

// The third morning of a run, its first draft and occasion chosen.
const viewOf = (over: Partial<View> = {}): View => {
  const run = newRun(5);
  for (let d = 0; d < 2; d += 1) { endDay(run); while (run.pending.length) choose(run, 0); }
  return { screen: 'play', run, sheet: null, toast: null, coach: null, picked: null, selected: null, deckOpen: false, pulse: [], finePointer: false, ...over };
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
  assert.equal((html.match(/class="bed is-target is-empty"/g) ?? []).length, 2);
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
  for (let d = 0; d < 2; d += 1) { while (run.pending.length) choose(run, 0); endDay(run); }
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
  assert.ok(html.includes('before the third Gale arrives') && html.includes(`Aim for ${PACE[0]} Bloom`) && html.includes(`Aim for ${PACE[1]} Bloom`));
  assert.equal((html.match(/class="ribbon__pace/g) ?? []).length, 2);
});

test('a changing crop shows both strains, and the hand shows the one you chose', () => {
  const v = viewOf();
  v.run.pending = [{ kind: 'strain', crop: 'wheat', options: STRAINS.wheat.map((x) => x.id) }];
  const html = renderShell(v);
  for (const x of STRAINS.wheat) assert.ok(html.includes(x.name) && html.includes(x.text), x.id);
  choose(v.run, 1);
  v.run.hand = ['wheat'];
  assert.ok(renderShell(v).replace(/\u00ad/g, '').includes(`<span class="card__name">${STRAINS.wheat[1].name}</span>`));
  assert.equal(cardTipById('wheat', v.run.strains).title, STRAINS.wheat[1].name);
});

test('a choice is picked first and taken by its button, whichever kind it is', () => {
  const v = viewOf();
  const [a, b] = offerOccasions(1, [], [], [], mulberry32(3));
  const kinds: Choice[] = [{ kind: 'draft', options: ['wheat', 'sage', 'compost'] }, { kind: 'strain', crop: 'wheat', options: STRAINS.wheat.map((x) => x.id) }, { kind: 'occasion', options: [a, b] }];
  for (const choice of kinds) {
    v.run.pending = [choice];
    const before = renderShell({ ...v, picked: null });
    assert.equal((before.match(/data-pick="/g) ?? []).length, choice.options.length, choice.kind);
    assert.ok(!before.includes('data-choose') && before.includes('Tap one to pick it'));
    const after = renderShell({ ...v, picked: 1 });
    assert.equal((after.match(/aria-pressed="true"/g) ?? []).length, 1);
    assert.match(after, /data-choose="1">Take \S/);
  }
});

test('the first page offers four glasshouses, locks the later ones until enough are won, and carries a saved run on', () => {
  const start = (over: Partial<View>): string => renderShell({ ...viewOf(), screen: 'start', ...over });
  const fresh = start({});
  assert.equal((fresh.match(/data-house="/g) ?? []).length, 4);
  assert.equal((fresh.match(/ disabled/g) ?? []).length, 2);
  assert.ok(!fresh.includes('data-carry-on'));
  assert.equal((start({ best: { walled: 1, sea: 1 } }).match(/ disabled/g) ?? []).length, 0);
  for (const id of HOUSE_IDS) assert.ok(start({ house: id, level: 1, best: { walled: 1, sea: 1, north: 1, ruin: 1 } }).includes(HOUSES[id].rule), id);
  assert.match(start({ saved: newRun(3, 'sea') }), /data-carry-on>Carry on: Sea wall, year 1</);
});

test('on a phone two filled orders for a regular with two new ones share one button, and it says so', () => {
  const v = viewOf();
  for (const id of [901, 902]) v.run.held.push({ id, regular: 'baker', wants: { grain: 1 }, bloom: 5, filledDay: 0 });
  assert.equal(v.run.offers.baker.length, 2);
  const buttons = (): string[] => renderShell(v).match(/data-deliver="\d+"/g) ?? [];
  assert.deepEqual(buttons(), ['data-deliver="901"']);
  assert.match(renderShell(v), /1.of.2/);
  deliver(v.run, 901);
  assert.deepEqual(buttons(), ['data-deliver="902"'], 'the next one takes its place');
});

test('a delivery wears the mark of a play until you have walked today', () => {
  const v = viewOf();
  thisYear(v.run)!.rule = 'tired'; // not a year of muddy lanes
  for (const [id, regular] of [[1, 'baker'], [2, 'florist']] as const) v.run.held.push({ id, regular, wants: { grain: 1 }, bloom: 5, filledDay: 0 });
  const dots = (): number => (renderShell(v).match(/play-dot/g) ?? []).length;
  assert.equal(dots(), 2);
  deliver(v.run, 1);
  assert.equal(dots(), 0);
});

test('the last day of the Thaw and of High summer says that unfilled orders go', () => {
  const run = newRun(4, 'walled');
  const last = [5, 10]; // evenings before High summer and before the Gale
  const orders = structuredClone(run.offers);
  for (let day = 0; day < 13; day += 1) {
    const at = { ...run, day, pending: [], larder: emptyLarder(), blight: 0, frost: 0, planters: run.planters.map((p) => ({ ...p, crop: null })), offers: dayInfo(day).season === 'gale' ? { baker: [], apothecary: [], florist: [] } : orders };
    const html = renderShell({ ...viewOf(), run: at, hidden: [] });
    const tells = daysToGale(day) === 1 || (dayInfo(day).season === 'thaw' && dayInfo(day + 1).season === 'summer');
    if (tells) last.pop();
    assert.equal(/Unfilled orders go tonight/.test(html), tells, `day ${day + 1}`);
    assert.equal(/last day<\/b>/.test(html), tells, `day ${day + 1}`);
  }
  assert.deepEqual(last, [], 'both evenings came');
});
