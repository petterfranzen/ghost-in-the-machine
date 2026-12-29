// The rules of a run, as pure functions over one plain state object: the
// three bars and how they pull on each other, the planters and the hedge,
// the hand of cards, the seasons' turns, drafts, the almanac and the orders.
// No DOM here; main.ts turns taps into these calls and render.ts draws them.
import { CARDS, cropAs, CROPS, DRAFT_SEEDS, DRAFT_TOOLS, GOODS, PROCESS_MAX, PROCESS_MORE, PROCESSED_FROM, RAW, STRAIN_AT, STRAINS } from './cards.ts';
import type { CardDef, Crop, Good, Strains } from './cards.ts';
import { dayInfo, FORECAST_DAYS, isSeasonStart, isYearStart, LAST_DAY, makeWeather, YEAR_DAYS, YEARS } from './calendar.ts';
import type { DayInfo, Weather } from './calendar.ts';
import { HOUSES } from './houses.ts';
import { BARE_FROST, PANES_FROST, settingOn, TURNS_LOSS } from './levels.ts';
import type { House, HouseId } from './houses.ts';
import { canFill, emptyLarder, makeOffers, REGULARS } from './orders.ts';
import type { Larder, Order, RegularId, Wants } from './orders.ts';
import { mulberry32, pickN, shuffle } from './rng.ts';
import type { Rng } from './rng.ts';
import { OCCASIONS, offerOccasions } from './year.ts';
import type { OccasionOffer } from './year.ts';

// ---- the bars

export const BLOOM_GOAL = 120;
// Where a winning run's Bloom stands as each year's Gale arrives (the median of
// the simulator's wins): the gauge marks it, so you know if you are behind.
export const PACE = [20, 60, BLOOM_GOAL];
export const FROST_MAX = 30;
export const FROST_PER_DAY = 2;
export const GALE_JUMP = [9, 15]; // the Gale's arrival adds this at once (the third ends the run),
export const GALE_JUMP_PER_BLIGHT = 3; // plus this for every level of Blight
export const BLIGHT_MAX = 6;
export const BLIGHT_SAFE = 2; // above this, every harvest yields 1 less per level
export const BLIGHT_SEASON_DROP = 1; // blight fades a little each Thaw and High summer

// Banking Bloom pushes Frost back one notch per Bloom point, but never below
// zero: Bloom delivered while Frost is low warms nothing.
export const frostRelief = (bloom: number, frost: number): number => Math.min(frost, Math.max(0, bloom));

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
export const PLANTERS_MAX = 6;

export interface Planter {
  crop: string | null;
  growth: number;
  mulch: boolean;
  cloche: boolean;
  fed: number;
  hedge: boolean; // a bed won from the hedge
  last: string | null; // what grew here before
  tired: boolean; // sown where the same crop last grew
  straw: boolean; // the last crop left its straw: the next one is mulched
  dug?: boolean; // a seed has been dug in beside this crop (saves from before that have no flag)
}

export type Choice =
  | { kind: 'occasion'; options: OccasionOffer[] }
  | { kind: 'draft'; options: string[] }
  | { kind: 'strain'; crop: string; options: string[] };

// The occasion you took on this year, and what is set aside for it so far.
export interface YearPlan extends OccasionOffer {
  year: number;
  given: Wants;
  state: 'open' | 'done' | 'missed';
}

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
  occasionBloom: number; // the Bloom that came from occasions
}

export const emptyTallies = (): Record<RegularId, RegularTally> =>
  Object.fromEntries(REGULARS.map((r) => [r, { count: 0, goods: {} }])) as Record<RegularId, RegularTally>;

