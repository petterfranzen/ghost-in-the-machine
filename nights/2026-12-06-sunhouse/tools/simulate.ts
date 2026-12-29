// The balance simulator. It plays whole runs over the real rules
// (src/garden.ts), one seed a run, as three kinds of player:
//
//   careless   takes the first thing offered, plays whatever is playable, fills
//              any order, walks to the village the moment there is one to carry.
//   sensible   a rule of thumb for everything: sows what the orders lack, waters
//              what is nearly ripe, holds deliveries until Frost makes them
//              worth it, sets goods aside once the orders are served.
//   skilled    looks ahead: tries each move open to it, plays the run on from
//              there a few times as the sensible player would with cards and
//              skies it cannot know redrawn, and makes the best one. It sees
//              only what a player sees.
//
// and as the sensible player with one bad habit each (see HABITS).
//
// Run:  node tools/simulate.ts [runs] [skilled runs] [house] [level]
// For every level of every house in one table: node tools/levels.ts
import { CARDS, cropAs, CROPS, PROCESSED_FROM, STRAINS } from '../src/cards.ts';
import type { Good } from '../src/cards.ts';
import { dayInfo, daysToGale, FORECAST_DAYS, LAST_DAY, makeWeather, YEARS } from '../src/calendar.ts';
import {
  basketFull, blockedReason, BLIGHT_SAFE, BLOOM_GOAL, canDeliver, canStoke, choose, clearHedge, cropOf, deliver, deliveryBloom, digging, endDay, fillOrder, FROST_MAX,
  FROST_PER_DAY, galeJump, give, giveable, growthToday, harvest, hedgeAvailable, isRipe, newRun, planAhead, playCard, playCost, playsLeft, stoke, STOVE_WARMTH, targetsFor, thisYear, today, turnLoss, walkCost,
} from '../src/garden.ts';
import type { Run } from '../src/garden.ts';
import { HOUSE_IDS } from '../src/houses.ts';
import type { HouseId } from '../src/houses.ts';
import { canFill, REGULARS } from '../src/orders.ts';
import type { Order, Wants } from '../src/orders.ts';
import { settingOn } from '../src/levels.ts';
import { mulberry32, shuffle } from '../src/rng.ts';

export const HABITS = ['never-deliver', 'deliver-now', 'skip-occasions', 'never-clear', 'always-clear', 'seeds-only'] as const;
export type Style = 'careless' | 'sensible' | 'skilled' | typeof HABITS[number];
export const STYLES: Style[] = ['careless', 'sensible', 'skilled', ...HABITS];

export interface Result {
  won: boolean;
  days: number;
  actions: number; // quick taps: harvests, orders, setting aside, the hedge
  plays: number; // cards played (pick the card, then its planter)
  choices: number; // occasions, drafts and strains
  run: Run;
}

// ---- the sensible player's rules of thumb

const PRIZE = ['manyhands', 'patience', 'hardy', 'cellar', 'millwheel', 'barrel', 'coldframe', 'bees', 'longlight', 'earlythaw'];
const RULE = ['tired', 'lowsun', 'fussy', 'mud', 'close', 'hard', 'sharp']; // mildest first
export const LIKED: Record<string, number> = { wheat: 0, rye: 1, chamomile: 0, sage: 0, sweetpea: 0, poppy: 0, marigold: 0, lavender: 0 };
const FAMILY: Record<Good, Good> = { grain: 'grain', flour: 'grain', herbs: 'herbs', dried: 'herbs', blooms: 'blooms', pressed: 'blooms' };
const total = (w: Wants): number => { let s = 0; for (const g in w) s += w[g as Good] ?? 0; return s; };

