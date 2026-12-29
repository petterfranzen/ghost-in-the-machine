// What the Frost gauge says about the days to come. It only ever names a move
// it has tried out: the basket is carried to the village on paper, order by
// order, with the plays, the walks, the Blight and the Gale the run would
// really meet, and a delivery is only offered where the run is still alive on
// the other side of it.
import { dayInfo, FORECAST_DAYS, LAST_DAY, YEAR_DAYS, YEARS } from './calendar.ts';
import {
  bareFrost, blockedReason, BLIGHT_MAX, BLOOM_GOAL, canStoke, deliver, deliveryBloom, fillOrder, FROST_MAX, frostAhead, frostRelief, frostToday,
  basketFull, galeBase, galeJump, galePerBlight, give, giveable, playCard, playsLeft, playsPerDay, stoke, STOVE_WARMTH, today, tonight, walkIsEach,
} from './garden.ts';
import type { Run } from './garden.ts';
import { goodsText } from './glossary.ts';
import { CARDS } from './cards.ts';
import { canFill, REGULARS, REGULAR_INFO } from './orders.ts';
import { mulberry32 } from './rng.ts';

export interface Carried {
  frost: number; // when the year's Gale has passed (or on the last evening)
  lost: boolean; // Frost reached the glass on the way
  won: boolean; // the Bloom ribbon filled on the way
  all: boolean; // every order in the list was delivered in time
}

type Held = Run['held'][number];

// Carry these orders to the village in this order, from this day on, and see
// where Frost ends up. `worst` takes every sky beyond the almanac for a bad one.
export function carry(run: Run, orders: Held[], from = run.day, worst = false): Carried {
  const info = today(run);
  const last = info.year === YEARS;
  const end = last ? LAST_DAY + 1 : info.year * YEAR_DAYS;
  const out: Carried = { frost: run.frost, lost: false, won: false, all: false };
  let { blight, bloom, lastServed } = run;
  let i = 0;
  for (let d = run.day; d < end; d += 1) {
    const at = dayInfo(d);
    if (!last && d > run.day && at.season === 'gale' && at.dayOfSeason === 0) {
      out.frost += galeBase(run, at.year) + blight * galePerBlight(run) + bareFrost(run);
      if (out.frost >= FROST_MAX) out.lost = true;
    }
    if (at.season !== 'gale' && d >= from) {
      let plays = d === run.day ? playsLeft(run) : playsPerDay(run);
      let walked = d === run.day && run.walkedDay === d;
      for (; i < orders.length; i += 1) {
        const cost = walked && !walkIsEach(run) ? 0 : 1;
        if (plays < cost) break;
        plays -= cost;
        walked = true;
        const paid = deliveryBloom({ ...run, day: d, lastServed }, orders[i]);
        lastServed = orders[i].regular;
        bloom += paid;
        blight = Math.min(BLIGHT_MAX, blight + 1);
        out.frost -= frostRelief(paid, out.frost);
        if (bloom >= BLOOM_GOAL && !out.lost) out.won = true;
      }
    }
    const known = d < run.day + FORECAST_DAYS || at.season === 'gale';
    out.frost += frostToday(run, known ? run.weather[d] : worst ? 'drought' : 'fair');
    if (out.frost >= FROST_MAX) out.lost = true;
  }
  if (out.won) out.lost = false;
  out.all = i === orders.length;
  return out;
}

// Every way to take k of these orders, in every sequence.
function sequences(orders: Held[], k: number): Held[][] {
  if (k === 0) return [[]];
  return orders.flatMap((o, i) => sequences(orders.filter((_, j) => j !== i), k - 1).map((rest) => [o, ...rest]));
}

export interface Plan { orders: Held[]; any: boolean; day: number; frost: number; won: boolean }

