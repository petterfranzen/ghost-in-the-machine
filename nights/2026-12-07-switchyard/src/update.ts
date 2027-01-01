// One step of the yard: wagons roll, brakes squeeze them, machines strike, loads
// fall, caps go off, the sheds take what gets through, and a cleared wave pays.

import {
  BUFFER, ENDLESS_HP, heavyFor, MACHINE_ORDER, MEND_RATE, MEND_REACH, OIL_REACH, POINTS, POWDER_REACH, POWDER_SHARE, SHELTERED, SHELTER_REACH, STRAW_HITS, GHOSTLY, WAGONS, WAVE_BONUS_BASE, WAVE_BONUS_PER, WAVE_BONUS_SINGLE, cellCentre, hpMulForWave,
} from './config.ts';
import { TILE, fieldOf } from './field.ts';
import { credit, creditBlow, creditOwn, tickNames } from './gave.ts';
import type { Share } from './gave.ts';
import { allSent, biteOf, canSend, lit, machineById, mark, mendSheds, news, sayWaiting, noteTop, sendWave, statsOf, untilNext, wordsOf } from './state.ts';
import { linksOf, partner, reachOf } from './pairs.ts';
import { PLAIN, VETERAN } from './rules.ts';
import type { GameState } from './state.ts';
import type { Cap, Machine, MachineKey, Mark, Place, Shot, Spawn, Stats, Train, Vec, Wagon } from './types.ts';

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
/** What the changes a shift can bring are bounded by. A wagon is shoved back so far
 *  in all and stopped so often, so that no yard can hold one for good. */
const MOST_SHOVED = 3;
const MOST_STOPS = 3;
/** How long a wagon that a bang has touched is a mark for a crane beside the caps. */
const STUNNED = 2;
const SWING_REACH = 0.95;
const SKIP_REACH = 1.8;
const CHAIN_REACH = 1.25;
const ECHO_AFTER = 0.55;
/** Heat leaves a wheel as damage at this share a second, and has to be this share of a
 *  wagon's strength before a blow can set it off. */
const BURN = 0.45;
const FLASH_AT = 0.05;
const FLASH_REACH = 1;
const SMOKE_SPEED = 0.6;
const DRAG_SPEED = 0.65;
const BELL_HOLD = 1;
/** How near the sheds a wagon has to come before the red signal goes up. */
const SIGNAL_AT = 3.5;
/** What a crew learns from an engine, and brakes from any wagon they had hold of. */
const LOCO_LESSON = 14;
const BRAKE_LESSON = 0.45;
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
  const { leg } = state;
  const grade = wave + (leg?.grade ?? 0);
  const hp = Math.round(spec.hp * hpMulForWave(grade) * fieldOf(state.yard).yard.hp * (golden ? 3 : 1) * (leg?.hp ?? ENDLESS_HP));
  const w: Wagon = {
    id: state.nextId, key, wave, route: at.route, dist: at.dist, hp, maxHp: hp, armor: spec.armor, slow: 1, golden, oiled: false, sheltered: false,
    heldUntil: 0, heldBy: [], lifts: 0, lift: null, by: 0, dealt: {}, heat: 0, pressed: false, dragUntil: 0, shoved: 0, last: null, bounty: 1,
    squeezed: false, stops: 0, bangedAt: -Infinity,
  };
  state.nextId += 1;
  state.wagons.push(w);
  return w;
}

/** Tell the player what a wagon is the first time one appears. */
function introduce(state: GameState, key: Wagon['key']): void {
  if (state.seen.includes(key)) return;
  state.seen.push(key);
  state.told = `${WAGONS[key].name}: ${WAGONS[key].brief}`;
  // Said as the last thing of the tick, or once whatever is open has been put away.
  state.waiting.wagon = state.told;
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
  const r = reachOf(state, m) * TILE;
  return state.wagons.filter((w) => open(state, w) && apart(p, spot(state, w)) <= r).sort((a, b) => toGo(state, a) - toGo(state, b));
}

/** Is there nothing left of a shift's yard but engines that no machine can reach just
 *  now? Then the player has little to do but watch, and time may run quicker. */
export const engineAlone = (state: GameState): boolean =>
  state.phase === 'wave' && allSent(state) && state.sinceOut !== null && state.shots.length === 0 && state.wagons.length > 0
  && state.wagons.every((w) => w.key === 'loco') && state.machines.every((m) => inReach(state, m).length === 0);

/** What the aim at vans takes first. */
const VANS: Partial<Record<Wagon['key'], number>> = { mail: 4, powder: 3, shop: 2, oil: 1 };

/** Put the wagons in reach in the order a machine's aim takes them. The list comes
 *  in first to last, and a tie keeps that order. */
