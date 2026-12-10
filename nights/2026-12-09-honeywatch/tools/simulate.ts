// A headless summer: the real step(), a simple keeper bot, no browser.
//
//   node tools/simulate.ts 40          # 40 summers per strategy
//
// Reports how far into the summer each strategy gets, so the numbers in
// config.ts can be tuned against something other than a guess.

import { HIVE, SUMMER } from '../src/config.ts';
import { makeRng, seedFrom } from '../src/rng.ts';
import { take } from '../src/upgrades.ts';
import { step } from '../src/update.ts';
import { createWorld } from '../src/world.ts';
import type { World } from '../src/types.ts';

const W = 390;
const H = 844;
const DT = 1 / 30;
const SUMMER_SECONDS = SUMMER.reduce((sum, m) => sum + m.seconds, 0);

type Strategy = 'thoughtful' | 'centre' | 'still';

/** The keeper's plan: stand in the path of whatever is closest to a hive. */
function threatTarget(world: World): { x: number; y: number; urgent: boolean } {
  let danger = -1;
  let at = { x: W / 2, y: H / 2 };
  for (const pest of world.pests) {
    const hive = world.hives.reduce((a, b) =>
      Math.hypot(a.x - pest.x, a.y - pest.y) < Math.hypot(b.x - pest.x, b.y - pest.y) ? a : b,
    );
    const dist = Math.hypot(hive.x - pest.x, hive.y - pest.y);
    const drain = pest.kind === 'beetle' ? 3.4 : 1.1;
    const score = (pest.lured ? 0.4 : 1) * (drain + (pest.biting ? 6 : 0)) / (dist + 24);
    if (score > danger) {
      danger = score;
      const to = dist || 1;
      at = { x: pest.x + ((hive.x - pest.x) / to) * 46, y: pest.y + ((hive.y - pest.y) / to) * 46 };
    }
  }
  return { ...at, urgent: danger > 0.12 };
}

/** The nearest flower that has closed again, which is where nectar is. */
function nearestBud(world: World): { x: number; y: number } {
  let best = { x: W / 2, y: H / 2 };
  let bestDist = Infinity;
  for (const flower of world.flowers) {
    if (flower.ready) continue;
    const d = Math.hypot(flower.x - world.keeper.x, flower.y - world.keeper.y);
    if (d < bestDist) {
      bestDist = d;
      best = { x: flower.x, y: flower.y };
    }
  }
  return best;
}

/** The keeper's plan: intercept what is threatening a hive, else open flowers. */
function choose(world: World, strategy: Strategy, rng: ReturnType<typeof makeRng>): void {
  if (strategy === 'still') {
    world.move.active = false;
    return;
  }
  if (strategy === 'centre') {
    world.move.active = true;
    world.move.x = W / 2;
    world.move.y = H / 2;
    return;
  }
  const at = threatTarget(world);
  const target = at.urgent ? at : nearestBud(world);
  world.move.active = true;
  const dx = target.x - world.keeper.x;
  const dy = target.y - world.keeper.y;
  if (Math.hypot(dx, dy) > 16) {
    world.move.x = target.x;
    world.move.y = target.y;
  } else if (rng.chance(0.05)) {
    world.move.x = world.keeper.x + rng.range(-4, 4);
    world.move.y = world.keeper.y + rng.range(-4, 4);
  }
}

function run(strategy: Strategy, seed: number): { seconds: number; won: boolean; honey: number; jars: number } {
  const rng = makeRng(seed);
  const world = createWorld(seed, W, H);
  let seconds = 0;
  while (!world.over && seconds < SUMMER_SECONDS + 30) {
    if (world.offer.length > 0) {
      take(world, world.offer[Math.floor(rng.next() * world.offer.length)]);
      world.offer = [];
      world.paused = false;
    }
    choose(world, strategy, rng);
    step(world, DT, rng);
    seconds += DT;
  }
  const honey = world.hives.reduce((sum, h) => sum + h.honey, 0);
  return { seconds, won: world.won, honey, jars: world.stats.jars };
}

const runs = Number(process.argv[2] ?? 30);
const strategies: Strategy[] = ['thoughtful', 'centre', 'still'];
for (const strategy of strategies) {
  const results = Array.from({ length: runs }, (_, i) => run(strategy, seedFrom(`${strategy}-${i}`)));
  const won = results.filter((r) => r.won).length;
  const median = results.map((r) => r.seconds).sort((a, b) => a - b)[Math.floor(runs / 2)];
  const honey = results.reduce((s, r) => s + r.honey, 0) / runs;
  const jars = results.reduce((s, r) => s + r.jars, 0) / runs;
  console.log(
    `${strategy.padEnd(10)} survived the summer ${String(Math.round((won / runs) * 100)).padStart(3)}%` +
      `  median ${Math.round(median)}s of ${SUMMER_SECONDS}s` +
      `  honey left ${honey.toFixed(0)}/${HIVE.honey * 3}` +
      `  picks ${jars.toFixed(1)}`,
  );
}