export function pickChoice(run: Run, style: Style): number | null {
  const choice = run.pending[0];
  if (style === 'careless') return run.seed % choice.options.length;
  if (choice.kind === 'occasion') {
    const score = (o: typeof choice.options[number]): number => -total(o.wants) * 0.6 - RULE.indexOf(o.rule) * 0.5 - (o.prize ? PRIZE.indexOf(o.prize) * 0.4 : 0);
    return score(choice.options[0]) >= score(choice.options[1]) ? 0 : 1;
  }
  if (choice.kind === 'strain') return LIKED[choice.crop];
  const count = (id: string): number => run.deck.filter((c) => c === id).length;
  const score = (id: string): number => {
    const card = CARDS[id];
    if (style === 'seeds-only') return card.kind === 'seed' ? 1 + CROPS[id].days / 10 : -1;
    if (id === 'prune') return count(id) === 0 ? 4.5 : 1;
    if (card.kind !== 'seed') return count(id) === 0 ? 3 : 0.8;
    const good = Object.keys(CROPS[id].yields)[0];
    const same = run.deck.filter((c) => CARDS[c].crop && Object.keys(CROPS[c].yields).includes(good)).length;
    return 3.5 - same * 0.4 + (CROPS[id].days <= 3 ? 0.5 : 0);
  };
  let best = 0;
  choice.options.forEach((id, i) => { if (score(id) > score(choice.options[best])) best = i; });
  return score(choice.options[best]) < 0 ? null : best;
}

// What each family (grain, herbs, blooms) is short of: the open orders and the
// occasion, less the larder and what is growing. (This runs millions of times
// in a look-ahead, so it walks the plain objects rather than listing them.)
type Goods = Partial<Record<Good, number>>;
function shortfall(run: Run, style: Style): Record<string, number> {
  const d: Record<string, number> = { grain: 0, herbs: 0, blooms: 0 };
  const add = (goods: Goods, times: number): void => { for (const g in goods) d[FAMILY[g as Good]] += (goods[g as Good] ?? 0) * times; };
  for (const r of REGULARS) for (const o of run.offers[r]) add(o.wants, 1);
  const y = planAhead(run);
  if (y?.state === 'open' && style !== 'skip-occasions') { add(y.wants, 1); add(y.given, -1); }
  add(run.larder, -1);
  for (const p of run.planters) if (p.crop) add(cropOf(run, p.crop).yields, -0.8);
  return d;
}

function processedWanted(run: Run, into: Good, style: Style): number {
  let n = 0;
  for (const r of REGULARS) for (const o of run.offers[r]) n += o.wants[into] ?? 0;
  const y = planAhead(run);
  if (y?.state === 'open' && style !== 'skip-occasions') n += (y.wants[into] ?? 0) - (y.given[into] ?? 0);
  return n;
}

// Salt in the air: the last two days of the Thaw and of High summer's first half, when fresh goods have to be turned.
const turnSpoils = (run: Run): boolean => {
  if (!settingOn(run, 'salt')) return false;
  const { season, seasonLength, dayOfSeason } = today(run);
  const left = (season === 'thaw' ? seasonLength : seasonLength / 2) - dayOfSeason;
  return season !== 'gale' && left > 0 && left <= 2;
};

const need = (yields: Goods, short: Record<string, number>): number => { let s = 0; for (const g in yields) s += Math.max(0, short[FAMILY[g as Good]]); return s; };