// The delivery that leaves least Frost, among those that keep the run alive
// whatever the skies do. `any` says that every choice of as many orders, in
// whatever sequence, does it too: then the count is all a player needs.
export function rescue(run: Run): Plan | null {
  const info = today(run);
  if (!run.held.length || info.season === 'gale') return null;
  let best: Plan | null = null;
  const days = Array.from({ length: info.seasonLength - info.dayOfSeason }, (_, i) => run.day + i);
  for (const day of days) for (let k = run.held.length; k > 0; k -= 1) {
    const tried = sequences(run.held, k).map((orders) => ({ orders, sure: carry(run, orders, day, true), end: carry(run, orders, day) }))
      .map((t) => ({ ...t, ok: t.sure.all && !t.sure.lost }));
    const good = tried.filter((t) => t.ok);
    if (!good.length) continue;
    const any = good.length === tried.length;
    // Where any choice will do, promise only what the least of them gives.
    const pick = good.reduce((a, b) => ((any ? b.end.frost > a.end.frost : b.end.frost < a.end.frost) ? b : a));
    const plan: Plan = { orders: pick.orders, any, day, frost: pick.end.frost, won: good.every((t) => t.sure.won) };
    if (!best || (plan.won && !best.won) || (plan.won === best.won && plan.frost < best.frost)) best = plan;
  }
  return best;
}

// The fewest orders from the basket that lose the run if they go now and the
// rest stay: of those, the ones that leave most Frost.
export function losing(run: Run): { orders: Held[]; frost: number } | null {
  for (let k = 1; k <= run.held.length; k += 1) {
    const bad = sequences(run.held, k).map((orders) => ({ orders, end: carry(run, orders) })).filter((t) => t.end.lost);
    if (bad.length) {
      const most = bad.reduce((a, b) => (b.end.frost > a.end.frost ? b : a));
      return { orders: most.orders, frost: most.end.frost };
    }
  }
  return null;
}

// ---- tonight

// How much Frost rises before tomorrow's first card: the day's own creep and,
// on the evening before a Gale, its landing.
export function tonightAdds(run: Run): number {
  const lands = run.day < LAST_DAY && dayInfo(run.day + 1).season === 'gale' && today(run).season !== 'gale';
  return frostToday(run, run.weather[run.day]) + (lands ? galeJump(run) : 0);
}

export const freezesTonight = (run: Run): boolean => run.phase === 'play' && run.frost + tonightAdds(run) >= FROST_MAX;
export const endsTonight = (run: Run): boolean => freezesTonight(run) || (run.phase === 'play' && run.day >= LAST_DAY);

export interface Way { what: string; to: number; won: boolean } // `to`: where Frost stands tomorrow

// What one move today would still do about tonight. Each is tried out on a copy
// of the run, so the walk, the Blight and the Gale it feeds are all counted.
// On the last day nothing helps but winning.
export function waysToday(run: Run): Way[] {
  const { rng: _, ...plain } = run;
  const attempt = (what: string, move: (r: Run) => boolean): Way[] => {
    const r: Run = { ...structuredClone(plain), rng: mulberry32(1) };
    if (!move(r)) return [];
    if (r.phase !== 'won' && (run.day >= LAST_DAY || r.frost + tonightAdds(r) >= run.frost + tonightAdds(run))) return [];
    return [{ what, to: r.frost + tonightAdds(r), won: r.phase === 'won' }];
  };
  const best = (ways: Way[]): Way[] => ways.sort((a, b) => Number(b.won) - Number(a.won) || a.to - b.to).slice(0, 1);
  return [
    ...best([
      ...run.held.flatMap((o) => attempt(`deliver ${REGULAR_INFO[o.regular].name}’s order`, (r) => deliver(r, o.id))),
      ...REGULARS.flatMap((id) => run.offers[id]).flatMap((o) => attempt(`fill and deliver ${REGULAR_INFO[o.regular].name}’s order`, (r) => fillOrder(r, o.id) && deliver(r, o.id))),
    ]),
    ...attempt('finish the occasion', (r) => give(r)),
    ...attempt('light the stove', (r) => stoke(r)),
    ...best(run.hand.flatMap((id, i) => (id === 'prune' && !blockedReason(run, i) ? attempt('prune the Blight', (r) => playCard(r, i)) : []))),
  ];
}