export interface Run {
  seed: number;
  house: HouseId;
  level: number; // the setting in force: 1 is the glasshouse as it came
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
  years: YearPlan[]; // the occasions taken on, one a year
  strains: Strains;
  picked: Record<string, number>; // how often each crop has been picked
  walkedDay: number; // the last day you walked to the village
  stokedDay: number; // the last day you lit the stove
  lastServed: RegularId | null; // the regular you delivered to last
  dealt: boolean; // today's hand is drawn
  catalogue?: number; // the year whose seeds the Gale's post last brought
  weather: Weather[];
  pages: string[];
  pending: Choice[];
  phase: 'play' | 'won' | 'lost';
  notes: string[]; // what just happened, for the journal line
  stats: Stats;
  nextId: number;
}

const emptyPlanter = (hedge = false): Planter => ({
  crop: null, growth: 0, mulch: false, cloche: false, fed: 0, hedge, last: null, tired: false, straw: false, dug: false,
});
// Empty a planter, remembering what grew there.
const clear = (p: Planter, straw = false): void => { Object.assign(p, emptyPlanter(p.hedge), { last: p.crop ?? p.last, straw }); };

export function newRun(seed: number, house: HouseId = 'walled', level = 1): Run {
  const rng = mulberry32(seed);
  const at = HOUSES[house];
  const floor = house === 'ruin' ? RUIN_FLOOR : 0;
  const run: Run = {
    seed, house, level, rng, day: 0, bloom: 0, frost: at.frostStart, blight: floor, blightFloor: floor,
    deck: [...at.deck], draw: shuffle(at.deck, rng), hand: [], discard: [], plays: 0,
    planters: Array.from({ length: at.planters }, () => emptyPlanter()),
    clearedYear: 0, larder: emptyLarder(),
    offers: { baker: [], apothecary: [], florist: [] }, held: [],
    years: [], strains: {}, picked: {}, walkedDay: -1, stokedDay: -1, lastServed: null, dealt: false,
    weather: makeWeather(seed), pages: [], pending: [], phase: 'play', notes: [],
    stats: {
      delivered: 0, heldDeliveries: 0, cleared: 0, withered: 0, spoiled: 0, rotted: 0,
      deliveredTo: emptyTallies(), bloomByYear: Array(YEARS).fill(0), frostByYear: Array(YEARS).fill(0), occasionBloom: 0,
    },
    nextId: 1,
  };
  // Two of one crop stand on the first morning, one ripe and one two growth short,
  // so the second pick, and with it the year's first strain, comes in the first days.
  Object.assign(run.planters[1], { crop: at.first, growth: CROPS[at.first].days });
  Object.assign(run.planters[2], { crop: at.first, growth: CROPS[at.first].days - 2 });
  beginDay(run);
  return run;
}

export const houseOf = (run: Run): House => HOUSES[run.house];
export const cropOf = (run: Run, id: string): Crop => cropAs(id, run.strains);
// The occasion of the year in hand (null before the first is chosen).
export const thisYear = (run: Run): YearPlan | null => run.years.find((y) => y.year === dayInfo(run.day).year) ?? null;
// In a Gale the village already plans the year after it.
export const planYear = (run: Run): number => today(run).year + (today(run).season === 'gale' ? 1 : 0);
export const planAhead = (run: Run): YearPlan | null => run.years.find((y) => y.year === planYear(run)) ?? null;
export const yearRule = (run: Run, id: string): boolean => thisYear(run)?.rule === id;

export const has = (run: Run, page: string): boolean => run.pages.includes(page);
export const handSize = (run: Run): number => HAND_SIZE + (has(run, 'longlight') ? 2 : 0);
export const playsPerDay = (run: Run): number => PLAYS_PER_DAY + (has(run, 'manyhands') ? 1 : 0);
export const playsLeft = (run: Run): number => Math.max(0, playsPerDay(run) - run.plays);
export const processMax = (run: Run): number => (has(run, 'millwheel') ? PROCESS_MORE : PROCESS_MAX);
export const today = (run: Run) => dayInfo(run.day);
export const isRipe = (run: Run, p: Planter): boolean => p.crop !== null && p.growth >= cropOf(run, p.crop).days;
export const isGrowing = (run: Run, p: Planter): boolean => p.crop !== null && !isRipe(run, p);
export const canTrade = (run: Run): boolean => run.phase === 'play' && today(run).season !== 'gale';
export const busy = (run: Run): boolean => run.phase !== 'play' || run.pending.length > 0;

