// The fight rules, the cards and the screen's own HTML.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CARDS, describe, REWARD_POOL, STARTING_DECK, upgradeOf } from '../src/cards.ts';
import { ENEMIES } from '../src/enemies.ts';
import { canPlay, currentIntent, endTurn, fadeGrowth, incomingDamage, makeCombat, playCard, swapCard } from '../src/combat.ts';
import type { CombatState } from '../src/combat.ts';
import { BLOOM_GROWTH, BLOOM_SUN, checkBloom, newRun, VITALITY_MAX } from '../src/run.ts';
import { DRIFT_STEP, driftStep } from '../src/motion.ts';
import { hashSeed, mulberry32, shuffle } from '../src/rng.ts';
import { cardHtml, renderShell, softHyphenate } from '../src/render.ts';
import type { View } from '../src/render.ts';
import { cardTip, intentTip, keywordsIn } from '../src/glossary.ts';

const deck = [...STARTING_DECK];
const fight = (enemy = ENEMIES.aphid, vitality = 60, seed = 1): CombatState => makeCombat(enemy, deck, vitality, mulberry32(seed));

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
  assert.equal(driftStep(0.2, false), 0.2 + DRIFT_STEP);
  assert.equal(driftStep(1 - DRIFT_STEP, false), 0);
  assert.equal(driftStep(0.5, true), 0.5);
});

test('a fight opens with a full hand, the base sun and one swap', () => {
  const s = fight(ENEMIES.aphid, VITALITY_MAX);
  assert.equal(s.hand.length, 5);
  assert.equal(s.sun, 3);
  assert.equal(s.swaps, 1);
  assert.equal(s.turn, 1);
});

// ---- the Growth rule

test('Growth halves (rounding down) when your turn ends', () => {
  assert.equal(fadeGrowth(0), 0);
  assert.equal(fadeGrowth(1), 0);
  assert.equal(fadeGrowth(7), 3);
  assert.equal(fadeGrowth(12), 6);
  const s = fight();
  s.growth = 9;
  endTurn(s);
  assert.equal(s.growth, 4);
  endTurn(s);
  assert.equal(s.growth, 2);
});

test('Growth cannot snowball: the same Grow every turn levels off', () => {
  // +3 Growth a turn with the halving settles at 5 before the turn ends,
  // where without it it would climb to 30 after ten turns.
  let growth = 0;
  const seen: number[] = [];
  for (let turn = 0; turn < 10; turn += 1) {
    growth += 3;
    seen.push(growth);
    growth = fadeGrowth(growth);
  }
  assert.ok(Math.max(...seen) <= 5, `peaked at ${Math.max(...seen)}`);
});

test('Growth adds to every hit dealt this turn', () => {
  const s = fight();
  s.hand = ['prune', 'shear'];
  s.sun = 3;
  s.growth = 4;
  const before = s.enemy.hp;
  playCard(s, 0);
  assert.equal(s.enemy.hp, before - (6 + 4));
  playCard(s, 0);
  assert.equal(s.enemy.hp, before - (6 + 4) - 2 * (3 + 4));
});

test('the sunflower opens at the bloom Growth, for this fight only', () => {
  const s = fight();
  s.growth = BLOOM_GROWTH - 1;
  assert.equal(checkBloom(s), false);
  s.growth = BLOOM_GROWTH;
  assert.equal(checkBloom(s), true);
  assert.equal(checkBloom(s), false);
  endTurn(s);
  assert.equal(s.sun, BLOOM_SUN);
  const next = fight();
  assert.equal(next.sun, 3);
});

// ---- cards with trade-offs

test('a card costs sun and is refused when sun is short', () => {
  const s = fight();
  s.hand = ['glare'];
  s.sun = 3;
  assert.ok(canPlay(s, 0));
  playCard(s, 0);
  assert.equal(s.sun, 1);
  s.hand = ['glare'];
  s.sun = 1;
  assert.equal(playCard(s, 0), false);
  assert.equal(s.hand.length, 1);
});

test('a compost card is gone for the rest of the fight', () => {
  const s = fight();
  s.hand = ['windfall'];
  s.sun = 3;
  const before = s.enemy.hp;
  playCard(s, 0);
  assert.equal(s.enemy.hp, before - 16, 'windfall ignores growth and deals 16');
  assert.deepEqual(s.composted, ['windfall']);
  assert.ok(!s.discard.includes('windfall'));
});