function cardScore(run: Run, index: number, target: number, style: Style, short: Record<string, number>): number {
  const card = CARDS[run.hand[index]];
  const info = today(run);
  const toGale = daysToGale(run.day);
  if (style === 'seeds-only' && card.kind !== 'seed') return -1;
  const p = run.planters[target];
  // Loose panes: cutting blight out in time is worth more than most cards.
  const airing = settingOn(run, 'panes') && info.season === 'summer' && toGale <= 4 && run.blight > run.blightFloor ? 1 : 0;
  // Dug in beside a growing crop: for a play nothing better wants. Rated like Water, it
  // crowds out Compost and Press, and the last three glasshouses are won 4 to 10 points less.
  if (card.crop && p.crop) return p.growth + 1 + growthToday(run, p, run.weather[run.day]) >= cropOf(run, p.crop).days ? 1.3 : 0.95;
  if (card.crop) {
    const crop = cropOf(run, card.crop);
    const wanted = need(crop.yields, short);
    let s = 3 + Math.min(wanted, 6) * 0.3 + total(crop.yields) * 0.2;
    if (info.season === 'gale') s -= 0.5;
    else if (settingOn(run, 'bare') && toGale <= 2) s += 1; // a bed that will not ripen still keeps the Gale out
    else if (toGale < crop.days && !crop.galeproof) s -= 1.2;
    if (p.last === card.crop && thisYear(run)?.rule === 'tired') s -= 0.4;
    return s;
  }
  if (card.process) {
    const n = run.larder[card.process];
    const into = PROCESSED_FROM[card.process];
    const wanted = processedWanted(run, into, style) - run.larder[into];
    return Math.min(n, 3) * 0.6 + (info.season !== 'gale' && (toGale <= 2 || turnSpoils(run)) ? n : 0) + (wanted > 0 ? 1.2 + Math.min(wanted, n) * 0.5 : 0);
  }
  switch (card.id) {
    case 'water': return p.growth + 1 + growthToday(run, p, run.weather[run.day]) >= cropOf(run, p.crop as string).days ? 2.6 : 1.4;
    case 'mulch': return !p.mulch && run.weather.slice(run.day, run.day + 3).some((w) => w === 'frost' || w === 'drought') ? 1.8 : 0.4;
    case 'cloche': return p.cloche ? 0 : toGale <= 3 && run.blight >= 1 ? 2.8 : 0.5;
    case 'feed': return p.growth >= 1 ? 2 : 1.2;
    case 'prune': return airing + (run.blight > BLIGHT_SAFE ? 3.8 : run.blight >= BLIGHT_SAFE ? 2 : 0.6);
    case 'compost': {
      const gone = target >= 0 ? CARDS[run.hand[target]] : null;
      const weak = gone && (gone.id === 'water' || gone.id === 'compost') ? 1 : gone?.crop && run.deck.filter((c) => c === gone.id).length > 2 ? 0.6 : -2;
      return airing + (run.blight >= 2 ? 1.6 : 0.6) + (gone ? weak : 0);
    }
  }
  return 0;
}

// The card to play next and its target, or null when nothing is worth it.
export function bestPlay(run: Run, style: Style): [number, number, number] | null {
  let best: [number, number, number] | null = null;
  const short = shortfall(run, style);
  for (let i = 0; i < run.hand.length; i += 1) {
    if (blockedReason(run, i)) continue;
    const targets = CARDS[run.hand[i]].target === 'none' ? [-1] : targetsFor(run, i);
    for (const t of targets.length ? targets : [-1]) {
      if (style === 'careless') return [i, t, 9];
      const s = cardScore(run, i, t, style, short) + (playCost(run, run.hand[i]) ? 0 : 1);
      if (!best || s > best[2]) best = [i, t, s];
    }
  }
  return best && best[2] >= 0.9 ? best : null;
}

export function nextFill(run: Run): number | null {
  if (basketFull(run)) return null;
  for (const r of REGULARS) {
    for (const o of [...run.offers[r]].sort((a, b) => b.bloom - a.bloom)) if (canFill(run.larder, o.wants)) return o.id;
  }
  return null;
}

