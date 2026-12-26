// One step of the yard: wagons roll, brakes squeeze them, machines strike, loads
// fall, caps go off, the sheds take what gets through, and a cleared wave pays.

import {
  BUFFER, MEND_RATE, MEND_REACH, OIL_REACH, SPLASH_SHARE, WAGONS, WAVE_BONUS_BASE, WAVE_BONUS_PER, cellCentre, hpMulForWave,
} from './config.ts';
import { TILE, fieldOf } from './field.ts';
import { machineById, mark, noteTop, statsOf } from './state.ts';
import type { GameState } from './state.ts';
import type { Cap, Machine, Place, Shot, Spawn, Stats, Train, Vec, Wagon } from './types.ts';

const SHOT_SPEED = 400;
/** How long a crane's load takes to come down, and a lift to swing round. */
export const FALL_SECONDS = 0.5;
export const LIFT_SECONDS = 1.3;
export const MARK_SECONDS = 0.7;
/** The least a grab has to gain, in tiles, before it bothers. */
const LEAST_HAUL = 1.5;
const MAX_LIFTS = 2;
/** A derail costs an engine this much of the usual share. */
const LOCO_BITE = 0.33;
const CAP_SPACING = 0.5;
/** Rail either side of a set of points on which only one wagon at a time may stand. */
const POINTS_SLACK = 0.8;

const machinePoint = (m: Machine): Vec => cellCentre(m.cell.col, m.cell.row);
const apart = (p: Vec, q: Vec): number => Math.hypot(p.x - q.x, p.y - q.y);
const spot = (state: GameState, at: Place): Vec => fieldOf(state.yard).pointAt(at);
/** Can it be struck, squeezed or gripped at all? */
const open = (state: GameState, w: Wagon): boolean => w.hp > 0 && !w.lift && fieldOf(state.yard).inSight(w);

const pop = (state: GameState, at: Vec, text: string, colour: string): void => {
  state.pops.push({ x: at.x, y: at.y, text, colour, life: 1.1 });
};

/** Room two wagons need between their middles. */
const room = (a: Wagon['key'], b: Wagon['key']): number => (WAGONS[a].len + WAGONS[b].len) / 2 + BUFFER;

/** The rail a wagon takes up. One on the hook has the place it is coming down on
 *  kept free for it, so the wagons behind wait. */
const stands = (w: Wagon): Place => (w.lift ? { route: w.route, dist: w.lift.to } : w);

/** How far ahead of `w` along its own way another wagon is; null when it is behind,
 *  on other rails, or off them. */
function ahead(state: GameState, w: Wagon, o: Wagon): number | null {
  if (o === w || o.hp <= 0) return null;
  const d = fieldOf(state.yard).onto(stands(o), w.route, POINTS_SLACK);
  if (d === null || d < w.dist || (d === w.dist && o.id > w.id)) return null;
  return d - w.dist;
}

function roll(state: GameState, key: Wagon['key'], wave: number, at: Place, golden: boolean): Wagon {
  const spec = WAGONS[key];
  const hp = Math.round(spec.hp * hpMulForWave(wave) * fieldOf(state.yard).yard.hp * (golden ? 3 : 1));
  const w: Wagon = {
    id: state.nextId, key, wave, route: at.route, dist: at.dist, hp, maxHp: hp, armor: spec.armor, slow: 1, golden, oiled: false,
    heldUntil: 0, heldBy: [], lifts: 0, lift: null, by: 0,
  };
  state.nextId += 1;
  state.wagons.push(w);
  return w;
}

/** Tell the player what a wagon is the first time one appears. */
function introduce(state: GameState, key: Wagon['key']): void {
  if (state.seen.includes(key)) return;
  state.seen.push(key);
  state.hint = `${WAGONS[key].name}: ${WAGONS[key].brief}`;
}

