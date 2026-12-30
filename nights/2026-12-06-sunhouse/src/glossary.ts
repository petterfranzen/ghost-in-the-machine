// Plain-words explanations for everything on screen: the three bars, the
// seasons and weather, cards, planters, the hedge, the regulars and their
// orders, and the almanac pages. Pure strings, so the tooltip, the
// hold-to-read sheet and the tests share them.
import { cardAs, counted, cropAs, GOOD_NAME, PAGES, PROCESS_MAX, STRAIN_AT, STRAINS, yieldText } from './cards.ts';
import type { CardDef, Good, Strains } from './cards.ts';
import { SEASON_DAYS, SEASON_NAME, WEATHER_NAME } from './calendar.ts';
import type { Season, Weather } from './calendar.ts';
import {
  BASKET_MAX, BLIGHT_MAX, BLIGHT_SAFE, BLIGHT_SEASON_DROP, BLOOM_GOAL, FROST_MAX, FROST_PER_DAY, GALE_JUMP,
  GALE_JUMP_PER_BLIGHT, hedgeCost, HEDGE_FLOOR, HEDGE_GROWTH, HEDGE_POLLEN, HEDGE_YIELD, PACE, STOVE_WARMTH,
} from './garden.ts';
import { REGULAR_INFO } from './orders.ts';
import type { Order, RegularId } from './orders.ts';
import { OCCASIONS, YEAR_RULES } from './year.ts';
import type { OccasionOffer } from './year.ts';
import { BARE_FROST, levelName, PANES_FROST, settingOn, settingsAt, TURNS_LOSS } from './levels.ts';
import { HOUSES } from './houses.ts';
import type { HouseId } from './houses.ts';
import type { SettingId } from './levels.ts';
import type { Run } from './garden.ts';

export interface Tip {
  title: string;
  body: string;
  keywords?: [string, string][];
}

export const KEYWORDS: Record<string, string> = {
  Bloom: `The village’s goodwill. Deliveries and occasions fill it. Fill it to ${BLOOM_GOAL} before the third Gale arrives and the run is won. The marks show where a winning run stands as the first two Gales arrive: ${PACE[0]} and ${PACE[1]}.`,
  Frost: `The clock. It rises ${FROST_PER_DAY} a day (${FROST_PER_DAY + 1} on the North slope) and jumps when a Gale arrives. Every Bloom pushes it back 1 (never below 0), and the stove takes off ${STOVE_WARMTH}. From High summer on, the striped part shows where it will stand when the year’s Gale has passed, with the basket delivered where that keeps the run alive. At ${FROST_MAX} the run is lost.`,
  Blight: `Rises 1 with every delivery and with the hedge. Above ${BLIGHT_SAFE}, every harvest yields 1 less of each good per level. When a Gale comes, each level withers one growing crop and adds ${GALE_JUMP_PER_BLIGHT} Frost.`,
  Gale: `Three hard days at the end of each year. On arrival Frost jumps ${GALE_JUMP[0]} in year 1 and ${GALE_JUMP[1]} in year 2, plus ${GALE_JUMP_PER_BLIGHT} per Blight. Ripe crops left out rot, fresh goods spoil, and Blight withers growing crops. Nothing grows but Winter rye, and nobody trades, but in years 1 and 2 the post brings a seed packet, next year’s occasion and the Thaw’s first orders. The third Gale ends the run.`,
  Hold: `A filled order waits in your basket, which has room for ${BASKET_MAX}, until you carry it to the village. It keeps through a Gale.`,
  Walk: 'The first delivery of a day takes one of your plays. The rest of the basket can go with it for nothing, unless the lanes are muddy.',
  Strain: `Pick the same crop ${STRAIN_AT} times and it throws a new strain. You choose one of two, and every packet and plant of that crop is that strain for the rest of the run.`,
  Occasion: 'One a year. Tap it to set aside goods from your larder: no play, no Blight. When it has them all you get its Bloom and its prize. If the Gale comes first, what you set aside is lost.',
  Fresh: 'Grain, fresh herbs and cut blooms. They spoil when a Gale comes, and at the Sea wall when the Thaw ends too.',
  Processed: 'Flour, dried herbs and pressed flowers. They keep through the Gale and pay 2 Bloom each instead of 1.',
  Hedge: `While it stands uncut, its wildlife pollinates the sunhouse: every harvest yields ${HEDGE_POLLEN} more of each good. Or clear it for a new planter: once a year, twice a run at most. Its ground grows crops ${HEDGE_GROWTH} faster a day and yields ${HEDGE_YIELD} more of each good. But old blight comes up: the first clearing raises Blight’s floor by ${HEDGE_FLOOR[0]}, the second by ${HEDGE_FLOOR[1]}, and the first cut drives the wildlife off for good.`,
  Compost: 'Removes a card from your deck for good.',
  Growth: `A crop ripens when its growth reaches the number on its seed. A fair or rainy day gives 1, sun 2; cold nights and drought give 0. Hedge ground adds ${HEDGE_GROWTH} a day outside a Gale.`,
};

