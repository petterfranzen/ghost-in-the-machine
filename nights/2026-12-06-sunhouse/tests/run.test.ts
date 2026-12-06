// The run: the map, the beds, the shop's economy, upgrades and removal, the
// walkthrough's storage, and the balance targets from the simulator.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CARDS, RARE_POOL, STARTING_DECK } from '../src/cards.ts';
import { ENEMIES } from '../src/enemies.ts';
import { CHOICE_ROWS, choicesFrom, FIRST_SHOP_ROW, generateMap, nodeById } from '../src/map.ts';
import type { MapNode, RunMap } from '../src/map.ts';
import {
  buyCard, canBuy, canRemove, enterNode, newRun, nextChoices, offerRewards, openShop, PRICE_COMMON, PRICE_RARE, PRICE_REMOVE,
  removeCard, restHeal, restHealAmount, SEEDS_FIGHT, SEEDS_TOUGH, takeReward, upgradeCard, winFight,
} from '../src/run.ts';
import type { Run } from '../src/run.ts';
import { getStorage, INTRO_KEY, introSeen, markIntroSeen } from '../src/intro.ts';
import type { StorageLike } from '../src/intro.ts';
import { mulberry32 } from '../src/rng.ts';
import { simulate } from '../tools/simulate.ts';

// ---- the map

test('the same seed always grows the same map', () => {
  for (const seed of [1, 7, 12345, 0xdeadbeef]) assert.deepEqual(generateMap(seed), generateMap(seed));
  assert.notDeepEqual(generateMap(1), generateMap(2));
});

const allNodes = (map: RunMap): MapNode[] => map.rows.flat();

test('every map has 7 steps of 2-3 beds and one final bed', () => {
  for (let seed = 0; seed < 300; seed += 1) {
    const map = generateMap(seed);
    assert.equal(map.rows.length, CHOICE_ROWS + 1);
    map.rows.slice(0, CHOICE_ROWS).forEach((row) => assert.ok(row.length >= 2 && row.length <= 3, `seed ${seed}: row of ${row.length}`));
    const last = map.rows[CHOICE_ROWS];
    assert.equal(last.length, 1);
    assert.equal(last[0].type, 'final');
    assert.equal(ENEMIES[last[0].enemy as string].tier, 4);
  }
});

test('every bed can be reached, and every bed leads on to the final bed', () => {
  for (let seed = 0; seed < 300; seed += 1) {
    const map = generateMap(seed);
    const reached = new Set(map.rows[0].map((n) => n.id));
    for (const row of map.rows) for (const n of row) if (reached.has(n.id)) n.next.forEach((id) => reached.add(id));
    assert.equal(reached.size, allNodes(map).length, `seed ${seed}: some bed has no way in`);
    for (const n of allNodes(map)) {
      if (n.type === 'final') assert.equal(n.next.length, 0);
      else {
        assert.ok(n.next.length >= 1, `seed ${seed}: ${n.id} leads nowhere`);
        n.next.forEach((id) => assert.equal(nodeById(map, id)?.row, n.row + 1));
      }
    }
  }
});

test('paths never cross, so the map reads cleanly', () => {
  for (let seed = 0; seed < 300; seed += 1) {
    const map = generateMap(seed);
    for (const row of map.rows) {
      const edges = row.flatMap((n) => n.next.map((id) => [n.col, (nodeById(map, id) as MapNode).col]));
      for (const [a, b] of edges) for (const [c, d] of edges) assert.ok(!((a < c && b > d) || (a > c && b < d)), `seed ${seed}: crossing`);
    }
  }
});

