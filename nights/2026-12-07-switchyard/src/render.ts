// Draws the yard. The ground, the plots, the track and the sheds never change
// between frames and the machines' bases only when you build, so they are kept as
// one still picture. A frame puts that picture back over the patches the last
// frame drew on, then draws what moves: the shed lamp, the machines' turning
// parts, wagons, shots and pops.

import { MACHINES, SHED_CONDITION, cellCentre } from './config.ts';
import * as fx from './fx.ts';
import { PATH_TILES, plots, pointAt, routePoints, shedsCentre } from './field.ts';
import { C, paintGround, paintPlot, paintShedLamp, paintSheds, paintTrack, rr } from './paint.ts';
import { drawBeam, drawHealth, drawMachineBase, drawMachineTop, drawPop, drawShot, drawWagon, drawWagonFlash, halfLength, JIB, PIVOT } from './sprites.ts';
import { Patches } from './stamps.ts';
import { BLEED, place, railPoint } from './view.ts';
import type { GameState } from './state.ts';
import type { Machine, Shot, Vec, Wagon } from './types.ts';

/** The board in the page: which way it lies and its size in rule units. */
export interface Frame {
  wide: boolean;
  lw: number;
  lh: number;
}

/** How fast a machine swings round, in radians a second. */
const TURN_RATE = 8;
/** How far a machine jolts back along its aim the moment it fires, in rule units. */
const KICK = 4;
/** The extra size the effects draw a machine at the instant it is built. */
const BUILD = 0.25;
/** Where each machine is pointing, kept between frames, keyed by machine id. */
const aims = new Map<number, number>();
let clock = 0;

// ---- the still picture

let ground: HTMLCanvasElement | null = null;
let still: HTMLCanvasElement | null = null;
let groundKey = '';
let stillKey = '';
/** Where the last frame drew over the still picture. */
let patches = new Patches(1, 1);

function sheet(old: HTMLCanvasElement | null, w: number, h: number, frame: Frame): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = old ?? document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext('2d', { alpha: false }) as CanvasRenderingContext2D;
  c.setTransform(w / frame.lw, 0, 0, h / frame.lh, 0, 0);
  return [canvas, c];
}

/** Bring the still picture up to date. True when it had to be painted again. */
function readyStill(state: GameState, frame: Frame, w: number, h: number): boolean {
  const { wide } = frame;
  const size = `${wide}|${w}|${h}`;
  const built = `${size}|${state.machines.map((m) => `${m.key}${m.cell.col},${m.cell.row}:${m.level}`).join(' ')}`;
  if (built === stillKey) return false;
  if (size !== groundKey) {
    const [canvas, c] = sheet(ground, w, h, frame);
    ground = canvas;
    paintGround(c, frame.lw, frame.lh);
    c.translate(BLEED, BLEED);
    for (const cell of plots()) paintPlot(c, place(cellCentre(cell.col, cell.row), wide), false);
    paintTrack(c, routePoints(), PATH_TILES, wide);
    paintSheds(c, place(shedsCentre, wide), wide);
    groundKey = size;
  }
  const [canvas, c] = sheet(still, w, h, frame);
  still = canvas;
  c.drawImage(ground as HTMLCanvasElement, 0, 0, frame.lw, frame.lh);
  c.translate(BLEED, BLEED);
  for (const m of state.machines) drawMachineBase(c, m.key, place(cellCentre(m.cell.col, m.cell.row), wide), m.level);
  patches = new Patches(w, h);
  stillKey = built;
  return true;
}

// ---- who points at what

/** How far a machine reaches, in rule units: the same reach `update.ts` fires at. */
const reachOf = (m: Machine): number => MACHINES[m.key].range * (1 + 0.12 * (m.level - 1)) * 60;

/**
 * The wagon a machine is firing at: the furthest one along the line that is
 * inside its reach. This mirrors `pickTarget` in `update.ts`, so the machine
 * turns towards the wagon its shot actually goes to.
 */
export function aimTarget(state: GameState, m: Machine): Wagon | null {
  const p = cellCentre(m.cell.col, m.cell.row);
  const r = reachOf(m);
  let best: Wagon | null = null;
  for (const w of state.wagons) {
    if (w.hp <= 0) continue;
    const q = pointAt(w.dist);
    if (Math.hypot(q.x - p.x, q.y - p.y) > r) continue;
    if (!best || w.dist > best.dist) best = w;
  }
  return best;
}

/**
 * The angle the machine should point at, in screen space (0 = right), worked out
 * from the two points as they are *drawn* — the board is turned on a wide screen,
 * so both points go through `place` first.
 */
export function placedAim(state: GameState, m: Machine, wide: boolean): number | null {
  const target = aimTarget(state, m);
  if (!target) return null;
  const p = place(cellCentre(m.cell.col, m.cell.row), wide);
  const q = place(railPoint(routePoints(), target.dist), wide);
  return Math.atan2(q.y - p.y, q.x - p.x);
}