function setBlight(run: Run, value: number): void {
  run.blight = Math.min(BLIGHT_MAX, Math.max(run.blightFloor, value));
}

// Bloom banked, from a delivery, an occasion or a show: it fills the gauge and
// pushes Frost back as far.
function bank(run: Run, bloom: number): void {
  const before = run.bloom;
  run.bloom = Math.min(BLOOM_GOAL, run.bloom + bloom);
  run.frost -= frostRelief(bloom, run.frost);
  const year = today(run).year;
  run.stats.bloomByYear[year - 1] += run.bloom - before;
  run.stats.frostByYear[year - 1] = run.frost;
  checkEnd(run);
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

// How many of the day's plays a card takes.
export function playCost(run: Run, id: string): number {
  if (id === 'water' && has(run, 'barrel')) return 0;
  const crop = CARDS[id]?.crop;
  return crop && cropOf(run, crop).free ? 0 : 1;
}

// With every planter taken, a seed can still be dug in beside a growing crop,
// once a crop: it feeds the ground and that crop grows a day.
export const DIG_GROWTH = 1;
const canDigIn = (run: Run, p: Planter): boolean => isGrowing(run, p) && !p.dug;
export const digging = (run: Run, index: number): boolean =>
  CARDS[run.hand[index]]?.target === 'empty' && !run.planters.some((p) => p.crop === null);

// Why a card cannot be played right now, or null when it can.
export function blockedReason(run: Run, index: number): string | null {
  const card = CARDS[run.hand[index]];
  if (!card || busy(run)) return 'Not now.';
  if (playsLeft(run) < playCost(run, card.id)) return 'No plays left today. End the day.';
  if (digging(run, index) && !run.planters.some((p) => canDigIn(run, p))) {
    return run.planters.some((p) => isRipe(run, p)) ? 'Every planter is full. Harvest one first.' : 'Every planter is full, and each crop has had its seed dug in.';
  }
  if (card.target === 'crop' && !run.planters.some((p) => isGrowing(run, p))) return 'Nothing is growing to tend.';
  if (card.process && run.larder[card.process] === 0) return `You have no ${card.process === 'herbs' ? 'fresh herbs' : card.process === 'blooms' ? 'cut blooms' : 'grain'} to ${card.name.toLowerCase()}.`;
  if (card.id === 'prune' && run.blight <= run.blightFloor) return 'There is no blight to cut out.';
  return null;
}

// The planters (or other hand cards, for Compost) a card can go on.
export function targetsFor(run: Run, index: number): number[] {
  const card = CARDS[run.hand[index]];
  if (!card) return [];
  const dig = digging(run, index);
  if (card.target === 'empty') return run.planters.flatMap((p, i) => ((dig ? canDigIn(run, p) : p.crop === null) ? [i] : []));
  if (card.target === 'crop') return run.planters.flatMap((p, i) => (isGrowing(run, p) ? [i] : []));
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
      if (card.kind === 'seed' && planter.crop) {
        planter.growth += DIG_GROWTH;
        planter.dug = true;
      } else if (card.kind === 'seed') {
        Object.assign(planter, emptyPlanter(planter.hedge), { crop: card.crop, last: planter.last, tired: planter.last === card.crop, mulch: planter.straw });
      }
      if (card.process) {
        const n = Math.min(run.larder[card.process], processMax(run));
        const into = PROCESSED_FROM[card.process];
        run.larder[card.process] -= n;
        run.larder[into] += n;
        run.notes.push(`${card.name}: ${n} ${card.process} → ${n} ${into}.`);
      }
  }
  run.plays += playCost(run, card.id);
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
  const crop = cropOf(run, p.crop);
  const company = Math.min(crop.company ?? 0, run.planters.filter((o) => o !== p && o.crop).length);
  const extra = p.fed + company + (p.hedge ? HEDGE_YIELD : 0) + (hedgeStands(run) ? HEDGE_POLLEN : 0) - blightPenalty(run) - (p.tired && yearRule(run, 'tired') ? 1 : 0);
  const out: Partial<Record<Good, number>> = {};
  for (const [g, n] of Object.entries(crop.yields)) out[g as Good] = Math.max(0, (n ?? 0) + extra);
  return out;
}