const KEYWORD_ORDER = ['Bloom', 'Frost', 'Blight', 'Gale', 'Growth', 'Strain', 'Fresh', 'Processed', 'Compost', 'Hold', 'Walk', 'Hedge'];

export function keywordsIn(text: string): [string, string][] {
  return KEYWORD_ORDER.filter((k) => new RegExp(`\\b${k}`, 'i').test(text)).map((k) => [k, KEYWORDS[k]]);
}

export function cardTip(card: CardDef, strains: Strains = {}): Tip {
  let body = card.text;
  if (card.crop) body += ` ${cropAs(card.crop, strains).uses}`;
  const kind = card.kind === 'seed' ? 'Seed packet.' : card.kind === 'process' ? 'Processing.' : 'Practice.';
  const spare = card.crop ? ' With every planter taken, dig it in beside a growing crop: that crop grows 1, once a crop.' : '';
  const strain = card.crop && !strains[card.crop] ? strainText(card.crop) : '';
  return { title: card.name, body: `${kind} ${body}${spare}${strain}`, keywords: keywordsIn(`${body} ${card.crop ? 'growth' : ''}`) };
}

// What a crop can still become, so a choice is never a surprise.
const strainText = (crop: string): string => ` Pick it ${STRAIN_AT} times and it becomes ${STRAINS[crop].map((s) => s.name).join(' or ')}, as you choose.`;

export const cardTipById = (id: string, strains: Strains = {}, pages: string[] = []): Tip => cardTip(cardAs(id, strains, pages), strains);

// The whole game on one page, behind the question mark.
export const RULES: [string, string][] = [
  ['The goal', `${BLOOM_GOAL} Bloom before the third Gale arrives. If Frost reaches ${FROST_MAX} first, the run is lost.`],
  ['A day', 'Two plays: a card, the walk to the village or the stove. Picking crops, filling orders and setting goods aside are free. In the evening crops grow with the weather and you get five new cards. With every planter taken, a seed can be dug in once beside each crop: it grows 1.'],
  ['Goods', 'Grain, fresh herbs and cut blooms spoil when a Gale comes. Mill, Dry and Press cards make goods that keep and pay double.'],
  ['Orders', `Filled ones wait in your basket (room for ${BASKET_MAX}), also through a Gale. Delivering earns Bloom, takes off as much Frost and adds 1 Blight.`],
  ['Strains', `Pick the same crop ${STRAIN_AT} times and you choose what all of it becomes.`],
  ['The occasion', 'One a year. Set its goods aside before the Gale: it pays Bloom and, in years 1 and 2, a rule in your favour.'],
  ['Blight', `Above ${BLIGHT_SAFE}, each level takes 1 from every harvest. Every level adds ${GALE_JUMP_PER_BLIGHT} to a Gale’s Frost and withers one growing crop.`],
  ['The Gale', `Frost jumps ${GALE_JUMP[0]} in year 1 and ${GALE_JUMP[1]} in year 2. Ripe crops left out rot. For ${SEASON_DAYS.gale} days nothing grows and nobody trades, but the post brings next year’s seeds and plans.`],
];