test('each step offers different kinds of bed, and the map holds all four', () => {
  let shops = 0;
  let rests = 0;
  let toughs = 0;
  for (let seed = 0; seed < 300; seed += 1) {
    const map = generateMap(seed);
    map.rows.forEach((row, r) => {
      assert.ok(row.some((n) => n.type === 'fight' || n.type === 'tough' || n.type === 'final'), `seed ${seed}: row ${r} has no fight`);
      if (r < FIRST_SHOP_ROW) assert.ok(row.every((n) => n.type === 'fight'));
      const kinds = row.filter((n) => n.type !== 'fight').map((n) => n.type);
      assert.equal(new Set(kinds).size, kinds.length, `seed ${seed}: row ${r} repeats a bed kind`);
    });
    const types = allNodes(map).map((n) => n.type);
    if (types.includes('shop')) shops += 1;
    if (types.includes('rest')) rests += 1;
    if (types.includes('tough')) toughs += 1;
  }
  assert.ok(shops > 280 && rests > 280 && toughs > 280, `${shops} ${rests} ${toughs}`);
});

const childrenOf = (map: RunMap, n: MapNode): MapNode[] => n.next.map((id) => nodeById(map, id) as MapNode);

test('every bed forks wherever the next row is wider, and every two-bed row reaches a fork', () => {
  let forks = 0;
  let beds = 0;
  for (let seed = 0; seed < 200; seed += 1) {
    const map = generateMap(seed);
    for (let r = 0; r < CHOICE_ROWS; r += 1) {
      const row = map.rows[r];
      const below = map.rows[r + 1];
      for (const n of row) {
        if (r < CHOICE_ROWS - 1) { beds += 1; if (n.next.length >= 2) forks += 1; }
        // With paths that never cross, two ways on per bed needs a wider row below.
        if (below.length > row.length) assert.ok(n.next.length >= 2, `seed ${seed}: ${n.id} has one exit`);
        // From a two-bed row you can always step onto a bed that forks again
        // (unless the step after that is the final bed).
        if (row.length === 2 && r + 1 < CHOICE_ROWS - 1) {
          assert.ok(childrenOf(map, n).some((c) => c.next.length >= 2), `seed ${seed}: ${n.id} cannot reach a fork`);
        }
      }
      // Rows above a narrower one still fork once.
      if (below.length > 1 && below.length <= row.length) assert.ok(row.filter((n) => n.next.length >= 2).length >= 1);
    }
  }
  // Above the last step (which can only lead to the final bed), three in five
  // beds fork, against one in three before.
  assert.ok(forks / beds >= 0.59, `only ${(100 * forks / beds).toFixed(0)}% of beds fork`);
});

test('a player can choose a path with a fork at every step before the final', () => {
  for (let seed = 0; seed < 200; seed += 1) {
    const map = generateMap(seed);
    const best = new Map<string, number>();
    for (let r = CHOICE_ROWS - 1; r >= 0; r -= 1) {
      for (const n of map.rows[r]) {
        const after = Math.max(0, ...childrenOf(map, n).map((c) => best.get(c.id) ?? 0));
        best.set(n.id, after + (n.next.length >= 2 ? 1 : 0));
      }
    }
    const most = Math.max(...map.rows[0].map((n) => best.get(n.id) as number));
    assert.equal(most, CHOICE_ROWS - 1, `seed ${seed}: best path has ${most} forks`);
  }
});

test('no seed shop before row 3, none straight after another, and the first is affordable', () => {
  for (let seed = 0; seed < 300; seed += 1) {
    const map = generateMap(seed);
    for (const n of allNodes(map)) {
      if (n.type !== 'shop') continue;
      assert.ok(n.row >= FIRST_SHOP_ROW, `seed ${seed}: shop at row ${n.row}`);
      assert.ok(n.row >= 2, 'step 3 at the earliest');
    }
    for (const n of allNodes(map)) {
      if (n.type === 'shop') assert.ok(childrenOf(map, n).every((c) => c.type !== 'shop'), `seed ${seed}: shops back to back`);
    }
    // Every path into a shop has won at least two fights first.
    for (const n of map.rows.slice(0, FIRST_SHOP_ROW).flat()) assert.ok(n.type === 'fight');
  }
  assert.ok(2 * SEEDS_FIGHT >= PRICE_COMMON, 'two fights buy a card');
});