// Bloom for showing a crop off as it is picked: Show poppies on a sunny day.
export const showBloom = (run: Run, p: Planter): number =>
  (p.crop && run.weather[run.day] === 'sun' ? cropOf(run, p.crop).show ?? 0 : 0);

export function harvest(run: Run, index: number): boolean {
  const p = run.planters[index];
  if (!p || !isRipe(run, p) || busy(run)) return false;
  const id = p.crop as string;
  const crop = cropOf(run, id);
  for (const [g, n] of Object.entries(harvestYield(run, p))) run.larder[g as Good] += n ?? 0;
  if (crop.cleans) setBlight(run, run.blight - crop.cleans);
  if (crop.warms) run.frost = Math.max(0, run.frost - crop.warms);
  const show = showBloom(run, p);
  if (crop.back !== undefined) Object.assign(p, { growth: crop.back, fed: 0, dug: false, tired: true, last: id });
  else clear(p, crop.straw);
  if (crop.draws) drawCards(run, crop.draws);
  run.picked[id] = (run.picked[id] ?? 0) + 1;
  if (run.picked[id] >= STRAIN_AT && !run.strains[id]) run.pending.push({ kind: 'strain', crop: id, options: STRAINS[id].map((s) => s.id) });
  if (show) bank(run, show);
  return true;
}

// Two clearings a run at most, and never more than PLANTERS_MAX planters.
export const hedgeLeft = (run: Run): boolean => run.stats.cleared < HEDGE_FLOOR.length && run.planters.length < PLANTERS_MAX;
export const hedgeAvailable = (run: Run): boolean =>
  !busy(run) && run.clearedYear < today(run).year && hedgeLeft(run);

// What the next clearing costs, in numbers, before anyone agrees to it.
export interface HedgeCost { from: number; to: number; floor: number; less: number; gale: number }
export function hedgeCost(run: Run): HedgeCost {
  const floor = Math.min(BLIGHT_MAX, run.blightFloor + (HEDGE_FLOOR[run.stats.cleared] ?? 0));
  const to = Math.min(BLIGHT_MAX, Math.max(floor, run.blight + 1));
  const less = (hedgeStands(run) ? HEDGE_POLLEN : 0) + blightPenalty({ ...run, blight: to }) - blightPenalty(run);
  // The third Gale ends the run, so then there is no Frost left to add.
  const gale = today(run).year < YEARS ? (to - run.blight) * galePerBlight(run) : 0;
  return { from: run.blight, to, floor, less, gale };
}

// The goods this run can still come by: what stands in the larder, what its
// crops give as they are now, and what Mill, Dry and Press make of those.
export function supply(run: Run): Set<Good> {
  const goods = new Set(GOODS.filter((g) => run.larder[g] > 0));
  const crops = [...run.deck.map((id) => CARDS[id].crop), ...run.planters.map((p) => p.crop)];
  for (const id of crops) if (id) for (const g of Object.keys(cropAs(id, run.strains).yields) as Good[]) goods.add(g);
  for (const g of [...goods]) if (PROCESSED_FROM[g]) goods.add(PROCESSED_FROM[g]);
  return goods;
}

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

// The basket holds BASKET_MAX filled orders; after that somebody has to walk.
export const BASKET_MAX = 3;
export const basketFull = (run: Run): boolean => run.held.length >= BASKET_MAX;