export function sortByAim(state: GameState, m: Machine, near: Wagon[]): Wagon[] {
  const by = (score: (w: Wagon) => number): Wagon[] => [...near].sort((a, b) => score(b) - score(a));
  switch (m.aim) {
    case 'last': return [...near].reverse();
    case 'heavy': return by((w) => w.hp);
    case 'weak': return by((w) => -w.hp);
    case 'fast': return by((w) => WAGONS[w.key].speed);
    case 'helper': return by((w) => VANS[w.key] ?? 0);
    case 'crowd': {
      const r = (statsOf(m, state.rules).splash ?? 0) * TILE;
      const standing = state.wagons.filter((w) => open(state, w)).map((w) => spot(state, w));
      const score = new Map(near.map((w) => [w, standing.filter((q) => apart(q, spot(state, w)) <= r).length]));
      return by((w) => score.get(w) ?? 0);
    }
    default: return near;
  }
}

/** The wagons a machine would strike now, best first. */
export function pickTargets(state: GameState, m: Machine): Wagon[] {
  const stats = statsOf(m, state.rules);
  let near = inReach(state, m);
  if (stats.haul) near = near.filter((w) => canLift(state, m, w));
  if (stats.hold) near = near.filter((w) => w.key !== 'mail' && (!w.oiled || state.rules.grip === 1) && (w.key !== 'loco' || state.rules.vice) && !w.heldBy.includes(m.id));
  return sortByAim(state, m, near).slice(0, stats.targets ?? 1);
}

/** Take strength off a wagon and note whose work it was. */
function wear(state: GameState, w: Wagon, amount: number, by: number): number {
  if (w.hp <= 0) return 0;
  const done = Math.min(w.hp, amount);
  w.hp -= done;
  w.by = by;
  const m = machineById(state, by);
  if (!m) return 0;
  m.work += done;
  w.dealt[m.key] = (w.dealt[m.key] ?? 0) + done;
  return done;
}

/** Does a brake have it, so that a ghost wagon can be hit? */
export const caught = (state: GameState, w: Wagon): boolean => w.slow < 0.95 || state.elapsed < w.heldUntil;

/** A blow that lands less than this share of its weight slid off. */
const GLANCE = 0.35;
/** Taking this share of a wagon's strength at once is as hard as a blow looks. */
const HARD = 0.34;

/** Note on a mark what a blow did to a wagon: `before` is the strength it had, `weight`
 *  what the blow might have taken. For the drawing and the sound only. */
function note(m: Mark, w: Wagon, before: number, weight: number, cracked = false): void {
  const lost = before - w.hp;
  if (before <= 0) return;
  const glance = w.hp > 0 && lost < GLANCE * weight && lost < 0.2 * w.maxHp;
  m.hits.push({ id: w.id, power: w.hp <= 0 ? 1 : Math.min(1, Math.sqrt(lost / w.maxHp / HARD)), glance, cracked });
}

/** Which machine a mark is the work of. */
const made = (state: GameState, by: number): Partial<Mark> => {
  const m = machineById(state, by);
  return m ? { by, look: m.spec ?? m.key, from: machinePoint(m) } : { by };
};

/** One hit, less what the wagon's kind or a plough ahead of it takes off. */
function hurt(state: GameState, w: Wagon, amount: number, by: number): number {
  let hit = Math.max(1, amount);
  if (w.sheltered) hit *= SHELTERED;
  if (w.key === 'ghost' && !caught(state, w)) hit *= GHOSTLY;
  if (w.key === 'straw') hit = Math.min(hit, w.maxHp / STRAW_HITS);
  return wear(state, w, hit, by);
}

/** Machines standing next to this one, corners too. */
export const beside = (state: GameState, m: Machine): Machine[] =>
  state.machines.filter((o) => o !== m && Math.abs(o.cell.col - m.cell.col) <= 1 && Math.abs(o.cell.row - m.cell.row) <= 1);

/** Has this brake hold of this wagon now? */
const holds = (state: GameState, brake: Machine, w: Wagon): boolean =>
  (statsOf(brake, state.rules).slow ? w.slow < 0.95 : state.elapsed < w.heldUntil && w.heldBy.includes(brake.id))
  && apart(machinePoint(brake), spot(state, w)) <= reachOf(state, brake) * TILE;

/** The kind there is most of; the first built wins a tie. */
function commonest(state: GameState): { key: MachineKey; n: number } | null {
  let best: { key: MachineKey; n: number } | null = null;
  for (const m of state.machines) {
    const n = state.machines.filter((o) => o.key === m.key).length;
    if (!best || n > best.n) best = { key: m.key, n };
  }
  return best;
}

