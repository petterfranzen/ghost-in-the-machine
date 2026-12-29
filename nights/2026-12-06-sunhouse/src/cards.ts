// The tables: goods, crops, the cards in your seed tin, and the almanac pages.
// Plain data, so the rules, the words and the drawings all read the same rows.

export type Good = 'grain' | 'flour' | 'herbs' | 'dried' | 'blooms' | 'pressed';
export const GOODS: Good[] = ['grain', 'flour', 'herbs', 'dried', 'blooms', 'pressed'];
export const RAW: Good[] = ['grain', 'herbs', 'blooms'];

// Each raw good has one processing card that keeps it through the Gale and
// doubles what an order pays for it.
export const PROCESSED_FROM: Record<string, Good> = { grain: 'flour', herbs: 'dried', blooms: 'pressed' };
export const isRaw = (g: Good): boolean => RAW.includes(g);

export const GOOD_NAME: Record<Good, string> = {
  grain: 'grain', flour: 'flour', herbs: 'fresh herbs', dried: 'dried herbs', blooms: 'cut blooms', pressed: 'pressed flowers',
};

// "1 fresh herb", "3 fresh herbs".
export const counted = (n: number, name: string, gap = ' '): string => `${n}${gap}${n === 1 ? name.replace(/s$/, '') : name}`;

export interface Crop {
  id: string;
  name: string;
  days: number; // growth points to ripen; a fair or rainy day gives 1, sun 2
  yields: Partial<Record<Good, number>>;
  hardy?: boolean; // cold nights do not stop it
  uses: string; // what it is for, in words
  // What only some crops and strains do. Every one is one rule in garden.ts.
  cleans?: number; // picking it lowers Blight by this much
  warms?: number; // picking it lowers Frost by this much
  galeproof?: boolean; // it grows in a Gale, and a Gale cannot rot or wither it
  free?: boolean; // sowing it takes no play
  company?: number; // up to this many extra goods, one for each other planted planter
  back?: number; // after picking, it starts again from this growth
  draws?: number; // picking it draws cards
  show?: number; // Bloom for picking it on a sunny day
  straw?: boolean; // it leaves the planter mulched for the next crop
}

export const CROPS: Record<string, Crop> = {
  wheat: { id: 'wheat', name: 'Wheat', days: 6, yields: { grain: 4 }, uses: 'Sell as grain, or play Mill to make flour.' },
  rye: { id: 'rye', name: 'Rye', days: 4, yields: { grain: 3 }, hardy: true, uses: 'Sell as grain, or play Mill to make flour. Cold nights do not stop it.' },
  chamomile: { id: 'chamomile', name: 'Chamomile', days: 4, yields: { herbs: 3 }, uses: 'Sell as fresh herbs, or play Dry to keep them.' },
  sage: { id: 'sage', name: 'Sage', days: 6, yields: { herbs: 4 }, hardy: true, uses: 'Sell as fresh herbs, or play Dry to keep them. Cold nights do not stop it.' },
  sweetpea: { id: 'sweetpea', name: 'Sweet pea', days: 4, yields: { blooms: 3 }, uses: 'Sell as cut blooms, or play Press to keep them.' },
  poppy: { id: 'poppy', name: 'Poppy', days: 6, yields: { blooms: 5 }, uses: 'Sell as cut blooms, or play Press to keep them.' },
  marigold: { id: 'marigold', name: 'Marigold', days: 3, yields: { blooms: 2 }, cleans: 1, uses: 'Picking it lowers Blight by 1.' },
  lavender: { id: 'lavender', name: 'Lavender', days: 7, yields: { herbs: 3, blooms: 3 }, uses: 'Gives both herbs and blooms. Dry and Press keep them.' },
};

// ---- strains: pick a crop STRAIN_AT times and it throws a new strain. You
// choose one of its two, and every packet and plant of that crop is that
// strain from then on.

export const STRAIN_AT = 2;

export interface Strain extends Partial<Crop> {
  id: string;
  name: string;
  text: string; // what is different now
}

