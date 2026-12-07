// The balance simulator. It plays whole runs over the real rules
// (src/garden.ts), one seed per run, with one thoughtful strategy and five
// one-note ones that each lean on a single habit:
//
//   thoughtful      reads the forecast, holds filled orders through the Gale
//                   and delivers when Blight is low or Frost presses, clears
//                   the hedge in the first two years, processes before Gales.
//   never-deliver   fills orders but never hands them over.
//   deliver-now     hands every order over the moment it is filled.
//   never-clear     thoughtful, but leaves the hedge alone.
//   always-clear    thoughtful, but clears the hedge every year at once.
//   seeds-only      drafts and plays only seeds.
//
// Run:  node tools/simulate.ts [runs-per-strategy]
import { CARDS, CROPS, PROCESSED_FROM } from '../src/cards.ts';
import type { Good } from '../src/cards.ts';
import { daysToGale, RUN_DAYS, SEASON_DAYS } from '../src/calendar.ts';
import {
  BLIGHT_SAFE, BLOOM_GOAL, canTrade, FROST_PER_DAY, galeJump, blockedReason, choose, clearHedge, deliver, deliveryBloom, endDay, fillOrder, FROST_MAX,
  growthToday, harvest, hedgeAvailable, isRipe, newRun, playCard, playsLeft, targetsFor, today,
} from '../src/garden.ts';
import type { Run } from '../src/garden.ts';
import { canFill, REGULARS } from '../src/orders.ts';

export type Style = 'thoughtful' | 'never-deliver' | 'deliver-now' | 'never-clear' | 'always-clear' | 'seeds-only';
export const STYLES: Style[] = ['thoughtful', 'never-deliver', 'deliver-now', 'never-clear', 'always-clear', 'seeds-only'];

export interface Result {
  won: boolean;
  days: number;
  actions: number; // quick taps: harvests, orders, the hedge
  plays: number; // cards played (pick the card, then its planter)
  choices: number; // drafts and almanac pages
}

const PAGE_ORDER = ['patience', 'millwheel', 'coldframe', 'hardy', 'barrel', 'cellar', 'longlight', 'bees', 'earlythaw', 'manyhands'];

export function pickChoice(run: Run, style: Style): number | null {
  const choice = run.pending[0];
  if (choice.kind === 'almanac') {
    return choice.options.indexOf([...choice.options].sort((a, b) => PAGE_ORDER.indexOf(a) - PAGE_ORDER.indexOf(b))[0]);
  }
  const count = (id: string): number => run.deck.filter((c) => c === id).length;
  const score = (id: string): number => {
    const card = CARDS[id];
    if (style === 'seeds-only') return card.kind === 'seed' ? 1 + CROPS[id].days / 10 : -1;
    if (card.kind === 'process') return count(id) === 0 ? 5 : 0.5;
    if (id === 'prune') return count(id) === 0 ? 4.5 : 1;
    if (id === 'cloche' || id === 'mulch' || id === 'feed') return count(id) === 0 ? 3 : 0.8;
    if (card.kind === 'seed') {
      const good = Object.keys(CROPS[id].yields)[0];
      const same = run.deck.filter((c) => CARDS[c].crop && Object.keys(CROPS[c].yields).includes(good)).length;
      return 3.5 - same * 0.4 + (CROPS[id].days <= 3 ? 0.5 : 0);
    }
    return 1;
  };
  let best = 0;
  choice.options.forEach((id, i) => { if (score(id) > score(choice.options[best])) best = i; });
  return score(choice.options[best]) < 0 ? null : best;
}

// What each good family (grain, herbs, blooms) is still short of, counting
// the open orders against the larder and what is already growing.
const FAMILY: Record<Good, Good> = { grain: 'grain', flour: 'grain', herbs: 'herbs', dried: 'herbs', blooms: 'blooms', pressed: 'blooms' };

function shortfall(run: Run): Record<string, number> {
  const d: Record<string, number> = { grain: 0, herbs: 0, blooms: 0 };
  for (const r of REGULARS) for (const o of run.offers[r]) for (const [g, n] of Object.entries(o.wants)) d[FAMILY[g as Good]] += n ?? 0;
  for (const [g, n] of Object.entries(run.larder)) d[FAMILY[g as Good]] -= n;
  for (const p of run.planters) if (p.crop) for (const [g, n] of Object.entries(CROPS[p.crop].yields)) d[g] -= (n ?? 0) * 0.8;
  return d;
}