test('you can only step to a bed your current one leads to', () => {
  const run = newRun(42);
  const far = run.map.rows[2][0];
  assert.equal(enterNode(run, far.id), null);
  const first = nextChoices(run)[0];
  assert.equal(enterNode(run, first.id)?.id, first.id);
  assert.deepEqual(nextChoices(run).map((n) => n.id), first.next);
  assert.deepEqual(choicesFrom(run.map, null), run.map.rows[0]);
  assert.deepEqual(run.path, [first.id]);
});

// ---- fights, rewards, rest

function into(run: Run, type: string): MapNode {
  const node = allNodes(run.map).find((n) => n.type === type) as MapNode;
  run.at = node.id; // jump there directly, for the test
  return node;
}

test('a won fight pays seeds and offers three cards; a tough one more seeds and a rare', () => {
  const run = newRun(3);
  into(run, 'fight');
  const seeds = winFight(run, 50);
  assert.ok(seeds >= SEEDS_FIGHT && seeds < SEEDS_FIGHT + 5);
  assert.equal(run.vitality, 50);
  assert.equal(run.rewards.length, 3);
  into(run, 'tough');
  const tough = winFight(run, 50);
  assert.ok(tough >= SEEDS_TOUGH);
  assert.ok(run.rewards.some((id) => RARE_POOL.includes(id)));
  for (let seed = 0; seed < 50; seed += 1) assert.equal(new Set(offerRewards(mulberry32(seed), false)).size, 3);
});

test('a reward can be taken or passed', () => {
  const run = newRun(3);
  into(run, 'fight');
  winFight(run, 60);
  const pick = run.rewards[1];
  takeReward(run, pick);
  assert.equal(run.deck.length, STARTING_DECK.length + 1);
  assert.equal(run.deck.at(-1), pick);
  into(run, 'fight');
  winFight(run, 60);
  takeReward(run, null);
  assert.equal(run.deck.length, STARTING_DECK.length + 1);
  takeReward(run, 'golden'); // not on offer any more
  assert.equal(run.deck.length, STARTING_DECK.length + 1);
});

test('the final bed ends the run with no reward', () => {
  const run = newRun(9);
  into(run, 'final');
  winFight(run, 20);
  assert.deepEqual(run.rewards, []);
});

test('a rest heals 30% of max vitality, never above max', () => {
  const run = newRun(1);
  run.vitality = 30;
  assert.equal(restHealAmount(run), 21);
  assert.equal(restHeal(run), 21);
  assert.equal(run.vitality, 51);
  run.vitality = 65;
  assert.equal(restHeal(run), 5);
  assert.equal(run.vitality, run.vitalityMax);
});

test('tending upgrades one card for good, and only once', () => {
  const run = newRun(1);
  const at = run.deck.indexOf('mulch');
  assert.ok(upgradeCard(run, at));
  assert.equal(run.deck[at], 'mulch+');
  assert.equal(CARDS[run.deck[at]].shield, 9);
  assert.equal(upgradeCard(run, at), false);
  assert.equal(run.deck.filter((id) => id === 'mulch').length, 2, 'the other copies stay as they were');
  assert.equal(upgradeCard(run, 99), false);
});

// ---- the seed shop

test('the shop sells three cards and a rare at fixed prices, opened on entering', () => {
  const stock = openShop(mulberry32(5)).stock;
  assert.equal(stock.length, 4);
  assert.deepEqual(stock.map((s) => s.price), [PRICE_COMMON, PRICE_COMMON, PRICE_COMMON, PRICE_RARE]);
  assert.ok(RARE_POOL.includes(stock[3].id));
  assert.deepEqual(openShop(mulberry32(5)), openShop(mulberry32(5)));
  for (let seed = 0; seed < 40; seed += 1) {
    const run = newRun(seed);
    const shop = run.map.rows[2].find((n) => n.type === 'shop');
    if (!shop) continue;
    const from = run.map.rows[1].find((n) => n.next.includes(shop.id)) as MapNode;
    const first = run.map.rows[0].find((n) => n.next.includes(from.id)) as MapNode;
    enterNode(run, first.id);
    enterNode(run, from.id);
    enterNode(run, shop.id);
    assert.equal(run.shop?.stock.length, 4);
    return;
  }
  assert.fail('no seed with a shop on step 3');
});

