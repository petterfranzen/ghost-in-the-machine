import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CARDS, STARTING_DECK } from '../src/cards.ts';
import { ENEMIES, TIER_PLAN } from '../src/enemies.ts';
import type { EnemyDef } from '../src/enemies.ts';
import { canPlay, currentIntent, endTurn, makeCombat, playCard, restCard } from '../src/combat.ts';
import type { CombatState } from '../src/combat.ts';
import { advance, checkBloom, generateBeds, newRun, offerRewards, VITALITY_MAX } from '../src/run.ts';
import { DRIFT_STEP, driftStep } from '../src/motion.ts';
import { hashSeed, mulberry32, shuffle } from '../src/rng.ts';
import { renderShell } from '../src/render.ts';
import type { View } from '../src/render.ts';

const deck = [...STARTING_DECK];

test('mulberry32 is deterministic and in range', () => {
  const a = mulberry32(42);
  const b = mulberry32(42);
  for (let i = 0; i < 50; i += 1) {
    const v = a();
    assert.equal(v, b());
    assert.ok(v >= 0 && v < 1);
  }
});

test('shuffle keeps every card', () => {
  const out = shuffle([1, 2, 3, 4, 5], mulberry32(7));
  assert.deepEqual([...out].sort((x, y) => x - y), [1, 2, 3, 4, 5]);
});

test('hashSeed is stable', () => {
  assert.equal(hashSeed('none'), hashSeed('none'));
  assert.notEqual(hashSeed('none'), hashSeed('other'));
});

test('the butterfly drifts, but holds still under reduced motion', () => {
  // Every step moves it while motion is welcome, and wraps at the right edge.
  assert.equal(driftStep(0.2, false), 0.2 + DRIFT_STEP);
  assert.equal(driftStep(1 - DRIFT_STEP, false), 0);
  // Under reduced motion the JS drift must hold, as the CSS wings already do.
  assert.equal(driftStep(0.5, true), 0.5);
  assert.equal(driftStep(0, true), 0);
});

test('a fight opens with a full hand and the base sun', () => {
  const s = makeCombat(ENEMIES.aphid, deck, VITALITY_MAX, mulberry32(1));
  assert.equal(s.hand.length, 5);
  assert.equal(s.sun, 3);
  assert.equal(s.turn, 1);
  assert.equal(s.vitality, VITALITY_MAX);
});

test('a prune deals its value plus growth', () => {
  const s = makeCombat(ENEMIES.aphid, deck, 60, mulberry32(2));
  s.hand = ['prune'];
  s.sun = 3;
  s.growth = 4;
  const before = s.enemy.hp;
  assert.ok(playCard(s, 0));
  assert.equal(s.enemy.hp, before - (CARDS.prune.value + 4));
});

test('shear hits twice', () => {
  const s = makeCombat(ENEMIES.aphid, deck, 60, mulberry32(2));
  s.hand = ['shear'];
  s.sun = 3;
  const before = s.enemy.hp;
  playCard(s, 0);
  assert.equal(s.enemy.hp, before - CARDS.shear.value * 2);
});

test('a card costs sun and is refused when sun is short', () => {
  const s = makeCombat(ENEMIES.aphid, deck, 60, mulberry32(3));
  s.hand = ['glare'];
  s.sun = 3;
  assert.ok(canPlay(s, 0));
  playCard(s, 0);
  assert.equal(s.sun, 1);
  s.hand = ['glare'];
  s.sun = 0;
  assert.equal(playCard(s, 0), false);
  assert.equal(s.hand.length, 1);
});

test('guard adds block and a scaled guard adds growth', () => {
  const s = makeCombat(ENEMIES.aphid, deck, 60, mulberry32(4));
  s.hand = ['mulch', 'bark'];
  s.sun = 3;
  s.growth = 5;
  playCard(s, 0);
  assert.equal(s.block, 8);
  playCard(s, 0);
  assert.equal(s.block, 8 + 4 + 5);
});

test('an enemy attack is soaked by block then bites vitality', () => {
  const s = makeCombat(ENEMIES.aphid, deck, 60, mulberry32(5));
  s.enemy.intentIndex = 0;
  s.block = 2;
  endTurn(s);
  assert.equal(s.vitality, 60 - (ENEMIES.aphid.cycle[0].value - 2));
});