/** The shorter way round from one angle to another, at most `max` radians. */
function turnTowards(from: number, to: number, max: number): number {
  let step = (to - from) % (Math.PI * 2);
  if (step > Math.PI) step -= Math.PI * 2;
  if (step < -Math.PI) step += Math.PI * 2;
  return from + Math.max(-max, Math.min(max, step));
}

/**
 * Where a machine points on this frame: it swings towards its target no faster
 * than TURN_RATE, and holds still when nothing is in reach. A crane with its beam
 * on a wagon follows that wagon instead. With reduced motion it is already there.
 */
function aimFor(state: GameState, m: Machine, wide: boolean, dt: number, beam: Vec | undefined): number {
  const held = aims.get(m.id);
  const p = place(cellCentre(m.cell.col, m.cell.row), wide);
  const want = beam ? Math.atan2(beam.y - p.y - PIVOT, beam.x - p.x) : placedAim(state, m, wide);
  if (want === null) return held ?? 0;
  const turn = held === undefined || beam ? want : turnTowards(held, want, TURN_RATE * dt);
  aims.set(m.id, turn);
  return turn;
}

/** The crane each beam came from: a shot carries no sender, only where it is. */
const senders = new WeakMap<Shot, number>();

/** The magnet crane a beam belongs to: the nearest one the first time it is seen. */
export function craneOf(state: GameState, s: Shot): Machine | undefined {
  const known = senders.get(s);
  if (known !== undefined) return state.machines.find((m) => m.id === known);
  let best: Machine | undefined;
  let near = Infinity;
  for (const m of state.machines) {
    if (m.key !== 'magnet') continue;
    const p = cellCentre(m.cell.col, m.cell.row);
    const d = Math.hypot(p.x - s.x, p.y - s.y);
    if (d < near) {
      near = d;
      best = m;
    }
  }
  senders.set(s, best ? best.id : -1);
  return best;
}

/** Where a beam runs from: the magnet at the end of the jib, as the crane is drawn. */
export const jibTip = (at: Vec, aim: number): Vec => ({ x: at.x + Math.cos(aim) * JIB, y: at.y + PIVOT + Math.sin(aim) * JIB });

// ---- the frame

/** How many bars may climb over each other before they share a place. */
const MAX_LIFT = 5;

/**
 * How far to lift each health bar so that bars at one spot stack like lines of
 * text instead of hiding each other. Points in, lifts out, in the same order.
 */
export function stackBars(at: Vec[]): number[] {
  const set: Vec[] = [];
  return at.map((p) => {
    let lift = 0;
    const hits = (y: number): boolean => set.some((q) => Math.abs(q.x - p.x) < 33 && Math.abs(q.y - y) < 7);
    while (lift < MAX_LIFT && hits(p.y - lift * 7)) lift += 1;
    set.push({ x: p.x, y: p.y - lift * 7 });
    return lift * 7;
  });
}