export function fillOrder(run: Run, id: number): boolean {
  if (!canTrade(run) || busy(run) || basketFull(run)) return false;
  for (const regular of REGULARS) {
    const order = run.offers[regular].find((o) => o.id === id);
    if (!order) continue;
    if (!canFill(run.larder, order.wants)) return false;
    for (const [g, n] of Object.entries(order.wants)) run.larder[g as Good] -= n ?? 0;
    run.offers[regular] = yearRule(run, 'fussy') ? [] : run.offers[regular].filter((o) => o.id !== id);
    run.held.push({ ...order, filledDay: run.day });
    return true;
  }
  return false;
}

// Fair shares (a harder setting): what the regular served last costs you.
export const turnLoss = (run: Run, order: Order): number => (settingOn(run, 'turns') && run.lastServed === order.regular ? TURNS_LOSS : 0);
export const deliveryBloom = (run: Run, order: Order & { filledDay: number }): number =>
  Math.max(0, order.bloom + (has(run, 'patience') && order.filledDay < run.day ? 2 : 0) - turnLoss(run, order));

// What an order on offer would pay if it were filled and delivered next.
export const orderBloom = (run: Run, order: Order): number => deliveryBloom(run, { ...order, filledDay: run.day });

// The walk to the village takes one of the day's plays. Once there, the rest
// of the basket goes for nothing (unless the lanes are muddy).
export const walkIsEach = (run: Run): boolean => yearRule(run, 'mud') || settingOn(run, 'longwalk');
export const walkCost = (run: Run): number => (run.walkedDay === run.day && !walkIsEach(run) ? 0 : 1);
export const canDeliver = (run: Run): boolean => canTrade(run) && !busy(run) && playsLeft(run) >= walkCost(run);

export function deliver(run: Run, id: number): boolean {
  const i = run.held.findIndex((o) => o.id === id);
  if (i < 0 || !canDeliver(run)) return false;
  const order = run.held[i];
  run.plays += walkCost(run);
  run.walkedDay = run.day;
  run.held.splice(i, 1);
  setBlight(run, run.blight + 1);
  run.stats.delivered += 1;
  if (order.filledDay < run.day) run.stats.heldDeliveries += 1;
  const tally = run.stats.deliveredTo[order.regular];
  tally.count += 1;
  for (const [g, n] of Object.entries(order.wants)) tally.goods[g as Good] = (tally.goods[g as Good] ?? 0) + (n ?? 0);
  const bloom = deliveryBloom(run, order);
  run.lastServed = order.regular;
  bank(run, bloom);
  return true;
}

// ---- the stove: a play with nothing better to do still warms the glass

export const STOVE_WARMTH = 2;
export const canStoke = (run: Run): boolean => !busy(run) && playsLeft(run) > 0 && run.stokedDay !== run.day && run.frost > 0;

export function stoke(run: Run): boolean {
  if (!canStoke(run)) return false;
  run.plays += 1;
  run.stokedDay = run.day;
  run.frost = Math.max(0, run.frost - STOVE_WARMTH);
  return true;
}

// ---- the year's occasion

// What the larder could put towards it now.
export function giveable(run: Run): Wants {
  const y = thisYear(run);
  const out: Wants = {};
  if (y?.state !== 'open' || !canTrade(run)) return out;
  for (const [g, n] of Object.entries(y.wants)) {
    const some = Math.min(run.larder[g as Good], (n ?? 0) - (y.given[g as Good] ?? 0));
    if (some > 0) out[g as Good] = some;
  }
  return out;
}

export const stillWanted = (y: YearPlan): number =>
  Object.entries(y.wants).reduce((s, [g, n]) => s + (n ?? 0) - (y.given[g as Good] ?? 0), 0);

// Set aside what the larder has of what it wants. It takes no play and brings
// no Blight; when the last of it is there, the Bloom and the prize are yours.
export function give(run: Run): boolean {
  const y = thisYear(run);
  const goods = giveable(run);
  if (!y || busy(run) || !Object.keys(goods).length) return false;
  for (const [g, n] of Object.entries(goods)) {
    run.larder[g as Good] -= n ?? 0;
    y.given[g as Good] = (y.given[g as Good] ?? 0) + (n ?? 0);
  }
  if (stillWanted(y) === 0) {
    y.state = 'done';
    run.stats.occasionBloom += y.bloom;
    if (y.prize) gainPage(run, y.prize);
    bank(run, y.bloom);
  }
  return true;
}

