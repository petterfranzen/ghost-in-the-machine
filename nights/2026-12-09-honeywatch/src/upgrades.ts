// The six ways a summer gets a little easier, plus the comb that mends.

import { BEE, FIELD, HIVE, SMOKER } from './config.ts';
import { makeBee } from './world.ts';
import type { Rng } from './rng.ts';
import type { World } from './types.ts';

export interface Upgrade {
  id: string;
  name: string;
  what: string;
  max: number;
}

export const UPGRADES: Upgrade[] = [
  { id: 'bee', name: 'Another bee', what: 'One more bee joins the orbit and stings whatever comes near you.', max: BEE.max - BEE.count },
  { id: 'orbit', name: 'Wider orbit', what: 'Your bees fly further out, so a wider ring is stung.', max: BEE.orbitMax },
  { id: 'sting', name: 'Sharper sting', what: 'Every sting bites deeper.', max: BEE.damageMax - BEE.damage },
  { id: 'guard', name: 'Guard bees', what: 'Bees leave the orbit to circle a hive and sting whatever reaches it.', max: 2 },
  { id: 'clover', name: 'Clover beds', what: 'Clover grows around the hives; pests slow down wading through it.', max: 2 },
  { id: 'smoker', name: 'Smoker', what: 'A cool smoke hangs around you and slows the pests inside it.', max: SMOKER.max },
  { id: 'comb', name: 'Fresh comb', what: 'Every hive mends 30 honey and will hold 10 more.', max: 99 },
];

export const level = (w: World, id: string): number => w.upgrades[id] ?? 0;

export const beeCount = (w: World): number => BEE.count + level(w, 'bee');
export const orbitRadius = (w: World): number => BEE.orbit + BEE.orbitStep * level(w, 'orbit');
export const stingDamage = (w: World): number => BEE.damage + level(w, 'sting');
export const guardCount = (w: World): number => level(w, 'guard');

export function cloverRadius(w: World): number {
  const lv = level(w, 'clover');
  return lv > 0 ? FIELD.clover + FIELD.cloverStep * (lv - 1) : 0;
}

export function smokerRadius(w: World): number {
  const lv = level(w, 'smoker');
  return lv > 0 ? SMOKER.radius + SMOKER.radiusStep * (lv - 1) : 0;
}

export const available = (w: World): Upgrade[] =>
  UPGRADES.filter((u) => level(w, u.id) < u.max);

/** Up to three cards to choose from, offered without repeats. */
export function drawOffer(w: World, rng: Rng, count = 3): string[] {
  const pool = available(w).map((u) => u.id);
  const out: string[] = [];
  while (out.length < count && pool.length > 0) {
    const at = Math.floor(rng.next() * pool.length) % pool.length;
    out.push(pool.splice(at, 1)[0]);
  }
  return out;
}

/** Rebuild the swarm: guard bees first, then the ones riding the orbit. */
export function refreshBees(w: World): void {
  const guards: { angle: number; hive: number }[] = [];
  const per = guardCount(w);
  for (let hive = 0; hive < w.hives.length; hive += 1) {
    for (let i = 0; i < per; i += 1) guards.push({ angle: (i / per) * Math.PI * 2, hive });
  }
  // Guard bees are extra: the orbit keeps every bee it had.
  const riders = beeCount(w);
  const next = [
    ...guards.map((g, i) => makeBee(g.angle + i * 0.4, g.hive, BEE.speed * 1.15)),
    ...Array.from({ length: riders }, (_, i) => makeBee((i / riders) * Math.PI * 2, -1, BEE.speed)),
  ];
  w.bees.forEach((bee, i) => {
    if (next[i]) {
      next[i].angle = bee.angle;
      next[i].cooldown = bee.cooldown;
    }
  });
  w.bees = next;
}

export function take(w: World, id: string): void {
  w.upgrades[id] = level(w, id) + 1;
  if (id === 'comb') {
    w.hives.forEach((h) => {
      h.max = Math.min(HIVE.max + 60, h.max + 10);
      h.honey = Math.min(h.max, h.honey + 30);
    });
  }
  refreshBees(w);
}