function release(state: GameState, train: Train, dt: number): void {
  train.time += dt;
  while (train.next < train.spawns.length && train.spawns[train.next].at <= train.time) {
    const s: Spawn = train.spawns[train.next];
    // With the way in blocked it waits its turn on the incline, off the board.
    const field = fieldOf(state.yard);
    const back = Math.min(0, ...state.wagons.flatMap((o) => {
      const d = field.onto(stands(o), s.route);
      return d === null ? [] : [d - room(o.key, s.key)];
    }));
    roll(state, s.key, train.n, { route: s.route, dist: back }, s.golden);
    introduce(state, s.key);
    train.next += 1;
  }
}

// ---- who is hit

/** Tiles of rail still in front of a wagon. */
const toGo = (state: GameState, w: Place): number => fieldOf(state.yard).routes[w.route].length - w.dist;

/** Wagons a machine can reach, the nearest to the sheds first. */
export function inReach(state: GameState, m: Machine): Wagon[] {
  const p = machinePoint(m);
  const r = statsOf(m).range * TILE;
  return state.wagons.filter((w) => open(state, w) && apart(p, spot(state, w)) <= r).sort((a, b) => toGo(state, a) - toGo(state, b));
}

/** Put the wagons in reach in the order a machine's aim takes them. The list comes
 *  in first to last, and a tie keeps that order. */
export function sortByAim(state: GameState, m: Machine, near: Wagon[]): Wagon[] {
  const by = (score: (w: Wagon) => number): Wagon[] => [...near].sort((a, b) => score(b) - score(a));
  switch (m.aim) {
    case 'last': return [...near].reverse();
    case 'heavy': return by((w) => w.hp);
    case 'weak': return by((w) => -w.hp);
    case 'fast': return by((w) => WAGONS[w.key].speed);
    case 'helper': return by((w) => (w.key === 'shop' ? 2 : w.key === 'oil' ? 1 : 0));
    case 'crowd': {
      const r = (statsOf(m).splash ?? 0) * TILE;
      const standing = state.wagons.filter((w) => open(state, w)).map((w) => spot(state, w));
      const score = new Map(near.map((w) => [w, standing.filter((q) => apart(q, spot(state, w)) <= r).length]));
      return by((w) => score.get(w) ?? 0);
    }
    default: return near;
  }
}

/** The wagons a machine would strike now, best first. */
export function pickTargets(state: GameState, m: Machine): Wagon[] {
  const stats = statsOf(m);
  let near = inReach(state, m);
  if (stats.haul) near = near.filter((w) => canLift(state, m, w));
  if (stats.hold) near = near.filter((w) => !w.oiled && w.key !== 'loco' && !w.heldBy.includes(m.id));
  return sortByAim(state, m, near).slice(0, stats.targets ?? 1);
}

function hurt(state: GameState, w: Wagon, amount: number, by: number): void {
  if (w.hp <= 0) return;
  const done = Math.min(w.hp, Math.max(1, amount));
  w.hp -= done;
  w.by = by;
  const m = machineById(state, by);
  if (m) m.work += done;
}

const blow = (state: GameState, w: Wagon, dmg: number, by: number): void => hurt(state, w, dmg - w.armor, by);

/** A bang at a place: full on the wagon it went off under, less on the rest. */
function bang(state: GameState, at: Vec, stats: Stats, by: number, under: number): void {
  const r = (stats.splash ?? 0) * TILE;
  mark(state, 'bang', at.x, at.y, { r });
  for (const w of state.wagons) {
    if (!open(state, w)) continue;
    if (w.id === under) blow(state, w, stats.dmg, by);
    else if (apart(at, spot(state, w)) <= r) blow(state, w, stats.dmg * SPLASH_SHARE, by);
  }
}

function land(state: GameState, s: Shot): void {
  const { stats } = s;
  if (stats.splash) return bang(state, { x: s.tx, y: s.ty }, stats, s.by, s.targetId);
  const kind = s.kind === 'crane' ? 'thud' : stats.bite ? 'derail' : 'spark';
  mark(state, kind, s.tx, s.ty);
  const w = state.wagons.find((o) => o.id === s.targetId);
  if (!w || !open(state, w)) return;
  if (stats.crack) w.armor = Math.max(0, w.armor - stats.crack);
  blow(state, w, stats.dmg, s.by);
  if (stats.bite) hurt(state, w, w.maxHp * stats.bite * (w.key === 'loco' ? LOCO_BITE : 1), s.by);
}