/** What makes this machine quicker just now, by the rule it comes from. */
export function hurries(state: GameState, m: Machine): Share[] {
  const { rules } = state;
  const list: Share[] = [];
  if (rules.rush > 0 && state.elapsed < state.rushUntil) list.push(['rush', rules.rush]);
  if (rules.head > 0 && state.head > 0) list.push(['head', rules.head * state.head]);
  if (rules.elbow > 0 || rules.alone > 0 || rules.coupled > 0) {
    const near = beside(state, m);
    if (rules.elbow > 0 && near.length > 0) list.push(['elbow', rules.elbow * Math.min(5, near.length)]);
    if (rules.alone > 0 && near.length === 0) list.push(['alone', rules.alone]);
    if (rules.coupled > 0 && near.some((o) => o.key !== m.key)) list.push(['coupled', rules.coupled]);
  }
  if (rules.hold > 0 && m.key === 'crane') {
    const brake = partner(state, m, 'hold');
    if (brake && state.wagons.some((w) => open(state, w) && holds(state, brake, w))) list.push(['hold', rules.hold]);
  }
  return list;
}

/** What makes this machine's blow on this wagon harder, by the rule it comes from. */
function weights(state: GameState, w: Wagon, m: Machine, how: How): Share[] {
  const { rules } = state;
  const list: Share[] = [];
  if (rules.veteran > 0 && m.wrecks >= VETERAN) list.push(['veteran', rules.veteran]);
  if (rules.across > 0 && linksOf(state).across.has(m.id)) list.push(['across', rules.across]);
  if (rules.weight > 0 && how === 'crane' && state.elapsed - w.bangedAt <= STUNNED && partner(state, m, 'weight')) list.push(['weight', rules.weight]);
  if (rules.sanded > 0 && m.key === 'shoe' && how === 'blow') {
    const brake = partner(state, m, 'sanded');
    if (brake && holds(state, brake, w)) list.push(['sanded', rules.sanded]);
  }
  return list;
}

/** How much quicker or slower a machine works for where and with whom it stands. */
export function pace(state: GameState, m: Machine): number {
  const { rules } = state;
  if (rules === PLAIN) return 1;
  let more = 0;
  if (rules.rack > 0 && m.key === 'shoe') more += rules.rack * beside(state, m).filter((o) => o.key === 'shoe').length;
  if (rules.mixed > 0 && MACHINE_ORDER.every((key) => state.machines.some((o) => o.key === key))) more += rules.mixed;
  if (rules.lamp > 0 && !lit(state, m.cell)) more -= rules.lamp;
  return hurries(state, m).reduce((sum, [, share]) => sum + share, 1 + more);
}

type How = 'blow' | 'bang' | 'crane';

/** How much harder a blow lands for the state the wagon and the yard are in. The
 *  shares are added up, not multiplied, so that no pile of them runs away. */
function force(state: GameState, w: Wagon, m: Machine | undefined, how: How, helped: Share[]): number {
  const { rules } = state;
  let more = 0;
  if (w.slow < 0.95) more += rules.squeal + (how === 'bang' ? rules.packed : 0);
  if (w.pressed) more += rules.jam;
  if (w.hp >= w.maxHp) more += rules.opening;
  if (w.hp < w.maxHp / 2) more += rules.closing;
  for (const [, share] of helped) more += share;
  if (rules.small > 0 && state.machines.length <= rules.smallMax) more += rules.small;
  if (rules.trade > 0) {
    const top = commonest(state);
    if (top && m) more += m.key === top.key ? rules.trade * top.n : -0.15;
  }
  return 1 + more;
}

/** Note which levers a blow was the doing of, and show it when it took two machines to land. */
function thank(state: GameState, m: Machine, w: Wagon, done: number, helped: Share[], all: number, from?: string): void {
  if (Object.keys(state.rules.thrown).length === 0) return;
  const p = machinePoint(m);
  if (from) return credit(state, from, done, p);
  creditOwn(state, m, done, p);
  creditBlow(state, done, p, helped, all);
  const quick = hurries(state, m);
  if (quick.length > 0) creditBlow(state, done, p, quick, pace(state, m));
  const q = spot(state, w);
  const { fullSet } = state.rules;
  if (fullSet > 0 && linksOf(state).full.has(m.id) && apart(p, q) > (reachOf(state, m) - fullSet) * TILE) credit(state, 'fullset', done, p);
  if (helped.some(([rule]) => rule === 'weight' || rule === 'sanded')) mark(state, 'boost', q.x, q.y);
}

function blow(state: GameState, w: Wagon, dmg: number, by: number, how: How = 'blow', pierce = 0, from?: string): void {
  if (w.hp <= 0) return;
  const { rules } = state;
  if (rules === PLAIN) {
    hurt(state, w, dmg - w.armor, by);
    return;
  }
  const m = machineById(state, by);
  const helped = m ? weights(state, w, m, how) : [];
  const all = force(state, w, m, how, helped);
  const done = hurt(state, w, dmg * all - Math.max(0, w.armor - pierce), by);
  if (m) thank(state, m, w, done, helped, all, from);
  w.last = how === 'blow' ? null : how;
  if (rules.rust > 0) w.armor = Math.max(0, w.armor - rules.rust);
  if (rules.flash && w.heat >= FLASH_AT * w.maxHp) flash(state, w, by);
}