function processedWanted(run: Run, into: Good): number {
  let n = 0;
  for (const r of REGULARS) for (const o of run.offers[r]) n += o.wants[into] ?? 0;
  return n;
}

function cardScore(run: Run, index: number, target: number, style: Style): number {
  const card = CARDS[run.hand[index]];
  const info = today(run);
  const toGale = daysToGale(run.day);
  if (style === 'seeds-only' && card.kind !== 'seed') return -1;
  const p = run.planters[target];
  const forecast = run.weather.slice(run.day, run.day + 3);
  if (card.kind === 'seed') {
    const crop = CROPS[card.crop as string];
    const short = shortfall(run);
    const need = Object.keys(crop.yields).reduce((s, g) => s + Math.max(0, short[g]), 0);
    let s = 3 + Math.min(need, 6) * 0.3 + Object.values(crop.yields).reduce((a, b) => a + (b ?? 0), 0) * 0.2;
    if (info.season === 'gale') s -= 0.5;
    else if (toGale < crop.days) s -= 1.2;
    return s;
  }
  if (card.process) {
    const n = run.larder[card.process];
    const into = PROCESSED_FROM[card.process];
    const wanted = processedWanted(run, into) - run.larder[into];
    return Math.min(n, 3) * 0.6 + (toGale <= 2 && info.season !== 'gale' ? n : 0) + (wanted > 0 ? 1.2 + Math.min(wanted, n) * 0.5 : 0);
  }
  switch (card.id) {
    case 'water': {
      const crop = CROPS[p.crop as string];
      return p.growth + 1 + growthToday(run, p, run.weather[run.day]) >= crop.days ? 2.6 : 1.4;
    }
    case 'mulch': return forecast.some((w) => w === 'frost' || w === 'drought') ? 1.8 : 0.4;
    case 'cloche': return (toGale <= 3 && run.blight >= 1) || run.blight > BLIGHT_SAFE ? 2.8 : 0.5;
    case 'feed': return p.growth >= 1 ? 2 : 1.2;
    case 'prune': return run.blight > BLIGHT_SAFE ? 3.8 : run.blight >= BLIGHT_SAFE ? 2 : 0.6;
    case 'compost': {
      const gone = target >= 0 ? CARDS[run.hand[target]] : null;
      const weak = gone && (gone.id === 'water' || gone.id === 'compost') ? 1 : gone && gone.kind === 'seed' && run.deck.filter((c) => c === gone.id).length > 2 ? 0.6 : -2;
      return (run.blight >= 2 ? 1.6 : 0.6) + (gone ? weak : 0);
    }
  }
  return 0;
}

// The card to play next and its target, or null to stop for the day.
export function bestPlay(run: Run, style: Style): [number, number] | null {
  let best: [number, number, number] | null = null;
  run.hand.forEach((id, i) => {
    if (blockedReason(run, i)) return;
    const targets = CARDS[id].target === 'none' ? [-1] : targetsFor(run, i);
    for (const t of targets.length ? targets : [-1]) {
      const s = cardScore(run, i, t, style);
      if (!best || s > best[2]) best = [i, t, s];
    }
  });
  if (!best || (best as [number, number, number])[2] < 0.9) return null;
  const [i, t] = best as [number, number, number];
  return [i, t];
}

// The next order to fill: the richest one the larder can fill, regular by regular.
export function nextFill(run: Run): number | null {
  for (const r of REGULARS) {
    for (const o of [...run.offers[r]].sort((a, b) => b.bloom - a.bloom)) if (canFill(run.larder, o.wants)) return o.id;
  }
  return null;
}

// The thoughtful player's habits, tuned by search over these knobs.
const K = { danger: 10, hold: 1, waste: 3, clears: 1, blight: 0 };