// ---- the machines

/** Is there room for this wagon here? */
const fits = (state: GameState, w: Wagon, at: Place): boolean =>
  state.wagons.every((o) => {
    if (o === w || o.hp <= 0) return true;
    const d = fieldOf(state.yard).onto(stands(o), at.route, POINTS_SLACK);
    return d === null || Math.abs(d - at.dist) >= room(o.key, w.key);
  });

/** Where a grab can set a wagon down: as far back on its own way as the jib and the
 *  hook allow, where there is room for it. That place is then kept for it. */
function haulTo(state: GameState, m: Machine, w: Wagon, from: number): number {
  const stats = statsOf(m);
  const back = fieldOf(state.yard).covered(m.cell, stats.range)
    .find((q) => q.route === w.route && q.dist <= from - LEAST_HAUL && q.dist >= from - (stats.haul ?? 0) && fits(state, w, q));
  return back ? back.dist : from;
}

const canLift = (state: GameState, m: Machine, w: Wagon): boolean =>
  w.key !== 'loco' && w.lifts < MAX_LIFTS && haulTo(state, m, w, w.dist) < w.dist;

function strike(state: GameState, m: Machine, target: Wagon): void {
  const stats = statsOf(m);
  if (stats.haul) {
    target.lift = { by: m.id, from: target.dist, to: haulTo(state, m, target, target.dist), t: 0 };
    target.lifts += 1;
    return;
  }
  const p = machinePoint(m);
  const q = spot(state, target);
  if (stats.hold) {
    target.heldUntil = state.elapsed + stats.hold;
    target.heldBy.push(m.id);
    blow(state, target, stats.dmg, m.id);
    mark(state, 'spark', q.x, q.y);
    return;
  }
  state.shots.push({
    x: p.x, y: p.y, tx: q.x, ty: q.y, targetId: target.id, by: m.id, kind: m.key, spec: m.spec, stats,
    fall: m.key === 'crane' ? FALL_SECONDS : 0,
  });
}

/** Lay the next cap on the first free place on the rails in reach. */
function layCap(state: GameState, m: Machine, stats: Stats): boolean {
  if (state.caps.filter((c) => c.by === m.id).length >= (stats.lay ?? 0)) return false;
  const field = fieldOf(state.yard);
  const free = field.covered(m.cell, stats.range).find((q) => state.caps.every((c) => {
    const d = field.onto(c, q.route);
    return d === null || Math.abs(d - q.dist) >= CAP_SPACING;
  }));
  if (!free) return false;
  state.caps.push({ id: state.nextId, route: free.route, dist: free.dist, by: m.id, stats });
  state.nextId += 1;
  return true;
}

/** One turn of a machine's work. False when there was nothing to do it to. */
function act(state: GameState, m: Machine, stats: Stats): boolean {
  if (stats.lay) return layCap(state, m, stats);
  const targets = pickTargets(state, m);
  for (const w of targets) strike(state, m, w);
  return targets.length > 0;
}

function brakeWagons(state: GameState, m: Machine, stats: Stats): void {
  for (const w of inReach(state, m)) {
    if (w.oiled && m.spec !== 'sand') continue;
    const slow = w.key === 'loco' ? (1 + (stats.slow ?? 1)) / 2 : stats.slow ?? 1;
    // The hardest squeeze counts. Two brakes on one length of rail are no better than one.
    w.slow = Math.min(w.slow, slow);
  }
}

function tickMachines(state: GameState, dt: number): void {
  for (const w of state.wagons) w.slow = 1;
  for (const m of state.machines) {
    const stats = statsOf(m);
    if (stats.slow) brakeWagons(state, m, stats);
    m.cooldown = Math.max(0, m.cooldown - dt);
    if (stats.rate > 0 && m.cooldown === 0 && act(state, m, stats)) m.cooldown = 1 / stats.rate;
  }
}

