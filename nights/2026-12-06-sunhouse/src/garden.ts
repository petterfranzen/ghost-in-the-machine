// The rules of a run, as pure functions over one plain state object: the
// three bars and how they pull on each other, the planters and the hedge,
// the hand of cards, the seasons' turns, drafts, the almanac and the orders.
// No DOM here; main.ts turns taps into these calls and render.ts draws them.
import { CARDS, CROPS, DRAFT_SEEDS, DRAFT_TOOLS, PAGES, PROCESS_MAX, PROCESSED_FROM, RAW, STARTING_DECK } from './cards.ts';
import type { CardDef, Good } from './cards.ts';
import { dayInfo, isSeasonStart, isYearStart, makeWeather, RUN_DAYS, YEARS } from './calendar.ts';
import type { Weather } from './calendar.ts';
import { canFill, emptyLarder, makeOffers, REGULARS } from './orders.ts';
import type { Larder, Order, RegularId } from './orders.ts';
import { mulberry32, pickN, shuffle } from './rng.ts';
import type { Rng } from './rng.ts';

// ---- the bars

export const BLOOM_GOAL = 96;
export const FROST_MAX = 30;
export const FROST_PER_DAY = 2;
export const GALE_JUMP = 3; // the Gale's arrival adds this at once,
export const GALE_JUMP_PER_BLIGHT = 3; // plus this for every level of Blight
export const BLIGHT_MAX = 6;
export const BLIGHT_SAFE = 2; // above this, every harvest yields 1 less per level
export const BLIGHT_SEASON_DROP = 1; // blight fades a little each Thaw and High summer

// Banking Bloom pushes Frost back one notch per Bloom point, but never below
// zero: Bloom delivered while Frost is low warms nothing.
export const frostRelief = (bloom: number, frost: number): number => Math.min(frost, bloom);

// The hedge: its ground is rich and sheltered, but the deeper you dig the
// more old blight comes up. The first clearing lifts Blight's floor 1, the
// second 4.
export const HEDGE_YIELD = 2;
export const HEDGE_GROWTH = 2;
export const HEDGE_FLOOR = [1, 4];
// While it stands uncut, the hedge is home to wild bees: every harvest
// yields HEDGE_POLLEN more of each good. The first cut loses them for good.
export const HEDGE_POLLEN = 1;
export const hedgeStands = (run: Run): boolean => run.stats.cleared === 0;

// ---- the garden

export const HAND_SIZE = 5;
export const PLAYS_PER_DAY = 2;
export const PLANTERS_START = 4;
export const PLANTERS_MAX = 6;

export interface Planter {
  crop: string | null;
  growth: number;
  mulch: boolean;
  cloche: boolean;
  fed: number;
  hedge: boolean; // a bed won from the hedge
}

export type Choice =
  | { kind: 'almanac'; options: string[] }
  | { kind: 'draft'; options: string[] };

// What one regular took this run: how many orders, and which produce they were for.
export interface RegularTally {
  count: number;
  goods: Partial<Record<Good, number>>;
}

export interface Stats {
  delivered: number;
  heldDeliveries: number; // orders delivered on a later day than filled
  cleared: number;
  withered: number;
  spoiled: number;
  rotted: number;
  deliveredTo: Record<RegularId, RegularTally>; // per regular, for the end-page summary
  bloomByYear: number[]; // the Bloom banked in each year (index 0 is year 1)
  frostByYear: number[]; // the Frost as each year turned
}

export const emptyTallies = (): Record<RegularId, RegularTally> =>
  Object.fromEntries(REGULARS.map((r) => [r, { count: 0, goods: {} }])) as Record<RegularId, RegularTally>;

export interface Run {
  seed: number;
  rng: Rng;
  day: number;
  bloom: number;
  frost: number;
  blight: number;
  blightFloor: number;
  deck: string[];
  draw: string[];
  hand: string[];
  discard: string[];
  plays: number;
  planters: Planter[];
  clearedYear: number; // the year the hedge was last cleared (0: never)
  larder: Larder;
  offers: Record<RegularId, Order[]>;
  held: (Order & { filledDay: number })[];
  weather: Weather[];
  pages: string[];
  pending: Choice[];
  phase: 'play' | 'won' | 'lost';
  notes: string[]; // what just happened, for the journal line
  stats: Stats;
  nextId: number;
}

