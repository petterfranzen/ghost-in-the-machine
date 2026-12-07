// One step of the yard: wagons roll, sand drags slow them, machines fire, shots
// fly, the sheds take leaks, and a cleared wave pays out. When the sheds fill
// up the run restarts at once — there is no game-over screen.

import { MACHINES, WAGONS, WAVE_BONUS_BASE, WAVE_BONUS_PER, cellCentre, hpMulForWave, rewardMulForWave } from './config.ts';
import { PATH_TILES, pointAt } from './field.ts';
import { resetRun } from './state.ts';
import type { GameState } from './state.ts';
import type { Machine, MachineKey, Shot, Spawn, Vec, Wagon } from './types.ts';

const SHOT_SPEED = 380;
const SLOW_TAIL = 0.3;
const SHOT_COLOUR: Record<MachineKey, string> = {
  chock: '#f0c05a', magnet: '#8fc4ee', sander: '#c9a978', fog: '#f0a08e',
};

const levelMul = (level: number): number => 1 + 0.5 * (level - 1);
const rangeMul = (level: number): number => 1 + 0.12 * (level - 1);
const machinePoint = (m: Machine): Vec => cellCentre(m.cell.col, m.cell.row);
const inRange = (p: Vec, q: Vec, r: number): boolean => Math.hypot(p.x - q.x, p.y - q.y) <= r;
const reach = (m: Machine): number => MACHINES[m.key].range * rangeMul(m.level) * 60;
const wagonById = (state: GameState, id: number): Wagon | undefined => state.wagons.find((w) => w.id === id);

const pop = (state: GameState, at: Vec, text: string, colour: string): void => {
  state.pops.push({ x: at.x, y: at.y, text, colour, life: 1.1 });
};

function spawnWagon(state: GameState, spawn: Spawn): void {
  const spec = WAGONS[spawn.key];
  const scale = hpMulForWave(state.wave) * (spawn.golden ? 3 : 1);
  const hp = Math.round(spec.hp * scale);
  state.wagons.push({ id: state.nextId, key: spawn.key, dist: 0, hp, maxHp: hp, slowUntil: 0, slowMul: 1, golden: spawn.golden });
  state.nextId += 1;
  introduce(state, spawn.key);
}

/** Tell the player what a wagon is the first time one appears. */
function introduce(state: GameState, key: Wagon['key']): void {
  if (state.seen.includes(key)) return;
  state.seen.push(key);
  const spec = WAGONS[key];
  state.hint = `New on the rails: ${spec.name}. ${spec.brief}`;
}

function releaseSpawns(state: GameState): void {
  while (state.spawnIndex < state.spawns.length && state.spawns[state.spawnIndex].at <= state.waveTime) {
    spawnWagon(state, state.spawns[state.spawnIndex]);
    state.spawnIndex += 1;
  }
}

function pickTarget(state: GameState, m: Machine): Wagon | undefined {
  const p = machinePoint(m);
  const r = reach(m);
  let best: Wagon | undefined;
  for (const w of state.wagons) {
    if (w.hp <= 0 || !inRange(p, pointAt(w.dist), r)) continue;
    if (!best || w.dist > best.dist) best = w;
  }
  return best;
}

function fire(state: GameState, m: Machine, target: Wagon): void {
  const spec = MACHINES[m.key];
  const p = machinePoint(m);
  const q = pointAt(target.dist);
  state.shots.push({
    x: p.x, y: p.y, tx: q.x, ty: q.y, targetId: target.id,
    dmg: spec.dmg * levelMul(m.level), splash: spec.splash * 60, colour: SHOT_COLOUR[m.key], kind: m.key,
  });
}

function readyFire(state: GameState, m: Machine, dt: number): void {
  const spec = MACHINES[m.key];
  if (spec.rate <= 0) return;
  m.cooldown -= dt;
  if (m.cooldown > 0) return;
  const target = pickTarget(state, m);
  if (!target) return;
  fire(state, m, target);
  m.cooldown = 1 / spec.rate;
}

function applySlow(state: GameState, w: Wagon, p: Vec, r: number, factor: number): void {
  if (!inRange(p, pointAt(w.dist), r)) return;
  w.slowUntil = state.elapsed + SLOW_TAIL;
  w.slowMul = Math.min(w.slowMul, factor);
}