function advanceShot(state: GameState, s: Shot, dt: number): boolean {
  const target = state.wagons.find((w) => w.id === s.targetId);
  if (target && open(state, target)) {
    const q = spot(state, target);
    s.tx = q.x;
    s.ty = q.y;
  }
  const flies = s.kind !== 'crane';
  s.fall = Math.max(0, s.fall - dt);
  const d = Math.hypot(s.tx - s.x, s.ty - s.y);
  const far = SHOT_SPEED * dt;
  if (flies ? d <= far || d < 1 : s.fall === 0) {
    land(state, s);
    return false;
  }
  if (!flies) return true;
  s.x += ((s.tx - s.x) / d) * far;
  s.y += ((s.ty - s.y) / d) * far;
  return true;
}

/** Caps go off under the first wheel to cross them. */
function tripCaps(state: GameState, w: Wagon, from: number): void {
  if (state.caps.length === 0) return;
  const field = fieldOf(state.yard);
  const hit: Cap[] = state.caps.filter((c) => {
    const d = field.onto(c, w.route);
    return d !== null && d > from && d <= w.dist;
  });
  if (hit.length === 0) return;
  state.caps = state.caps.filter((c) => !hit.includes(c));
  for (const c of hit) bang(state, field.pointAt(c), c.stats, c.by, w.id);
}

// ---- the wagons

/** Oil and fitters work on whatever rolls close to them. */
function tickCompany(state: GameState, dt: number): void {
  const field = fieldOf(state.yard);
  const helpers = state.wagons.filter((w) => (w.key === 'oil' || w.key === 'shop') && w.hp > 0 && !w.lift);
  for (const w of state.wagons) {
    const close = (key: Wagon['key'], reach: number): boolean => helpers.some((o) => {
      if (o.key !== key) return false;
      const d = field.onto(o, w.route);
      return d !== null && Math.abs(d - w.dist) <= reach && (key === 'oil' || o !== w);
    });
    w.oiled = close('oil', OIL_REACH);
    if (w.hp > 0 && w.hp < w.maxHp && close('shop', MEND_REACH)) w.hp = Math.min(w.maxHp, w.hp + w.maxHp * MEND_RATE * dt);
  }
}

function wreck(state: GameState, w: Wagon): void {
  const spec = WAGONS[w.key];
  const at = spot(state, w);
  const brass = Math.round(spec.reward * (w.golden ? 8 : 1));
  state.brass += brass;
  state.tally.wrecked += 1;
  const m = machineById(state, w.by);
  if (m) m.wrecks += 1;
  mark(state, 'wreck', at.x, at.y, { wagon: w.key, golden: w.golden });
  pop(state, at, `+${brass}`, w.golden ? '#f2c14e' : '#f0e3a8');
  // What it was carrying rolls off either end and runs.
  for (let i = 0; i < spec.carries; i += 1) roll(state, 'skate', w.wave, { route: w.route, dist: w.dist + 0.36 - i * 0.72 }, false);
  if (w.golden) state.hint = `A brass special wrecked: ${brass} brass.`;
}

function leak(state: GameState, w: Wagon): void {
  const spec = WAGONS[w.key];
  // A well wagon takes its skates in with it.
  const bite = spec.leak + spec.carries * WAGONS.skate.leak;
  state.condition = Math.max(0, state.condition - bite);
  state.tally.through[w.key] = (state.tally.through[w.key] ?? 0) + 1;
  const at = spot(state, w);
  mark(state, 'leak', at.x, at.y);
  pop(state, at, `\u2212${bite}`, '#d96a5a');
}

function tickLift(state: GameState, w: Wagon, dt: number): void {
  const lift = w.lift;
  const m = lift ? machineById(state, lift.by) : undefined;
  if (!lift) return;
  lift.t += dt;
  if (lift.t < LIFT_SECONDS) return;
  w.dist = lift.to;
  w.lift = null;
  const at = spot(state, w);
  mark(state, 'set', at.x, at.y);
  if (m) blow(state, w, statsOf(m).dmg, m.id);
}