const emptyPlanter = (hedge = false): Planter => ({ crop: null, growth: 0, mulch: false, cloche: false, fed: 0, hedge });

export function newRun(seed: number): Run {
  const rng = mulberry32(seed);
  const run: Run = {
    seed, rng, day: 0, bloom: 0, frost: 0, blight: 0, blightFloor: 0,
    deck: [...STARTING_DECK], draw: shuffle(STARTING_DECK, rng), hand: [], discard: [], plays: 0,
    planters: Array.from({ length: PLANTERS_START }, () => emptyPlanter()),
    clearedYear: 0, larder: emptyLarder(),
    offers: { baker: [], apothecary: [], florist: [] }, held: [],
    weather: makeWeather(seed), pages: [], pending: [], phase: 'play', notes: [],
    stats: {
      delivered: 0, heldDeliveries: 0, cleared: 0, withered: 0, spoiled: 0, rotted: 0,
      deliveredTo: emptyTallies(), bloomByYear: Array(YEARS).fill(0), frostByYear: Array(YEARS).fill(0),
    },
    nextId: 1,
  };
  beginDay(run);
  return run;
}

export const has = (run: Run, page: string): boolean => run.pages.includes(page);
export const handSize = (run: Run): number => HAND_SIZE + (has(run, 'longlight') ? 1 : 0);
export const playsPerDay = (run: Run): number => PLAYS_PER_DAY + (has(run, 'manyhands') ? 1 : 0);
export const playsLeft = (run: Run): number => Math.max(0, playsPerDay(run) - run.plays);
export const processMax = (run: Run): number => (has(run, 'millwheel') ? 5 : PROCESS_MAX);
export const today = (run: Run) => dayInfo(run.day);
export const isRipe = (p: Planter): boolean => p.crop !== null && p.growth >= CROPS[p.crop].days;
export const isGrowing = (p: Planter): boolean => p.crop !== null && !isRipe(p);
export const canTrade = (run: Run): boolean => run.phase === 'play' && today(run).season !== 'gale';
export const busy = (run: Run): boolean => run.phase !== 'play' || run.pending.length > 0;

function setBlight(run: Run, value: number): void {
  run.blight = Math.min(BLIGHT_MAX, Math.max(run.blightFloor, value));
}

function checkEnd(run: Run): void {
  if (run.phase !== 'play') return;
  if (run.bloom >= BLOOM_GOAL) { run.phase = 'won'; run.notes.push('The Bloom ribbon is full: the village is in flower.'); }
  else if (run.frost >= FROST_MAX) { run.frost = FROST_MAX; run.phase = 'lost'; run.notes.push('Frost has reached the glass before the village was in flower.'); }
}

// ---- cards

function drawCards(run: Run, n: number): void {
  for (let i = 0; i < n; i += 1) {
    if (run.draw.length === 0) {
      if (run.discard.length === 0) return;
      run.draw = shuffle(run.discard, run.rng);
      run.discard = [];
    }
    run.hand.push(run.draw.pop() as string);
  }
}

// Why a card cannot be played right now, or null when it can.
export function blockedReason(run: Run, index: number): string | null {
  const card = CARDS[run.hand[index]];
  if (!card || busy(run)) return 'Not now.';
  const free = card.id === 'water' && has(run, 'barrel');
  if (!free && playsLeft(run) === 0) return `You have played ${playsPerDay(run)} cards today. End the day.`;
  if (card.target === 'empty' && !run.planters.some((p) => p.crop === null)) return 'Every planter is full. Harvest one first.';
  if (card.target === 'crop' && !run.planters.some(isGrowing)) return 'Nothing is growing to tend.';
  if (card.process && run.larder[card.process] === 0) return `You have no ${card.process === 'herbs' ? 'fresh herbs' : card.process === 'blooms' ? 'cut blooms' : 'grain'} to ${card.name.toLowerCase()}.`;
  if (card.id === 'prune' && run.blight <= run.blightFloor) return 'There is no blight to cut out.';
  return null;
}

