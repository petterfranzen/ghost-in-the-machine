// The balance simulator. It plays whole runs over the real rules (src/run.ts,
// src/combat.ts, src/map.ts), one seed per run, with a few strategies:
//
//   balanced     reads the intent: shields a strike that would hurt, grows on
//                safe turns, prunes otherwise, picks a mix of cards.
//   growth-only  grows first every turn, prunes with what is left, never shields.
//   attack-only  prunes every turn, never grows or shields.
//   block-only   shields first every turn, prunes with what is left, never grows.
//
// Every strategy walks the map with the same path rule, so the difference is
// how it plays and which cards it takes. Run:
//
//   node --experimental-strip-types tools/simulate.ts [runs-per-strategy]
import { CARDS, upgradeOf } from '../src/cards.ts';
import type { CardDef } from '../src/cards.ts';
import { canPlay, currentIntent, endTurn, incomingDamage, makeCombat, playCard, shieldOf, strikeOf, swapCard } from '../src/combat.ts';
import type { CombatState } from '../src/combat.ts';
import type { MapNode } from '../src/map.ts';
import {
  buyCard, canBuy, canRemove, checkBloom, enemyFor, enterNode, nextChoices, newRun, PRICE_COMMON, PRICE_REMOVE,
  removeCard, restHeal, takeReward, upgradeCard, winFight,
} from '../src/run.ts';
import type { Run } from '../src/run.ts';

type Style = 'balanced' | 'growth-only' | 'attack-only' | 'block-only';
export const STYLES: Style[] = ['balanced', 'growth-only', 'attack-only', 'block-only'];

const base = (id: string): string => id.replace('+', '');
const isDamage = (c: CardDef): boolean => c.damage !== undefined;
const isShield = (c: CardDef): boolean => c.shield !== undefined && c.damage === undefined;
const isGrowth = (c: CardDef): boolean => !!c.growth && c.damage === undefined && c.shield === undefined;
const isUtility = (c: CardDef): boolean => c.kind === 'sun' || c.kind === 'draw';

// ---- one turn

function damageScore(s: CombatState, c: CardDef): number {
  const { per, hits } = strikeOf(s, c);
  let dmg = 0;
  let block = s.enemy.block;
  for (let i = 0; i < hits; i += 1) { const a = Math.min(block, per); block -= a; dmg += per - a; }
  return Math.min(dmg, s.enemy.hp);
}

function affordableCount(s: CombatState, test: (c: CardDef) => boolean, sun: number, skip: number): number {
  return s.hand.filter((id, i) => i !== skip && test(CARDS[id]) && CARDS[id].cost <= sun).length;
}

function balancedScore(s: CombatState, i: number): number {
  const c = CARDS[s.hand[i]];
  const intent = currentIntent(s);
  const need = Math.max(0, incomingDamage(s) - s.block);
  const thorns = intent.kind === 'bristle' ? intent.value : 0;
  const hurt = s.vitality < 25 ? 2.5 : 1.1;
  let score = 0;
  if (isDamage(c)) {
    const dmg = damageScore(s, c);
    if (dmg >= s.enemy.hp) return 1000;
    score += dmg - thorns * strikeOf(s, c).hits * hurt * 1.5;
    if (c.reap) score -= s.growth * Math.min(2, affordableCount(s, isDamage, s.sun - c.cost, i)) * 1.0;
  }
  if (c.shield !== undefined) {
    const gain = shieldOf(s, c);
    score += Math.min(gain, need) * (need >= s.vitality ? 3 : 2.2);
  }
  if (c.growth) {
    const after = s.sun - c.cost + (c.sun ?? 0);
    const later = Math.min(affordableCount(s, isDamage, after, i), Math.max(0, after));
    score += c.growth * (later + 0.4) + (intent.kind !== 'attack' ? c.growth * 0.6 : 0);
  }
  if (c.sun) score += s.hand.some((id, j) => j !== i && CARDS[id].cost > s.sun - c.cost) ? 5 : 0.3;
  if (c.draw) score += 3 * c.draw;
  if (c.selfHarm) score -= c.selfHarm * hurt;
  if (c.kind === 'junk') score += 0.4;
  return score;
}

