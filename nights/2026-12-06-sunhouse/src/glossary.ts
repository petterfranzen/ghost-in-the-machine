// Plain-words explanations for everything on screen: the three bars, the
// seasons and weather, cards, planters, the hedge, the regulars and their
// orders, and the almanac pages. Pure strings, so the tooltip, the
// hold-to-read sheet and the tests share them.
import { cardAs, cropAs, GOOD_NAME, PAGES, PROCESS_MAX, STRAIN_AT, STRAINS, yieldText } from './cards.ts';
import type { CardDef, Good, Strains } from './cards.ts';
import { SEASON_DAYS, SEASON_NAME, WEATHER_NAME } from './calendar.ts';
import type { Season, Weather } from './calendar.ts';
import {
  BASKET_MAX, BLIGHT_MAX, BLIGHT_SAFE, BLIGHT_SEASON_DROP, BLOOM_GOAL, FROST_MAX, FROST_PER_DAY, GALE_JUMP,
  GALE_JUMP_PER_BLIGHT, HEDGE_FLOOR, HEDGE_GROWTH, HEDGE_POLLEN, HEDGE_YIELD, PACE, PLANTERS_MAX, STOVE_WARMTH,
} from './garden.ts';
import { REGULAR_INFO } from './orders.ts';
import type { Order, RegularId } from './orders.ts';
import { OCCASIONS, YEAR_RULES } from './year.ts';
import type { OccasionOffer } from './year.ts';

export interface Tip {
  title: string;
  body: string;
  keywords?: [string, string][];
}

export const KEYWORDS: Record<string, string> = {
  Bloom: `The village’s goodwill. Deliveries and occasions fill it. Fill it to ${BLOOM_GOAL} before the third winter and the run is won. The marks show where a winning run stands as the first two Gales arrive: ${PACE[0]} and ${PACE[1]}.`,
  Frost: `The clock. It rises ${FROST_PER_DAY} every day and jumps when a Gale arrives. Every Bloom pushes it back 1 (never below 0), and the stove takes off ${STOVE_WARMTH}. In High summer the striped part shows where the coming Gale would leave it. At ${FROST_MAX} the run is lost.`,
  Blight: `Rises 1 with every delivery and with the hedge. Above ${BLIGHT_SAFE}, every harvest yields 1 less of each good per level. When a Gale comes, each level withers one growing crop and adds ${GALE_JUMP_PER_BLIGHT} Frost.`,
  Gale: `A short, bad season, and each year’s is colder. On arrival Frost jumps ${GALE_JUMP[0]}, then ${GALE_JUMP[1]}, then ${GALE_JUMP[2]} (plus ${GALE_JUMP_PER_BLIGHT} per Blight), ripe crops left in the ground rot, fresh goods spoil, and Blight withers growing crops. Only Winter rye grows, and nobody trades.`,
  Hold: `A filled order waits in your basket, which has room for ${BASKET_MAX}, until you carry it to the village.`,
  Walk: 'The first delivery of a day takes one of your plays. The rest of the basket can go with it for nothing.',
  Strain: `Pick the same crop ${STRAIN_AT} times and it throws a new strain. You choose one of two, and every packet and plant of that crop is that strain for the rest of the run.`,
  Occasion: 'One a year. Tap it to set aside goods from your larder: no play, no Blight. When it has them all you get its Bloom and its prize. If the Gale comes first, what you set aside is lost.',
  Fresh: 'Grain, fresh herbs and cut blooms. They spoil when a Gale comes.',
  Processed: 'Flour, dried herbs and pressed flowers. They keep through the Gale and pay 2 Bloom each instead of 1.',
  Hedge: `While it stands uncut, its wildlife pollinates the sunhouse: every harvest yields ${HEDGE_POLLEN} more of each good. Or, once a year, clear it for a new planter (up to ${PLANTERS_MAX}). Its ground grows crops ${HEDGE_GROWTH} faster a day and yields ${HEDGE_YIELD} more of each good. But old blight comes up: the first clearing raises Blight’s floor by ${HEDGE_FLOOR[0]}, the second by ${HEDGE_FLOOR[1]}, and the first cut drives the wildlife off for good.`,
  Compost: 'Removes a card from your deck for good.',
  Growth: 'A crop ripens when its growth reaches the number on its seed. A fair or rainy day gives 1, sun 2; cold nights and drought give 0.',
};

const KEYWORD_ORDER = ['Bloom', 'Frost', 'Blight', 'Gale', 'Growth', 'Strain', 'Fresh', 'Processed', 'Compost', 'Hold', 'Walk', 'Hedge'];

export function keywordsIn(text: string): [string, string][] {
  return KEYWORD_ORDER.filter((k) => new RegExp(`\\b${k}`, 'i').test(text)).map((k) => [k, KEYWORDS[k]]);
}

export function cardTip(card: CardDef, strains: Strains = {}): Tip {
  let body = card.text;
  if (card.crop) body += ` ${cropAs(card.crop, strains).uses}`;
  const kind = card.kind === 'seed' ? 'Seed packet.' : card.kind === 'process' ? 'Processing.' : 'Practice.';
  const strain = card.crop && !strains[card.crop] ? strainText(card.crop) : '';
  return { title: card.name, body: `${kind} ${body}${strain}`, keywords: keywordsIn(`${body} ${card.crop ? 'growth' : ''}`) };
}

