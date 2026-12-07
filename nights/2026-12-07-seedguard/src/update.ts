// One step of the world: enemies walk, brambles slow, towers fire, darts fly,
// the heart takes leaks, and a cleared wave pays out.

import {
  ENEMIES, TOWERS, WAVE_BONUS_BASE, WAVE_BONUS_PER, cellCentre,
  hpMulForWave, rewardMulForWave,
} from './config.ts';
import { PATH_TILES, pointAt } from './field.ts';
import { sprinklePod, tickPods } from './pods.ts';
import type { Enemy, Shot, Spawn, Tower, TowerKey, Vec } from './types.ts';
import type { GameState } from './state.ts';

const SHOT_SPEED = 380;
const SLOW_TAIL = 0.3;
const SHOT_COLOUR: Record<TowerKey, string> = { thorn: '#d7ef7a', sundew: '#ffd27a', bramble: '#9fd08a', wasp: '#ffd27a' };

const levelMul = (level: number): number => 1 + 0.5 * (level - 1);
const rangeMul = (level: number): number => 1 + 0.12 * (level - 1);
const towerPoint = (t: Tower): Vec => cellCentre(t.cell.col, t.cell.row);
const inRange = (p: Vec, q: Vec, r: number): boolean => Math.hypot(p.x - q.x, p.y - q.y) <= r;
const reach = (t: Tower): number => TOWERS[t.key].range * rangeMul(t.level) * 60;
const enemyById = (state: GameState, id: number): Enemy | undefined => state.enemies.find((e) => e.id === id);

const pop = (state: GameState, at: Vec, text: string, colour: string): void => {
  state.pops.push({ x: at.x, y: at.y, text, colour, life: 1.1 });
};

function spawnEnemy(state: GameState, spawn: Spawn): void {
  const spec = ENEMIES[spawn.key];
  const scale = hpMulForWave(state.wave) * (spawn.golden ? 3 : 1);
  const hp = Math.round(spec.hp * scale);
  state.enemies.push({ id: state.nextId, key: spawn.key, dist: 0, hp, maxHp: hp, slowUntil: 0, slowMul: 1, golden: spawn.golden });
  state.nextId += 1;
}

function releaseSpawns(state: GameState): void {
  while (state.spawnIndex < state.spawns.length && state.spawns[state.spawnIndex].at <= state.waveTime) {
    spawnEnemy(state, state.spawns[state.spawnIndex]);
    state.spawnIndex += 1;
  }
}

function pickTarget(state: GameState, t: Tower): Enemy | undefined {
  const p = towerPoint(t);
  const r = reach(t);
  let best: Enemy | undefined;
  for (const e of state.enemies) {
    if (e.hp <= 0 || !inRange(p, pointAt(e.dist), r)) continue;
    if (!best || e.dist > best.dist) best = e;
  }
  return best;
}

function fire(state: GameState, t: Tower, target: Enemy): void {
  const spec = TOWERS[t.key];
  const p = towerPoint(t);
  const q = pointAt(target.dist);
  const shot: Shot = { x: p.x, y: p.y, tx: q.x, ty: q.y, targetId: target.id, dmg: spec.dmg * levelMul(t.level), splash: spec.splash * 60, colour: SHOT_COLOUR[t.key] };
  state.shots.push(shot);
}

function readyFire(state: GameState, t: Tower, dt: number): void {
  const spec = TOWERS[t.key];
  if (spec.rate <= 0) return;
  t.cooldown -= dt;
  if (t.cooldown > 0) return;
  const target = pickTarget(state, t);
  if (!target) return;
  fire(state, t, target);
  t.cooldown = 1 / spec.rate;
}

function applySlow(state: GameState, e: Enemy, p: Vec, r: number, factor: number): void {
  if (!inRange(p, pointAt(e.dist), r)) return;
  e.slowUntil = state.elapsed + SLOW_TAIL;
  e.slowMul = Math.min(e.slowMul, factor);
}

function brambleTick(state: GameState, t: Tower): void {
  const spec = TOWERS[t.key];
  const factor = Math.max(0.3, 1 - spec.slow - 0.1 * (t.level - 1));
  const p = towerPoint(t);
  const r = reach(t);
  for (const e of state.enemies) applySlow(state, e, p, r, factor);
}

