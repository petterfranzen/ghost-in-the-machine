// Every card is a row in a data table. The effect is chosen by `kind` in
// combat.ts, so adding a card means adding a row, not another branch.
export type CardKind = 'sun' | 'growth' | 'prune' | 'guard' | 'draw' | 'junk';

export interface CardDef {
  id: string;
  name: string;
  cost: number;
  kind: CardKind;
  value: number;
  hits: number;
  scaled: boolean; // true: value grows with the player's Growth
  rare: boolean;
  text: string;
}

type Row = [id: string, name: string, cost: number, kind: CardKind, value: number, text: string, extra?: Partial<CardDef>];

const ROWS: Row[] = [
  ['sunbeam', 'Sunbeam', 0, 'sun', 2, 'Gain 2 Sun.'],
  ['prune', 'Prune', 1, 'prune', 5, 'Deal 5 + Growth.'],
  ['grow', 'Grow', 1, 'growth', 2, 'Gain 2 Growth.'],
  ['sprout', 'Sprout', 0, 'draw', 1, 'Draw a card.'],
  ['mulch', 'Mulch', 1, 'guard', 8, 'Gain 8 Block.'],
  ['rain', 'Rain', 1, 'growth', 3, 'Gain 3 Growth.'],
  ['bark', 'Bark', 1, 'guard', 4, 'Gain 4 + Growth Block.', { scaled: true }],
  ['glare', 'Glare', 2, 'prune', 10, 'Deal 10 + Growth.'],
  ['shear', 'Shear', 1, 'prune', 3, 'Deal 3 + Growth, twice.', { hits: 2 }],
  ['canopy', 'Canopy', 2, 'guard', 13, 'Gain 13 Block.'],
  ['root', 'Deep Root', 2, 'growth', 5, 'Gain 5 Growth.'],
  ['compost', 'Compost', 0, 'growth', 1, 'Gain 1 Growth.'],
  ['weed', 'Weed', 1, 'junk', 0, 'A weed. It does nothing.', { rare: true }],
  ['sunflower', 'Sunflower', 1, 'growth', 5, 'Gain 5 Growth. It turns to face you.', { rare: true }],
  ['thornwall', 'Thornwall', 2, 'guard', 6, 'Gain 6 + Growth Block.', { scaled: true, rare: true }],
  ['golden', 'Golden Shears', 2, 'prune', 14, 'Deal 14 + Growth.', { rare: true }],
  ['photosynth', 'Photosynthesis', 0, 'sun', 3, 'Gain 3 Sun.', { rare: true }],
];

function toDef([id, name, cost, kind, value, text, extra]: Row): CardDef {
  return { id, name, cost, kind, value, text, hits: 1, scaled: false, rare: false, ...extra };
}

export const CARDS: Record<string, CardDef> = Object.fromEntries(ROWS.map((r) => [r[0], toDef(r)]));

// The cards a run can be offered, and the deck it starts with.
export const REWARD_POOL: string[] = ROWS.filter((r) => r[6]?.rare !== true && !['sunbeam', 'prune', 'grow', 'weed'].includes(r[0]))
  .map((r) => r[0]);
export const RARE_POOL: string[] = ROWS.filter((r) => r[6]?.rare === true && r[0] !== 'weed').map((r) => r[0]);
// Every card costs sun, so a turn of three Sun is a real choice.
export const STARTING_DECK: string[] = ['prune', 'prune', 'prune', 'prune', 'prune', 'grow', 'grow', 'grow', 'mulch', 'mulch'];