function gainPage(run: Run, page: string): void {
  run.pages.push(page);
  if (page === 'earlythaw') run.frost = Math.max(0, run.frost - 8);
}

// ---- the choices: an occasion each year, a draft each season, a strain

export function choose(run: Run, option: number | null): boolean {
  const choice = run.pending[0];
  if (!choice || run.phase !== 'play') return false;
  if (option === null) {
    if (choice.kind !== 'draft') return false;
  } else {
    const picked = choice.options[option];
    if (!picked) return false;
    if (choice.kind === 'occasion') run.years.push({ ...(picked as OccasionOffer), year: planYear(run), given: {}, state: 'open' });
    else if (choice.kind === 'strain') run.strains[choice.crop] = picked as string;
    else {
      run.deck.push(picked as string);
      run.hand.push(picked as string); // it takes the place the deal left for it
    }
  }
  if (option === null) drawCards(run, 1);
  run.pending.shift();
  return true;
}

// The day's hand. With a draft waiting, one place is left for the card you take
// from it (or, if you leave them, for one more of your own).
export function deal(run: Run): void {
  run.dealt = true;
  drawCards(run, handSize(run) - (run.pending.some((c) => c.kind === 'draft') ? 1 : 0));
}

export function draftOptions(rng: Rng): string[] {
  const seeds = pickN(DRAFT_SEEDS, 2, rng);
  return shuffle([...seeds, pickN(DRAFT_TOOLS, 1, rng)[0]], rng);
}

// ---- the day

// Blight in the glass lets the Gale in: each level adds to its Frost jump.
export const SHARP_GALE = 3;
export const HARD_FROST = 2;
export const RUIN_FLOOR = 1;
// What a year's Gale adds before Blight: the year, the pages you hold, a sharp year.
export const galeBase = (run: Run, year: number): number => (GALE_JUMP[year - 1] ?? 0) + (has(run, 'earlythaw') ? 2 : 0) + (has(run, 'manyhands') ? 3 : 0)
  + (run.years.find((y) => y.year === year)?.rule === 'sharp' ? SHARP_GALE : 0);
export const galePerBlight = (run: Run): number => (settingOn(run, 'panes') ? PANES_FROST : GALE_JUMP_PER_BLIGHT);
// Bare beds (a harder setting): what the empty planters let in.
export const bareFrost = (run: Run): number => (settingOn(run, 'bare') ? BARE_FROST * run.planters.filter((p) => !p.crop).length : 0);
export const galeJump = (run: Run): number => galeBase(run, today(run).year) + run.blight * galePerBlight(run) + bareFrost(run);

// The first morning is for looking round: the first draft waits a day and the
// first occasion two. After that they come with High summer and by post in a Gale:
// a catalogue on its first day, the village's plans for next year on its second
// and the first orders of the Thaw on its third.
const FIRST_DRAFT = 1;
const FIRST_OCCASION = 2;
const post = (run: Run, day: number): boolean => { const d = today(run); return d.season === 'gale' && d.dayOfSeason === day && d.year < YEARS; };
// A run saved in a Gale before there was a post finds what it missed in the Thaw.
const newYear = (run: Run): boolean => run.day > 0 && isYearStart(run.day);
const draftToday = (run: Run): boolean => run.day === FIRST_DRAFT || post(run, 0) || (isSeasonStart(run.day) && today(run).season === 'summer')
  || (newYear(run) && run.catalogue !== today(run).year);
const occasionToday = (run: Run): boolean => (run.day === FIRST_OCCASION || post(run, 1) || newYear(run)) && !planAhead(run);
const ordersToday = (run: Run): boolean => post(run, 2) || (isSeasonStart(run.day) && today(run).season !== 'gale'
  && !(newYear(run) && REGULARS.some((r) => run.offers[r].length)));