// A level changes what is true, so nothing on the page may go on saying what
// was true before it. Each rule lists the words it replaces, wherever they are.
const SAID: [SettingId, string, string][] = [
  ['longwalk', 'The first delivery of a day takes one of your plays. The rest of the basket can go with it for nothing, unless the lanes are muddy.', 'Every delivery is a walk of its own and takes one of your plays.'],
  ['longwalk', 'a card, the walk to the village or the stove', 'a card, a walk to the village (one for every delivery) or the stove'],
  ['longwalk', 'The walk to deliver takes a play, however many you carry.', 'Every delivery takes a play.'],
  ['salt', 'They spoil when a Gale comes, and at the Sea wall when the Thaw ends too.', 'They spoil when the Thaw ends, halfway through High summer and when a Gale comes.'],
  ['salt', 'cut blooms spoil when a Gale comes.', 'cut blooms spoil when the Thaw ends, halfway through High summer and when a Gale comes.'],
  ['salt', 'Fresh goods spoil when a Gale comes; filled', 'Fresh goods spoil when the Thaw ends, halfway through High summer and when a Gale comes; filled'],
  ['turns', 'Delivering earns Bloom, takes off as much Frost and adds 1 Blight.', `Delivering earns Bloom, takes off as much Frost and adds 1 Blight. Serve the same regular twice in a row and the second order earns ${TURNS_LOSS} less.`],
  ['turns', 'the rest are gone when the season ends.', `the rest are gone when the season ends. Deliver to the same regular twice in a row and the second order earns ${TURNS_LOSS} less Bloom.`],
  ['panes', `adds ${GALE_JUMP_PER_BLIGHT} Frost`, `adds ${PANES_FROST} Frost`],
  ['panes', `plus ${GALE_JUMP_PER_BLIGHT} per Blight`, `plus ${PANES_FROST} per Blight`],
  ['panes', `Every level adds ${GALE_JUMP_PER_BLIGHT} to`, `Every level adds ${PANES_FROST} to`],
  ['bare', ' Ripe crops left out rot', ` Every empty planter adds ${BARE_FROST} more. Ripe crops left out rot`],
  ['bare', 'Empty. Play a seed card', `Empty: it adds ${BARE_FROST} Frost if it stands so when a Gale comes. Play a seed card`],
];

// The Sea wall's own salt does the same at every level: it takes fresh goods as
// the Thaw ends.
const SEA_SAID: [string, string][] = [
  ['Fresh goods spoil when a Gale comes; filled', 'Fresh goods spoil when the Thaw ends and when a Gale comes; filled'],
  ['cut blooms spoil when a Gale comes.', 'cut blooms spoil when the Thaw ends and when a Gale comes.'],
];

export const inRun = (text: string, run: { house: HouseId; level: number }): string =>
  (run.house === 'sea' ? SEA_SAID : []).reduce((s, [was, is]) => s.replace(was, is),
    SAID.reduce((s, [id, was, is]) => (settingOn(run, id) ? s.replace(was, is) : s), text));

export const tipIn = (tip: Tip, run: { house: HouseId; level: number }): Tip => ({
  ...tip, body: inRun(tip.body, run), ...(tip.keywords ? { keywords: tip.keywords.map(([k, d]): [string, string] => [k, inRun(d, run)]) } : {}),
});

export const ruleLines = (run: Run): [string, string][] => RULES.map(([k, d]) => [k, inRun(d, run)]);

export type BarName = 'bloom' | 'frost' | 'blight';

export function barTip(bar: BarName): Tip {
  const title = { bloom: 'Bloom', frost: 'Frost', blight: 'Blight' }[bar];
  const extra = bar === 'blight' ? ` It fades ${BLIGHT_SEASON_DROP} each new Thaw and High summer (in a year of close air, not that summer); Prune, Compost and marigolds cut it. It never falls below its floor (the hedge raises it). Max ${BLIGHT_MAX}.` : '';
  return { title, body: KEYWORDS[title] + extra };
}

