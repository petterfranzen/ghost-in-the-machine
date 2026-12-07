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

export interface Crop {
  id: string;
  name: string;
  days: number; // growth points to ripen; a fair or rainy day gives 1, sun 2
  yields: Partial<Record<Good, number>>;
  hardy?: boolean; // cold nights do not stop it
  cleansing?: boolean; // harvesting it lowers Blight by 1
  uses: string; // its two uses, in words
}

export const CROPS: Record<string, Crop> = {
  wheat: { id: 'wheat', name: 'Wheat', days: 6, yields: { grain: 4 }, uses: 'Sell as grain, or mill it into flour.' },
  rye: { id: 'rye', name: 'Rye', days: 4, yields: { grain: 3 }, hardy: true, uses: 'Sell as grain, or mill it into flour. Cold nights do not stop it.' },
  chamomile: { id: 'chamomile', name: 'Chamomile', days: 4, yields: { herbs: 3 }, uses: 'Sell as fresh herbs, or dry them for the apothecary.' },
  sage: { id: 'sage', name: 'Sage', days: 6, yields: { herbs: 4 }, hardy: true, uses: 'Sell as fresh herbs, or dry them. Cold nights do not stop it.' },
  sweetpea: { id: 'sweetpea', name: 'Sweet pea', days: 4, yields: { blooms: 3 }, uses: 'Sell as cut blooms, or press them.' },
  poppy: { id: 'poppy', name: 'Poppy', days: 6, yields: { blooms: 5 }, uses: 'Sell as cut blooms, or press them.' },
  marigold: { id: 'marigold', name: 'Marigold', days: 3, yields: { blooms: 2 }, cleansing: true, uses: 'Cut blooms, and its harvest lowers Blight by 1.' },
  lavender: { id: 'lavender', name: 'Lavender', days: 7, yields: { herbs: 3, blooms: 3 }, uses: 'Gives both herbs and blooms: dry one, press the other.' },
};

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

export function yieldText(crop: Crop): string {
  return Object.entries(crop.yields).map(([g, n]) => `${n} ${GOOD_NAME[g as Good]}`).join(' and ');
}

export const PROCESS_MAX = 3;

export const CARDS: Record<string, CardDef> = {
  ...Object.fromEntries(Object.values(CROPS).map((c) => [c.id, seed(c)])),
  water: { id: 'water', name: 'Water', kind: 'practice', target: 'crop', text: 'A growing crop gains 1 growth now, or 2 on a rainy day.' },
  mulch: { id: 'mulch', name: 'Mulch', kind: 'practice', target: 'crop', text: 'Until harvest, cold nights and drought still grow this crop 1.' },
  cloche: { id: 'cloche', name: 'Cloche', kind: 'practice', target: 'crop', text: 'Until harvest, Blight cannot wither or slow this crop.' },
  feed: { id: 'feed', name: 'Feed', kind: 'practice', target: 'crop', text: 'This crop yields 1 more of each good at harvest.' },
  prune: { id: 'prune', name: 'Prune', kind: 'practice', target: 'none', text: 'Cut out the blight: Blight −2.' },
  compost: { id: 'compost', name: 'Compost', kind: 'practice', target: 'hand', text: 'Blight −1, and compost another card in your hand: it leaves your deck for good.' },
  mill: { id: 'mill', name: 'Mill', kind: 'process', target: 'none', process: 'grain', text: `Mill up to ${PROCESS_MAX} grain into flour.` },
  dry: { id: 'dry', name: 'Dry', kind: 'process', target: 'none', process: 'herbs', text: `Dry up to ${PROCESS_MAX} fresh herbs.` },
  press: { id: 'press', name: 'Press', kind: 'process', target: 'none', process: 'blooms', text: `Press up to ${PROCESS_MAX} cut blooms.` },
};

export const STARTING_DECK = ['wheat', 'wheat', 'chamomile', 'chamomile', 'sweetpea', 'sweetpea', 'water', 'water', 'mill', 'compost'];

// What a seed draft can offer. Seeds come up most; practices and processing now and then.
export const DRAFT_SEEDS = ['wheat', 'rye', 'chamomile', 'sage', 'sweetpea', 'poppy', 'marigold', 'lavender'];
export const DRAFT_TOOLS = ['water', 'mulch', 'cloche', 'feed', 'prune', 'compost', 'mill', 'dry', 'press'];

// ---- the almanac: one page a year, a rule for the rest of the run

export interface Page {
  id: string;
  name: string;
  text: string;
}

export const PAGES: Record<string, Page> = {
  longlight: { id: 'longlight', name: 'Long light', text: 'Draw 6 cards a day. Each Gale day adds 1 more Frost.' },
  manyhands: { id: 'manyhands', name: 'Many hands', text: 'Play 3 cards a day. Blight +2 now, and its floor rises 1.' },
  millwheel: { id: 'millwheel', name: 'Mill wheel', text: 'Mill, Dry and Press turn up to 5 goods.' },
  patience: { id: 'patience', name: 'Patient village', text: 'A held order pays 2 more Bloom when you deliver it.' },
  coldframe: { id: 'coldframe', name: 'Cold frames', text: 'Cold nights grow every crop 1.' },
  hardy: { id: 'hardy', name: 'Hardy stock', text: 'The Gale’s blight strike withers 1 fewer crop.' },
  bees: { id: 'bees', name: 'Bee skeps', text: 'Sunny days grow crops 3. Blight +1 now.' },
  cellar: { id: 'cellar', name: 'Root cellar', text: 'Fresh goods no longer spoil when the Gale comes.' },
  barrel: { id: 'barrel', name: 'Rain barrel', text: 'Water is free: it does not count as one of your plays.' },
  earlythaw: { id: 'earlythaw', name: 'Early thaw', text: 'Frost −5 now. Every Gale from now on jumps 2 more.' },
};
