// The turn engine. One fight at a time: you spend Sun to play cards from your
// hand, then the plant answers with the intent it telegraphed last turn.
import { CARDS } from './cards.ts';
import type { CardDef } from './cards.ts';
import type { EnemyDef, Intent } from './enemies.ts';
import { shuffle } from './rng.ts';
import type { Rng } from './rng.ts';

export const HAND_SIZE = 5;

export interface EnemyState {
  def: EnemyDef;
  hp: number;
  maxHp: number;
  growth: number;
  block: number;
  intentIndex: number;
}

// What a single blow did, so the screen can say so out loud.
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
  enemy: EnemyState;
  turn: number;
  phase: 'play' | 'won' | 'lost';
  log: string[];
  lastPlayerHit: HitReport | null;
  lastEnemyHit: HitReport | null;
}

export function makeCombat(def: EnemyDef, deck: string[], vitality: number, rng: Rng, sunBase = 3): CombatState {
  const s: CombatState = {
    rng,
    sunBase,
    sun: 0,
    vitality,
    vitalityMax: vitality,
    growth: 0,
    block: 0,
    draw: shuffle(deck, rng),
    hand: [],
    discard: [],
    enemy: { def, hp: def.hp, maxHp: def.hp, growth: 0, block: 0, intentIndex: 0 },
    turn: 0,
    phase: 'play',
    log: [],
    lastPlayerHit: null,
    lastEnemyHit: null,
  };
  beginTurn(s);
  return s;
}

export function currentIntent(s: CombatState): Intent {
  const cycle = s.enemy.def.cycle;
  return cycle[s.enemy.intentIndex % cycle.length];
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
  s.hand = [];
  drawCards(s, HAND_SIZE);
}

// True when the card can be paid for and was played.
export function canPlay(s: CombatState, index: number): boolean {
  if (s.phase !== 'play') return false;
  const id = s.hand[index];
  if (!id) return false;
  return CARDS[id].cost <= s.sun;
}

export function playCard(s: CombatState, index: number): boolean {
  if (!canPlay(s, index)) return false;
  const id = s.hand[index];
  const card = CARDS[id];
  s.sun -= card.cost;
  s.hand.splice(index, 1);
  s.lastPlayerHit = null;
  applyCard(s, card);
  s.discard.push(id);
  return true;
}

function applyCard(s: CombatState, card: CardDef): void {
  switch (card.kind) {
    case 'sun':
      s.sun += card.value;
      return;
    case 'growth':
      s.growth += card.value;
      return;
    case 'draw':
      drawCards(s, card.value);
      return;
    case 'guard':
      s.block += card.value + (card.scaled ? s.growth : 0);
      return;
    case 'prune':
      prune(s, card);
      return;
    default:
      return;
  }
}

function prune(s: CombatState, card: CardDef): void {
  const per = card.value + s.growth;
  const report: HitReport = s.lastPlayerHit ?? { dealt: 0, absorbed: 0 };
  for (let hit = 0; hit < card.hits; hit += 1) {
    const absorbed = Math.min(s.enemy.block, per);
    const dealt = per - absorbed;
    s.enemy.block -= absorbed;
    s.enemy.hp = Math.max(0, s.enemy.hp - dealt);
    report.dealt += dealt;
    report.absorbed += absorbed;
    s.log.push(`${card.name} bites for ${dealt}`);
  }
  s.lastPlayerHit = report;
  if (s.enemy.hp <= 0) s.phase = 'won';
}

// The rest gesture: put a card from your hand aside and take the next one, so a
// card you cannot use this turn still buys you a fresh one.
export function restCard(s: CombatState, index: number): string | null {
  if (!isPlaying(s)) return null;
  const id = s.hand[index];
  if (!id) return null;
  s.hand.splice(index, 1);
  s.discard.push(id);
  drawCards(s, 1);
  return id;
}

export function endTurn(s: CombatState): void {
  if (!isPlaying(s)) return;
  s.discard.push(...s.hand);
  s.hand = [];
  s.lastPlayerHit = null;
  resolveEnemy(s);
  if (!isPlaying(s)) return;
  beginTurn(s);
}

function isPlaying(s: CombatState): boolean {
  return s.phase === 'play';
}

function resolveEnemy(s: CombatState): void {
  const intent = currentIntent(s);
  s.enemy.block = 0;
  applyIntent(s, intent);
  s.enemy.intentIndex = (s.enemy.intentIndex + 1) % s.enemy.def.cycle.length;
}

function applyIntent(s: CombatState, intent: Intent): void {
  if (intent.kind === 'attack') return bite(s, intent);
  if (intent.kind === 'grow') { s.enemy.growth += intent.value; return; }
  if (intent.kind === 'block') { s.enemy.block += intent.value; return; }
  if (intent.kind === 'spread') { s.discard.push('weed'); return; }
  s.enemy.hp = Math.min(s.enemy.maxHp, s.enemy.hp + intent.value);
}

function bite(s: CombatState, intent: Intent): void {
  const incoming = intent.value + s.enemy.growth;
  const absorbed = Math.min(s.block, incoming);
  const dealt = incoming - absorbed;
  s.block -= absorbed;
  s.vitality -= dealt;
  s.lastEnemyHit = { dealt, absorbed };
  s.log.push(`${s.enemy.def.name} hits for ${dealt}`);
  if (s.vitality <= 0) {
    s.vitality = 0;
    s.phase = 'lost';
  }
}