function shouldDeliver(run: Run, style: Style, bloom: number): boolean {
  if (style === 'never-deliver') return false;
  if (style === 'deliver-now') return true;
  if (run.bloom + bloom >= BLOOM_GOAL) return true;
  if (run.frost >= FROST_MAX - K.danger) return true;
  const toGale = daysToGale(run.day);
  if (toGale <= K.hold) {
    // Hold through the Gale (Blight lets it in), unless the Gale would fill Frost.
    const ahead = run.frost + (toGale + SEASON_DAYS.gale) * FROST_PER_DAY + galeJump(run);
    return ahead >= FROST_MAX - K.danger / 2;
  }
  if (run.blight + 1 > BLIGHT_SAFE + K.blight) return false; // it would blight the next harvests
  return run.frost >= bloom - K.waste; // otherwise the relief is wasted
}

// The next held order to deliver, richest first, or null to keep holding.
export function nextDelivery(run: Run, style: Style): number | null {
  if (!canTrade(run)) return null;
  for (const o of [...run.held].sort((a, b) => b.bloom - a.bloom)) if (shouldDeliver(run, style, deliveryBloom(run, o))) return o.id;
  return null;
}

export function wantsHedge(run: Run, style: Style): boolean {
  if (!hedgeAvailable(run) || style === 'never-clear') return false;
  if (style === 'always-clear') return true;
  return run.stats.cleared < K.clears && today(run).season !== 'gale';
}

export function playRun(seed: number, style: Style, trace?: (run: Run) => void): Result & { run: Run } {
  const run = newRun(seed);
  let actions = 0;
  let plays = 0;
  let choices = 0;
  while (run.phase === 'play' && run.day < RUN_DAYS) {
    while (run.pending.length) { choose(run, pickChoice(run, style)); choices += 1; }
    if (wantsHedge(run, style) && clearHedge(run)) actions += 1;
    for (let pass = 0; pass < 2 && run.phase === 'play'; pass += 1) {
      run.planters.forEach((p, i) => { if (isRipe(p) && harvest(run, i)) actions += 1; });
      for (let id = nextFill(run); id !== null && fillOrder(run, id); id = nextFill(run)) actions += 1;
      for (let id = nextDelivery(run, style); id !== null && deliver(run, id); id = nextDelivery(run, style)) actions += 1;
      for (let p = bestPlay(run, style); p && playsLeft(run) > 0 && playCard(run, p[0], p[1]); p = bestPlay(run, style)) plays += 1;
    }
    trace?.(run);
    if (run.phase !== 'play') break;
    endDay(run);
  }
  return { won: run.phase === 'won', days: Math.min(run.day + 1, RUN_DAYS), actions, plays, choices, run };
}

// Real minutes, estimated: reading the morning (bars, forecast, orders, hand)
// about 10 s, each card played about 6 s (weigh it, pick it, pick its
// planter), each quick tap about 3 s, each draft or almanac page about 20 s.
export const estimateMinutes = (r: Result): number => (r.days * 10 + r.plays * 6 + r.actions * 3 + r.choices * 20) / 60;

const median = (xs: number[]): number => { const s = [...xs].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };

export function simulate(runs: number, styles: Style[] = STYLES): Record<Style, { winRate: number; medianDays: number; medianMinutes: number }> {
  const out = {} as Record<Style, { winRate: number; medianDays: number; medianMinutes: number }>;
  for (const style of styles) {
    const results = Array.from({ length: runs }, (_, i) => playRun(1000 + i, style));
    out[style] = {
      winRate: results.filter((r) => r.won).length / runs,
      medianDays: median(results.map((r) => r.days)),
      medianMinutes: median(results.map(estimateMinutes)),
    };
  }
  return out;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const runs = Number(process.argv[2] ?? 2000);
  const table = simulate(runs);
  console.log(`${runs} runs per strategy (seeds 1000..${1000 + runs - 1}), goal ${BLOOM_GOAL} Bloom, Frost ${FROST_MAX}`);
  console.log('| Strategy | Win rate | Median days | Est. minutes |');
  console.log('|---|---|---|---|');
  for (const style of STYLES) {
    const r = table[style];
    console.log(`| ${style} | ${(r.winRate * 100).toFixed(1)}% | ${r.medianDays} | ${r.medianMinutes.toFixed(1)} |`);
  }
}