// Is a walk to the village worth it today, and how much against a card?
function walkWorth(run: Run, style: Style): number {
  if (style === 'never-deliver' || !run.held.length || !canDeliver(run)) return 0;
  if (style === 'deliver-now' || style === 'careless') return 9;
  const bloom = run.held.reduce((s, o) => s + deliveryBloom(run, o), 0);
  if (run.bloom + bloom >= BLOOM_GOAL || run.frost >= FROST_MAX - 10) return 9;
  const toGale = daysToGale(run.day);
  // Into the Gale only if waiting it out would fill the Frost gauge.
  if (toGale <= 1) return today(run).year === YEARS || run.frost + (toGale + 3) * FROST_PER_DAY + galeJump(run) >= FROST_MAX - 5 ? 9 : 0;
  if (run.blight >= BLIGHT_SAFE) return 0;
  return run.frost >= Math.min(bloom, 14) - 3 ? 3.4 : 0;
}

function nextDelivery(run: Run, style: Style): Order | null {
  const worth = (o: Order): number => o.bloom - turnLoss(run, o);
  const held = [...run.held].sort((a, b) => worth(b) - worth(a));
  if (style === 'careless' || style === 'deliver-now' || run.frost >= FROST_MAX - 10 || run.bloom + held.reduce((s, o) => s + o.bloom, 0) >= BLOOM_GOAL) return held[0] ?? null;
  return held.find((o) => run.frost >= deliveryBloom(run, o) - 3 && run.blight <= BLIGHT_SAFE) ?? null;
}

export function wantsHedge(run: Run, style: Style): boolean {
  if (!hedgeAvailable(run) || style === 'never-clear' || style === 'careless') return false;
  return style === 'always-clear' || (run.stats.cleared < 1 && today(run).season !== 'gale');
}

// Would giving now strip an order that is nearly filled? The sensible player
// serves the orders first and the occasion with what is left, until the Gale
// is a week off.
function wantsGive(run: Run, style: Style): boolean {
  if (style === 'skip-occasions' || !Object.keys(giveable(run)).length) return false;
  return true;
}

interface Tally { actions: number; plays: number; choices: number }

// One player's day, from where it stands to just before the evening.
export function playDay(run: Run, style: Style, n: Tally = { actions: 0, plays: 0, choices: 0 }): void {
  const settle = (): void => { while (run.pending.length) { choose(run, pickChoice(run, style)); n.choices += 1; } };
  settle();
  if (wantsHedge(run, style) && clearHedge(run)) n.actions += 1;
  for (let guard = 0; guard < 20 && run.phase === 'play'; guard += 1) {
    for (let i = 0; i < run.planters.length; i += 1) if (isRipe(run, run.planters[i]) && harvest(run, i)) { n.actions += 1; settle(); }
    if (wantsGive(run, style) && give(run)) n.actions += 1;
    for (let id = nextFill(run); id !== null && fillOrder(run, id); id = nextFill(run)) n.actions += 1;
    if (run.phase !== 'play') return;
    const card = bestPlay(run, style);
    const walk = walkWorth(run, style);
    if (walk > 0 && walk >= (card?.[2] ?? 0)) {
      let went = false;
      for (let o = nextDelivery(run, style); o && canDeliver(run) && deliver(run, o.id); o = nextDelivery(run, style)) { n.actions += 1; went = true; }
      if (went) continue;
    }
    if (canStoke(run) && style !== 'careless' && run.frost >= STOVE_WARMTH && (card?.[2] ?? 0) < (run.frost >= FROST_MAX - 8 ? 3 : 1.5)) { stoke(run); n.actions += 1; continue; }
    if (!card || !playCard(run, card[0], card[1])) return;
    n.plays += 1;
  }
}

// ---- the skilled player