function shopRun(seeds: number): Run {
  const run = newRun(5);
  run.shop = { stock: [{ id: 'glare', price: PRICE_COMMON, sold: false }, { id: 'golden', price: PRICE_RARE, sold: false }], removed: false };
  run.seeds = seeds;
  return run;
}

test('buying spends seeds, adds the card and sells out', () => {
  const run = shopRun(PRICE_COMMON + 3);
  assert.equal(canBuy(run, 1), false, 'cannot afford the rare');
  assert.equal(buyCard(run, 1), false);
  assert.ok(buyCard(run, 0));
  assert.equal(run.seeds, 3);
  assert.equal(run.deck.at(-1), 'glare');
  assert.equal(buyCard(run, 0), false, 'sold out');
});

test('removing a card costs seeds, once per shop, never below five cards', () => {
  const run = shopRun(PRICE_REMOVE * 2);
  const size = run.deck.length;
  assert.ok(canRemove(run));
  assert.ok(removeCard(run, run.deck.indexOf('grow')));
  assert.equal(run.deck.length, size - 1);
  assert.equal(run.seeds, PRICE_REMOVE);
  assert.equal(removeCard(run, 0), false, 'one removal per visit');
  const poor = shopRun(PRICE_REMOVE - 1);
  assert.equal(removeCard(poor, 0), false);
  const thin = shopRun(PRICE_REMOVE);
  thin.deck = ['prune', 'prune', 'prune', 'prune', 'prune'];
  assert.equal(canRemove(thin), false);
});

test('fight pay keeps the shop a choice: about one card per two fights', () => {
  // Two fights buy about one common card; a removal costs a bit more.
  assert.ok(SEEDS_FIGHT * 2 >= PRICE_COMMON && SEEDS_FIGHT < PRICE_COMMON);
  assert.ok(PRICE_REMOVE > PRICE_COMMON && PRICE_RARE > SEEDS_TOUGH);
});

// ---- the walkthrough's storage

const memory = (): StorageLike & { data: Map<string, string> } => {
  const data = new Map<string, string>();
  return { data, getItem: (k) => data.get(k) ?? null, setItem: (k, v) => { data.set(k, v); } };
};
const throwing: StorageLike = {
  getItem: () => { throw new Error('SecurityError'); },
  setItem: () => { throw new Error('QuotaExceededError'); },
};

test('the walkthrough is remembered once seen', () => {
  const store = memory();
  assert.equal(introSeen(store), false);
  assert.equal(markIntroSeen(store), true);
  assert.equal(store.data.get(INTRO_KEY), '1');
  assert.equal(introSeen(store), true);
});

test('without storage the walkthrough falls back to showing, and nothing throws', () => {
  assert.equal(getStorage(() => { throw new Error('blocked'); }), null);
  assert.equal(getStorage(() => undefined), null);
  assert.equal(introSeen(null), false);
  assert.equal(markIntroSeen(null), false);
  assert.equal(introSeen(throwing), false);
  assert.equal(markIntroSeen(throwing), false);
});

// ---- balance

test('the simulator keeps the balance targets (a small sample)', () => {
  const r = simulate(400);
  const rate = (k: keyof typeof r): number => r[k].wins / r[k].runs;
  assert.ok(rate('balanced') > 0.55 && rate('balanced') < 0.8, `balanced ${rate('balanced')}`);
  for (const k of ['growth-only', 'attack-only', 'block-only'] as const) assert.ok(rate(k) < 0.25, `${k} ${rate(k)}`);
  for (const k of Object.keys(r) as (keyof typeof r)[]) assert.equal(r[k].shopAfforded, r[k].shops, `${k}: a first shop with nothing affordable`);
});