export const STRAINS: Record<string, [Strain, Strain]> = {
  wheat: [
    { id: 'millwheat', name: 'Millwheat', yields: { flour: 3, grain: 1 }, text: 'Picked as 3 flour and 1 grain: no milling, and flour keeps through the Gale.' },
    { id: 'longstraw', name: 'Longstraw', yields: { grain: 5 }, straw: true, text: 'Gives 5 grain, and its straw mulches the next crop in that planter.' },
  ],
  rye: [
    { id: 'winterrye', name: 'Winter rye', galeproof: true, text: 'Grows 1 a day in a Gale, and no Gale can rot or wither it.' },
    { id: 'scatterrye', name: 'Scatter rye', free: true, text: 'Sowing it takes no play.' },
  ],
  chamomile: [
    { id: 'balmdaisy', name: 'Balm daisy', yields: { herbs: 1 }, cleans: 1, text: 'Gives only 1 fresh herb, but picking it lowers Blight by 1.' },
    { id: 'gooddaisy', name: 'Kind daisy', company: 3, text: 'Gives 1 more for each other planter in use when you pick it, up to 3 more.' },
  ],
  sage: [
    { id: 'atticsage', name: 'Attic sage', yields: { dried: 3 }, text: 'Picked as 3 dried herbs: no drying, and they keep through the Gale.' },
    { id: 'woodysage', name: 'Woody sage', back: 2, text: 'Stays in its planter: after picking it grows on from 2.' },
  ],
  sweetpea: [
    { id: 'albumpea', name: 'Album pea', yields: { pressed: 2 }, text: 'Picked as 2 pressed flowers: no pressing, and they keep through the Gale.' },
    { id: 'scentedpea', name: 'Scented pea', draws: 2, text: 'Picking it draws 2 cards.' },
  ],
  poppy: [
    { id: 'showpoppy', name: 'Show poppy', show: 4, text: 'Pick it on a sunny day and the village comes to look: Bloom +4.' },
    { id: 'fieldpoppy', name: 'Field poppy', back: 0, text: 'Sows itself: after picking, a new one is already in the planter.' },
  ],
  marigold: [
    { id: 'smokegold', name: 'Smoke gold', cleans: 2, text: 'Picking it lowers Blight by 2, not 1.' },
    { id: 'embergold', name: 'Ember gold', cleans: 0, warms: 4, text: 'Picking it lowers Frost by 4, and no longer lowers Blight.' },
  ],
  lavender: [
    { id: 'lowlavender', name: 'Low lavender', days: 5, text: 'Ripe at 5 growth, not 7.' },
    { id: 'tallavender', name: 'Tall lavender', yields: { herbs: 5, blooms: 5 }, text: 'Gives 5 fresh herbs and 5 cut blooms.' },
  ],
};

export type Strains = Record<string, string>; // crop id -> the strain it became

// A crop as it is in this run: its own row, with its strain's changes on top.
export type GrownCrop = Crop & { strain?: string };
const STRAINED: Record<string, GrownCrop> = Object.fromEntries(Object.entries(STRAINS).flatMap(([id, pair]) =>
  pair.map((s) => [s.id, { ...CROPS[id], ...s, id, uses: s.text, strain: s.id }])));
export const cropAs = (id: string, strains: Strains = {}): GrownCrop => STRAINED[strains[id]] ?? CROPS[id];

// The goods a crop no longer gives once it is this strain: the price of the choice.
export const strainLoses = (id: string, strain: Strain): Good[] =>
  (Object.keys(CROPS[id].yields) as Good[]).filter((g) => strain.yields && !strain.yields[g]);

export type CardKind = 'seed' | 'practice' | 'process';
// What a card needs you to tap after it: an empty planter, a growing crop, or nothing.
export type Target = 'empty' | 'crop' | 'none' | 'hand';

export interface CardDef {
  id: string;
  name: string;
  kind: CardKind;
  target: Target;
  text: string;
  crop?: string;
  process?: Good; // the raw good it turns
}

const seed = (crop: Crop): CardDef => ({
  id: crop.id, name: crop.name, kind: 'seed', target: 'empty', crop: crop.id,
  text: `Sow in an empty planter. Ripe in ${crop.days} growth. ${yieldText(crop)}.`,
});