test('self-harm cards cost vitality, and can lose the fight', () => {
  const s = fight(ENEMIES.aphid, 10);
  s.hand = ['graft', 'sunburn'];
  s.sun = 3;
  playCard(s, 0);
  assert.equal(s.vitality, 7);
  playCard(s, 0);
  assert.equal(s.vitality, 4);
  assert.equal(s.sun, 4);
  s.vitality = 2;
  s.hand = ['sunburn'];
  playCard(s, 0);
  assert.equal(s.phase, 'lost');
});

test('conditional cards: Brace answers a strike, Thornback rewards Shield', () => {
  const s = fight(ENEMIES.aphid);
  assert.equal(currentIntent(s).kind, 'attack');
  s.hand = ['brace'];
  s.sun = 3;
  playCard(s, 0);
  assert.equal(s.block, 10);
  s.enemy.intentIndex = 1; // the aphid sows a weed: no strike
  s.block = 0;
  s.hand = ['brace'];
  playCard(s, 0);
  assert.equal(s.block, 4);
  const before = s.enemy.hp;
  s.hand = ['thornback'];
  playCard(s, 0);
  assert.equal(s.enemy.hp, before - 8, 'twice with Shield up');
  s.block = 0;
  s.sun = 3;
  s.hand = ['thornback'];
  playCard(s, 0);
  assert.equal(s.enemy.hp, before - 12, 'once without');
});

test('Harvest spends all Growth for a big hit', () => {
  const s = fight(ENEMIES.thistle);
  s.hand = ['harvest'];
  s.sun = 3;
  s.growth = 6;
  const before = s.enemy.hp;
  playCard(s, 0);
  assert.equal(s.enemy.hp, before - (4 + 2 * 6));
  assert.equal(s.growth, 0);
});

test('a weed costs a Sun to pull out, and then it is gone', () => {
  const s = fight();
  s.hand = ['weed'];
  s.sun = 1;
  playCard(s, 0);
  assert.equal(s.sun, 0);
  assert.deepEqual(s.composted, ['weed']);
});

test('card text is written from its numbers, upgrades included', () => {
  assert.equal(CARDS.prune.text, 'Deal 6 + Growth.');
  assert.equal(CARDS['prune+'].text, 'Deal 9 + Growth.');
  assert.equal(CARDS.windfall.text, 'Deal 16. Compost.');
  assert.equal(describe({ shield: 4, ifStrike: 6 }), 'Gain 4 Shield, or 10 if the plant will strike.');
  assert.equal(upgradeOf('prune'), 'prune+');
  assert.equal(upgradeOf('prune+'), null);
  assert.equal(upgradeOf('weed'), null);
  for (const id of REWARD_POOL) assert.ok(upgradeOf(id), `${id} has an upgrade`);
});

// ---- the plant

test('a strike is soaked by Shield, then bites vitality', () => {
  const s = fight();
  s.block = 2;
  endTurn(s);
  assert.equal(s.vitality, 60 - (ENEMIES.aphid.cycle[0].value - 2));
  assert.deepEqual(s.lastEnemyHit, { dealt: ENEMIES.aphid.cycle[0].value - 2, absorbed: 2 });
});

test('a growing plant gains Strength that adds to every strike', () => {
  const s = fight(ENEMIES.hopper);
  s.enemy.strength = 2;
  assert.equal(incomingDamage(s), ENEMIES.hopper.cycle[0].value + 2);
  endTurn(s);
  assert.equal(s.vitality, 60 - (ENEMIES.hopper.cycle[0].value + 2));
});

test('a bristling plant pricks you for every hit you deal, and does not strike', () => {
  const s = fight(ENEMIES.nettle);
  assert.equal(currentIntent(s).kind, 'bristle');
  s.hand = ['shear'];
  s.sun = 3;
  playCard(s, 0);
  assert.equal(s.vitality, 60 - 2 * 3);
  s.hand = [];
  endTurn(s);
  assert.equal(s.vitality, 54, 'no strike at the end of a bristle turn');
});

