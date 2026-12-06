// Plants you out-grow. Each is a row: hit points, a tier, and a repeating
// cycle of telegraphed intents, so a careful player can plan two turns ahead.
export type IntentKind = 'attack' | 'grow' | 'block' | 'spread' | 'heal';

export interface Intent {
  kind: IntentKind;
  value: number;
}

export interface EnemyDef {
  id: string;
  name: string;
  hp: number;
  tier: number;
  art: string;
  cycle: Intent[];
}

const A = (value: number): Intent => ({ kind: 'attack', value });
const G = (value: number): Intent => ({ kind: 'grow', value });
const B = (value: number): Intent => ({ kind: 'block', value });
const S = (value: number): Intent => ({ kind: 'spread', value });
const H = (value: number): Intent => ({ kind: 'heal', value });

export const ENEMIES: Record<string, EnemyDef> = {
  aphid: { id: 'aphid', name: 'Aphid Nymph', hp: 46, tier: 1, art: 'aphid', cycle: [A(6), S(1), A(6)] },
  hopper: { id: 'hopper', name: 'Leafhopper', hp: 54, tier: 1, art: 'hopper', cycle: [A(7), G(2), A(7)] },
  thistle: { id: 'thistle', name: 'Thistle', hp: 120, tier: 2, art: 'thistle', cycle: [G(2), A(9), B(14)] },
  mildew: { id: 'mildew', name: 'Mildew Patch', hp: 84, tier: 2, art: 'mildew', cycle: [S(1), H(8), A(11)] },
  vine: { id: 'vine', name: 'Creeper Vine', hp: 100, tier: 2, art: 'vine', cycle: [G(2), A(11), B(16)] },
  queen: { id: 'queen', name: 'Aphid Queen', hp: 104, tier: 3, art: 'queen', cycle: [A(9), G(2), S(1), A(9)] },
  blight: { id: 'blight', name: 'Blight Bloom', hp: 165, tier: 3, art: 'blight', cycle: [A(14), G(3), H(12), A(14)] },
};

export const BY_TIER: Record<number, string[]> = {
  1: ['aphid', 'hopper'],
  2: ['thistle', 'mildew', 'vine'],
  3: ['queen', 'blight'],
};

export const TIER_PLAN = [1, 1, 2, 2, 2, 2, 3];
