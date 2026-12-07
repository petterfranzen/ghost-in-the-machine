// Plain-words explanations for everything on screen: the three bars, the
// seasons and weather, cards, planters, the hedge, the regulars and their
// orders, and the almanac pages. Pure strings, so the tooltip, the
// hold-to-read sheet and the tests share them.
import { CARDS, CROPS, GOOD_NAME, PAGES, PROCESS_MAX, yieldText } from './cards.ts';
import type { CardDef, Good } from './cards.ts';
import { SEASON_DAYS, SEASON_NAME, WEATHER_NAME } from './calendar.ts';
import type { Season, Weather } from './calendar.ts';
import {
  BLIGHT_MAX, BLIGHT_SAFE, BLIGHT_SEASON_DROP, BLOOM_GOAL, FROST_MAX, FROST_PER_DAY, GALE_JUMP,
  GALE_JUMP_PER_BLIGHT, HEDGE_FLOOR, HEDGE_GROWTH, HEDGE_POLLEN, HEDGE_YIELD, PLANTERS_MAX,
} from './garden.ts';
import { REGULAR_INFO } from './orders.ts';
import type { Order, RegularId } from './orders.ts';

export interface Tip {
  title: string;
  body: string;
  keywords?: [string, string][];
}

export const KEYWORDS: Record<string, string> = {
  Bloom: `The village’s goodwill. Delivered orders fill it. Fill it to ${BLOOM_GOAL} before the third winter and the run is won.`,
  Frost: `The clock. It rises ${FROST_PER_DAY} every day and jumps when a Gale arrives. Every Bloom you deliver pushes it back 1 (never below 0). At ${FROST_MAX} the sunhouse sleeps and the run is lost.`,
  Blight: `Rises 1 with every delivery and with the hedge. Above ${BLIGHT_SAFE}, every harvest yields 1 less of each good per level. When a Gale comes, each level withers one growing crop and adds ${GALE_JUMP_PER_BLIGHT} Frost.`,
  Gale: `A short, bad season. On arrival Frost jumps ${GALE_JUMP} (plus ${GALE_JUMP_PER_BLIGHT} per Blight), ripe crops left in the ground rot, fresh goods spoil, and Blight withers growing crops. Nothing grows and nobody trades.`,
  Hold: 'A filled order waits in your basket until you deliver it. Deliver when Frost is high enough to use the relief, and when Blight can take it.',
  Fresh: 'Grain, fresh herbs and cut blooms. They spoil when the Gale comes.',
  Processed: 'Flour, dried herbs and pressed flowers. They keep through the Gale and pay 2 Bloom each instead of 1.',
  Hedge: `While it stands uncut, its wildlife pollinates the sunhouse: every harvest yields ${HEDGE_POLLEN} more of each good. Or, once a year, clear it for a new planter (up to ${PLANTERS_MAX}). Its ground grows crops ${HEDGE_GROWTH} faster a day and yields ${HEDGE_YIELD} more of each good. But old blight comes up: the first clearing raises Blight’s floor by ${HEDGE_FLOOR[0]}, the second by ${HEDGE_FLOOR[1]}, and the first cut drives the wildlife off for good.`,
  Compost: 'Removes a card from your deck for good.',
  Growth: 'A crop ripens when its growth reaches the number on its seed. A fair or rainy day gives 1, sun 2; cold nights and drought give 0.',
};

const KEYWORD_ORDER = ['Bloom', 'Frost', 'Blight', 'Gale', 'Growth', 'Fresh', 'Processed', 'Compost', 'Hold', 'Hedge'];

export function keywordsIn(text: string): [string, string][] {
  return KEYWORD_ORDER.filter((k) => new RegExp(`\\b${k}`, 'i').test(text)).map((k) => [k, KEYWORDS[k]]);
}

export function cardTip(card: CardDef): Tip {
  let body = card.text;
  if (card.crop) body += ` ${CROPS[card.crop].uses}`;
  const kind = card.kind === 'seed' ? 'Seed packet.' : card.kind === 'process' ? 'Processing.' : 'Practice.';
  return { title: card.name, body: `${kind} ${body}`, keywords: keywordsIn(`${body} ${card.crop ? 'growth' : ''}`) };
}