/** The heat in a wagon's wheels goes off at once, and sets off any hot wagon close by. */
function flash(state: GameState, w: Wagon, by: number): void {
  const dmg = w.heat * 1.5;
  w.heat = 0;
  bang(state, spot(state, w), { range: 0, rate: 0, dmg, splash: FLASH_REACH }, by, w.id, true);
}

/** Push a wagon back up the line, and with it whatever stands behind it. Nothing moves
 *  when an engine, a load on the hook or another way in stops them. */
function shove(state: GameState, w: Wagon, by: number): void {
  if (by <= 0 || w.hp <= 0 || w.lift || w.key === 'loco' || w.shoved + by > MOST_SHOVED || w.dist - by < 0.5) return;
  const behind = state.wagons.filter((o) => o !== w && o.hp > 0 && o.route === w.route && o.dist < w.dist).sort((a, b) => b.dist - a.dist);
  const moved = new Map<Wagon, number>([[w, w.dist - by]]);
  let last = w;
  for (const o of behind) {
    const most = (moved.get(last) as number) - room(last.key, o.key);
    if (stands(o).dist <= most) break;
    if (o.lift || o.key === 'loco') return;
    moved.set(o, most);
    last = o;
  }
  const field = fieldOf(state.yard);
  if (field.routes.length > 1) {
    for (const [o, dist] of moved) {
      const blocked = state.wagons.some((q) => {
        if (moved.has(q) || q.hp <= 0) return false;
        const d = field.onto(stands(q), o.route, POINTS_SLACK);
        return d !== null && Math.abs(d - dist) < room(o.key, q.key);
      });
      if (blocked) return;
    }
  }
  for (const [o, dist] of moved) o.dist = dist;
  w.shoved += by;
}

/** A bang at a place: full on the wagon it went off under, less on the rest. */
function bang(state: GameState, at: Vec, stats: Stats, by: number, under: number, again = false): void {
  const { rules } = state;
  const r = (stats.splash ?? 0) * TILE;
  const boom = mark(state, 'bang', at.x, at.y, { r, ...(again ? { by } : made(state, by)), from: at });
  // From the back, so that a whole bunch goes back together.
  const inTurn = rules.shove > 0 ? [...state.wagons].sort((a, b) => a.dist - b.dist) : [...state.wagons];
  for (const w of inTurn) {
    if (!open(state, w)) continue;
    const full = w.id === under;
    if (!full && apart(at, spot(state, w)) > r) continue;
    w.bangedAt = state.elapsed;
    const before = w.hp;
    const weight = stats.dmg * (full ? 1 : rules.spread);
    blow(state, w, weight, by, 'bang', 0, stats.from);
    note(boom, w, before, weight);
    if (again) continue;
    shove(state, w, rules.shove);
    if (rules.smoke > 0) w.dragUntil = Math.max(w.dragUntil, state.elapsed + rules.smoke);
  }
  if (rules.echo > 0 && !again) state.echoes.push({ at: state.elapsed + ECHO_AFTER, x: at.x, y: at.y, by, stats: { ...stats, dmg: stats.dmg * rules.echo } });
}

function tickEchoes(state: GameState): void {
  if (state.echoes.length === 0) return;
  const due = state.echoes.filter((e) => e.at <= state.elapsed);
  if (due.length === 0) return;
  state.echoes = state.echoes.filter((e) => e.at > state.elapsed);
  for (const e of due) bang(state, e, e.stats, e.by, 0, true);
}

function land(state: GameState, s: Shot): void {
  const { stats } = s;
  if (stats.splash) return bang(state, { x: s.tx, y: s.ty }, stats, s.by, s.targetId);
  const kind = s.kind === 'crane' ? 'thud' : stats.bite ? 'derail' : 'spark';
  const hit = mark(state, kind, s.tx, s.ty, { ...made(state, s.by), look: s.spec ?? s.kind, ...(s.skipped ? { from: { x: s.x, y: s.y } } : {}) });
  const w = state.wagons.find((o) => o.id === s.targetId);
  if (!w || !open(state, w)) return;
  const plate = w.armor;
  if (stats.crack) w.armor = Math.max(0, w.armor - stats.crack);
  if (s.kind === 'crane') craneLands(state, w, stats, s.by, hit, w.armor < plate);
  else shoeLands(state, w, s, hit);
}

/** How much of a derail, a brake or powder still works on this wagon. All of it in a shift. */
const grips = (state: GameState, w: Wagon): number => (state.leg ? 1 : heavyFor(w.wave));

const shareOfWhole = (state: GameState, w: Wagon, share: number, by: number): number =>
  hurt(state, w, w.maxHp * share * grips(state, w) * (w.key === 'loco' ? LOCO_BITE : 1), by);

