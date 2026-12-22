// The words and the screen: explanations for every bar and card, the
// walkthrough's storage, the HTML the page is built from, and the simulator's
// balance targets on a small sample.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CARDS, PAGES } from '../src/cards.ts';
import { choose, newRun } from '../src/garden.ts';
import { barTip, cardTipById, KEYWORDS, orderTip, pageTip, SEASON_TIP } from '../src/glossary.ts';
import { getStorage, INTRO_KEY, INTRO_STEPS, introSeen, markIntroSeen } from '../src/intro.ts';
import type { StorageLike } from '../src/intro.ts';
import { cardHtml, cardShort, plateSize, renderShell } from '../src/render.ts';
import type { View } from '../src/render.ts';
import { REGULAR_INFO } from '../src/orders.ts';
import { playRun, simulate } from '../tools/simulate.ts';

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

test('the walkthrough points at the three bars, the almanac, the planters, the regulars and the hand', () => {
  assert.deepEqual(INTRO_STEPS.map((s) => s.target), ['bloom', 'frost', 'blight', 'almanac', 'garden', 'village', 'hand']);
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
  assert.deepEqual(plateSize(390, 844), [358, 288]);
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
  const start = newRun(5);
  const almanac = renderShell({ ...viewOf(), run: start });
  assert.equal((almanac.match(/class="leaf"/g) ?? []).length, 3);
  assert.ok(renderShell({ ...v, screen: 'won' }).includes('data-restart'));
  assert.ok(cardHtml(CARDS.wheat, { index: 0 }).includes('data-tip="card:wheat"'));
});

test('the end page sums the run up: orders per regular, Bloom by year, one New season', () => {
  const played = playRun(1042, 'thoughtful');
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

// ---- balance

test('the simulator keeps the balance targets (a small sample)', () => {
  const r = simulate(300);
  assert.ok(r.thoughtful.winRate > 0.55 && r.thoughtful.winRate < 0.82, `thoughtful ${r.thoughtful.winRate}`);
  for (const k of ['never-deliver', 'deliver-now', 'always-clear', 'seeds-only'] as const) {
    assert.ok(r[k].winRate < 0.3, `${k} ${r[k].winRate}`);
    assert.ok(r[k].winRate < r.thoughtful.winRate - 0.3, `${k} is not clearly worse`);
  }
  // Leaving the hedge is a real choice: viable, but clearing once still pays more often.
  assert.ok(r['never-clear'].winRate > 0.3 && r['never-clear'].winRate < 0.55, `never-clear ${r['never-clear'].winRate}`);
  assert.ok(r['never-clear'].winRate < r.thoughtful.winRate - 0.1, 'never-clear is not worse than clearing once');
});