function tickBrambles(state: GameState): void {
  for (const t of state.towers) if (TOWERS[t.key].slow > 0) brambleTick(state, t);
}

function tickTowers(state: GameState, dt: number): void {
  for (const t of state.towers) readyFire(state, t, dt);
}

function applyDamage(e: Enemy, amount: number): void {
  if (e.hp <= 0) return;
  e.hp -= Math.max(1, amount - ENEMIES[e.key].armor);
}

function hit(state: GameState, s: Shot): void {
  for (const e of state.enemies) {
    const q = pointAt(e.dist);
    if (e.id === s.targetId) applyDamage(e, s.dmg);
    else if (s.splash > 0 && inRange({ x: s.tx, y: s.ty }, q, s.splash)) applyDamage(e, s.dmg * 0.5);
  }
}

function advanceShot(state: GameState, s: Shot, dt: number): boolean {
  const target = enemyById(state, s.targetId);
  if (target && target.hp > 0) {
    const q = pointAt(target.dist);
    s.tx = q.x;
    s.ty = q.y;
  }
  const d = Math.hypot(s.tx - s.x, s.ty - s.y);
  const step = SHOT_SPEED * dt;
  if (d <= step || d < 1) {
    hit(state, s);
    return false;
  }
  s.x += ((s.tx - s.x) / d) * step;
  s.y += ((s.ty - s.y) / d) * step;
  return true;
}

function tickShots(state: GameState, dt: number): void {
  const live: Shot[] = [];
  for (const s of state.shots) if (advanceShot(state, s, dt)) live.push(s);
  state.shots = live;
}

function rewardKill(state: GameState, e: Enemy): void {
  const spec = ENEMIES[e.key];
  const bonus = e.golden ? 6 : 1;
  state.nectar += Math.round(spec.reward * rewardMulForWave(state.wave) * bonus);
  const at = pointAt(e.dist);
  if (e.golden) {
    state.goldens += 1;
    pop(state, at, 'golden!', '#f2c14e');
    state.hint = 'A golden ladybird — an extra helping of nectar.';
    state.events.push('golden');
  } else {
    state.events.push('kill');
  }
}

function leak(state: GameState, e: Enemy): void {
  const spec = ENEMIES[e.key];
  state.vigor = Math.max(0, state.vigor - spec.leak);
  pop(state, pointAt(e.dist), `−${spec.leak}`, '#d96a5a');
  state.events.push('leak');
}

function tickEnemies(state: GameState, dt: number): void {
  const survivors: Enemy[] = [];
  for (const e of state.enemies) {
    if (e.hp <= 0) {
      rewardKill(state, e);
      continue;
    }
    const slow = state.elapsed < e.slowUntil ? e.slowMul : 1;
    e.dist += ENEMIES[e.key].speed * slow * dt;
    if (e.dist >= PATH_TILES) leak(state, e);
    else survivors.push(e);
  }
  state.enemies = survivors;
}

function tickPops(state: GameState, dt: number): void {
  for (const p of state.pops) {
    p.life -= dt;
    p.y -= 22 * dt;
  }
  state.pops = state.pops.filter((p) => p.life > 0);
}

function finishWave(state: GameState): void {
  state.nectar += WAVE_BONUS_BASE + WAVE_BONUS_PER * state.wave;
  state.best = Math.max(state.best, state.wave);
  const cleared = state.wave;
  state.wave += 1;
  state.phase = 'rest';
  state.hint = `Wave ${cleared} cleared (+${WAVE_BONUS_BASE + WAVE_BONUS_PER * cleared} nectar). Ready when you are.`;
  state.events.push('clear');
  sprinklePod(state);
}

const waveCleared = (state: GameState): boolean =>
  state.spawnIndex >= state.spawns.length && state.enemies.length === 0;

/** Advance the world by `dt` seconds. */
export function step(state: GameState, dt: number): void {
  state.elapsed += dt;
  if (state.phase === 'wave') {
    state.waveTime += dt;
    releaseSpawns(state);
    tickBrambles(state);
    tickTowers(state, dt);
    tickShots(state, dt);
    tickEnemies(state, dt);
    if (waveCleared(state)) finishWave(state);
  }
  tickPods(state, dt);
  tickPops(state, dt);
  if (state.vigor <= 0 && state.phase !== 'lost') {
    state.phase = 'lost';
    state.events.push('wilt');
  }
}