// The rules a new year cannot bring: the ones it has had, and muddy lanes where
// every delivery is its own walk already.
const rulesHad = (run: Run): string[] => [...run.years.map((y) => y.rule), ...(settingOn(run, 'longwalk') ? ['mud'] : [])];

// The mornings that find fresh goods spoiled by salt: the first of High summer,
// and under the salt rule the one that begins its second half as well.
const saltyMorning = (run: Run, d: Readonly<DayInfo>): boolean => d.season === 'summer'
  && ((d.dayOfSeason === 0 && (run.house === 'sea' || settingOn(run, 'salt'))) || (d.dayOfSeason === d.seasonLength / 2 && settingOn(run, 'salt')));

// The morning: the season turns, the hand is dealt, and then the day's choices.
function beginDay(run: Run): void {
  const info = today(run);
  if (saltyMorning(run, info)) spoil(run);
  if (isSeasonStart(run.day)) {
    if (run.day > 0 && info.season !== 'gale') setBlight(run, run.blight + (info.season === 'summer' && yearRule(run, 'close') ? 1 : -BLIGHT_SEASON_DROP));
    if (info.season === 'gale') galeArrives(run);
  }
  checkEnd(run);
  if (run.phase !== 'play') return; // a lost run chooses nothing
  if (ordersToday(run)) for (const r of REGULARS) { run.offers[r] = makeOffers(r, planYear(run), run.rng, run.nextId); run.nextId += 2; }
  if (post(run, 2)) run.notes.push('Orders by post: fill them from tomorrow.');
  if (occasionToday(run)) run.pending.push({ kind: 'occasion', options: offerOccasions(planYear(run), run.years.map((y) => y.id), run.pages, rulesHad(run), run.rng) });
  if (post(run, 0)) run.catalogue = planYear(run);
  if (draftToday(run)) run.pending.push({ kind: 'draft', options: draftOptions(run.rng) });
  deal(run);
}

// Fresh goods do not keep: at a Gale, and in salt air sooner (saltyMorning).
function spoil(run: Run): void {
  if (has(run, 'cellar')) return;
  let spoiled = 0;
  for (const g of RAW) { spoiled += run.larder[g]; run.larder[g] = 0; }
  run.stats.spoiled += spoiled;
  if (spoiled) run.notes.push(`${spoiled} fresh good${spoiled > 1 ? 's' : ''} spoiled.`);
}

// The Gale: Frost jumps, ripe crops left out rot, fresh goods spoil, the
// regulars stop trading, and Blight withers one growing crop per level.
function galeArrives(run: Run): void {
  const jump = galeJump(run);
  const bare = bareFrost(run);
  run.frost += jump;
  for (const r of REGULARS) run.offers[r] = [];
  const open = run.planters.filter((p) => p.crop && !p.cloche && !cropOf(run, p.crop).galeproof);
  const ripe = open.filter((p) => isRipe(run, p));
  const strike = has(run, 'hardy') ? 0 : run.blight;
  const exposed = shuffle(open.filter((p) => isGrowing(run, p)), run.rng).slice(0, strike);
  for (const p of [...ripe, ...exposed]) clear(p);
  run.stats.rotted += ripe.length;
  run.stats.withered += exposed.length;
  run.notes.push(`The Gale arrives: Frost +${jump}${bare ? `, ${bare} of it through empty planters` : ''}.`);
  const y = thisYear(run);
  if (y?.state === 'open') { y.state = 'missed'; run.notes.push(`${OCCASIONS[y.id].name}: not enough set aside.`); }
  if (ripe.length) run.notes.push(`${ripe.length} ripe crop${ripe.length > 1 ? 's' : ''} left out rotted.`);
  spoil(run);
  if (exposed.length) run.notes.push(`Blight withered ${exposed.length} growing crop${exposed.length > 1 ? 's' : ''}.`);
}