function shoeLands(state: GameState, w: Wagon, s: Shot, hit: Mark): void {
  const { rules } = state;
  const { stats, by } = s;
  if (rules.heat > 0) w.heat += stats.dmg * rules.heat;
  const before = w.hp;
  blow(state, w, stats.dmg, by, 'blow', rules.pierce);
  if (stats.bite) shareOfWhole(state, w, stats.bite, by);
  note(hit, w, before, stats.dmg);
  if (s.fourth && !s.skipped) {
    if (rules.tip > 0) {
      shareOfWhole(state, w, rules.tip, by);
      mark(state, 'derail', s.tx, s.ty);
    }
    if (rules.chock > 0 && w.stops < MOST_STOPS && w.key !== 'loco') {
      w.stops += 1;
      w.heldUntil = Math.max(w.heldUntil, state.elapsed + rules.chock);
      mark(state, 'stop', s.tx, s.ty);
    }
  }
  if (s.cap && !s.skipped) bang(state, spot(state, w), s.cap, by, w.id, true);
  if (rules.skip === 0 || s.skipped) return;
  const here = spot(state, w);
  const [next] = state.wagons.filter((o) => o !== w && open(state, o)).map((o) => ({ o, d: apart(here, spot(state, o)) }))
    .filter(({ d }) => d <= SKIP_REACH * TILE).sort((a, b) => a.d - b.d);
  if (!next) return;
  const q = spot(state, next.o);
  const less: Stats = { ...stats, dmg: stats.dmg * rules.skip, bite: stats.bite ? stats.bite * rules.skip : undefined };
  state.shots.push({ ...s, x: here.x, y: here.y, tx: q.x, ty: q.y, targetId: next.o.id, stats: less, skipped: true });
}

function craneLands(state: GameState, w: Wagon, stats: Stats, by: number, hit: Mark, cracked = false): void {
  const { rules } = state;
  const at = spot(state, w);
  const struck = (o: Wagon, weight: number, broke = false): void => {
    const before = o.hp;
    blow(state, o, weight, by, 'crane');
    note(hit, o, before, weight, broke);
  };
  struck(w, stats.dmg, cracked);
  if (rules.swing > 0) {
    for (const o of state.wagons) if (o !== w && open(state, o) && apart(at, spot(state, o)) <= SWING_REACH * TILE) struck(o, stats.dmg * rules.swing);
  }
  if (rules.finish > 0) {
    for (const o of state.wagons) {
      if (o.last !== 'crane' || o.by !== by || o.hp <= 0 || o.hp >= rules.finish * o.maxHp || o.key === 'loco') continue;
      hurt(state, o, o.hp, by);
      o.bounty = 1.5;
    }
  }
  shove(state, w, rules.haulBack);
  const m = machineById(state, by);
  if (rules.follow && w.hp <= 0 && m) m.cooldown = 0;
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
  const stats = statsOf(m, state.rules);
  const back = fieldOf(state.yard).covered(m.cell, reachOf(state, m))
    .find((q) => q.route === w.route && q.dist <= from - LEAST_HAUL && q.dist >= from - (stats.haul ?? 0) && fits(state, w, q));
  return back ? back.dist : from;
}

const canLift = (state: GameState, m: Machine, w: Wagon): boolean =>
  w.key !== 'loco' && w.lifts < MAX_LIFTS && haulTo(state, m, w, w.dist) < w.dist;

/** The cap a shoe carries from the machine beside it. */
function capOf(state: GameState, caps: Machine): Stats {
  const stats = statsOf(caps, state.rules);
  return { range: 0, rate: 0, dmg: stats.dmg * state.rules.capped, splash: stats.splash, from: 'capped' };
}

function strike(state: GameState, m: Machine, target: Wagon): void {
  const stats = statsOf(m, state.rules);
  const fourth = m.turns % 4 === 0;
  if (stats.haul) {
    target.lift = { by: m.id, from: target.dist, to: haulTo(state, m, target, target.dist), t: 0 };
    target.lifts += 1;
    return;
  }
  const p = machinePoint(m);
  const q = spot(state, target);
  const caps = state.rules.capped > 0 && m.key === 'shoe' && m.turns % 3 === 0 ? partner(state, m, 'capped') : undefined;
  if (stats.hold) {
    target.heldUntil = state.elapsed + stats.hold * grips(state, target);
    target.heldBy.push(m.id);
    const before = target.hp;
    blow(state, target, stats.dmg, m.id);
    note(mark(state, 'spark', q.x, q.y, made(state, m.id)), target, before, stats.dmg);
    return;
  }
  state.shots.push({
    x: p.x, y: p.y, tx: q.x, ty: q.y, targetId: target.id, by: m.id, kind: m.key, spec: m.spec, stats,
    fall: m.key === 'crane' ? FALL_SECONDS : 0, fourth, ...(caps ? { cap: capOf(state, caps) } : {}),
  });
}

