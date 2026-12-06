// Plain-words explanations for everything on screen: the keywords cards use,
// your four stats, the plant's intent and the kinds of bed on the map. Pure
// strings, so the tooltip, the hold-to-read sheet and the tests share them.
import { CARDS } from './cards.ts';
import type { CardDef } from './cards.ts';
import { HEAVY_STRIKE } from './enemies.ts';
import type { Intent } from './enemies.ts';
import type { BedType } from './map.ts';
import { BLOOM_GROWTH, PRICE_REMOVE, REST_HEAL } from './run.ts';

export interface Tip {
  title: string;
  body: string;
  keywords?: [string, string][];
}

export const KEYWORDS: Record<string, string> = {
  Sun: 'Pays for cards. You get 3 at the start of each turn; what you do not spend is lost.',
  Vitality: 'Your health for the whole run. It carries from bed to bed. At zero the run wilts.',
  Shield: 'Soaks up a strike before your Vitality does. It falls away at the start of your next turn.',
  Growth: `Adds to every hit you deal. It halves when your turn ends, so spend it while it is big. ${BLOOM_GROWTH} at once opens a sunflower: +1 Sun a turn for the rest of the fight.`,
  Compost: 'One use: once played, the card is gone until this fight ends.',
  Strength: "The plant's own growth: added to each of its strikes, for good.",
  Weed: 'The plant sowed it into your deck for this fight. It does nothing; pay 1 Sun to pull it out.',
  Seeds: 'Earned by winning fights. Spend them at a seed shop.',
};

const KEYWORD_ORDER = ['Sun', 'Shield', 'Growth', 'Vitality', 'Compost', 'Weed'];

export function keywordsIn(text: string): [string, string][] {
  return KEYWORD_ORDER.filter((k) => new RegExp(`\\b${k}\\b`, 'i').test(text)).map((k) => [k, KEYWORDS[k]]);
}

export function cardTip(card: CardDef): Tip {
  const cost = card.cost === 0 ? 'Free to play.' : `Costs ${card.cost} Sun.`;
  return { title: card.name, body: `${cost} ${card.text}`, keywords: keywordsIn(`Sun ${card.text}`) };
}

export const cardTipById = (id: string): Tip => cardTip(CARDS[id]);

export type StatName = 'vitality' | 'sun' | 'growth' | 'shield' | 'seeds';

const STAT_TITLE: Record<StatName, string> = {
  vitality: 'Vitality', sun: 'Sun', growth: 'Growth', shield: 'Shield', seeds: 'Seeds',
};

export function statTip(stat: StatName): Tip {
  return { title: STAT_TITLE[stat], body: KEYWORDS[STAT_TITLE[stat]] };
}

// What the plant will do when you end your turn, and what answers it.
export function intentSummary(intent: Intent, strength: number): string {
  switch (intent.kind) {
    case 'attack': {
      const hit = intent.value + strength;
      return hit >= HEAVY_STRIKE ? `Heavy strike: ${hit}` : `Strike: ${hit}`;
    }
    case 'grow': return `Grow: +${intent.value} Strength`;
    case 'block': return `Harden: ${intent.value} shield`;
    case 'heal': return `Heal: ${intent.value}`;
    case 'bristle': return `Bristle: ${intent.value} per hit`;
    default: return 'Sow a weed';
  }
}

export function intentTip(intent: Intent, strength: number): Tip {
  const hit = intent.value + strength;
  const bodies: Record<string, string> = {
    attack: `When you end your turn it strikes for ${hit}. Shield soaks it first. ${hit >= HEAVY_STRIKE ? 'A heavy one: shield up now.' : 'Small enough to take if you can finish it fast.'}`,
    grow: `It gains ${intent.value} Strength for good: every strike after this hits harder. Race it down before it gets big.`,
    block: `It hardens ${intent.value} shield for your next turn and does not strike. A safe turn to build Growth or keep Shield cards for later.`,
    heal: `It heals ${intent.value} and does not strike. Hit hard now, or a safe turn to set up.`,
    bristle: `Its thorns are out this turn: every hit you deal pricks you for ${intent.value} Vitality. It will not strike, so grow and shield instead of pruning.`,
    spread: 'It sows a Weed into your discard pile and does not strike. A safe turn to set up.',
  };
  const keywords: [string, string][] = [['Strength', KEYWORDS.Strength]];
  if (intent.kind === 'attack') keywords.unshift(['Shield', KEYWORDS.Shield]);
  if (intent.kind === 'spread') keywords.unshift(['Weed', KEYWORDS.Weed]);
  return { title: intentSummary(intent, strength), body: bodies[intent.kind], keywords };
}

export const BED_INFO: Record<BedType, Tip> = {
  fight: { title: 'Fight', body: 'A plant to prune back. Win seeds and a choice of three cards.' },
  tough: { title: 'Tough fight', body: 'A bigger plant. Win about twice the seeds and a card choice that always holds a rare card.' },
  rest: { title: 'Rest bed', body: `Rest in the shade to heal ${Math.round(REST_HEAL * 100)}% of your Vitality, or tend one card to upgrade it for good.` },
  shop: { title: 'Seed shop', body: `Spend seeds on new cards, or pay ${PRICE_REMOVE} to take one card out of your deck.` },
  final: { title: 'Final bed', body: 'The oldest plant in the greenhouse. Clear it and the run is in bloom.' },
};
