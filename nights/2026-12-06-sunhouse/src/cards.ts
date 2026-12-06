// Every card is a row of effect numbers. combat.ts applies them in one fixed
// order (Sun, Growth, Shield, damage, draw, self-harm), and the card's text is
// written from the same numbers, so an upgraded card can never say one thing
// and do another.
export type CardKind = 'sun' | 'growth' | 'prune' | 'guard' | 'draw' | 'junk';

export interface Effects {
  sun?: number; // gain Sun
  growth?: number; // gain Growth
  shield?: number; // gain Shield
  scaled?: boolean; // Shield also gains your Growth
  ifStrike?: number; // extra Shield when the plant is about to strike
  damage?: number; // deal damage (+ Growth unless flat)
  hits?: number; // how many times the damage lands
  flat?: boolean; // damage ignores Growth
  twiceIfShield?: boolean; // the damage lands twice if you hold Shield
  reap?: number; // spend all Growth: each point spent adds this much damage
  draw?: number; // draw cards
  selfHarm?: number; // lose Vitality
  compost?: boolean; // one use: gone for the rest of this fight
}

export interface CardDef extends Effects {
  id: string;
  name: string;
  cost: number;
  kind: CardKind;
  rare: boolean;
  upgraded: boolean;
  text: string;
}

interface Row {
  id: string;
  name: string;
  cost: number;
  fx: Effects;
  up: Effects & { cost?: number }; // what the upgrade changes
  rare?: boolean;
  note?: string; // text for a card with no effects (the weed)
}

const ROWS: Row[] = [
  // The starting three.
  { id: 'prune', name: 'Prune', cost: 1, fx: { damage: 6 }, up: { damage: 9 } },
  { id: 'grow', name: 'Grow', cost: 1, fx: { growth: 3 }, up: { growth: 5 } },
  { id: 'mulch', name: 'Mulch', cost: 1, fx: { shield: 6 }, up: { shield: 9 } },
  // Plain trade-offs: cost against size.
  { id: 'glare', name: 'Glare', cost: 2, fx: { damage: 13 }, up: { damage: 18 } },
  { id: 'canopy', name: 'Canopy', cost: 2, fx: { shield: 13 }, up: { shield: 18 } },
  { id: 'root', name: 'Deep Root', cost: 2, fx: { growth: 6 }, up: { growth: 9 } },
  { id: 'sprout', name: 'Sprout', cost: 0, fx: { draw: 1 }, up: { draw: 2 } },
  // Growth payoffs (Growth halves each turn, so these want it now).
  { id: 'shear', name: 'Shear', cost: 1, fx: { damage: 3, hits: 2 }, up: { damage: 5 } },
  { id: 'bark', name: 'Bark', cost: 1, fx: { shield: 3, scaled: true }, up: { shield: 6 } },
  { id: 'harvest', name: 'Harvest', cost: 1, fx: { damage: 4, reap: 2 }, up: { damage: 8 } },
  // Conditional.
  { id: 'brace', name: 'Brace', cost: 1, fx: { shield: 4, ifStrike: 6 }, up: { shield: 6, ifStrike: 8 } },
  { id: 'thornback', name: 'Thornback', cost: 1, fx: { damage: 4, twiceIfShield: true }, up: { damage: 6 } },
  // Power for a price in Vitality.
  { id: 'graft', name: 'Thorn Graft', cost: 1, fx: { damage: 11, selfHarm: 3 }, up: { damage: 15 } },
  { id: 'saptap', name: 'Sap Tap', cost: 0, fx: { growth: 3, selfHarm: 2 }, up: { growth: 5 } },
  { id: 'sunburn', name: 'Sunburn', cost: 0, fx: { sun: 2, selfHarm: 3 }, up: { selfHarm: 1 } },
  // Compost: one use a fight.
  { id: 'sunbeam', name: 'Sunbeam', cost: 0, fx: { sun: 2, compost: true }, up: { sun: 3 } },
  { id: 'litter', name: 'Leaf Litter', cost: 0, fx: { shield: 8, compost: true }, up: { shield: 12 } },
  { id: 'windfall', name: 'Windfall', cost: 1, fx: { damage: 16, flat: true, compost: true }, up: { damage: 22 } },
  // Rare.
  { id: 'sunflower', name: 'Sunflower', cost: 1, fx: { growth: 4, draw: 1 }, up: { growth: 7 }, rare: true },
  { id: 'thornwall', name: 'Thornwall', cost: 2, fx: { shield: 7, scaled: true }, up: { shield: 11 }, rare: true },
  { id: 'golden', name: 'Golden Shears', cost: 2, fx: { damage: 8, hits: 2 }, up: { damage: 11 }, rare: true },
  { id: 'photosynth', name: 'Photosynthesis', cost: 0, fx: { sun: 1, draw: 1 }, up: { sun: 2 }, rare: true },
  // The plants' gift.
  { id: 'weed', name: 'Weed', cost: 1, fx: { compost: true }, up: {}, note: 'A weed. Play it to pull it out.' },
];

