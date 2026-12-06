// The turn engine. One fight at a time: you spend Sun to play cards from your
// hand, then the plant answers with the intent it telegraphed last turn.
import { CARDS } from './cards.ts';
import type { CardDef } from './cards.ts';
import type { EnemyDef, Intent } from './enemies.ts';
import { shuffle } from './rng.ts';
import type { Rng } from './rng.ts';

export const HAND_SIZE = 5;
export const SWAPS_PER_TURN = 1;

// The Growth rule: whatever Growth you hold halves (rounding down) when your
// turn ends. Growth is strong for the turn you build it and fades after, so it
// cannot snowball across a fight.
export const fadeGrowth = (growth: number): number => Math.floor(growth / 2);

export interface EnemyState {
  def: EnemyDef;
  hp: number;
  maxHp: number;
  strength: number; // added to every strike, for good
  block: number;
  intentIndex: number;
}

// What a single card or strike did, so the screen can say so out loud.
export interface HitReport {
  dealt: number;
  absorbed: number;
}

export interface CombatState {
  rng: Rng;
  sunBase: number;
  sun: number;
  vitality: number;
  vitalityMax: number;
  growth: number;
  block: number;
  draw: string[];
  hand: string[];
  discard: string[];
  composted: string[];
  swaps: number;
  enemy: EnemyState;
  turn: number;
  phase: 'play' | 'won' | 'lost';
  lastPlayerHit: HitReport | null;
  lastEnemyHit: HitReport | null;
  pricked: number; // vitality lost to a bristling plant this turn
}

export function makeCombat(def: EnemyDef, deck: string[], vitality: number, rng: Rng, sunBase = 3, vitalityMax = vitality): CombatState {
  const s: CombatState = {
    rng,
    sunBase,
    sun: 0,
    vitality,
    vitalityMax,
    growth: 0,
    block: 0,
    draw: shuffle(deck, rng),
    hand: [],
    discard: [],
    composted: [],
    swaps: 0,
    enemy: { def, hp: def.hp, maxHp: def.hp, strength: 0, block: 0, intentIndex: 0 },
    turn: 0,
    phase: 'play',
    lastPlayerHit: null,
    lastEnemyHit: null,
    pricked: 0,
  };
  beginTurn(s);
  return s;
}

export function currentIntent(s: CombatState): Intent {
  const cycle = s.enemy.def.cycle;
  return cycle[s.enemy.intentIndex % cycle.length];
}

// The damage the plant's strike will do if nothing blocks it (0 when it is
// not striking this turn).
export function incomingDamage(s: CombatState): number {
  const intent = currentIntent(s);
  return intent.kind === 'attack' ? intent.value + s.enemy.strength : 0;
}

function reshuffle(s: CombatState): void {
  s.draw = shuffle(s.discard, s.rng);
  s.discard = [];
}

export function drawCards(s: CombatState, n: number): void {
  for (let i = 0; i < n; i += 1) {
    if (s.draw.length === 0) {
      if (s.discard.length === 0) return;
      reshuffle(s);
    }
    s.hand.push(s.draw.shift() as string);
  }
}

export function beginTurn(s: CombatState): void {
  s.turn += 1;
  s.sun = s.sunBase;
  s.block = 0;
  s.swaps = SWAPS_PER_TURN;
  s.pricked = 0;
  s.hand = [];
  drawCards(s, HAND_SIZE);
}

export function canPlay(s: CombatState, index: number): boolean {
  if (s.phase !== 'play') return false;
  const id = s.hand[index];
  if (!id) return false;
  return CARDS[id].cost <= s.sun;
}

// How much damage one hit of a card does right now, and how many hits land.
export function strikeOf(s: CombatState, card: CardDef): { per: number; hits: number } {
  if (card.damage === undefined) return { per: 0, hits: 0 };
  if (card.reap) return { per: card.damage + card.reap * s.growth, hits: 1 };
  const per = card.damage + (card.flat ? 0 : s.growth);
  const hits = (card.hits ?? 1) * (card.twiceIfShield && s.block > 0 ? 2 : 1);
  return { per, hits };
}