/** Roll as far as its speed and the wagon in front allow. */
function advance(state: GameState, w: Wagon, front: Wagon[], dt: number): void {
  const from = w.dist;
  let free = Infinity;
  for (const o of front) {
    const d = ahead(state, w, o);
    if (d !== null) free = Math.min(free, d - room(o.key, w.key));
  }
  w.dist += Math.max(0, Math.min(WAGONS[w.key].speed * w.slow * dt, free));
  tripCaps(state, w, from);
}

function tickWagons(state: GameState, dt: number): void {
  tickCompany(state, dt);
  // From the sheds back, so each one knows how far the one in front has gone.
  const order = [...state.wagons].sort((a, b) => toGo(state, stands(a)) - toGo(state, stands(b)));
  // On a single line only the last one counts; where lines meet, any of them may.
  const single = fieldOf(state.yard).routes.length === 1;
  let front: Wagon[] = [];
  for (const w of order) {
    if (w.lift) {
      tickLift(state, w, dt);
      front = [w];
      continue;
    }
    if (w.hp <= 0) continue;
    if (state.elapsed >= w.heldUntil) advance(state, w, single ? front : state.wagons, dt);
    front = [w];
  }
  const gone = state.wagons.filter((w) => w.hp <= 0 || (!w.lift && toGo(state, w) <= 1e-6));
  if (gone.length === 0) return;
  state.wagons = state.wagons.filter((w) => !gone.includes(w));
  for (const w of gone) (w.hp <= 0 ? wreck : leak)(state, w);
}

function tickTrace(state: GameState, dt: number): void {
  for (const p of state.pops) {
    p.life -= dt;
    p.y -= 22 * dt;
  }
  for (const m of state.marks) m.age += dt;
  if (state.pops.some((p) => p.life <= 0)) state.pops = state.pops.filter((p) => p.life > 0);
  if (state.marks.some((m) => m.age >= MARK_SECONDS)) state.marks = state.marks.filter((m) => m.age < MARK_SECONDS);
}

// ---- waves

/** Pay for every wave that is all gone. Waves clear in order: a later one that is
 *  finished first waits for the one before it. */
function clearWaves(state: GameState): void {
  while (state.trains.length > 0) {
    const [train] = state.trains;
    if (train.next < train.spawns.length || state.wagons.some((w) => w.wave === train.n)) return;
    state.trains.shift();
    const bonus = WAVE_BONUS_BASE + WAVE_BONUS_PER * train.n;
    state.brass += bonus;
    state.tally.cleared = train.n;
    if (train.n > state.best) {
      state.best = train.n;
      state.tally.record = true;
    }
    state.hint = `Wave ${train.n} cleared: ${bonus} brass.${state.trains.length === 0 ? ' Send the next when you are ready.' : ''}`;
  }
  state.wave += 1;
  state.phase = 'rest';
  state.shots = [];
}

/** The sheds have taken all they can. The run stops where it stands, to be read. */
function overrun(state: GameState): boolean {
  if (state.condition > 0) return false;
  state.phase = 'over';
  state.inspecting = null;
  state.selected = null;
  state.placing = null;
  for (const m of state.machines) noteTop(state, m);
  const n = state.tally.cleared;
  state.hint = `The sheds are full. ${n} ${n === 1 ? 'wave' : 'waves'} cleared.`;
  return true;
}

/** Advance the yard by `dt` seconds. */
export function step(state: GameState, dt: number): void {
  if (state.paused) return;
  if (state.phase === 'over') return tickTrace(state, dt);
  state.elapsed += dt;
  if (state.sinceOut !== null) state.sinceOut += dt;
  if (state.phase === 'wave') {
    for (const t of state.trains) release(state, t, dt);
    const newest = state.trains[state.trains.length - 1];
    if (state.sinceOut === null && newest.next >= newest.spawns.length) state.sinceOut = 0;
  }
  tickMachines(state, dt);
  if (state.phase === 'wave') {
    state.shots = state.shots.filter((s) => advanceShot(state, s, dt));
    tickWagons(state, dt);
    if (!overrun(state)) clearWaves(state);
  }
  tickTrace(state, dt);
}