// How much a crop grows in a day's weather.
export function growthToday(run: Run, p: Planter, weather: Weather): number {
  if (!isGrowing(run, p)) return 0;
  const crop = cropOf(run, p.crop as string);
  const sun = (has(run, 'bees') ? 3 : 2) - (yearRule(run, 'lowsun') ? 1 : 0);
  let g = { fair: 1, sun, rain: 1, frost: 0, drought: 0, gale: crop.galeproof ? 1 : 0 }[weather];
  if (weather === 'frost' && (crop.hardy || p.mulch || has(run, 'coldframe'))) g = 1;
  if (weather === 'drought' && (p.mulch || has(run, 'coldframe'))) g = 1;
  if (p.hedge && weather !== 'gale') g += HEDGE_GROWTH;
  return Math.max(0, g);
}

export function frostToday(run: Run, weather: Weather): number {
  return FROST_PER_DAY
    + ((weather === 'frost' || weather === 'drought') && yearRule(run, 'hard') ? HARD_FROST : 0)
    + (run.house === 'north' ? 1 : 0);
}

// Where Frost will stand when this year's Gale has blown itself out, if nothing
// more is done about it: the days left before it, as far as the almanac shows
// them, the jump at today's Blight and the Gale's own days. In the last year the
// Gale ends the run, so it is where Frost stands on the last evening. The Frost
// gauge draws it. Null in the Thaw.
export function frostAhead(run: Run): number | null {
  const info = today(run);
  if (run.phase !== 'play' || info.season === 'thaw') return null;
  const last = info.year === YEARS;
  const end = last ? LAST_DAY + 1 : info.year * YEAR_DAYS;
  let frost = run.frost + (info.season === 'summer' && !last ? galeJump(run) : 0);
  for (let d = run.day; d < end; d += 1) frost += frostToday(run, d < run.day + FORECAST_DAYS || dayInfo(d).season === 'gale' ? run.weather[d] : 'fair');
  return frost;
}

// What tonight would cost: the planters whose crop will stand ripe when the Gale
// lands and rot, the fresh goods that will not keep, and how many of the crops
// still growing in the open (`growing`) Blight withers: which ones is chance.
// Empty on other evenings, and on the last, when there is no morning after.
export interface Tonight { rots: number[]; spoils: number; withers: number; growing: number[] }
export function tonight(run: Run): Tonight {
  const next = dayInfo(run.day + 1);
  const none: Tonight = { rots: [], spoils: 0, withers: 0, growing: [] };
  if (run.phase !== 'play' || run.day >= LAST_DAY || (next.dayOfSeason !== 0 && !saltyMorning(run, next))) return none;
  const spoils = has(run, 'cellar') ? 0 : RAW.reduce((s, g) => s + run.larder[g], 0);
  if (next.season === 'summer') return saltyMorning(run, next) ? { ...none, spoils } : none;
  if (next.season !== 'gale') return none;
  const open = run.planters.flatMap((p, i) => (p.crop && !p.cloche && !cropOf(run, p.crop).galeproof ? [i] : []));
  const ripens = (i: number): boolean => {
    const p = run.planters[i];
    return p.growth + growthToday(run, p, run.weather[run.day]) >= cropOf(run, p.crop as string).days;
  };
  const growing = open.filter((i) => !ripens(i));
  return { rots: open.filter(ripens), spoils, withers: has(run, 'hardy') ? 0 : Math.min(run.blight, growing.length), growing };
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
  // Frost over the top ends the run tonight; so does the third Gale's coming.
  checkEnd(run);
  if (run.phase === 'play' && run.day >= LAST_DAY) {
    run.phase = 'lost';
    run.notes.push('The third Gale came before the village was in flower.');
  }
  if (run.phase !== 'play') return true;
  run.discard.push(...run.hand);
  run.hand = [];
  run.plays = 0;
  run.dealt = false;
  run.day += 1;
  beginDay(run);
  return true;
}