// A card as it reads in this run: a seed packet carries its crop's strain.
export const cardAs = (id: string, strains: Strains = {}, pages: string[] = []): CardDef => {
  const card = CARDS[id];
  if (card?.process && pages.includes('millwheel')) return { ...card, text: processText(card.name, PROCESS_MORE) };
  return card?.crop && strains[card.crop] ? seed(cropAs(card.crop, strains)) : card;
};

export function yieldText(crop: Crop): string {
  return Object.entries(crop.yields).map(([g, n]) => counted(n ?? 0, GOOD_NAME[g as Good])).join(' and ');
}

export const PROCESS_MAX = 3;
export const PROCESS_MORE = 5; // with the Mill wheel
const processText = (name: string, n: number): string => ({ Mill: `Mill up to ${n} grain into flour.`, Dry: `Dry up to ${n} fresh herbs.`, Press: `Press up to ${n} cut blooms.` }[name] as string);

export const CARDS: Record<string, CardDef> = {
  ...Object.fromEntries(Object.values(CROPS).map((c) => [c.id, seed(c)])),
  water: { id: 'water', name: 'Water', kind: 'practice', target: 'crop', text: 'A growing crop gains 1 growth now, or 2 on a rainy day.' },
  mulch: { id: 'mulch', name: 'Mulch', kind: 'practice', target: 'crop', text: 'Until harvest, cold nights and drought still grow this crop 1.' },
  cloche: { id: 'cloche', name: 'Cloche', kind: 'practice', target: 'crop', text: 'Until harvest, a Gale cannot rot or wither this crop.' },
  feed: { id: 'feed', name: 'Feed', kind: 'practice', target: 'crop', text: 'This crop yields 1 more of each good at harvest.' },
  prune: { id: 'prune', name: 'Prune', kind: 'practice', target: 'none', text: 'Cut out the blight: Blight −2.' },
  compost: { id: 'compost', name: 'Compost', kind: 'practice', target: 'hand', text: 'Blight −1, and compost another card in your hand: it leaves your deck for good.' },
  mill: { id: 'mill', name: 'Mill', kind: 'process', target: 'none', process: 'grain', text: processText('Mill', PROCESS_MAX) },
  dry: { id: 'dry', name: 'Dry', kind: 'process', target: 'none', process: 'herbs', text: processText('Dry', PROCESS_MAX) },
  press: { id: 'press', name: 'Press', kind: 'process', target: 'none', process: 'blooms', text: processText('Press', PROCESS_MAX) },
};

export const DRAFT_SEEDS = ['wheat', 'rye', 'chamomile', 'sage', 'sweetpea', 'poppy', 'marigold', 'lavender'];
// Every tin starts with one Mill, one Dry and one Press, so a draft never
// offers the card you cannot do without.
export const DRAFT_TOOLS = ['water', 'mulch', 'cloche', 'feed', 'prune', 'compost'];

// ---- the almanac: a page is what an occasion earns, a rule for the rest of the run

export interface Page {
  id: string;
  name: string;
  text: string;
}

export const PAGES: Record<string, Page> = {
  longlight: { id: 'longlight', name: 'Long light', text: 'Draw 7 cards a day, not 5.' },
  manyhands: { id: 'manyhands', name: 'Many hands', text: 'Play 3 cards a day, not 2. Every Gale from now on adds 3 more.' },
  millwheel: { id: 'millwheel', name: 'Mill wheel', text: `Mill, Dry and Press turn up to ${PROCESS_MORE} goods, not ${PROCESS_MAX}.` },
  patience: { id: 'patience', name: 'Patient village', text: 'An order delivered on a later day than you filled it pays 2 more Bloom.' },
  coldframe: { id: 'coldframe', name: 'Cold frames', text: 'Every crop grows 1 on cold nights and in drought.' },
  hardy: { id: 'hardy', name: 'Hardy stock', text: 'Blight no longer withers crops when a Gale comes.' },
  bees: { id: 'bees', name: 'Bee skeps', text: 'Sunny days grow crops 3, not 2.' },
  cellar: { id: 'cellar', name: 'Root cellar', text: 'Fresh goods no longer spoil.' },
  barrel: { id: 'barrel', name: 'Rain barrel', text: 'Water is free: it does not count as one of your plays.' },
  earlythaw: { id: 'earlythaw', name: 'Early thaw', text: 'Frost −8 now. Every Gale from now on adds 2 more.' },
};