// What stands between today and a lost run, for the gauge's page and for the
// sheet that asks before such a day is ended.
export function lastChance(run: Run): string {
  const ways = waysToday(run).map((w) => `${w.what} (${w.won ? 'it wins the run' : w.to < FROST_MAX ? `Frost ${w.to} tomorrow` : `Frost ${w.to}: not enough alone`})`);
  const now = run.day >= LAST_DAY ? `This is the last day, and Bloom is at ${run.bloom} of ${BLOOM_GOAL}. End it and the run is lost.` : `Frost is at ${run.frost} and tonight adds ${tonightAdds(run)}. At ${FROST_MAX} the run is lost.`;
  return ways.length ? `${now} Today you can still ${ways.length > 1 ? `${ways.slice(0, -1).join(', ')} or ${ways[ways.length - 1]}` : ways[0]}.` : now;
}

// What the coming Gale takes tonight that a move today would still save: an order
// or the occasion takes fresh goods, a card keeps them or spares a crop. Null
// when nothing is lost or nothing would help.
export function galeTakes(run: Run): string | null {
  const { rots, spoils, withers } = tonight(run);
  if (dayInfo(run.day + 1).season !== 'gale' || !(rots.length + spoils + withers)) return null;
  const cards = [...new Set(run.hand.filter((id, i) => !blockedReason(run, i) && (
    CARDS[id].process ? spoils > 0 : id === 'compost' || id === 'prune' ? withers > 0 && run.blight > run.blightFloor && run.blight <= withers
      : id === 'cloche' && withers + rots.length > 0 && run.planters.some((p) => p.crop && !p.cloche))))].map((id) => CARDS[id].name);
  const ways = [
    !basketFull(run) && REGULARS.some((id) => run.offers[id].some((o) => canFill(run.larder, o.wants))) && 'fill an order',
    Object.keys(giveable(run)).length > 0 && 'set goods aside for the occasion',
    cards.length > 0 && `play ${list(cards, 'or')}`,
  ].filter((w): w is string => Boolean(w));
  if (!ways.length) return null;
  const n = (k: number, what: string): string => `${k} ${what}${k === 1 ? '' : 's'}`;
  const takes = [
    rots.length && `${n(rots.length, 'ripe crop')} will rot`,
    withers && `Blight will wither ${n(withers, 'growing crop')}`,
    spoils && `${n(spoils, 'fresh good')} will spoil`,
  ].filter((t): t is string => Boolean(t));
  return `The Gale lands tonight: ${list(takes, 'and')}. Today you can still ${list(ways, 'or')}.`;
}

const list = (parts: string[], word: string): string => (parts.length > 1 ? `${parts.slice(0, -1).join(', ')} ${word} ${parts[parts.length - 1]}` : parts[0]);

// Where Frost ends up with the stove lit every day from here on, the Gale's
// days too, and nothing else done; null when that does not keep the run alive.
export function stoveAlone(run: Run): number | null {
  const info = today(run);
  const last = info.year === YEARS;
  const end = last ? LAST_DAY + 1 : info.year * YEAR_DAYS;
  let { frost } = run;
  for (let d = run.day; d < end; d += 1) {
    const at = dayInfo(d);
    if (!last && d > run.day && at.season === 'gale' && at.dayOfSeason === 0) frost += galeJump(run);
    if (frost >= FROST_MAX) return null;
    if (d > run.day || canStoke(run)) frost = Math.max(0, frost - STOVE_WARMTH);
    // Beyond the almanac, count on a bad sky.
    frost += frostToday(run, d < run.day + FORECAST_DAYS || at.season === 'gale' ? run.weather[d] : 'drought');
    if (frost >= FROST_MAX) return null;
  }
  return frost;
}

const named = (orders: Held[]): string => orders.map((o) => `${REGULAR_INFO[o.regular].name}’s order for ${goodsText(o.wants)}`).join(', then ');

export interface FrostSays {
  ahead: number | null; // where Frost stands after the Gale if nothing more is done; null in the Thaw
  end: number; // what the gauge draws: with the delivery the text names, if it names one
  fatal: boolean; // nothing in the basket can keep it under the top
  text: string; // under the gauge
  how: string; // the same in a full sentence, for the gauge's own page
}