function sandDragTick(state: GameState, m: Machine): void {
  const factor = Math.max(0.3, 1 - MACHINES[m.key].slow - 0.1 * (m.level - 1));
  const p = machinePoint(m);
  const r = reach(m);
  for (const w of state.wagons) applySlow(state, w, p, r, factor);
}

function tickMachines(state: GameState, dt: number): void {
  for (const m of state.machines) {
    if (MACHINES[m.key].slow > 0) sandDragTick(state, m);
    else readyFire(state, m, dt);
  }
}

function applyDamage(w: Wagon, amount: number): void {
  if (w.hp <= 0) return;
  w.hp -= Math.max(1, amount - WAGONS[w.key].armor);
}

function hit(state: GameState, s: Shot): void {
  for (const w of state.wagons) {
    const q = pointAt(w.dist);
    if (w.id === s.targetId) applyDamage(w, s.dmg);
    else if (s.splash > 0 && inRange({ x: s.tx, y: s.ty }, q, s.splash)) applyDamage(w, s.dmg * 0.5);
  }
}

function advanceShot(state: GameState, s: Shot, dt: number): boolean {
  const target = wagonById(state, s.targetId);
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

function rewardKill(state: GameState, w: Wagon): void {
  const spec = WAGONS[w.key];
  const bonus = w.golden ? 6 : 1;
  const at = pointAt(w.dist);
  state.brass += Math.round(spec.reward * rewardMulForWave(state.wave) * bonus);
  pop(state, at, `+${Math.round(spec.reward * rewardMulForWave(state.wave) * bonus)}`, w.golden ? '#f2c14e' : '#f0e3a8');
  if (!w.golden) return;
  state.goldens += 1;
  pop(state, at, 'brass special!', '#f2c14e');
  state.hint = 'A brass special — six times the brass of anything else.';
}

function leak(state: GameState, w: Wagon): void {
  const spec = WAGONS[w.key];
  state.condition = Math.max(0, state.condition - spec.leak);
  pop(state, pointAt(w.dist), `\u2212${spec.leak}`, '#d96a5a');
}

function tickWagons(state: GameState, dt: number): void {
  const survivors: Wagon[] = [];
  for (const w of state.wagons) {
    if (w.hp <= 0) {
      rewardKill(state, w);
      continue;
    }
    const slow = state.elapsed < w.slowUntil ? w.slowMul : 1;
    w.dist += WAGONS[w.key].speed * slow * dt;
    if (w.dist >= PATH_TILES) leak(state, w);
    else survivors.push(w);
  }
  state.wagons = survivors;
}

function tickPops(state: GameState, dt: number): void {
  for (const p of state.pops) {
    p.life -= dt;
    p.y -= 22 * dt;
  }
  state.pops = state.pops.filter((p) => p.life > 0);
}

function finishWave(state: GameState): void {
  const bonus = WAVE_BONUS_BASE + WAVE_BONUS_PER * state.wave;
  state.brass += bonus;
  state.best = Math.max(state.best, state.wave);
  const cleared = state.wave;
  state.wave += 1;
  state.phase = 'rest';
  state.hint = `Wave ${cleared} cleared (+${bonus} brass). Send when you are ready.`;
}

const waveCleared = (state: GameState): boolean =>
  state.spawnIndex >= state.spawns.length && state.wagons.length === 0;

/** The sheds have taken all they can: a fresh run, at once, no ceremony. */
function checkSheds(state: GameState): void {
  if (state.condition > 0) return;
  state.best = Math.max(state.best, state.wave - 1);
  resetRun(state, `The sheds are full. New run \u2014 best so far: ${state.best} waves.`);
}

/** Advance the yard by `dt` seconds. */
export function step(state: GameState, dt: number): void {
  state.elapsed += dt;
  if (state.phase === 'wave') {
    state.waveTime += dt;
    releaseSpawns(state);
    tickMachines(state, dt);
    tickShots(state, dt);
    tickWagons(state, dt);
    if (waveCleared(state)) finishWave(state);
  }
  tickPops(state, dt);
  checkSheds(state);
}