test('enemy growth makes its attacks heavier', () => {
  const s = makeCombat(ENEMIES.hopper, deck, 60, mulberry32(5));
  s.enemy.growth = 2;
  s.enemy.intentIndex = 0;
  endTurn(s);
  assert.equal(s.vitality, 60 - (ENEMIES.hopper.cycle[0].value + 2));
});

test('a spread enemy drops a weed into the discard', () => {
  const s = makeCombat(ENEMIES.aphid, deck, 60, mulberry32(6));
  s.enemy.intentIndex = 1; // spread
  endTurn(s);
  assert.ok(s.discard.includes('weed'));
});

test('ending a turn discards the hand and opens a fresh one', () => {
  const s = makeCombat(ENEMIES.aphid, deck, 60, mulberry32(8));
  endTurn(s);
  assert.equal(s.hand.length, 5);
  assert.equal(s.turn, 2);
});

test('an enemy that blocks shrugs off the next prune', () => {
  const s = makeCombat(ENEMIES.thistle, deck, 60, mulberry32(9));
  s.enemy.block = 12;
  s.hand = ['prune'];
  s.sun = 3;
  playCard(s, 0);
  assert.equal(s.enemy.hp, s.enemy.maxHp);
});

test('dropping to zero vitality loses the fight', () => {
  const s = makeCombat(ENEMIES.blight, deck, 5, mulberry32(10));
  s.enemy.intentIndex = 0; // the opening strike
  s.enemy.growth = 4;
  endTurn(s);
  assert.equal(s.phase, 'lost');
  assert.equal(s.vitality, 0);
});

test('the beds follow the tier plan with no repeat in a row', () => {
  for (let seed = 0; seed < 200; seed += 1) {
    const rng = mulberry32(seed);
    const beds = generateBeds(rng);
    assert.equal(beds.length, TIER_PLAN.length);
    beds.forEach((b, i) => {
      assert.equal(b.tier, TIER_PLAN[i]);
      if (i > 0) assert.notEqual(b.id, beds[i - 1].id);
    });
  }
});

test('a reward offer is three distinct real cards', () => {
  for (let seed = 0; seed < 100; seed += 1) {
    const offer = offerRewards(mulberry32(seed));
    assert.equal(offer.length, 3);
    assert.equal(new Set(offer).size, 3);
    offer.forEach((id) => assert.ok(CARDS[id]));
  }
});

test('advancing heals and moves to the next bed', () => {
  const run = newRun(5, mulberry32(5));
  const rewards = offerRewards(mulberry32(11));
  const chosen = rewards[0];
  advance(run, chosen, mulberry32(12));
  assert.equal(run.bed, 1);
  assert.ok(run.deck.includes(chosen));
  assert.equal(run.vitality, VITALITY_MAX);
});

test('the sunflower blooms once, at ten growth, and never unwinds', () => {
  const run = newRun(1, mulberry32(1));
  assert.equal(checkBloom(run, 9), false);
  assert.equal(checkBloom(run, 10), true);
  assert.equal(run.baseSun, 4);
  assert.equal(checkBloom(run, 40), false);
});

test('a prune says what it dealt and what a shield ate', () => {
  const s = makeCombat(ENEMIES.thistle, deck, 60, mulberry32(9));
  s.enemy.block = 12;
  s.hand = ['prune'];
  s.sun = 3;
  playCard(s, 0);
  const per = CARDS.prune.value;
  assert.equal(s.lastPlayerHit?.absorbed, Math.min(12, per));
  assert.equal(s.lastPlayerHit?.dealt, Math.max(0, per - 12));
});

test('an enemy hit records how much got through the block', () => {
  const s = makeCombat(ENEMIES.aphid, deck, 60, mulberry32(5));
  s.enemy.intentIndex = 0;
  s.block = 2;
  endTurn(s);
  assert.equal(s.lastEnemyHit?.absorbed, 2);
  assert.equal(s.lastEnemyHit?.dealt, ENEMIES.aphid.cycle[0].value - 2);
});

test('resting a card draws the next one in its place', () => {
  const s = makeCombat(ENEMIES.aphid, deck, 60, mulberry32(4));
  const first = s.hand[0];
  const drawnBefore = s.draw.length;
  assert.equal(restCard(s, 0), first);
  assert.equal(s.hand.length, 5);
  assert.ok(s.discard.includes(first));
  assert.equal(s.draw.length, drawnBefore - 1);
});