export const SEASON_TIP: Record<Season, Tip> = {
  thaw: { title: 'Thaw', body: `${SEASON_DAYS.thaw} days. Gentle weather, cold nights now and then. A seed draft, new orders, and a choice of two occasions for the year.` },
  summer: { title: 'High summer', body: `${SEASON_DAYS.summer} days. Sun ripens crops fast; drought stops them. A seed draft and new orders.` },
  gale: { title: 'Gale', body: `${SEASON_DAYS.gale} days. ${KEYWORDS.Gale}` },
};

const WEATHER_BODY: Record<Weather, string> = {
  fair: 'Crops grow 1.',
  sun: 'Crops grow 2.',
  rain: 'Crops grow 1, and Water gives 2 today.',
  frost: 'Crops do not grow, unless hardy or mulched (then 1).',
  drought: 'Crops do not grow, unless mulched (then 1).',
  gale: 'Crops do not grow, and nobody trades. As it lands, ripe crops rot and fresh goods spoil.',
};

export function weatherTip(weather: Weather, season: Season, dayLabel: string): Tip {
  return { title: `${dayLabel}: ${WEATHER_NAME[weather]}`, body: `${SEASON_NAME[season]}. ${WEATHER_BODY[weather]}` };
}

export const goodsText = (wants: Partial<Record<Good, number>>): string =>
  Object.entries(wants).map(([g, n]) => counted(n ?? 0, GOOD_NAME[g as Good])).join(' and ');

export function regularTip(id: RegularId): Tip {
  const r = REGULAR_INFO[id];
  return { title: `${r.name}, ${r.title}`, body: `Likes ${r.likes.toLowerCase()} Writes two orders each Thaw and High summer, a little bigger each year. Fill either or both from your larder (only one in a year of short purses); the rest are gone when the season ends.`, keywords: [['Hold', KEYWORDS.Hold], ['Walk', KEYWORDS.Walk]] };
}

export function orderTip(order: Order, held: boolean): Tip {
  const r = REGULAR_INFO[order.regular];
  const body = held
    ? `Filled and waiting in your basket. Deliver it for ${order.bloom} Bloom: Frost falls by as much (not below 0), and Blight rises 1. The walk takes a play. Nobody trades in a Gale.`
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

// Asked before the hedge is cut. The second cut costs far more than the first,
// so it opens with the price and does not read like the first one.
export function hedgeAsk(run: Run): Tip {
  const { from, to, floor, less, gale } = hedgeCost(run);
  const again = run.stats.cleared > 0;
  const gain = `You gain a planter where crops grow ${HEDGE_GROWTH} faster a day and yield ${HEDGE_YIELD} more of each good.`;
  const costs = [less > 0 ? `every harvest gives ${less} less of each good` : '', gale > 0 ? `the next Gale adds ${gale} more Frost` : ''].filter(Boolean).join(', and ');
  const price = `Blight goes from ${from} to ${to}, and never below ${floor} again. ${again ? '' : 'The wildlife leaves for good. '}${costs ? `${costs[0].toUpperCase()}${costs.slice(1)}.` : ''}`.trim();
  return { title: again ? `Cut the rest, for Blight ${to}?` : 'Clear the hedge?', body: again ? `${price} ${gain}` : `${gain} ${price}`, keywords: HEDGE_TIP.keywords };
}

export const HEDGE_TIP: Tip = { title: 'The hedge', body: KEYWORDS.Hedge, keywords: keywordsIn('Blight') };

export const GOOD_TIP = (g: Good, most = PROCESS_MAX): Tip => ({
  title: GOOD_NAME[g][0].toUpperCase() + GOOD_NAME[g].slice(1),
  body: ['grain', 'herbs', 'blooms'].includes(g) ? `${KEYWORDS.Fresh} Mill, Dry or Press turn up to ${most} into keeping goods.` : KEYWORDS.Processed,
});

// Every rule a level has, to read on the glasshouses page before a run.
export const levelSheet = (house: HouseId, level: number): Tip => ({
  title: `${HOUSES[house].name}, ${levelName(level).toLowerCase()}`,
  body: house === 'walled' ? 'Each level keeps the rules of the levels below it.' : `${HOUSES[house].rule} Each level keeps the rules of the levels below it.`,
  keywords: settingsAt(house, level).map((s): [string, string] => [s.name, s.text]),
});