export function frostSays(run: Run): FrostSays {
  const info = today(run);
  const last = info.year === YEARS;
  const gale = info.season === 'gale';
  const when = last ? 'on the last evening' : 'after the Gale';
  const tonight = `+${frostToday(run, run.weather[run.day])} tonight`;
  const ahead = frostAhead(run);
  const doomed = (at: number | null): FrostSays => ({ ahead: at, end: at ?? run.frost + tonightAdds(run), fatal: true, text: `+${tonightAdds(run)} tonight ends the run`, how: lastChance(run) });
  if (ahead === null && freezesTonight(run)) return doomed(null);
  if (ahead === null) return { ahead, end: run.frost, fatal: false, text: last ? tonight : `${tonight}, +${galeJump(run)} as the Gale lands`, how: '' };
  const held = run.held.length;
  const plan = rescue(run);
  const stands = `As things are, Frost stands at ${ahead} ${when}.`;
  if (plan?.won && plan.day === run.day && plan.any && plan.orders.length === held) {
    return { ahead, end: run.frost, fatal: false, text: 'Deliver the basket to win', how: `The basket is worth the last of the Bloom: deliver it today and the run is won.` };
  }
  if (ahead < FROST_MAX) {
    // Safe as it is. Say so if carrying the basket over would end that.
    const now = held && !gale ? carry(run, run.held) : null;
    if (now?.lost) return { ahead, end: ahead, fatal: false, text: `${ahead}, but ${now.frost} if you deliver`, how: `${stands} Delivering the whole basket would make it ${now.frost}, and ${FROST_MAX} loses the run: each delivery adds a Blight, and there is little Frost to take off.` };
    // The whole basket is safe, yet part of it can still end the run: the one
    // order that pays nothing takes no Frost off and brings its Blight.
    const part = held && !gale ? losing(run) : null;
    if (part) {
      const some = part.orders.length === 1 ? 'one order' : 'some orders';
      return { ahead, end: ahead, fatal: false, text: `${ahead}, but ${part.frost} after ${some}`, how: `${stands} Delivering only ${named(part.orders)} would make it ${part.frost}, and ${FROST_MAX} loses the run: each delivery adds a Blight, and there is little Frost to take off.` };
    }
    return { ahead, end: ahead, fatal: false, text: `${ahead} ${when}`, how: stands };
  }
  if (!plan) {
    if (run.day < LAST_DAY && freezesTonight(run)) return doomed(ahead);
    const lost = `${stands} At ${FROST_MAX} the run is lost.`;
    const warm = stoveAlone(run);
    if (warm !== null) return { ahead, end: warm, fatal: false, text: `${ahead}, or ${warm} with the stove`, how: `${lost} The stove lit every day from now on${gale || last ? '' : ', the Gale’s days too,'} makes it ${warm}.` };
    // Nothing in hand does it alone: say how long there is, and what helps.
    const days = gale || last ? 0 : info.seasonLength - info.dayOfSeason;
    const text = gale ? `${ahead} ${when}` : `${ahead} unless you do more`;
    const time = days ? ` ${days === 1 ? 'Today is the last day' : `There are ${days} days, today included,`} before the Gale lands.` : '';
    const helps = gale ? ` The stove takes off ${STOVE_WARMTH} a day, also in the Gale.` : ` ${held ? 'The basket alone does not save it: it takes' : 'It takes'} new deliveries, the stove (${STOVE_WARMTH} a day${last ? '' : ', also in the Gale'})${last ? '' : ' and less Blight'}.`;
    return { ahead, end: ahead, fatal: true, text, how: `${lost}${time}${helps}` };
  }
  const n = plan.orders.length;
  const names = named(plan.orders);
  const what = plan.any ? (n === held ? (n === 1 ? 'the basket' : `all ${n} orders in the basket`) : `any ${n} of the ${held} orders in the basket`) : names;
  const day = plan.day === run.day ? 'today' : `on day ${plan.day + 1}`;
  const end = plan.won ? 'wins the run' : `makes it ${plan.frost}`;
  const plain = plan.any && n === held && plan.day === run.day;
  const text = `${ahead}, ${plan.won ? 'or a win' : `or ${plan.frost}`}${plain ? ' if you deliver' : ': see how'}`;
  return { ahead, end: plan.won ? run.frost : plan.frost, fatal: false, text, how: `${stands} At ${FROST_MAX} the run is lost. Delivering ${what} ${day} ${end}.` };
}