/** What moves, in order: wagons, machines, health bars, shots, pops. */
function paintMoving(ctx: CanvasRenderingContext2D, state: GameState, t: number, wide: boolean, dt: number, scale: number): void {
  /** Draw something that stays within `r` units of a point. */
  const at = (p: Vec, rx: number, ry = rx): Vec => {
    const x = (p.x + BLEED) * scale;
    const y = (p.y + BLEED) * scale;
    patches.mark(x - rx * scale - 1, y - ry * scale - 1, x + rx * scale + 1, y + ry * scale + 1);
    return p;
  };
  /** The same for something lying between two points, `r` units thick. */
  const along = (a: Vec, b: Vec, r: number): void => {
    at({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, Math.abs(a.x - b.x) / 2 + r, Math.abs(a.y - b.y) / 2 + r);
  };
  const middle = (m: Machine): Vec => place(cellCentre(m.cell.col, m.cell.row), wide);
  const route = routePoints();

  if (state.selected) {
    const p = at(place(cellCentre(state.selected.col, state.selected.row), wide), 31);
    ctx.strokeStyle = C.brass;
    ctx.lineWidth = 3;
    rr(ctx, p.x - 28, p.y - 28, 56, 56, 8);
    ctx.stroke();
  }
  if (state.showRanges) {
    ctx.fillStyle = 'rgba(95, 143, 190, 0.16)';
    ctx.strokeStyle = 'rgba(245, 233, 207, 0.65)';
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 5]);
    for (const m of state.machines) {
      const r = reachOf(m);
      const p = at(middle(m), r + 2);
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.setLineDash([]);
  }

  const spot = new Map<number, Vec>();
  for (const w of state.wagons) spot.set(w.id, place(railPoint(route, w.dist), wide));
  // Long wagons first, so where a fast one drives through a slow one the short
  // roof lies on the long one and both can be told apart.
  const rolling = [...state.wagons].sort((a, b) => halfLength(b.key) - halfLength(a.key) || a.dist - b.dist);
  for (const w of rolling) {
    const p = spot.get(w.id) as Vec;
    const next = place(railPoint(route, w.dist + 0.1), wide);
    const ang = Math.atan2(next.y - p.y, next.x - p.x);
    const nose = { x: Math.cos(ang) * halfLength(w.key), y: Math.sin(ang) * halfLength(w.key) };
    along({ x: p.x - nose.x, y: p.y - nose.y }, { x: p.x + nose.x, y: p.y + nose.y }, 21);
    drawWagon(ctx, w.key, p, ang, w.golden, scale);
    const struck = fx.hurt(w.id);
    if (struck > 0) drawWagonFlash(ctx, w.key, p, ang, 0.6 * struck);
  }

  // Shots left in the air when a wave ends stay in the state; they are not drawn.
  const shots = state.phase === 'wave' ? state.shots : [];
  const beams = shots.filter((s) => s.kind === 'magnet').map((s) => ({
    crane: craneOf(state, s),
    from: place(s, wide),
    to: spot.get(s.targetId) ?? place({ x: s.tx, y: s.ty }, wide),
  }));
  for (const m of state.machines) {
    const aim = aimFor(state, m, wide, dt, beams.find((b) => b.crane === m)?.to);
    const p = middle(m);
    const built = fx.grow(m.id);
    if (built > 0) {
      // Just built or upgraded: the whole machine again over its own base in the
      // still picture, from a quarter larger down to its real size in 180 ms.
      const k = 1 + BUILD * built;
      at(p, 32);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.scale(k, k);
      ctx.translate(-p.x, -p.y);
      drawMachineBase(ctx, m.key, p, m.level);
      drawMachineTop(ctx, m.key, p, aim);
      ctx.restore();
      continue;
    }
    // A machine that has just fired jolts back along its aim; the base stays put.
    const back = fx.kick(m.id) * KICK;
    const q = back > 0 ? { x: p.x - Math.cos(aim) * back, y: p.y - Math.sin(aim) * back } : p;
    if (m.key === 'magnet') along(q, jibTip(q, aim), 20);
    else at(q, 22);
    drawMachineTop(ctx, m.key, q, aim, scale);
  }

  const hurt = rolling.filter((w) => w.hp > 0 && w.hp < w.maxHp).sort((a, b) => b.dist - a.dist);
  const lifts = stackBars(hurt.map((w) => spot.get(w.id) as Vec));
  hurt.forEach((w, i) => {
    const p = spot.get(w.id) as Vec;
    const y = p.y - lifts[i];
    at({ x: p.x, y: y - 20 }, 18, 5);
    drawHealth(ctx, { x: p.x, y }, w.hp / w.maxHp);
  });

  for (const b of beams) {
    const from = b.crane ? jibTip(middle(b.crane), aims.get(b.crane.id) ?? 0) : b.from;
    along(from, b.to, 5);
    drawBeam(ctx, from, b.to);
  }
  for (const s of shots) {
    if (s.kind !== 'magnet') drawShot(ctx, { ...s, ...at(place(s, wide), 8) }, t);
  }
  paintShedLamp(ctx, at(place(shedsCentre, wide), 36), wide, state.condition / SHED_CONDITION);
  for (const p of state.pops) {
    // The rules let a pop drift in their own frame; on the turned board that is
    // sideways, so take it back to where it began and let it rise up the screen.
    const risen = 22 * (1.1 - p.life);
    const from = place({ x: p.x, y: p.y + risen }, wide);
    const long = p.text.length > 6;
    drawPop(ctx, { ...p, ...at({ x: from.x, y: from.y - risen - (long ? 20 : 0) }, long ? 60 : 26, 18) });
  }

  // Everything the hits add, last, so a spark lies over the wagon it struck.
  fx.draw(ctx, { place: (v) => place(v, wide), mark: (p, r) => void at(p, r), scale, wide }, state);
}

/** What the picture depends on between waves, when nothing moves by itself. */
const restKey = (state: GameState): string => `${state.selected?.col},${state.selected?.row}|${state.showRanges}|${state.condition}`;
let lastRest = '';

/** Draw one frame. `reduced` drops the time-based wobble, nothing else. */
export function render(ctx: CanvasRenderingContext2D, state: GameState, reduced: boolean, frame: Frame): void {
  const t = reduced ? 0 : state.elapsed;
  const dt = reduced ? Infinity : Math.max(0, Math.min(0.1, state.elapsed - clock));
  clock = state.elapsed;
  const { width: w, height: h } = ctx.canvas;
  const fresh = readyStill(state, frame, w, h);
  // A quiet yard between waves is not painted again until something changes.
  const quiet = state.phase === 'rest' && state.pops.length === 0 && fx.idle();
  const rest = quiet ? restKey(state) : '';
  if (!fresh && quiet && rest === lastRest) return;
  lastRest = rest;

  const picture = still as HTMLCanvasElement;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (fresh) ctx.drawImage(picture, 0, 0);
  else patches.drain((x, y, pw, ph) => ctx.drawImage(picture, x, y, pw, ph, x, y, pw, ph));
  const scale = w / frame.lw;
  ctx.setTransform(scale, 0, 0, h / frame.lh, BLEED * scale, BLEED * scale);
  paintMoving(ctx, state, t, frame.wide, dt, scale);
}