test('a spread plant drops a weed into the discard', () => {
  const s = fight();
  s.enemy.intentIndex = 1;
  endTurn(s);
  assert.ok(s.discard.includes('weed'));
});

test('a hardened plant shrugs off the next prune', () => {
  const s = fight(ENEMIES.thistle);
  s.enemy.block = 12;
  s.hand = ['prune'];
  s.sun = 3;
  playCard(s, 0);
  assert.equal(s.enemy.hp, s.enemy.maxHp);
  assert.deepEqual(s.lastPlayerHit, { dealt: 0, absorbed: 6 });
});

test('swapping a card draws the next one, once a turn', () => {
  const s = fight();
  const first = s.hand[0];
  assert.equal(swapCard(s, 0), first);
  assert.equal(s.hand.length, 5);
  assert.ok(s.discard.includes(first));
  assert.equal(swapCard(s, 0), null);
  endTurn(s);
  assert.notEqual(swapCard(s, 0), null);
});

// ---- explanations

test('a card explanation names its cost and explains its keywords', () => {
  const tip = cardTip(CARDS.windfall);
  assert.match(tip.body, /Costs 1 Sun/);
  const names = (tip.keywords ?? []).map(([k]) => k);
  assert.ok(names.includes('Compost'));
  assert.ok(names.includes('Sun'));
  assert.deepEqual(keywordsIn('Gain 4 + Growth Shield.').map(([k]) => k), ['Shield', 'Growth']);
});

test('the intent explanation says what answers it', () => {
  assert.match(intentTip({ kind: 'attack', value: 18 }, 0).body, /shield up/i);
  assert.match(intentTip({ kind: 'grow', value: 2 }, 0).body, /race/i);
  assert.match(intentTip({ kind: 'bristle', value: 3 }, 0).body, /pricks you for 3/);
  assert.match(intentTip({ kind: 'block', value: 12 }, 0).body, /safe turn/);
});

// ---- the screen

const viewOf = (combat: CombatState, over: Partial<View> = {}): View => ({
  screen: 'combat', run: newRun(1), combat, sheet: null, toast: null, pulse: [], shake: -1, enemyPulse: false,
  float: null, coach: null, picker: null, selected: null, pile: null, lastSeeds: 0, finePointer: false, ...over,
});

test('the health bar is drawn at a width that tracks hp', () => {
  const s = fight();
  assert.match(renderShell(viewOf(s)), /class="enemy__fill" style="width:100%"/);
  s.enemy.hp = Math.round(s.enemy.maxHp / 2);
  assert.match(renderShell(viewOf(s)), /class="enemy__fill" style="width:50%"/);
});

test('stats and the intent are real buttons with explanations', () => {
  const html = renderShell(viewOf(fight()));
  for (const key of ['vitality', 'sun', 'growth', 'shield']) assert.match(html, new RegExp(`<button class="stat stat--${key}[^"]*" type="button" data-tip="stat:${key}"`));
  assert.match(html, /<button class="intent [^"]*" type="button" data-tip="intent"/);
});

test('a hardened plant shows its shield, a grown one its strength', () => {
  const s = fight(ENEMIES.thistle);
  assert.doesNotMatch(renderShell(viewOf(s)), /enemy__shield|enemy__strength/);
  s.enemy.block = 16;
  s.enemy.strength = 2;
  const html = renderShell(viewOf(s));
  assert.match(html, /class="enemy__shield"[^>]*>.*16/s);
  assert.match(html, /\+2 strength/);
});

test('the walkthrough step marks itself as a modal with Skip', () => {
  const html = renderShell(viewOf(fight(), { coach: 0 }));
  assert.match(html, /role="dialog" aria-modal="true"/);
  assert.match(html, /data-coach-skip/);
  assert.match(html, /1 of 6/);
});

test('long card titles get the small size and a soft hyphen', () => {
  assert.equal(softHyphenate('Photosynthesis'), 'Photo­synthesis');
  assert.equal(softHyphenate('Golden Shears'), 'Golden Shears');
  assert.match(cardHtml(CARDS.photosynth), /card__name card__name--long/);
  assert.doesNotMatch(cardHtml(CARDS.prune), /card__name--long/);
});