function singleScore(s: CombatState, i: number, style: Style): number {
  const c = CARDS[s.hand[i]];
  const dmg = isDamage(c) ? damageScore(s, c) : 0;
  if (dmg >= s.enemy.hp) return 1000;
  if (isUtility(c)) return 50;
  if (style === 'attack-only') return isDamage(c) ? 10 + dmg : -1;
  if (style === 'growth-only') return isGrowth(c) ? 100 + (c.growth ?? 0) : isDamage(c) ? 10 + dmg : -1;
  return isShield(c) ? 100 + shieldOf(s, c) : isDamage(c) ? 10 + dmg : -1;
}

export function playTurnFor(s: CombatState, run: Run, style: Style): void {
  if (style === 'balanced') {
    const weed = s.hand.indexOf('weed');
    if (weed >= 0) swapCard(s, weed);
  }
  for (let guard = 0; guard < 20 && s.phase === 'play'; guard += 1) {
    let best = -1;
    let bestValue = 0;
    s.hand.forEach((_, i) => {
      if (!canPlay(s, i)) return;
      const raw = style === 'balanced' ? balancedScore(s, i) : singleScore(s, i, style);
      if (raw <= 0) return;
      const value = raw >= 1000 ? raw : raw / (CARDS[s.hand[i]].cost + 0.6);
      if (value > bestValue) { bestValue = value; best = i; }
    });
    if (best < 0) break;
    playCard(s, best);
    checkBloom(s);
  }
  endTurn(s);
}

// ---- between fights

const RATING: Record<string, number> = {
  glare: 6, canopy: 4, root: 3, sprout: 4, shear: 5, bark: 4, harvest: 5, brace: 6, thornback: 5,
  graft: 6, saptap: 3, sunburn: 4, sunbeam: 4, litter: 4, windfall: 5,
  sunflower: 8, thornwall: 7, golden: 9, photosynth: 8,
};

const fits = (style: Style, c: CardDef): boolean =>
  style === 'attack-only' ? isDamage(c) : style === 'growth-only' ? isGrowth(c) : isShield(c);

function cardWorth(run: Run, id: string, style: Style): number {
  const c = CARDS[id];
  if (style !== 'balanced') return fits(style, c) ? 5 + (RATING[base(id)] ?? 0) : 0;
  const shields = run.deck.filter((d) => isShield(CARDS[d])).length / run.deck.length;
  let worth = RATING[base(id)] ?? 0;
  if (isShield(c) && shields < 0.3) worth += 2;
  if (isShield(c) && shields > 0.4) worth -= 3;
  if (run.deck.length > 16) worth -= 2;
  return worth;
}

function pickReward(run: Run, style: Style): string | null {
  let best: string | null = null;
  let bestWorth = 3.5;
  for (const id of run.rewards) {
    const w = cardWorth(run, id, style);
    if (w > bestWorth) { bestWorth = w; best = id; }
  }
  return best;
}

function pickNode(choices: MapNode[], run: Run): MapNode {
  const share = run.vitality / run.vitalityMax;
  const score = (n: MapNode): number => {
    if (n.type === 'rest') return share < 0.55 ? 10 : 2.5;
    if (n.type === 'shop') return run.seeds >= PRICE_COMMON + 5 ? 6 : 1;
    if (n.type === 'tough') return share > 0.75 ? 7 : 0;
    return 5;
  };
  return [...choices].sort((a, b) => score(b) - score(a))[0];
}

function rest(run: Run, style: Style): void {
  const beforeFinal = nextChoices(run).some((n) => n.type === 'final');
  if (run.vitality < run.vitalityMax * (beforeFinal ? 0.8 : 0.6)) { restHeal(run); return; }
  let best = -1;
  let bestWorth = -1;
  run.deck.forEach((id, i) => {
    if (!upgradeOf(id)) return;
    const w = cardWorth(run, id, style) + (base(id) === 'prune' ? 1 : 0);
    if (w > bestWorth) { bestWorth = w; best = i; }
  });
  if (best >= 0) upgradeCard(run, best); else restHeal(run);
}

