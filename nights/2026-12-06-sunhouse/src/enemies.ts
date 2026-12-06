// Plants you out-grow. Each is a row: hit points, a tier, and a repeating
// cycle of telegraphed intents. The intents ask for different answers:
//   strike  - shield up now, or race it if it is small;
//   grow    - it gains Strength for good, so race it down;
//   harden, heal - no strike coming: a safe turn to set up Growth;
//   bristle - your Prunes prick you this turn, so grow and shield instead;
//   spread  - a Weed lands in your deck.
export type IntentKind = 'attack' | 'grow' | 'block' | 'spread' | 'heal' | 'bristle';

export interface Intent {
  kind: IntentKind;
  value: number;
}

export interface EnemyDef {
  id: string;
  name: string;
  hp: number;
  tier: number; // 1 early bed, 2 later bed, 3 tough bed, 4 the final bed
  art: string;
  cycle: Intent[];
}

const A = (value: number): Intent => ({ kind: 'attack', value });
const G = (value: number): Intent => ({ kind: 'grow', value });
const B = (value: number): Intent => ({ kind: 'block', value });
const S = (): Intent => ({ kind: 'spread', value: 1 });
const H = (value: number): Intent => ({ kind: 'heal', value });
const T = (value: number): Intent => ({ kind: 'bristle', value });

// A strike at or above this is drawn as a heavy one: shield up, or pay.
export const HEAVY_STRIKE = 16;

const ROWS: EnemyDef[] = [
  { id: 'aphid', name: 'Aphid Nymph', hp: 34, tier: 1, art: 'aphid', cycle: [A(7), S(), A(7)] },
  { id: 'hopper', name: 'Leafhopper', hp: 38, tier: 1, art: 'hopper', cycle: [A(6), G(2), A(6)] },
  { id: 'nettle', name: 'Nettle', hp: 36, tier: 1, art: 'nettle', cycle: [T(3), A(11), A(5)] },
  { id: 'thistle', name: 'Thistle', hp: 64, tier: 2, art: 'thistle', cycle: [G(2), A(10), B(12)] },
  { id: 'mildew', name: 'Mildew Patch', hp: 58, tier: 2, art: 'mildew', cycle: [S(), H(8), A(13)] },
  { id: 'vine', name: 'Creeper Vine', hp: 56, tier: 2, art: 'vine', cycle: [G(3), A(7), A(7)] },
  { id: 'bramble', name: 'Bramble', hp: 66, tier: 2, art: 'bramble', cycle: [A(5), A(18), B(8)] },
  { id: 'queen', name: 'Aphid Queen', hp: 86, tier: 3, art: 'queen', cycle: [A(10), G(2), S(), A(10)] },
  { id: 'dodder', name: 'Dodder', hp: 90, tier: 3, art: 'dodder', cycle: [T(4), G(3), A(14)] },
  { id: 'hogweed', name: 'Giant Hogweed', hp: 86, tier: 3, art: 'hogweed', cycle: [A(6), A(20), H(8)] },
  { id: 'blight', name: 'Blight Bloom', hp: 120, tier: 4, art: 'blight', cycle: [A(11), G(3), T(4), A(18), H(10)] },
  { id: 'fig', name: 'Strangler Fig', hp: 124, tier: 4, art: 'fig', cycle: [G(2), A(10), B(14), A(20)] },
];

export const ENEMIES: Record<string, EnemyDef> = Object.fromEntries(ROWS.map((e) => [e.id, e]));

export const BY_TIER: Record<number, string[]> = {
  1: ROWS.filter((e) => e.tier === 1).map((e) => e.id),
  2: ROWS.filter((e) => e.tier === 2).map((e) => e.id),
  3: ROWS.filter((e) => e.tier === 3).map((e) => e.id),
  4: ROWS.filter((e) => e.tier === 4).map((e) => e.id),
};