// The planters (or other hand cards, for Compost) a card can go on.
export function targetsFor(run: Run, index: number): number[] {
  const card = CARDS[run.hand[index]];
  if (!card) return [];
  if (card.target === 'empty') return run.planters.flatMap((p, i) => (p.crop === null ? [i] : []));
  if (card.target === 'crop') return run.planters.flatMap((p, i) => (isGrowing(p) ? [i] : []));
  if (card.target === 'hand') return run.hand.flatMap((_, i) => (i !== index ? [i] : []));
  return [];
}

export const needsTarget = (card: CardDef, run: Run, index: number): boolean =>
  card.target === 'empty' || card.target === 'crop' || (card.target === 'hand' && targetsFor(run, index).length > 0);

// Play the card at `index` on `target` (a planter, or a hand card for Compost).
export function playCard(run: Run, index: number, target = -1): boolean {
  const card = CARDS[run.hand[index]];
  if (!card || blockedReason(run, index)) return false;
  if (needsTarget(card, run, index) && !targetsFor(run, index).includes(target)) return false;
  const planter = run.planters[target];
  switch (card.id) {
    case 'water': planter.growth += run.weather[run.day] === 'rain' ? 2 : 1; break;
    case 'mulch': planter.mulch = true; break;
    case 'cloche': planter.cloche = true; break;
    case 'feed': planter.fed += 1; break;
    case 'prune': setBlight(run, run.blight - 2); break;
    case 'compost': {
      setBlight(run, run.blight - 1);
      if (target >= 0) {
        const gone = run.hand[target];
        run.deck.splice(run.deck.indexOf(gone), 1);
        run.hand.splice(target, 1);
        if (target < index) index -= 1;
        run.notes.push(`${CARDS[gone].name} composted: it leaves your deck.`);
      }
      break;
    }
    default:
      if (card.kind === 'seed') Object.assign(planter, emptyPlanter(planter.hedge), { crop: card.crop, growth: 0 });
      if (card.process) {
        const n = Math.min(run.larder[card.process], processMax(run));
        const into = PROCESSED_FROM[card.process];
        run.larder[card.process] -= n;
        run.larder[into] += n;
        run.notes.push(`${card.name}: ${n} ${card.process} → ${n} ${into}.`);
      }
  }
  if (!(card.id === 'water' && has(run, 'barrel'))) run.plays += 1;
  run.hand.splice(index, 1);
  run.discard.push(card.id);
  return true;
}

// ---- the garden's free actions

// What a ripe planter gives: the crop's yield, +1 per Feed, +1 on hedge
// ground, and 1 less of each good for every Blight level above the safe line.
export const blightPenalty = (run: Run): number => Math.max(0, run.blight - BLIGHT_SAFE);

export function harvestYield(run: Run, p: Planter): Partial<Record<Good, number>> {
  if (!p.crop) return {};
  const out: Partial<Record<Good, number>> = {};
  for (const [g, n] of Object.entries(CROPS[p.crop].yields)) {
    out[g as Good] = Math.max(0, (n ?? 0) + p.fed + (p.hedge ? HEDGE_YIELD : 0) + (hedgeStands(run) ? HEDGE_POLLEN : 0) - blightPenalty(run));
  }
  return out;
}

export function harvest(run: Run, index: number): boolean {
  const p = run.planters[index];
  if (!p || !isRipe(p) || busy(run)) return false;
  const crop = CROPS[p.crop as string];
  for (const [g, n] of Object.entries(harvestYield(run, p))) run.larder[g as Good] += n ?? 0;
  if (crop.cleansing) setBlight(run, run.blight - 1);
  Object.assign(p, emptyPlanter(p.hedge));
  return true;
}

