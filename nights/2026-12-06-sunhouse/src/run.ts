// A run: the map ahead, the deck you carry, your vitality and seeds, and what
// each kind of bed does when you step into it. No DOM here: the game screen and
// the balance simulator (tools/simulate.ts) both drive these same functions.
import { CARDS, RARE_POOL, REWARD_POOL, STARTING_DECK, upgradeOf } from './cards.ts';
import { ENEMIES } from './enemies.ts';
import type { EnemyDef } from './enemies.ts';
import { choicesFrom, generateMap, nodeById } from './map.ts';
import type { MapNode, RunMap } from './map.ts';
import { mulberry32, pick, pickN, shuffle } from './rng.ts';
import type { Rng } from './rng.ts';
import type { CombatState } from './combat.ts';

export const VITALITY_MAX = 70;
export const BLOOM_GROWTH = 12;
export const BLOOM_SUN = 4;
export const REST_HEAL = 0.3; // a rest heals this share of max vitality
export const SEEDS_FIGHT = 11;
export const SEEDS_TOUGH = 24;
export const PRICE_COMMON = 15;
export const PRICE_RARE = 28;
export const PRICE_REMOVE = 20;

export interface ShopState {
  stock: { id: string; price: number; sold: boolean }[];
  removed: boolean; // one removal per visit
}

export interface Run {
  seed: number;
  rng: Rng;
  map: RunMap;
  at: string | null; // the bed you are in, or null before the first
  path: string[]; // every bed entered, in order
  deck: string[];
  vitality: number;
  vitalityMax: number;
  seeds: number;
  rewards: string[]; // the cards on offer after a won fight
  shop: ShopState | null;
}

export function newRun(seed: number): Run {
  return {
    seed,
    rng: mulberry32(seed),
    map: generateMap(seed),
    at: null,
    path: [],
    deck: [...STARTING_DECK],
    vitality: VITALITY_MAX,
    vitalityMax: VITALITY_MAX,
    seeds: 0,
    rewards: [],
    shop: null,
  };
}

export const currentNode = (run: Run): MapNode | null => (run.at ? nodeById(run.map, run.at) ?? null : null);
export const nextChoices = (run: Run): MapNode[] => choicesFrom(run.map, run.at);
export const stepNumber = (run: Run): number => (run.at === null ? 0 : (currentNode(run) as MapNode).row + 1);
export const totalSteps = (run: Run): number => run.map.rows.length;
export const isFinalNode = (run: Run): boolean => currentNode(run)?.type === 'final';

// Step into one of the beds ahead. Returns the bed, or null if it is not one
// you can reach from here.
export function enterNode(run: Run, id: string): MapNode | null {
  const node = nextChoices(run).find((n) => n.id === id);
  if (!node) return null;
  run.at = id;
  run.path.push(id);
  run.rewards = [];
  run.shop = node.type === 'shop' ? openShop(run.rng) : null;
  return node;
}

export function enemyFor(node: MapNode): EnemyDef {
  return ENEMIES[node.enemy as string];
}

// ---- after a fight

export function offerRewards(rng: Rng, tough: boolean): string[] {
  if (tough || rng() < 0.12) return shuffle([...pickN(REWARD_POOL, 2, rng), pick(RARE_POOL, rng)], rng);
  return pickN(REWARD_POOL, 3, rng);
}

export const seedsFor = (node: MapNode, rng: Rng): number =>
  (node.type === 'tough' ? SEEDS_TOUGH : SEEDS_FIGHT) + Math.floor(rng() * 5);

// A fight was won: keep the vitality it left you, earn seeds and see three
// cards. Returns the seeds earned.
export function winFight(run: Run, vitality: number): number {
  const node = currentNode(run) as MapNode;
  run.vitality = vitality;
  const seeds = seedsFor(node, run.rng);
  run.seeds += seeds;
  run.rewards = node.type === 'final' ? [] : offerRewards(run.rng, node.type === 'tough');
  return seeds;
}

// Take one of the offered cards, or pass (null) to keep the deck lean.
export function takeReward(run: Run, id: string | null): void {
  if (id !== null && run.rewards.includes(id)) run.deck.push(id);
  run.rewards = [];
}

// ---- rest bed: heal, or tend (upgrade) one card

export const restHealAmount = (run: Run): number => Math.round(run.vitalityMax * REST_HEAL);

export function restHeal(run: Run): number {
  const before = run.vitality;
  run.vitality = Math.min(run.vitalityMax, run.vitality + restHealAmount(run));
  return run.vitality - before;
}

export function upgradeCard(run: Run, deckIndex: number): boolean {
  const id = run.deck[deckIndex];
  const up = id ? upgradeOf(id) : null;
  if (!up) return false;
  run.deck[deckIndex] = up;
  return true;
}

// ---- seed shop: buy a card, or pay to remove one

export function openShop(rng: Rng): ShopState {
  const commons = pickN(REWARD_POOL, 3, rng).map((id) => ({ id, price: PRICE_COMMON, sold: false }));
  const rare = { id: pick(RARE_POOL, rng), price: PRICE_RARE, sold: false };
  return { stock: [...commons, rare], removed: false };
}

export function canBuy(run: Run, index: number): boolean {
  const item = run.shop?.stock[index];
  return !!item && !item.sold && run.seeds >= item.price;
}

export function buyCard(run: Run, index: number): boolean {
  if (!canBuy(run, index)) return false;
  const item = (run.shop as ShopState).stock[index];
  run.seeds -= item.price;
  item.sold = true;
  run.deck.push(item.id);
  return true;
}

export const canRemove = (run: Run): boolean =>
  !!run.shop && !run.shop.removed && run.seeds >= PRICE_REMOVE && run.deck.length > 5;

export function removeCard(run: Run, deckIndex: number): boolean {
  if (!canRemove(run) || !run.deck[deckIndex]) return false;
  run.seeds -= PRICE_REMOVE;
  (run.shop as ShopState).removed = true;
  run.deck.splice(deckIndex, 1);
  return true;
}

// ---- the sunflower

// Ten Growth at once opens a sunflower beside the bed: one more Sun each turn
// for the rest of this fight (not the run, so it cannot snowball). Returns
// true on the turn it opens.
export function checkBloom(combat: CombatState): boolean {
  if (combat.sunBase >= BLOOM_SUN || combat.growth < BLOOM_GROWTH) return false;
  combat.sunBase = BLOOM_SUN;
  return true;
}

// Card names in a deck, for lists (Prune x5, Grow x2).
export function deckCounts(deck: string[]): [string, number][] {
  const counts = new Map<string, number>();
  deck.forEach((id) => counts.set(id, (counts.get(id) ?? 0) + 1));
  return [...counts].sort((a, b) => CARDS[a[0]].name.localeCompare(CARDS[b[0]].name));
}