export const cardTipById = (id: string): Tip => cardTip(CARDS[id]);

export type BarName = 'bloom' | 'frost' | 'blight';

export function barTip(bar: BarName): Tip {
  const title = { bloom: 'Bloom', frost: 'Frost', blight: 'Blight' }[bar];
  const extra = bar === 'blight' ? ` It fades ${BLIGHT_SEASON_DROP} each new Thaw and High summer; Prune, Compost and marigolds cut it. It never falls below its floor (the hedge raises it). Max ${BLIGHT_MAX}.` : '';
  return { title, body: KEYWORDS[title] + extra };
}

export const SEASON_TIP: Record<Season, Tip> = {
  thaw: { title: 'Thaw', body: `${SEASON_DAYS.thaw} days. Gentle weather, cold nights now and then. A seed draft, and the regulars write new orders. Each new year starts here with an almanac page.` },
  summer: { title: 'High summer', body: `${SEASON_DAYS.summer} days. Sun ripens crops fast; drought stops them. A seed draft and new orders.` },
  gale: { title: 'Gale', body: `${SEASON_DAYS.gale} days. ${KEYWORDS.Gale}` },
};

const WEATHER_BODY: Record<Weather, string> = {
  fair: 'Crops grow 1.',
  sun: 'Crops grow 2.',
  rain: 'Crops grow 1, and Water gives 2 today.',
  frost: 'Crops do not grow, unless hardy or mulched (then 1).',
  drought: 'Crops do not grow, unless mulched (then 1).',
  gale: 'Nothing grows, and nobody trades.',
};

export function weatherTip(weather: Weather, season: Season, dayLabel: string): Tip {
  return { title: `${dayLabel}: ${WEATHER_NAME[weather]}`, body: `${SEASON_NAME[season]}. ${WEATHER_BODY[weather]}` };
}

export const goodsText = (wants: Partial<Record<Good, number>>): string =>
  Object.entries(wants).map(([g, n]) => `${n} ${GOOD_NAME[g as Good]}`).join(' and ');

export function regularTip(id: RegularId): Tip {
  const r = REGULAR_INFO[id];
  return { title: `${r.name}, ${r.title}`, body: `Likes ${r.likes.toLowerCase()} Writes two orders each Thaw and High summer, a little bigger each year. Fill either or both from your larder; the rest are gone when the season ends.`, keywords: [['Hold', KEYWORDS.Hold]] };
}

export function orderTip(order: Order, held: boolean): Tip {
  const r = REGULAR_INFO[order.regular];
  const body = held
    ? `Filled and waiting in your basket. Deliver it for ${order.bloom} Bloom: Frost falls by as much (not below 0), and Blight rises 1. Nobody trades in a Gale.`
    : `${r.name} wants ${goodsText(order.wants)}. Fill it to put it in your basket; deliver it now or later for ${order.bloom} Bloom.`;
  return { title: held ? `Held: ${order.bloom} Bloom` : `Order: ${order.bloom} Bloom`, body, keywords: keywordsIn('Bloom Frost Blight Hold') };
}

export function cropTip(cropId: string): Tip {
  const c = CROPS[cropId];
  return { title: c.name, body: `Ripe at ${c.days} growth: ${yieldText(c)}. ${c.uses}`, keywords: keywordsIn('Growth') };
}

export function pageTip(id: string): Tip {
  return { title: `Almanac: ${PAGES[id].name}`, body: PAGES[id].text };
}

export const HEDGE_TIP: Tip = { title: 'The hedge', body: KEYWORDS.Hedge, keywords: keywordsIn('Blight') };

export const GOOD_TIP = (g: Good): Tip => ({
  title: GOOD_NAME[g][0].toUpperCase() + GOOD_NAME[g].slice(1),
  body: ['grain', 'herbs', 'blooms'].includes(g) ? `${KEYWORDS.Fresh} Mill, Dry or Press turn up to ${PROCESS_MAX} into keeping goods.` : KEYWORDS.Processed,
});