export const hedgeAvailable = (run: Run): boolean =>
  !busy(run) && run.clearedYear < today(run).year && run.planters.length < PLANTERS_MAX;

// Clearing the hedge: one more planter, but Blight rises and its floor with it, for good.
export function clearHedge(run: Run): boolean {
  if (!hedgeAvailable(run)) return false;
  run.planters.push(emptyPlanter(true));
  run.clearedYear = today(run).year;
  run.blightFloor += HEDGE_FLOOR[run.stats.cleared];
  setBlight(run, run.blight + 1);
  run.stats.cleared += 1;
  return true;
}

// ---- orders: fill (and hold), then deliver

export function fillOrder(run: Run, id: number): boolean {
  if (!canTrade(run) || busy(run)) return false;
  for (const regular of REGULARS) {
    const order = run.offers[regular].find((o) => o.id === id);
    if (!order) continue;
    if (!canFill(run.larder, order.wants)) return false;
    for (const [g, n] of Object.entries(order.wants)) run.larder[g as Good] -= n ?? 0;
    run.offers[regular] = run.offers[regular].filter((o) => o.id !== id);
    run.held.push({ ...order, filledDay: run.day });
    return true;
  }
  return false;
}

export const deliveryBloom = (run: Run, order: Order & { filledDay: number }): number =>
  order.bloom + (has(run, 'patience') && order.filledDay < run.day ? 2 : 0);

export function deliver(run: Run, id: number): boolean {
  const i = run.held.findIndex((o) => o.id === id);
  if (i < 0 || !canTrade(run) || busy(run)) return false;
  const order = run.held[i];
  const bloom = deliveryBloom(run, order);
  run.held.splice(i, 1);
  const before = run.bloom;
  run.bloom = Math.min(BLOOM_GOAL, run.bloom + bloom);
  run.frost -= frostRelief(bloom, run.frost);
  setBlight(run, run.blight + 1);
  run.stats.delivered += 1;
  if (order.filledDay < run.day) run.stats.heldDeliveries += 1;
  const tally = run.stats.deliveredTo[order.regular];
  tally.count += 1;
  for (const [g, n] of Object.entries(order.wants)) tally.goods[g as Good] = (tally.goods[g as Good] ?? 0) + (n ?? 0);
  const year = today(run).year;
  run.stats.bloomByYear[year - 1] += run.bloom - before;
  run.stats.frostByYear[year - 1] = run.frost;
  checkEnd(run);
  return true;
}

// ---- drafts and the almanac

export function choose(run: Run, option: number | null): boolean {
  const choice = run.pending[0];
  if (!choice || run.phase !== 'play') return false;
  if (choice.kind === 'almanac') {
    const page = choice.options[option ?? -1];
    if (!page) return false;
    run.pages.push(page);
    if (page === 'manyhands') { run.blightFloor += 1; setBlight(run, run.blight + 2); }
    if (page === 'bees') setBlight(run, run.blight + 1);
    if (page === 'earlythaw') run.frost = Math.max(0, run.frost - 5);
  } else if (option !== null) {
    const card = choice.options[option];
    if (!card) return false;
    run.deck.push(card);
    run.draw.push(card); // on top: you draw it today
  }
  run.pending.shift();
  if (run.pending.length === 0 && run.hand.length === 0) drawCards(run, handSize(run));
  return true;
}

export function draftOptions(rng: Rng): string[] {
  const seeds = pickN(DRAFT_SEEDS, 2, rng);
  return shuffle([...seeds, pickN(DRAFT_TOOLS, 1, rng)[0]], rng);
}

export function almanacOptions(run: Run): string[] {
  return pickN(Object.keys(PAGES).filter((p) => !run.pages.includes(p)), 3, run.rng);
}

// ---- the day

// Blight in the glass lets the Gale in: each level adds to its Frost jump.
export const galeJump = (run: Run): number => GALE_JUMP + run.blight * GALE_JUMP_PER_BLIGHT + (has(run, 'earlythaw') ? 2 : 0);