test('the bloom lifts this fight\'s Sun too, from its next turn', () => {
  const rng = mulberry32(3);
  const run = newRun(3, rng);
  const s = makeCombat(run.beds[0], run.deck, 60, rng, run.baseSun);
  assert.equal(checkBloom(run, 10, s), true);
  assert.equal(run.baseSun, 4);
  assert.equal(s.sunBase, 4);
  endTurn(s);
  assert.equal(s.sun, 4);
});

// The screen has to show what the rules know. These render the real HTML (no
// browser needed) and check the parts QA found missing.
const viewOf = (combat: CombatState, over: Partial<View> = {}): View => ({
  screen: 'combat',
  run: newRun(1, mulberry32(1)),
  combat,
  inspect: null,
  toast: null,
  pulse: [],
  shake: -1,
  enemyPulse: false,
  float: null,
  ...over,
});

test('the health bar is drawn at a width that tracks hp', () => {
  const s = makeCombat(ENEMIES.aphid, deck, 60, mulberry32(1));
  assert.match(renderShell(viewOf(s)), /class="enemy__fill" style="width:100%"/);
  s.enemy.hp = Math.round(s.enemy.maxHp / 2);
  assert.match(renderShell(viewOf(s)), /class="enemy__fill" style="width:50%"/);
});

test('a hardened plant shows its shield beside its health', () => {
  const s = makeCombat(ENEMIES.thistle, deck, 60, mulberry32(1));
  assert.doesNotMatch(renderShell(viewOf(s)), /enemy__shield/);
  s.enemy.block = 16;
  const html = renderShell(viewOf(s));
  assert.match(html, /class="enemy__shield"/);
  assert.match(html, /16/);
});

test('a blow is drawn where it landed, and your vitality is left alone', () => {
  const s = makeCombat(ENEMIES.aphid, deck, 60, mulberry32(1));
  s.enemy.block = 7;
  const hit = renderShell(viewOf(s, { float: { text: '5 (7 blocked)', where: 'enemy' }, enemyPulse: true }));
  assert.match(hit, /class="float"[^>]*data-float/);
  assert.match(hit, /5 \(7 blocked\)/);
  assert.match(hit, /class="enemy pulse"/);
  assert.doesNotMatch(hit, /stat--vitality pulse/);
});

test('taking a hit is drawn on your own vitality', () => {
  const s = makeCombat(ENEMIES.aphid, deck, 60, mulberry32(1));
  const html = renderShell(viewOf(s, { float: { text: '\u221212', where: 'self' }, pulse: ['stat--vitality'] }));
  assert.match(html, /float--self/);
  assert.match(html, /stat--vitality pulse/);
});

test('a greedy player can clear the first two beds from a seed', () => {
  for (let seed = 0; seed < 60; seed += 1) {
    const rng = mulberry32(seed + 1000);
    const run = newRun(seed, rng);
    for (let bed = 0; bed < 2; bed += 1) {
      const s = greedy(run.deck, run.beds[bed], mulberry32(seed * 31 + bed), run.baseSun);
      assert.equal(s.phase, 'won', `seed ${seed} bed ${bed} not won`);
      run.vitality = s.vitality;
      advance(run, run.rewards[0], rng);
    }
  }
});

// A simple, sensible policy: play the priciest card you can afford, prefer a
// prune when the plant is nearly down, else grow or guard. Enough to clear the
// opening beds without luck.
function greedy(cards: string[], def: EnemyDef, rng: ReturnType<typeof mulberry32>, baseSun: number): CombatState {
  const s = makeCombat(def, cards, VITALITY_MAX, rng, baseSun);
  let guard = 0;
  while (s.phase === 'play' && guard < 60) {
    guard += 1;
    const intent = currentIntent(s);
    const order = pickOrder(intent.kind, s);
    const index = s.hand.findIndex((_, i) => canPlay(s, i) && order.includes(CARDS[s.hand[i]].kind));
    const at = index >= 0 ? index : s.hand.findIndex((_, i) => canPlay(s, i));
    if (at >= 0) playCard(s, at);
    else endTurn(s);
  }
  assert.ok(guard < 60, 'the greedy loop ran away');
  return s;
}

function pickOrder(intentKind: string, s: CombatState): string[] {
  const incoming = currentIntent(s).value + s.enemy.growth;
  if (intentKind === 'attack' && incoming >= s.vitality) return ['guard', 'prune', 'growth', 'sun', 'draw'];
  return ['growth', 'sun', 'draw', 'prune', 'guard'];
}