// A copy of the run with everything a player cannot see redrawn: the order of
// the draw pile, the sky beyond the almanac, and every later roll.
function imagine(run: Run, salt: number): Run {
  const rng = mulberry32((run.seed ^ Math.imul(salt + 1, 0x9e3779b1)) >>> 0);
  const sky = makeWeather(Math.floor(rng() * 2 ** 31));
  return {
    ...run, rng,
    deck: [...run.deck], draw: shuffle(run.draw, rng), hand: [...run.hand], discard: [...run.discard],
    planters: run.planters.map((p) => ({ ...p })), larder: { ...run.larder },
    offers: { baker: [...run.offers.baker], apothecary: [...run.offers.apothecary], florist: [...run.offers.florist] },
    held: [...run.held], years: run.years.map((y) => ({ ...y, given: { ...y.given } })), strains: { ...run.strains }, picked: { ...run.picked },
    weather: run.weather.map((w, d) => (d < run.day + FORECAST_DAYS ? w : sky[d])),
    pages: [...run.pages], pending: [...run.pending], notes: [],
    stats: {
      ...run.stats, bloomByYear: [...run.stats.bloomByYear], frostByYear: [...run.stats.frostByYear],
      deliveredTo: { baker: { count: 0, goods: {} }, apothecary: { count: 0, goods: {} }, florist: { count: 0, goods: {} } },
    },
  };
}

function finish(run: Run): number {
  while (run.phase === 'play' && run.day <= LAST_DAY) {
    playDay(run, 'sensible');
    if (run.phase !== 'play') break;
    endDay(run);
  }
  // A win is worth most; short of one, a run that got further is worth more.
  return run.phase === 'won' ? 1.5 - run.day / 200 : (run.bloom / BLOOM_GOAL) * 0.4 + run.day / 200;
}

type Move = (run: Run) => void;
let salt = 0;
// Every move is tried on the same few imagined futures; the most promising
// three are then tried on more. The first move is the one to beat: another has
// to look clearly better, or a lucky guess would do as well as a good plan.
const CLEARLY = 0.03;
function bestOf(run: Run, moves: Move[], looks: number): number {
  const base = (salt += looks * 4);
  const worth = moves.map(() => 0);
  const look = (m: number, from: number, to: number): void => {
    for (let k = from; k < to; k += 1) { const r = imagine(run, base + k); moves[m](r); worth[m] += finish(r); }
  };
  let field = moves.map((_, m) => m);
  field.forEach((m) => look(m, 0, looks));
  field = [0, ...field.slice(1).sort((a, b) => worth[b] - worth[a]).slice(0, 3)];
  if (field.length > 1) field.forEach((m) => look(m, looks, looks * 4));
  worth[0] += CLEARLY * looks * 4;
  return field.reduce((a, b) => (worth[b] > worth[a] ? b : a));
}

function skilledDay(run: Run, looks: number, n: Tally): void {
  const settle = (): void => {
    while (run.pending.length) {
      const c = run.pending[0];
      const usual = pickChoice(run, 'sensible');
      const options: (number | null)[] = [usual, ...c.options.map((_, i) => i).filter((i) => i !== usual)];
      if (c.kind === 'draft' && usual !== null) options.push(null);
      choose(run, options[bestOf(run, options.map((o) => (r) => { choose(r, o); }), looks * 2)]);
      n.choices += 1;
    }
  };
  settle();
  if (hedgeAvailable(run) && today(run).dayOfSeason === 0 && bestOf(run, [() => {}, (r) => { clearHedge(r); }], looks * 2) === 1) { clearHedge(run); n.actions += 1; }
  for (let guard = 0; guard < 24 && run.phase === 'play'; guard += 1) {
    const moves: [Move, keyof Tally | null][] = [];
    const seen = new Set<string>();
    run.planters.forEach((p, i) => { if (isRipe(run, p)) moves.push([(r) => { harvest(r, i); }, 'actions']); });
    // Picking is nearly always right; it is only weighed against a sunny day to come.
    if (moves.length && !run.planters.some((p) => p.crop && isRipe(run, p) && cropOf(run, p.crop).show)) { moves[0][0](run); n.actions += 1; settle(); continue; }
    if (Object.keys(giveable(run)).length) moves.push([(r) => { give(r); }, 'actions']);
    if (!basketFull(run)) for (const r of REGULARS) for (const o of run.offers[r]) if (canFill(run.larder, o.wants)) moves.push([(x) => { fillOrder(x, o.id); }, 'actions']);
    if (canStoke(run)) moves.push([(r) => { stoke(r); }, 'actions']);
    if (canDeliver(run)) for (const o of run.held) moves.push([(r) => { deliver(r, o.id); }, 'actions']);
    run.hand.forEach((id, i) => {
      if (blockedReason(run, i)) return;
      let targets = CARDS[id].target === 'none' ? [-1] : targetsFor(run, i);
      if (CARDS[id].target === 'empty' && !digging(run, i)) targets = [targets.find((t) => run.planters[t].hedge), targets.find((t) => !run.planters[t].hedge)].filter((t) => t !== undefined);
      for (const t of targets) {
        const key = `${id}>${CARDS[id].target === 'hand' ? run.hand[t] : t}`;
        if (!seen.has(key)) moves.push([(r) => { playCard(r, i, t); }, 'plays']);
        seen.add(key);
      }
    });
    if (!moves.length) return;
    // The first is the day as the sensible player would see it out; the last
    // is to leave it there.
    const b = bestOf(run, [() => {}, ...moves.map(([m]) => m), (r) => { endDay(r); }], looks) - 1;
    if (b === -1) return playDay(run, 'sensible', n);
    if (b === moves.length) return;
    moves[b][0](run);
    n[moves[b][1] as keyof Tally] += 1;
    settle();
  }
}