// The morning: season turns, then the hand (once any choice is made).
function beginDay(run: Run): void {
  const info = today(run);
  if (isSeasonStart(run.day)) {
    if (run.day > 0 && info.season !== 'gale') setBlight(run, run.blight - BLIGHT_SEASON_DROP);
    if (isYearStart(run.day)) {
      run.pending.push({ kind: 'almanac', options: almanacOptions(run) });
    }
    if (info.season === 'gale') galeArrives(run);
    else {
      for (const r of REGULARS) { run.offers[r] = makeOffers(r, info.year, run.rng, run.nextId); run.nextId += 2; }
      run.pending.push({ kind: 'draft', options: draftOptions(run.rng) });
    }
  }
  checkEnd(run);
  if (run.pending.length === 0 && run.phase === 'play') drawCards(run, handSize(run));
}

// The Gale: Frost jumps, ripe crops left out rot, fresh goods spoil, the
// regulars stop trading, and Blight withers one growing crop per level.
function galeArrives(run: Run): void {
  run.frost += galeJump(run);
  for (const r of REGULARS) run.offers[r] = [];
  let rotted = 0;
  for (const p of run.planters) if (isRipe(p) && !p.cloche) { Object.assign(p, emptyPlanter(p.hedge)); rotted += 1; }
  let spoiled = 0;
  if (!has(run, 'cellar')) for (const g of RAW) { spoiled += run.larder[g]; run.larder[g] = 0; }
  const strike = Math.max(0, run.blight - (has(run, 'hardy') ? 1 : 0));
  const exposed = shuffle(run.planters.filter((p) => isGrowing(p) && !p.cloche), run.rng).slice(0, strike);
  for (const p of exposed) Object.assign(p, emptyPlanter(p.hedge));
  run.stats.rotted += rotted;
  run.stats.spoiled += spoiled;
  run.stats.withered += exposed.length;
  run.notes.push(`The Gale arrives: Frost +${galeJump(run)}.`);
  if (rotted) run.notes.push(`${rotted} ripe crop${rotted > 1 ? 's' : ''} left out rotted.`);
  if (spoiled) run.notes.push(`${spoiled} fresh good${spoiled > 1 ? 's' : ''} spoiled.`);
  if (exposed.length) run.notes.push(`Blight withered ${exposed.length} growing crop${exposed.length > 1 ? 's' : ''}.`);
}

// How much a crop grows in a day's weather.
export function growthToday(run: Run, p: Planter, weather: Weather): number {
  if (!isGrowing(p)) return 0;
  const crop = CROPS[p.crop as string];
  let g = { fair: 1, sun: has(run, 'bees') ? 3 : 2, rain: 1, frost: 0, drought: 0, gale: 0 }[weather];
  if (weather === 'frost' && (crop.hardy || p.mulch || has(run, 'coldframe'))) g = 1;
  if (weather === 'drought' && p.mulch) g = 1;
  if (p.hedge && weather !== 'gale') g += HEDGE_GROWTH;
  return Math.max(0, g);
}

export function frostToday(run: Run, weather: Weather): number {
  return FROST_PER_DAY + (weather === 'gale' && has(run, 'longlight') ? 1 : 0);
}

// The evening: the day's weather grows the crops and Frost creeps up, then
// the next morning begins.
export function endDay(run: Run): boolean {
  if (busy(run)) return false;
  run.notes = [];
  const weather = run.weather[run.day];
  const info = dayInfo(run.day);
  for (const p of run.planters) p.growth += growthToday(run, p, weather);
  run.frost += frostToday(run, weather);
  run.stats.frostByYear[info.year - 1] = run.frost;
  run.discard.push(...run.hand);
  run.hand = [];
  run.plays = 0;
  run.day += 1;
  if (run.day >= RUN_DAYS) {
    run.phase = 'lost';
    run.notes.push('The third winter came before the village was in flower.');
    return true;
  }
  checkEnd(run);
  if (run.phase === 'play') beginDay(run);
  return true;
}