// What a crop can still become, so a choice is never a surprise.
const strainText = (crop: string): string => ` Pick it ${STRAIN_AT} times and it becomes ${STRAINS[crop].map((s) => s.name).join(' or ')}, as you choose.`;

export const cardTipById = (id: string, strains: Strains = {}): Tip => cardTip(cardAs(id, strains), strains);

export type BarName = 'bloom' | 'frost' | 'blight';

export function barTip(bar: BarName): Tip {
  const title = { bloom: 'Bloom', frost: 'Frost', blight: 'Blight' }[bar];
  const extra = bar === 'blight' ? ` It fades ${BLIGHT_SEASON_DROP} each new Thaw and High summer; Prune, Compost and marigolds cut it. It never falls below its floor (the hedge raises it). Max ${BLIGHT_MAX}.` : '';
  return { title, body: KEYWORDS[title] + extra };
}

export const SEASON_TIP: Record<Season, Tip> = {
  thaw: { title: 'Thaw', body: `${SEASON_DAYS.thaw} days. Gentle weather, cold nights now and then. A seed draft, and the regulars write new orders. Each new year starts here with a choice of two occasions.` },
  summer: { title: 'High summer', body: `${SEASON_DAYS.summer} days. Sun ripens crops fast; drought stops them. A seed draft and new orders.` },
  gale: { title: 'Gale', body: `${SEASON_DAYS.gale} days. ${KEYWORDS.Gale}` },
};

const WEATHER_BODY: Record<Weather, string> = {
  fair: 'Crops grow 1.',
  sun: 'Crops grow 2.',
  rain: 'Crops grow 1, and Water gives 2 today.',
  frost: 'Crops do not grow, unless hardy or mulched (then 1).',
  drought: 'Crops do not grow, unless mulched (then 1).',
  gale: 'Crops do not grow, and nobody trades.',
};

export function weatherTip(weather: Weather, season: Season, dayLabel: string): Tip {
  return { title: `${dayLabel}: ${WEATHER_NAME[weather]}`, body: `${SEASON_NAME[season]}. ${WEATHER_BODY[weather]}` };
}

export const goodsText = (wants: Partial<Record<Good, number>>): string =>
  Object.entries(wants).map(([g, n]) => `${n} ${GOOD_NAME[g as Good]}`).join(' and ');

export function regularTip(id: RegularId): Tip {
  const r = REGULAR_INFO[id];
  return { title: `${r.name}, ${r.title}`, body: `Likes ${r.likes.toLowerCase()} Writes two orders each Thaw and High summer, a little bigger each year. Fill either or both from your larder; the rest are gone when the season ends.`, keywords: [['Hold', KEYWORDS.Hold], ['Walk', KEYWORDS.Walk]] };
}

export function orderTip(order: Order, held: boolean): Tip {
  const r = REGULAR_INFO[order.regular];
  const body = held
    ? `Filled and waiting in your basket. Deliver it for ${order.bloom} Bloom: Frost falls by as much (not below 0), and Blight rises 1. The first of the day takes a play. Nobody trades in a Gale.`
    : `${r.name} wants ${goodsText(order.wants)}. Fill it to put it in your basket; deliver it now or later for ${order.bloom} Bloom.`;
  return { title: held ? `Held: ${order.bloom} Bloom` : `Order: ${order.bloom} Bloom`, body, keywords: keywordsIn('Bloom Frost Blight Hold Walk') };
}

export function cropTip(cropId: string, strains: Strains = {}): Tip {
  const c = cropAs(cropId, strains);
  return { title: c.name, body: `Ripe at ${c.days} growth: ${yieldText(c)}. ${c.uses}${strains[cropId] ? '' : strainText(cropId)}`, keywords: keywordsIn('Growth Strain') };
}

export function occasionTip(o: OccasionOffer): Tip {
  const rule = YEAR_RULES[o.rule];
  const earns = `${o.bloom} Bloom${o.prize ? ` and the almanac page ${PAGES[o.prize].name}: ${PAGES[o.prize].text}` : '.'}`;
  return { title: OCCASIONS[o.id].name, body: `Wants ${goodsText(o.wants)} by the Gale. It earns ${earns} The year has ${rule.name.toLowerCase()}: ${rule.text}`, keywords: [['Occasion', KEYWORDS.Occasion]] };
}

export const STOVE_TIP: Tip = { title: 'The stove', body: `Takes one play: Frost −${STOVE_WARMTH}. Once a day, and it cannot take Frost below 0.` };

export function pageTip(id: string): Tip {
  return { title: `Almanac: ${PAGES[id].name}`, body: PAGES[id].text };
}

export const HEDGE_TIP: Tip = { title: 'The hedge', body: KEYWORDS.Hedge, keywords: keywordsIn('Blight') };

export const GOOD_TIP = (g: Good): Tip => ({
  title: GOOD_NAME[g][0].toUpperCase() + GOOD_NAME[g].slice(1),
  body: ['grain', 'herbs', 'blooms'].includes(g) ? `${KEYWORDS.Fresh} Mill, Dry or Press turn up to ${PROCESS_MAX} into keeping goods.` : KEYWORDS.Processed,
});