export const LOOKS = 4; // futures the skilled player imagines for each move, at first

export function playRun(seed: number, style: Style, house: HouseId = 'walled', trace?: (run: Run) => void, level = 1): Result {
  const run = newRun(seed, house, level);
  const n: Tally = { actions: 0, plays: 0, choices: 0 };
  salt = seed * 1000;
  while (run.phase === 'play' && run.day <= LAST_DAY) {
    if (style === 'skilled') skilledDay(run, LOOKS, n); else playDay(run, style, n);
    trace?.(run);
    if (run.phase !== 'play') break;
    endDay(run);
  }
  return { won: run.phase === 'won', days: run.day + 1, ...n, run };
}

// Real minutes, estimated: reading the morning (gauges, forecast, orders, hand)
// about 10 s, each card played about 6 s (weigh it, pick it, pick its
// planter), each quick tap about 3 s, each choice about 20 s.
export const estimateMinutes = (r: Result): number => (r.days * 10 + r.plays * 6 + r.actions * 3 + r.choices * 20) / 60;

export const median = (xs: number[]): number => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];

export interface Row { winRate: number; medianDays: number; medianMinutes: number }
export function simulate(runs: number, style: Style, house: HouseId = 'walled', from = 1000, level = 1): Row {
  const results = Array.from({ length: runs }, (_, i) => playRun(from + i, style, house, undefined, level));
  return { winRate: results.filter((r) => r.won).length / runs, medianDays: median(results.map((r) => r.days)), medianMinutes: median(results.map(estimateMinutes)) };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const runs = Number(process.argv[2] ?? 2000);
  const deep = Number(process.argv[3] ?? 100);
  const only = process.argv[4] as HouseId | undefined;
  const level = Number(process.argv[5] ?? 1);
  console.log(`${runs} runs a style (skilled ${deep}), seeds from 1000, goal ${BLOOM_GOAL} Bloom, Frost ${FROST_MAX}, level ${level}`);
  console.log('| House | Style | Win rate | Median days | Est. minutes |');
  console.log('|---|---|---|---|---|');
  for (const house of only ? [only] : HOUSE_IDS) for (const style of STYLES) {
    if (house !== 'walled' && (HABITS as readonly string[]).includes(style)) continue;
    const r = simulate(style === 'skilled' ? deep : runs, style, house, 1000, level);
    console.log(`| ${house} | ${style} | ${(r.winRate * 100).toFixed(1)}% | ${r.medianDays} | ${r.medianMinutes.toFixed(1)} |`);
  }
}