const plural = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;

// The card text, written from the effect numbers.
export function describe(fx: Effects, note?: string): string {
  const parts: string[] = [];
  if (note) parts.push(note);
  if (fx.sun) parts.push(`Gain ${fx.sun} Sun.`);
  if (fx.growth) parts.push(`Gain ${fx.growth} Growth.`);
  if (fx.shield !== undefined) {
    if (fx.ifStrike) parts.push(`Gain ${fx.shield} Shield, or ${fx.shield + fx.ifStrike} if the plant will strike.`);
    else parts.push(`Gain ${fx.shield}${fx.scaled ? ' + Growth' : ''} Shield.`);
  }
  if (fx.reap) parts.push(`Spend all Growth: deal ${fx.damage} + ${fx.reap} per Growth spent.`);
  else if (fx.damage !== undefined) {
    const twice = (fx.hits ?? 1) > 1 ? ', twice' : '';
    parts.push(`Deal ${fx.damage}${fx.flat ? '' : ' + Growth'}${twice}.`);
    if (fx.twiceIfShield) parts.push('Twice if you have Shield.');
  }
  if (fx.draw) parts.push(`Draw ${plural(fx.draw, 'card', 'cards')}.`);
  if (fx.selfHarm) parts.push(`Lose ${fx.selfHarm} Vitality.`);
  if (fx.compost && !note) parts.push('Compost.');
  return parts.join(' ');
}

function kindOf(fx: Effects): CardKind {
  if (fx.damage !== undefined) return 'prune';
  if (fx.shield !== undefined) return 'guard';
  if (fx.growth) return 'growth';
  if (fx.sun) return 'sun';
  if (fx.draw) return 'draw';
  return 'junk';
}

function toDef(row: Row, upgraded: boolean): CardDef {
  const { cost: upCost, ...upFx } = row.up;
  const fx: Effects = upgraded ? { ...row.fx, ...upFx } : row.fx;
  return {
    ...fx,
    id: upgraded ? `${row.id}+` : row.id,
    name: upgraded ? `${row.name}+` : row.name,
    cost: upgraded && upCost !== undefined ? upCost : row.cost,
    kind: kindOf(fx),
    rare: row.rare === true,
    upgraded,
    text: describe(fx, row.note),
  };
}

const canUpgradeRow = (row: Row): boolean => Object.keys(row.up).length > 0;

export const CARDS: Record<string, CardDef> = Object.fromEntries(
  ROWS.flatMap((row) => [toDef(row, false), ...(canUpgradeRow(row) ? [toDef(row, true)] : [])]).map((d) => [d.id, d]),
);

// The upgraded id of a card, or null when it cannot be upgraded (already
// upgraded, or a weed).
export function upgradeOf(id: string): string | null {
  if (id.endsWith('+')) return null;
  return CARDS[`${id}+`] ? `${id}+` : null;
}

const STARTERS = ['prune', 'grow', 'mulch', 'weed'];
export const REWARD_POOL: string[] = ROWS.filter((r) => !r.rare && !STARTERS.includes(r.id)).map((r) => r.id);
export const RARE_POOL: string[] = ROWS.filter((r) => r.rare).map((r) => r.id);
export const STARTING_DECK: string[] = ['prune', 'prune', 'prune', 'prune', 'prune', 'grow', 'grow', 'mulch', 'mulch', 'mulch'];