/** Lay the next cap on the first free place on the rails in reach. */
function layCap(state: GameState, m: Machine, stats: Stats): boolean {
  if (state.caps.filter((c) => c.by === m.id).length >= (stats.lay ?? 0)) return false;
  const field = fieldOf(state.yard);
  const free = field.covered(m.cell, reachOf(state, m)).find((q) => state.caps.every((c) => {
    const d = field.onto(c, q.route);
    return d === null || Math.abs(d - q.dist) >= CAP_SPACING;
  }));
  if (!free) return false;
  state.caps.push({ id: state.nextId, route: free.route, dist: free.dist, by: m.id, stats });
  const p = field.pointAt(free);
  mark(state, 'lay', p.x, p.y, made(state, m.id));
  state.nextId += 1;
  return true;
}

/** One turn of a machine's work. False when there was nothing to do it to. */
function act(state: GameState, m: Machine, stats: Stats): boolean {
  if (stats.lay) return layCap(state, m, stats);
  const targets = pickTargets(state, m);
  if (targets.length > 0) m.turns += 1;
  for (const w of targets) strike(state, m, w);
  return targets.length > 0;
}

function brakeWagons(state: GameState, m: Machine, stats: Stats, dt: number): void {
  const { rules } = state;
  const near = inReach(state, m);
  if (rules.thrown.sprags) {
    const p = machinePoint(m);
    const was = (reachOf(state, m) - rules.kind.brake.reach + rules.without('sprags').kind.brake.reach) * TILE;
    if (near.some((w) => apart(p, spot(state, w)) > was)) credit(state, 'sprags', dt, p);
  }
  for (const w of near) {
    if (w.key === 'mail') continue;
    const grip = (w.oiled && m.spec !== 'sand' ? rules.grip : 1) * grips(state, w);
    if (grip === 0) continue;
    const full = 1 - (1 - (stats.slow ?? 1)) * grip;
    const slow = w.key === 'loco' && !rules.vice ? (1 + full) / 2 : full;
    // The hardest squeeze counts. Two brakes on one length of rail are no better than one.
    w.slow = rules.stack ? Math.max(0.2, w.slow * slow) : Math.min(w.slow, slow);
    w.squeezed = true;
    if (rules === PLAIN) continue;
    if (rules.drag > 0) w.dragUntil = Math.max(w.dragUntil, state.elapsed + rules.drag);
    if (rules.grind > 0) wear(state, w, rules.grind * m.level * hpMulForWave(w.wave + (state.leg?.grade ?? 0)) * dt, m.id);
    if (rules.oilFire && w.key === 'oil') w.heat += 0.08 * w.maxHp * dt;
  }
  if (rules.bell === 0) return;
  m.bell = Math.max(0, m.bell - dt);
  const first = near.find((w) => w.key !== 'mail' && (w.key !== 'loco' || rules.vice) && !w.heldBy.includes(-m.id));
  if (m.bell > 0 || !first) return;
  m.bell = rules.bell;
  first.heldBy.push(-m.id);
  first.heldUntil = Math.max(first.heldUntil, state.elapsed + BELL_HOLD);
  const q = spot(state, first);
  mark(state, 'stop', q.x, q.y);
}