function shop(run: Run, style: Style): void {
  const stock = run.shop?.stock ?? [];
  const order = stock.map((item, i) => ({ i, w: cardWorth(run, item.id, style) })).sort((a, b) => b.w - a.w);
  for (const { i, w } of order) if (w > 4 && canBuy(run, i)) buyCard(run, i);
  if (style === 'balanced' && canRemove(run) && run.seeds >= PRICE_REMOVE) {
    const weakest = run.deck.findIndex((id) => id === 'mulch') >= 0 && run.deck.filter((d) => isShield(CARDS[d])).length > 3
      ? run.deck.indexOf('mulch') : run.deck.indexOf('grow');
    if (weakest >= 0) removeCard(run, weakest);
  }
}

// ---- a whole run

// firstShop: what the run held on entering its first seed shop (null: no shop),
// and whether that bought at least one item there.
export interface RunResult { won: boolean; steps: number; vitality: number; firstShop: { seeds: number; afforded: boolean } | null; }

export function playRun(seed: number, style: Style): RunResult {
  const run = newRun(seed);
  let steps = 0;
  let firstShop: RunResult['firstShop'] = null;
  const end = (won: boolean, vitality: number): RunResult => ({ won, steps, vitality, firstShop });
  for (;;) {
    const choices = nextChoices(run);
    if (!choices.length) return end(false, run.vitality);
    const node = pickNode(choices, run);
    enterNode(run, node.id);
    steps += 1;
    if (node.type === 'rest') { rest(run, style); continue; }
    if (node.type === 'shop') {
      if (!firstShop) firstShop = { seeds: run.seeds, afforded: (run.shop?.stock ?? []).some((_, i) => canBuy(run, i)) || canRemove(run) };
      shop(run, style);
      continue;
    }
    const s = makeCombat(enemyFor(node), run.deck, run.vitality, run.rng, 3, run.vitalityMax);
    for (let turn = 0; turn < 60 && s.phase === 'play'; turn += 1) playTurnFor(s, run, style);
    if (s.phase !== 'won') return end(false, 0);
    winFight(run, s.vitality);
    if (node.type === 'final') return end(true, run.vitality);
    takeReward(run, pickReward(run, style));
  }
}

export interface Tally { wins: number; runs: number; avgSteps: number; shops: number; shopSeeds: number; shopAfforded: number; }

export function simulate(runs: number): Record<Style, Tally> {
  const out = {} as Record<Style, Tally>;
  for (const style of STYLES) {
    const t: Tally = { wins: 0, runs, avgSteps: 0, shops: 0, shopSeeds: 0, shopAfforded: 0 };
    for (let seed = 1; seed <= runs; seed += 1) {
      const r = playRun(seed, style);
      if (r.won) t.wins += 1;
      t.avgSteps += r.steps / runs;
      if (r.firstShop) {
        t.shops += 1;
        t.shopSeeds += r.firstShop.seeds;
        if (r.firstShop.afforded) t.shopAfforded += 1;
      }
    }
    if (t.shops) t.shopSeeds /= t.shops;
    out[style] = t;
  }
  return out;
}

const isMain = typeof process !== 'undefined' && process.argv[1]?.endsWith('simulate.ts');
if (isMain) {
  const runs = Number(process.argv[2] ?? 2000);
  const table = simulate(runs);
  const pct = (n: number, d: number): string => `${((n / Math.max(1, d)) * 100).toFixed(1)}%`;
  console.log(`| Strategy | Runs | Wins | Win rate | Avg beds reached (of 8) | Runs that met a shop | Seeds at first shop | First shop affordable |`);
  console.log(`|---|---|---|---|---|---|---|---|`);
  for (const style of STYLES) {
    const r = table[style];
    console.log(`| ${style} | ${r.runs} | ${r.wins} | ${pct(r.wins, r.runs)} | ${r.avgSteps.toFixed(2)} | ${pct(r.shops, r.runs)} | ${r.shopSeeds.toFixed(1)} | ${pct(r.shopAfforded, r.shops)} |`);
  }
}
