// The regulars and their orders. Each trading season every regular writes two
// orders; you fill one of them from your larder. A filled order can be handed
// over at once or held in the basket and delivered later.
import { GOODS, isRaw } from './cards.ts';
import type { Good } from './cards.ts';
import type { Rng } from './rng.ts';

export type RegularId = 'baker' | 'apothecary' | 'florist';
export const REGULARS: RegularId[] = ['baker', 'apothecary', 'florist'];

export interface Regular {
  id: RegularId;
  name: string;
  title: string;
  raw: Good;
  processed: Good;
  likes: string;
}

export const REGULAR_INFO: Record<RegularId, Regular> = {
  baker: { id: 'baker', name: 'Mrs Pell', title: 'the baker', raw: 'grain', processed: 'flour', likes: 'Grain and flour.' },
  apothecary: { id: 'apothecary', name: 'Mr Aske', title: 'the apothecary', raw: 'herbs', processed: 'dried', likes: 'Fresh and dried herbs.' },
  florist: { id: 'florist', name: 'Wren', title: 'the florist', raw: 'blooms', processed: 'pressed', likes: 'Cut blooms and pressed flowers.' },
};

export type Wants = Partial<Record<Good, number>>;

export interface Order {
  id: number;
  regular: RegularId;
  wants: Wants;
  bloom: number;
}

// Raw goods pay 1 Bloom each, processed 2, and every order 1 on top.
export function orderBloom(wants: Wants): number {
  return 1 + Object.entries(wants).reduce((s, [g, n]) => s + (n ?? 0) * (isRaw(g as Good) ? 1 : 2), 0);
}

// Two orders from one regular; they ask a little more each year.
export function makeOffers(regular: RegularId, year: number, rng: Rng, nextId: number): Order[] {
  const r = REGULAR_INFO[regular];
  const extra = rng() < 0.5 ? 0 : 1;
  const rawWants: Wants = { [r.raw]: 3 + year + extra };
  const procWants: Wants = year === 1
    ? { [r.processed]: 3 }
    : { [r.processed]: 1 + year, [r.raw]: year - 1 + (1 - extra) };
  return [rawWants, procWants].map((wants, i) => ({ id: nextId + i, regular, wants, bloom: orderBloom(wants) }));
}

export type Larder = Record<Good, number>;

export const emptyLarder = (): Larder => Object.fromEntries(GOODS.map((g) => [g, 0])) as Larder;

export function canFill(larder: Larder, wants: Wants): boolean {
  return Object.entries(wants).every(([g, n]) => larder[g as Good] >= (n ?? 0));
}

// What is still missing for an order, as {good: count}.
export function missing(larder: Larder, wants: Wants): Wants {
  const out: Wants = {};
  for (const [g, n] of Object.entries(wants)) {
    const short = (n ?? 0) - larder[g as Good];
    if (short > 0) out[g as Good] = short;
  }
  return out;
}