// How much Shield a card gives right now.
export function shieldOf(s: CombatState, card: CardDef): number {
  if (card.shield === undefined) return 0;
  let gain = card.shield + (card.scaled ? s.growth : 0);
  if (card.ifStrike && currentIntent(s).kind === 'attack') gain += card.ifStrike;
  return gain;
}

export function playCard(s: CombatState, index: number): boolean {
  if (!canPlay(s, index)) return false;
  const id = s.hand[index];
  const card = CARDS[id];
  s.sun -= card.cost;
  s.hand.splice(index, 1);
  s.lastPlayerHit = null;
  applyCard(s, card);
  if (card.compost) s.composted.push(id);
  else s.discard.push(id);
  return true;
}

function applyCard(s: CombatState, card: CardDef): void {
  if (card.sun) s.sun += card.sun;
  if (card.growth) s.growth += card.growth;
  if (card.shield !== undefined) s.block += shieldOf(s, card);
  if (card.damage !== undefined) prune(s, card);
  if (card.draw) drawCards(s, card.draw);
  if (card.selfHarm) loseVitality(s, card.selfHarm);
}

function loseVitality(s: CombatState, amount: number): void {
  s.vitality = Math.max(0, s.vitality - amount);
  if (s.vitality <= 0 && s.phase === 'play') s.phase = 'lost';
}

function prune(s: CombatState, card: CardDef): void {
  const { per, hits } = strikeOf(s, card);
  if (card.reap) s.growth = 0;
  const report: HitReport = { dealt: 0, absorbed: 0 };
  const thorns = currentIntent(s).kind === 'bristle' ? currentIntent(s).value : 0;
  for (let hit = 0; hit < hits; hit += 1) {
    const absorbed = Math.min(s.enemy.block, per);
    const dealt = per - absorbed;
    s.enemy.block -= absorbed;
    s.enemy.hp = Math.max(0, s.enemy.hp - dealt);
    report.dealt += dealt;
    report.absorbed += absorbed;
    if (thorns) { s.pricked += thorns; loseVitality(s, thorns); }
  }
  s.lastPlayerHit = report;
  if (s.enemy.hp <= 0) s.phase = 'won';
}

// The swap gesture: once a turn, put a card from your hand aside and take the
// next one, so a card you cannot use this turn can still buy a fresh one.
export function swapCard(s: CombatState, index: number): string | null {
  if (s.phase !== 'play' || s.swaps <= 0) return null;
  const id = s.hand[index];
  if (!id) return null;
  s.swaps -= 1;
  s.hand.splice(index, 1);
  s.discard.push(id);
  drawCards(s, 1);
  return id;
}

export function endTurn(s: CombatState): void {
  if (s.phase !== 'play') return;
  s.discard.push(...s.hand);
  s.hand = [];
  s.lastPlayerHit = null;
  s.growth = fadeGrowth(s.growth);
  resolveEnemy(s);
  if (s.phase !== 'play') return;
  beginTurn(s);
}

function resolveEnemy(s: CombatState): void {
  const intent = currentIntent(s);
  s.enemy.block = 0;
  s.lastEnemyHit = null;
  applyIntent(s, intent);
  s.enemy.intentIndex = (s.enemy.intentIndex + 1) % s.enemy.def.cycle.length;
}

function applyIntent(s: CombatState, intent: Intent): void {
  if (intent.kind === 'attack') return bite(s, intent);
  if (intent.kind === 'grow') { s.enemy.strength += intent.value; return; }
  if (intent.kind === 'block') { s.enemy.block += intent.value; return; }
  if (intent.kind === 'spread') { s.discard.push('weed'); return; }
  if (intent.kind === 'heal') s.enemy.hp = Math.min(s.enemy.maxHp, s.enemy.hp + intent.value);
  // bristle acts during your turn (see prune) and does nothing at its end.
}

function bite(s: CombatState, intent: Intent): void {
  const incoming = intent.value + s.enemy.strength;
  const absorbed = Math.min(s.block, incoming);
  const dealt = incoming - absorbed;
  s.block -= absorbed;
  s.lastEnemyHit = { dealt, absorbed };
  loseVitality(s, dealt);
}