function tickMachines(state: GameState, dt: number): void {
  const { rules } = state;
  for (const w of state.wagons) w.slow = state.elapsed < w.dragUntil ? (rules.smoke > 0 ? SMOKE_SPEED : DRAG_SPEED) : 1;
  for (const m of state.machines) {
    const stats = statsOf(m, rules);
    if (stats.slow) brakeWagons(state, m, stats, dt);
    m.cooldown = Math.max(0, m.cooldown - dt);
    if (stats.rate > 0 && m.cooldown === 0 && act(state, m, stats)) m.cooldown = 1 / (stats.rate * pace(state, m));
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

/** Oil and fitters work on whatever rolls close to them, a plough on what is behind it. */
function tickCompany(state: GameState, dt: number): void {
  const field = fieldOf(state.yard);
  const helpers = state.wagons.filter((w) => (w.key === 'oil' || w.key === 'shop' || w.key === 'plough') && w.hp > 0 && !w.lift);
  for (const w of state.wagons) {
    const close = (key: Wagon['key'], reach: number): boolean => helpers.some((o) => {
      if (o.key !== key) return false;
      const d = field.onto(o, w.route);
      return d !== null && Math.abs(d - w.dist) <= reach && (key === 'oil' || o !== w) && (key !== 'plough' || d > w.dist);
    });
    w.oiled = close('oil', OIL_REACH);
    w.sheltered = w.key !== 'loco' && w.key !== 'plough' && close('plough', SHELTER_REACH);
    if (w.hp > 0 && w.hp < w.maxHp && close('shop', MEND_REACH)) w.hp = Math.min(w.maxHp, w.hp + w.maxHp * MEND_RATE * dt);
  }
}

/** Every kind of machine learns from a wreck by its share of the work. */
function teach(state: GameState, w: Wagon): void {
  const worth = w.key === 'loco' ? LOCO_LESSON : POINTS[w.key];
  const { learned } = state.tally;
  const all = Object.values(w.dealt).reduce((a, b) => a + b, 0);
  if (all > 0) for (const key of Object.keys(w.dealt) as MachineKey[]) learned[key] += (worth * (w.dealt[key] ?? 0)) / all;
  if (w.squeezed) learned.brake += worth * BRAKE_LESSON;
}

function wreck(state: GameState, w: Wagon): void {
  const spec = WAGONS[w.key];
  const { rules } = state;
  const at = spot(state, w);
  const brass = Math.round(spec.reward * (w.golden ? 8 : 1) * w.bounty * (w.last === 'crane' ? 1 + rules.salvage : 1));
  state.brass += brass;
  state.tally.wrecked += 1;
  const m = machineById(state, w.by);
  if (m) {
    m.wrecks += 1;
    if (rules.veteran > 0 && m.wrecks === VETERAN) {
      const p = machinePoint(m);
      mark(state, 'build', p.x, p.y);
      news(state, `Old hands: this ${wordsOf(m).name.toLowerCase()} has wrecked ${VETERAN} wagons and does more damage until the yard ends.`);
    }
  }
  teach(state, w);
  mark(state, 'wreck', at.x, at.y, { wagon: w.key, golden: w.golden });
  pop(state, at, `+${brass}`, w.golden ? '#f2c14e' : '#f0e3a8');
  // What it was carrying rolls off either end and runs.
  for (let i = 0; i < spec.carries; i += 1) roll(state, 'skate', w.wave, { route: w.route, dist: w.dist + 0.36 - i * 0.72 }, false);
  if (rules.chain > 0 && w.last === 'bang') bang(state, at, { range: 0, rate: 0, dmg: w.maxHp * rules.chain, splash: CHAIN_REACH }, w.by, 0, true);
  if (w.key === 'powder') bang(state, at, { range: 0, rate: 0, dmg: w.maxHp * POWDER_SHARE * grips(state, w), splash: POWDER_REACH }, w.by, 0, true);
  if (w.golden) news(state, `Brass skate wrecked: ${brass} brass.`);
}

function leak(state: GameState, w: Wagon): void {
  if (state.buffers > 0 && w.key !== 'loco') {
    state.buffers -= 1;
    const p = spot(state, w);
    mark(state, 'stop', p.x, p.y);
    news(state, `The buffers stopped a ${WAGONS[w.key].name.toLowerCase()}.`);
    return wreck(state, { ...w, dist: w.dist - 1 });
  }
  const spec = WAGONS[w.key];
  const bite = biteOf(w.key, state.rules.padding);
  state.condition = Math.max(0, state.condition - bite);
  state.tally.through[w.key] = (state.tally.through[w.key] ?? 0) + 1;
  const at = spot(state, w);
  const lost = state.trains.reduce((sum, t) => sum + t.stake, 0);
  if (lost > 0) {
    for (const t of state.trains) t.stake = 0;
    news(state, `${/^[aeiou]/i.test(spec.name) ? 'An' : 'A'} ${spec.name.toLowerCase()} got through, and with it the ${lost} brass still to come for sending early.`, 'loss');
  }
  credit(state, 'sandbags', biteOf(w.key, state.rules.without('sandbags').padding) - bite, at);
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
  const down = mark(state, 'set', at.x, at.y, made(state, lift.by));
  if (m) craneLands(state, w, statsOf(m, state.rules), m.id, down);
}

/** Roll as far as its speed and the wagon in front allow. */
function advance(state: GameState, w: Wagon, front: Wagon[], dt: number): void {
  const from = w.dist;
  let free = Infinity;
  for (const o of front) {
    const d = ahead(state, w, o);
    if (d === null) continue;
    const gap = d - room(o.key, w.key);
    if (gap < 0.05) o.pressed = w.pressed = true;
    free = Math.min(free, gap);
  }
  w.dist += Math.max(0, Math.min(WAGONS[w.key].speed * state.rules.speed * w.slow * dt, free));
  tripCaps(state, w, from);
}

/** Heat works its way out as damage that plate does nothing against. */
function burn(state: GameState, w: Wagon, dt: number): void {
  const lost = Math.min(w.heat, Math.max(w.heat * BURN, 1) * dt);
  w.heat -= lost;
  if (w.heat < 0.5) w.heat = 0;
  wear(state, w, lost, w.by);
}

/** Every signal goes to red: nothing on the rails moves for a while. Once a wave. */
function redSignal(state: GameState): void {
  state.signal = false;
  state.haltUntil = state.elapsed + state.rules.signal;
  const { sheds } = fieldOf(state.yard);
  credit(state, 'redlight', state.rules.signal - state.rules.without('redlight').signal, sheds);
  mark(state, 'halt', sheds.x, sheds.y);
  news(state, 'Red light: all wagons stand still.', 'other', ''); // over by the time a card is put away
}

function tickWagons(state: GameState, dt: number): void {
  tickCompany(state, dt);
  const halted = state.elapsed < state.haltUntil;
  for (const w of state.wagons) {
    w.pressed = false;
    if (w.heat > 0) burn(state, w, dt);
  }
  // From the sheds back, so each one knows how far the one in front has gone.
  const order = [...state.wagons].sort((a, b) => toGo(state, stands(a)) - toGo(state, stands(b)));
  // On a single line only the last one counts; where lines meet, any of them may.
  const single = fieldOf(state.yard).routes.length === 1;
  const first = order.find((w) => w.hp > 0 && !w.lift);
  if (first && !halted && state.rules.thrown.slow) credit(state, 'slow', dt * (1 - state.rules.speed / state.rules.without('slow').speed), spot(state, first));
  let front: Wagon[] = [];
  for (const w of order) {
    if (w.lift) {
      tickLift(state, w, dt);
      front = [w];
      continue;
    }
    if (w.hp <= 0) continue;
    if (!halted && state.elapsed >= w.heldUntil) advance(state, w, single ? front : state.wagons, dt);
    front = [w];
  }
  if (state.signal && state.wagons.some((w) => w.hp > 0 && !w.lift && toGo(state, w) < SIGNAL_AT)) redSignal(state);
  const gone = state.wagons.filter((w) => w.hp <= 0 || (!w.lift && toGo(state, w) <= 1e-6));
  if (gone.length === 0) return;
  state.wagons = state.wagons.filter((w) => !gone.includes(w));
  for (const w of gone) (w.hp <= 0 ? wreck : leak)(state, w);
}

function tickTrace(state: GameState, dt: number): void {
  for (const p of state.pops) {
    p.life -= dt;
    if (!p.name) p.y -= 22 * dt;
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
    const { rules, leg } = state;
    const bonus = Math.floor((WAVE_BONUS_BASE + WAVE_BONUS_PER * (train.n + (leg?.grade ?? 0)) + (leg ? 0 : WAVE_BONUS_SINGLE)) * (rules.halfPay ? 0.5 : 1)) + rules.wavePay + Math.min(rules.interestMax, Math.floor(state.brass * rules.interest));
    state.brass += bonus + train.stake;
    state.tally.early += train.stake;
    state.tally.cleared = train.n;
    credit(state, 'whistle', train.stake, fieldOf(state.yard).sheds);
    if (rules.mend > 0) mendSheds(state, 'mend', 'nightshift');
    if (leg && train.n >= leg.waves) return hold(state);
    // A yard's own best is for a yard played by itself.
    if (!leg && train.n > state.best) {
      state.best = train.n;
      state.tally.record = true;
    }
    const said = `Wave ${train.n} cleared${bonus > 0 ? `: ${bonus} brass` : ''}.${train.stake > 0 ? ` Nothing got through: ${train.stake} more for sending it early.` : ''}`;
    news(state, `${said}${state.trains.length === 0 ? ' The next one is on its way.' : ''}`, 'other', said);
  }
  state.wave += 1;
  state.phase = 'rest';
  state.emptyAt = state.sinceOut;
  state.shots = [];
}

/** The last wave of a yard in a shift is dealt with. */
function hold(state: GameState): void {
  state.tally.held = true;
  close(state);
  state.hint = 'You defended the yard.';
}

/** Nothing more happens here; what stands stays, to be read. */
function close(state: GameState): void {
  state.phase = 'over';
  state.waiting = {};
  state.shots = [];
  state.echoes = [];
  state.inspecting = null;
  state.selected = null;
  state.placing = null;
  state.reading = null;
  for (const m of state.machines) noteTop(state, m);
}

/** The sheds have taken all they can. The run stops where it stands, to be read. */
function overrun(state: GameState): boolean {
  if (state.condition > 0) return false;
  close(state);
  const n = state.tally.cleared;
  state.hint = `The sheds are lost. ${n} ${n === 1 ? 'wave' : 'waves'} cleared.`;
  return true;
}

/** Advance the yard by `dt` seconds. */
export function step(state: GameState, dt: number): void {
  if (state.paused) return;
  if (state.phase === 'over') return tickTrace(state, dt);
  state.elapsed += dt;
  if (state.sinceOut !== null) state.sinceOut += dt;
  else if (state.phase === 'rest' && state.opens) state.opens.left -= dt;
  if (state.phase === 'wave') {
    for (const t of state.trains) release(state, t, dt);
    const newest = state.trains[state.trains.length - 1];
    if (state.sinceOut === null && newest.next >= newest.spawns.length) state.sinceOut = 0;
  }
  tickMachines(state, dt);
  if (state.phase === 'wave') {
    // A landing shoe may throw a new one, so the list is walked as it was.
    const flying = state.shots;
    state.shots = [];
    const still = flying.filter((s) => advanceShot(state, s, dt));
    state.shots = [...still, ...state.shots];
    tickEchoes(state);
    tickWagons(state, dt);
    if (!overrun(state)) clearWaves(state);
  }
  // Nobody sent the next wave in time, so it comes by itself.
  if (canSend(state) && untilNext(state) === 0) sendWave(state, true);
  sayWaiting(state);
  tickNames(state);
  tickTrace(state, dt);
}
