// Draws the yard. The ground, the plots, the track and the sheds never change
// between frames and the machines' bases only when you build, so they are kept as
// one still picture. A frame puts that picture back over the patches the last
// frame drew on, then draws what moves.

import { LAMP_REACH, SHED_CONDITION, cellCentre } from './config.ts';
import { H, TILE, W, fieldOf } from './field.ts';
import { shown } from './input.ts';
import { drawHeat, drawMark, drawStop, spread } from './fx.ts';
import { C, lampFor, paintGround, paintHill, paintPlot, paintShedLamp, paintSheds, paintSignal, paintTrack } from './paint.ts';
import {
  drawBadge, drawBeams, drawCap, drawCrane, drawHealth, drawLamp, drawLoad, drawMachineBase, drawMachineTop, drawPop, drawSand, drawShot, drawWagon, halfLength, JIB, PIVOT,
} from './sprites.ts';
import { Patches, onStamp } from './stamps.ts';
import { linksAt, reachOf, standing } from './pairs.ts';
import { VETERAN } from './rules.ts';
import { costOf, dealFor, dealSeed, lampBearer, machineAt, machineById, nextWave, statsOf } from './state.ts';
import { FALL_SECONDS, LIFT_SECONDS, inReach, pace, pickTargets } from './update.ts';
import { BLEED, place, railPoint } from './view.ts';
import { planWave } from './waves.ts';
import type { Field } from './field.ts';
import type { GameState } from './state.ts';
import type { Cell, Machine, Place, Shot, SpecKey, Vec, Wagon } from './types.ts';

/** The board in the page: which way it lies and its size in rule units. */
export interface Frame {
  wide: boolean;
  lw: number;
  lh: number;
  /** The square under the mouse, if there is one. */
  hover?: Cell | null;
  /** What the picked machine would become: its reach is shown beside the present one. */
  nextRange?: number | null;
}

/** How fast a machine swings round, in radians a second. */
const TURN_RATE = 8;

/** What a machine was doing on the last frame, kept by its id. */
interface Pose {
  aim: number;
  /** How far out a crane's hook hangs, and how high its load. */
  reach: number;
  h: number;
}
const poses = new Map<number, Pose>();
let clock = 0;
let lastRun = '';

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

const centre = (cell: Cell, wide: boolean): Vec => place(cellCentre(cell.col, cell.row), wide);

const runs = new Map<string, { at: Place[]; line: Vec[] }[]>();
/** The rails a machine covers, as drawn: one line for each unbroken stretch. */
function stretches(state: GameState, cell: Cell, range: number, wide: boolean): { at: Place[]; line: Vec[] }[] {
  const field = fieldOf(state.yard);
  const key = `${state.yard}|${cell.col},${cell.row}|${range}|${wide}`;
  const known = runs.get(key);
  if (known) return known;
  const out: { at: Place[]; line: Vec[] }[] = [];
  let last: Place | null = null;
  for (const q of field.covered(cell, range)) {
    if (!last || q.route !== last.route || q.dist - last.dist > 0.15) out.push({ at: [], line: [] });
    const run = out[out.length - 1];
    run.at.push(q);
    run.line.push(place(railPoint(field.routes[q.route].points, q.dist), wide));
    last = q;
  }
  runs.set(key, out);
  return out;
}

/** How far a bridge reaches either side of what it crosses, in tiles. */
const BRIDGE = 0.8;

function paintBridges(c: CanvasRenderingContext2D, field: Field, wide: boolean): void {
  for (const b of field.bridges()) paintTrack(c, [{ points: field.routes[b.route].points, from: b.dist - BRIDGE, to: b.dist + BRIDGE }], wide, true);
}

const doors = (field: Field, wide: boolean): Vec[] => field.ends().map((e) => place(e, wide));

/** Everything about a yard that never changes: its map, at any size. */
export function paintYard(c: CanvasRenderingContext2D, field: Field, wide: boolean, lw: number, lh: number): void {
  paintGround(c, lw, lh);
  c.save();
  c.translate(BLEED, BLEED);
  for (const cell of field.plots()) paintPlot(c, centre(cell, wide), false);
  paintTrack(c, field.routes.map((r) => ({ points: r.points, from: 0, to: r.length })), wide);
  paintBridges(c, field, wide);
  const mouths = field.mouths().map((m) => ({ at: place(m.at, wide), across: place(m.along, wide).x !== 0 }));
  for (const box of hillBoxes(field)) paintHill(c, place(box.a, wide), place(box.b, wide), mouths);
  paintSheds(c, place(field.sheds, wide), wide, doors(field, wide));
  c.restore();
}

/** The hills in yard pixels. One that touches the edge of the board runs off it. */
const hillBoxes = (field: Field): { a: Vec; b: Vec }[] => field.yard.hills.map(([a, b]) => ({
  a: { x: a.col * TILE, y: a.row === 0 ? -2 * BLEED : a.row * TILE },
  b: { x: (b.col + 1) * TILE, y: (b.row + 1) * TILE },
}));

/** What lies over the rails at a place: a hill, or a bridge the line runs under. */
function coverAt(field: Field, at: Place): { a: Vec; b: Vec }[] {
  const over = hillBoxes(field);
  for (const b of field.bridges()) {
    if (at.dist > b.dist - 1.5) continue;
    const p = field.pointAt(b);
    const q = field.pointAt({ route: b.route, dist: b.dist + 0.1 });
    const [w, h] = Math.abs(q.x - p.x) > 1 ? [BRIDGE * TILE, 23] : [23, BRIDGE * TILE];
    over.push({ a: { x: p.x - w, y: p.y - h }, b: { x: p.x + w, y: p.y + h } });
  }
  return over;
}

/** Draw something on the rails, leaving out whatever is hidden from above. */
function beneath(c: CanvasRenderingContext2D, over: { a: Vec; b: Vec }[], wide: boolean, draw: () => void): void {
  if (over.length === 0) return draw();
  c.save();
  c.beginPath();
  c.rect(-200, -200, 1200, 1200);
  for (const box of over) {
    const [a, b] = [place(box.a, wide), place(box.b, wide)];
    c.rect(a.x, a.y, b.x - a.x, b.y - a.y);
  }
  c.clip('evenodd');
  draw();
  c.restore();
}

/** Is a box round `p` hidden all of it? */
const buried = (p: Vec, rx: number, ry: number, a: Vec, b: Vec): boolean => p.x - rx > a.x && p.x + rx < b.x && p.y - ry > a.y && p.y + ry < b.y;

/** Put the still picture back over the parts of a box that are hidden from above.
 *  Cheaper every frame than clipping what is drawn there. */
function hide(ctx: CanvasRenderingContext2D, over: { a: Vec; b: Vec }[], wide: boolean, p: Vec, rx: number, ry = rx): void {
  for (const box of over) {
    const [a, b] = [place(box.a, wide), place(box.b, wide)];
    const m = ctx.getTransform();
    const x0 = Math.max(0, Math.round(m.e + Math.max(a.x, p.x - rx) * m.a));
    const y0 = Math.max(0, Math.round(m.f + Math.max(a.y, p.y - ry) * m.d));
    const x1 = Math.min(ctx.canvas.width, Math.round(m.e + Math.min(b.x, p.x + rx) * m.a));
    const y1 = Math.min(ctx.canvas.height, Math.round(m.f + Math.min(b.y, p.y + ry) * m.d));
    if (x1 <= x0 || y1 <= y0) continue;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(still as HTMLCanvasElement, x0, y0, x1 - x0, y1 - y0, x0, y0, x1 - x0, y1 - y0);
    ctx.setTransform(m);
  }
}

/** Is a point on the rails of another way down? Beams stop short of those. */
const railsOf = new Map<string, Vec[]>();
function otherRails(field: Field, route: number, wide: boolean): ((x: number, y: number) => boolean) | undefined {
  if (field.routes.length < 2) return undefined;
  const key = `${field.yard.key}|${route}|${wide}`;
  let pts = railsOf.get(key);
  if (!pts) {
    const line = (r: (typeof field.routes)[number]): Vec[] => Array.from({ length: Math.floor(r.length * 8) }, (_, k) => place(railPoint(r.points, k / 8), wide));
    const own = line(field.routes[route]);
    // Rails the two have in common are its own.
    pts = field.routes.flatMap((r, i) => (i === route ? [] : line(r).filter((p) => own.every((q) => Math.hypot(p.x - q.x, p.y - q.y) > 5))));
    railsOf.set(key, pts);
  }
  const rails = pts;
  return (x, y) => rails.some((p) => Math.hypot(p.x - x, p.y - y) < 20);
}

const within = (p: Vec, box: { a: Vec; b: Vec }): boolean => p.x > box.a.x && p.x < box.b.x && p.y > box.a.y && p.y < box.b.y;

/** The way the next bunch will take, where there is more than one. */
let sent = { key: '', routes: [] as number[] };
function nextRoute(state: GameState): number {
  const train = state.trains[state.trains.length - 1];
  if (train && train.next < train.spawns.length) return train.spawns[train.next].route;
  const key = `${dealSeed(state)}|${state.yard}|${nextWave(state)}`;
  if (sent.key !== key) sent = { key, routes: planWave(dealFor(state, nextWave(state)), fieldOf(state.yard).routes.length).map((s) => s.route) };
  return sent.routes[0];
}

/** The squares the lamp lights when it stands on `cell`, as a box on the board. */
function lightBox(cell: Cell, wide: boolean): { x: number; y: number; w: number; h: number } {
  const a = place({ x: (cell.col - LAMP_REACH) * TILE, y: (cell.row - LAMP_REACH) * TILE }, wide);
  const b = place({ x: (cell.col + LAMP_REACH + 1) * TILE, y: (cell.row + LAMP_REACH + 1) * TILE }, wide);
  return { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(b.x - a.x), h: Math.abs(b.y - a.y) };
}

/** Night over the yard, but for the squares the lamp lights. */
function paintNight(c: CanvasRenderingContext2D, state: GameState, frame: Frame): void {
  const lamp = lampBearer(state);
  c.fillStyle = 'rgba(16,28,58,0.46)';
  c.beginPath();
  c.rect(-BLEED, -BLEED, frame.lw, frame.lh);
  if (lamp) {
    const box = lightBox(lamp.cell, frame.wide);
    c.roundRect(box.x, box.y, box.w, box.h, 14);
  }
  c.fill('evenodd');
  if (!lamp) return;
  const p = centre(lamp.cell, frame.wide);
  const glow = c.createRadialGradient(p.x, p.y, 8, p.x, p.y, (LAMP_REACH + 0.5) * TILE);
  glow.addColorStop(0, 'rgba(255,206,110,0.42)');
  glow.addColorStop(1, 'rgba(255,206,110,0.06)');
  const box = lightBox(lamp.cell, frame.wide);
  c.fillStyle = glow;
  c.beginPath();
  c.roundRect(box.x, box.y, box.w, box.h, 14);
  c.fill();
}

/** May the machine in hand be paid for? Then every free square is lit. One only being
 *  read lights the square it would stand on. */
const armed = (state: GameState): boolean => state.placing !== null && state.brass >= costOf(state, state.placing);

/** Bring the still picture up to date. True when it had to be painted again. */
function readyStill(state: GameState, frame: Frame, w: number, h: number): boolean {
  const { wide } = frame;
  const field = fieldOf(state.yard);
  const size = `${state.yard}|${wide}|${w}|${h}`;
  const lit = armed(state) ? 'all' : state.selected ? `${state.selected.col},${state.selected.row}` : '';
  const lamp = lampFor(state.condition / SHED_CONDITION);
  const built = `${size}|${lit}|${lamp}|${state.machines.map((m) => `${m.spec ?? m.key}${m.cell.col},${m.cell.row}:${m.level}${m.aim}`).join(' ')}|${state.rules.lamp > 0}`;
  if (built === stillKey) return false;
  if (size !== groundKey) {
    const [canvas, c] = sheet(ground, w, h, frame);
    ground = canvas;
    paintYard(c, field, wide, frame.lw, frame.lh);
    groundKey = size;
  }
  const [canvas, c] = sheet(still, w, h, frame);
  still = canvas;
  c.drawImage(ground as HTMLCanvasElement, 0, 0, frame.lw, frame.lh);
  c.translate(BLEED, BLEED);
  for (const cell of field.plots()) {
    const picked = state.selected && state.selected.col === cell.col && state.selected.row === cell.row;
    if ((lit === 'all' || picked) && !machineAt(state, cell)) paintPlot(c, centre(cell, wide), true);
  }
  if (state.rules.lamp > 0) paintNight(c, state, frame);
  for (const m of state.machines) {
    if (m.spec === 'sand') for (const s of stretches(state, m.cell, reachOf(state, m), wide)) beneath(c, coverAt(field, s.at[0]), wide, () => drawSand(c, s.line));
  }
  for (const m of state.machines) {
    if (m.key === 'brake' && m.spec !== 'sand') for (const s of stretches(state, m.cell, reachOf(state, m), wide)) {
      beneath(c, coverAt(field, s.at[0]), wide, () => drawBeams(c, s.line, 15.5, m.spec === 'clasp', otherRails(field, s.at[0].route, wide)));
    }
  }
  for (const m of state.machines) {
    drawMachineBase(c, m, centre(m.cell, wide));
    if (m.aim) drawBadge(c, m.aim, centre(m.cell, wide));
    if (state.rules.veteran > 0 && m.wrecks >= VETERAN) drawStripe(c, centre(m.cell, wide));
  }
  for (const l of standing(state)) drawLink(c, centre(l.a, wide), centre(l.b, wide), l.strong);
  paintShedLamp(c, place(field.sheds, wide), wide, lamp, doors(field, wide));
  patches = new Patches(w, h);
  stillKey = built;
  return true;
}

// ---- who points at what

/** The angle from one point as drawn to another; 0 is right. */
const bearing = (p: Vec, q: Vec): number => Math.atan2(q.y - p.y, q.x - p.x);

/** Where a wagon is drawn when it is on the rails. */
const onRails = (state: GameState, at: Place, wide: boolean): Vec => place(railPoint(fieldOf(state.yard).routes[at.route].points, at.dist), wide);

/**
 * The angle the machine should point at, in screen space (0 = right), worked out
 * from the two points as they are *drawn* — the board is turned on a wide screen,
 * so both points go through `place` first. It is the wagon the rules would strike.
 */
export function placedAim(state: GameState, m: Machine, wide: boolean): number | null {
  const [target] = pickTargets(state, m);
  return target ? bearing(centre(m.cell, wide), onRails(state, target, wide)) : null;
}

/** The shorter way round from one angle to another, at most `max` radians. */
export function turnTowards(from: number, to: number, max: number): number {
  let step = (to - from) % (Math.PI * 2);
  if (step > Math.PI) step -= Math.PI * 2;
  if (step < -Math.PI) step += Math.PI * 2;
  return from + Math.max(-max, Math.min(max, step));
}

/** Is a crane's jib in, with its load up? */
const atRest = (p: Pose): boolean => Math.abs(p.reach - JIB) < 0.4 && p.h > 0.98;

const poseOf = (m: Machine): Pose => {
  let pose = poses.get(m.id);
  if (!pose) poses.set(m.id, (pose = { aim: m.key === 'crane' ? -0.6 : 0, reach: JIB, h: 1 }));
  return pose;
};

/** Where each crane's jib was when it began its present drop. */
const starts = new WeakMap<Shot, Pose>();
const ease = (t: number): number => (t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t));

const hold = (v: number, most: number): number => Math.max(18, Math.min(most - 18, v));

/** Where a lifted wagon hangs: carried round the crane from one stretch to the other. */
export function carried(state: GameState, w: Wagon, p: Vec, wide: boolean): { at: Vec; h: number; ang: number } {
  const lift = w.lift as NonNullable<Wagon['lift']>;
  const a = onRails(state, { route: w.route, dist: lift.from }, wide);
  const b = onRails(state, { route: w.route, dist: lift.to }, wide);
  const t = Math.min(1, lift.t / LIFT_SECONDS);
  const k = ease((t - 0.2) / 0.6);
  const turn = turnTowards(bearing(p, a), bearing(p, b), Infinity) - bearing(p, a);
  const ang = bearing(p, a) + turn * k;
  const far = Math.hypot(a.x - p.x, a.y - p.y) * (1 - k) + Math.hypot(b.x - p.x, b.y - p.y) * k;
  const lies = (d: number): number => bearing(onRails(state, { route: w.route, dist: d }, wide), onRails(state, { route: w.route, dist: d + 0.1 }, wide));
  return {
    // It swings the short way round, but never out over the edge of the board.
    at: { x: hold(p.x + Math.cos(ang) * far, wide ? H : W), y: hold(p.y + Math.sin(ang) * far, wide ? W : H) },
    h: Math.min(ease(t / 0.2), ease((1 - t) / 0.2)),
    ang: turnTowards(lies(lift.from), lies(lift.to), Infinity) * k + lies(lift.from) * (1 - k),
  };
}

/** Bring a machine's pose to this frame. With reduced motion it is already there. */
function settle(state: GameState, m: Machine, wide: boolean, dt: number): Pose {
  const pose = poseOf(m);
  const p = centre(m.cell, wide);
  const pivot = { x: p.x, y: p.y + PIVOT };
  if (m.key === 'crane') {
    const drop = state.shots.find((s) => s.by === m.id);
    const held = state.wagons.find((w) => w.lift?.by === m.id);
    if (held) {
      const { at, h } = carried(state, held, pivot, wide);
      return Object.assign(pose, { aim: bearing(pivot, at), reach: Math.hypot(at.x - pivot.x, at.y - pivot.y), h });
    }
    if (drop) {
      const from = starts.get(drop) ?? { ...pose };
      starts.set(drop, from);
      const t = dt === Infinity ? 1 : 1 - drop.fall / FALL_SECONDS;
      const w = state.wagons.find((o) => o.id === drop.targetId && !o.lift);
      const to = w ? onRails(state, w, wide) : place({ x: drop.tx, y: drop.ty }, wide);
      const k = ease(t / 0.55);
      pose.aim = from.aim + (turnTowards(from.aim, bearing(pivot, to), Infinity) - from.aim) * k;
      pose.reach = from.reach + (Math.hypot(to.x - pivot.x, to.y - pivot.y) - from.reach) * k;
      pose.h = t < 0.55 ? 1 : 1 - ((t - 0.55) / 0.45) ** 2;
      return pose;
    }
    // The jib comes in before it swings on to the next one.
    pose.reach += (JIB - pose.reach) * Math.min(1, dt * 12);
    pose.h += (1 - pose.h) * Math.min(1, dt * 7);
  }
  const want = placedAim(state, m, wide);
  if (want !== null) pose.aim = turnTowards(pose.aim, want, TURN_RATE * dt * (pose.reach > JIB * 1.6 ? 0.15 : 1));
  return pose;
}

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

type Marker = (p: Vec, rx: number, ry?: number) => Vec;

/** A machine's reach: a ring, and the rails it covers lit up inside it. */
function paintReach(c: CanvasRenderingContext2D, state: GameState, cell: Cell, range: number, wide: boolean, at: Marker, solid = false): void {
  const r = range * TILE;
  const p = at(centre(cell, wide), r + 6);
  c.beginPath();
  c.arc(p.x, p.y, r, 0, Math.PI * 2);
  if (!solid) {
    c.fillStyle = 'rgba(245,233,207,0.12)';
    c.fill();
  }
  c.strokeStyle = solid ? C.brass : C.cream;
  c.lineWidth = 2;
  c.setLineDash(solid ? [] : [8, 6]);
  c.stroke();
  c.setLineDash([]);
  if (solid) return;
  c.globalAlpha = 0.7;
  c.strokeStyle = C.brass;
  c.lineWidth = 5;
  c.lineCap = c.lineJoin = 'round';
  for (const { line } of stretches(state, cell, range, wide)) {
    c.beginPath();
    line.forEach((q, i) => (i ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y)));
    c.stroke();
  }
  c.globalAlpha = 1;
}

/** A coupling between two machines that help each other: brass where a lever names the pair. */
function drawLink(c: CanvasRenderingContext2D, a: Vec, b: Vec, strong: boolean): void {
  const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  const ang = Math.atan2(b.y - a.y, b.x - a.x);
  const half = strong ? 11 : 7;
  c.save();
  c.translate(mid.x, mid.y);
  c.rotate(ang);
  c.lineCap = 'round';
  for (const [colour, more] of [['#0b161b', 4], [strong ? C.brass : C.cream, 0]] as const) {
    c.strokeStyle = colour;
    c.fillStyle = colour;
    c.lineWidth = (strong ? 5 : 3) + more;
    c.beginPath();
    c.moveTo(-half, 0);
    c.lineTo(half, 0);
    c.stroke();
    if (strong) for (const x of [-half, half]) {
      c.beginPath();
      c.arc(x, 0, 4 + more / 2, 0, Math.PI * 2);
      c.fill();
    }
  }
  c.restore();
}

/** The stripe of a machine that Old hands has made better. */
function drawStripe(c: CanvasRenderingContext2D, p: Vec): void {
  for (const [colour, width] of [['#0b161b', 8], [C.brass, 4]] as const) {
    c.strokeStyle = colour;
    c.lineWidth = width;
    c.beginPath();
    c.arc(p.x, p.y, 23, Math.PI * 0.22, Math.PI * 0.78);
    c.stroke();
  }
}

/** The armed machine on the square under the mouse, or on the one picked. */
function paintGhost(c: CanvasRenderingContext2D, state: GameState, frame: Frame, at: Marker): void {
  const cell = frame.hover ?? state.selected;
  const key = shown(state);
  if (!key || !cell || !fieldOf(state.yard).canPlant(cell.col, cell.row) || machineAt(state, cell)) return;
  const ghost = { key, spec: null as SpecKey | null, level: 1 };
  paintReach(c, state, cell, statsOf(ghost, state.rules).range, frame.wide, at);
  // The first machine on a night turn brings the light, so show how far it falls.
  if (state.rules.lamp > 0 && state.machines.length === 0) {
    const box = lightBox(cell, frame.wide);
    at({ x: box.x + box.w / 2, y: box.y + box.h / 2 }, box.w / 2 + 2, box.h / 2 + 2);
    c.fillStyle = 'rgba(255,206,110,0.2)';
    c.beginPath();
    c.roundRect(box.x, box.y, box.w, box.h, 14);
    c.fill();
  }
  // What it would be coupled to, before it is paid for.
  for (const l of linksAt(state, cell, key)) {
    const [a, b] = [centre(l.a, frame.wide), centre(l.b, frame.wide)];
    at({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, 22);
    drawLink(c, a, b, l.strong);
  }
  const p = at(centre(cell, frame.wide), 56);
  c.globalAlpha = 0.6;
  drawMachineBase(c, ghost, p);
  drawMachineTop(c, ghost, p, -0.6);
  c.globalAlpha = 1;
}

/** What moves, in order: beams, caps, wagons, machines, bars, loads, blows, pops. */
function paintMoving(ctx: CanvasRenderingContext2D, state: GameState, reduced: boolean, frame: Frame, dt: number, scale: number): void {
  const { wide } = frame;
  const field = fieldOf(state.yard);
  /** Draw something that stays within `rx` by `ry` units of a point. */
  onStamp((x0, y0, x1, y1) => patches.mark(x0, y0, x1, y1));
  const at: Marker = (p, rx, ry = rx) => {
    const x = (p.x + BLEED) * scale;
    const y = (p.y + BLEED) * scale;
    patches.mark(x - rx * scale - 1, y - ry * scale - 1, x + rx * scale + 1, y + ry * scale + 1);
    return p;
  };
  /** The same for something lying along a line, `r` units to each side. */
  const along = (line: Vec[], r: number): void => {
    for (let i = 1; i < line.length; i += 1) {
      const [a, b] = [line[i - 1], line[i]];
      const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 14));
      for (let k = 0; k <= n; k += 1) at({ x: a.x + ((b.x - a.x) * k) / n, y: a.y + ((b.y - a.y) * k) / n }, r);
    }
  };
  /** A disc, as flat strips, so that its corners are left alone. */
  const round = (p: Vec, r: number): Vec => {
    for (let y = -r + 5; y < r; y += 10) at({ x: p.x, y: p.y + y }, Math.sqrt(Math.max(0, r * r - Math.max(0, Math.abs(y) - 5) ** 2)), 5);
    return p;
  };

  // Beams close where there is a wagon between them and it feels them.
  for (const m of state.machines) {
    if (m.key !== 'brake' || m.spec === 'sand') continue;
    const inside = inReach(state, m).filter((w) => !w.oiled);
    if (inside.length === 0) continue;
    for (const s of stretches(state, m.cell, reachOf(state, m), wide)) {
      const [a, b] = [s.at[0], s.at[s.at.length - 1]];
      if (!inside.some((w) => w.route === a.route && w.dist >= a.dist - 0.2 && w.dist <= b.dist + 0.2)) continue;
      along(s.line.filter((_, i) => i % 2 === 0 || i === s.line.length - 1), 19);
      beneath(ctx, coverAt(field, a), wide, () => drawBeams(ctx, s.line, 12.5, m.spec === 'clasp', otherRails(field, a.route, wide)));
    }
  }
  for (const cap of state.caps) {
    const p = onRails(state, cap, wide);
    drawCap(ctx, p, bearing(p, onRails(state, { route: cap.route, dist: cap.dist + 0.1 }, wide)), scale);
    hide(ctx, coverAt(field, cap), wide, p, 13);
  }
  if (field.routes.length > 1) {
    const next = nextRoute(state);
    const parts = field.parting();
    field.routes.forEach((_, route) => {
      const dist = parts.length > 0 ? parts[route].dist + 1 : 0.6;
      const p = at(onRails(state, { route, dist }, wide), 13);
      paintSignal(ctx, p, bearing(p, onRails(state, { route, dist: dist + 0.1 }, wide)), route === next);
    });
  }

  const tipped = state.marks.filter((m) => m.kind === 'derail' && m.age < 0.35);
  const spot = new Map<number, Vec>();
  // Further along goes on top: at a bridge that is the wagon on it.
  const rolling = state.wagons.filter((w) => !w.lift).sort((a, b) => a.dist - b.dist);
  for (const w of rolling) {
    const p = onRails(state, w, wide);
    spot.set(w.id, p);
    let ang = bearing(p, onRails(state, { route: w.route, dist: w.dist + 0.1 }, wide));
    const half = halfLength(w.key);
    const nose = { x: Math.cos(ang) * half, y: Math.sin(ang) * half };
    const over = coverAt(field, w);
    if (over.some((box) => buried(p, Math.abs(nose.x) + 26, Math.abs(nose.y) + 26, place(box.a, wide), place(box.b, wide)))) continue;
    if (!reduced && tipped.length > 0) {
      const q = field.pointAt(w);
      const hit = tipped.find((m) => Math.hypot(m.x - q.x, m.y - q.y) < 22);
      if (hit) ang += 0.3 * Math.sin((hit.age / 0.35) * Math.PI);
    }
    drawWagon(ctx, w.key, p, ang, w.golden, scale);
    if (w.heat > 0.01 * w.maxHp) drawHeat(ctx, at(p, half + 12), half, ang, reduced ? 0 : state.elapsed + w.id);
    hide(ctx, over, wide, p, Math.abs(nose.x) + 30, Math.abs(nose.y) + 30);
  }

  const cranes: { m: Machine; pose: Pose }[] = [];
  for (const m of state.machines) {
    const pose = settle(state, m, wide, dt);
    if (m.key === 'crane') {
      cranes.push({ m, pose });
      continue;
    }
    const stats = statsOf(m, state.rules);
    const kick = reduced || stats.rate === 0 || m.cooldown === 0 ? 0 : Math.max(0, 1 - (1 / (stats.rate * pace(state, m)) - m.cooldown) / 0.16);
    drawMachineTop(ctx, m, centre(m.cell, wide), pose.aim, scale, kick);
  }

  const hills = hillBoxes(field);
  const hurt = rolling.filter((w) => w.hp > 0 && w.hp < w.maxHp && !hills.some((box) => within(field.pointAt(w), box))).sort((a, b) => b.dist - a.dist);
  const lifts = stackBars(hurt.map((w) => spot.get(w.id) as Vec));
  hurt.forEach((w, i) => {
    const p = spot.get(w.id) as Vec;
    const y = p.y - lifts[i];
    drawHealth(ctx, { x: p.x, y }, w.hp / w.maxHp, scale);
  });

  // Lifted wagons and jibs pass over everything on the ground.
  for (const { m, pose } of cranes) {
    const p = centre(m.cell, wide);
    const tip = { x: p.x + Math.cos(pose.aim) * pose.reach, y: p.y + PIVOT + Math.sin(pose.aim) * pose.reach };
    if (!atRest(pose)) {
      along([{ x: p.x - Math.cos(pose.aim) * 12, y: p.y - Math.sin(pose.aim) * 12 }, p], 20);
      along([p, { x: tip.x + 14, y: tip.y + 14 }], 24);
      at({ x: tip.x + 9, y: tip.y + 9 }, 29);
    }
    const held = state.wagons.find((w) => w.lift?.by === m.id);
    if (held) {
      const { at: hang, h, ang } = carried(state, held, { x: p.x, y: p.y + PIVOT }, wide);
      const size = 1 + 0.16 * h;
      at(hang, halfLength(held.key) * size + 34);
      ctx.save();
      ctx.globalAlpha = 0.5;
      ctx.translate(hang.x + 16 * h, hang.y + 16 * h);
      ctx.rotate(ang);
      ctx.fillStyle = C.shadow;
      ctx.fillRect(-halfLength(held.key), -11, halfLength(held.key) * 2, 22);
      ctx.restore();
      ctx.save();
      ctx.translate(hang.x, hang.y);
      ctx.scale(size, size);
      drawWagon(ctx, held.key, { x: 0, y: 0 }, ang, held.golden);
      ctx.restore();
    }
    drawCrane(ctx, m.spec, p, pose.aim, pose.reach, pose.h, scale);
  }

  // Over the jibs, so that a crane never hides the lamp it carries.
  const bearer = state.rules.lamp > 0 ? lampBearer(state) : undefined;
  if (bearer) {
    const p = centre(bearer.cell, wide);
    at({ x: p.x + 17, y: p.y - 17 }, 9);
    drawLamp(ctx, p);
  }

  if (state.showRanges) for (const m of state.machines) paintReach(ctx, state, m.cell, reachOf(state, m), wide, at);
  const picked = state.inspecting === null ? undefined : machineById(state, state.inspecting);
  if (picked) {
    const p = at(centre(picked.cell, wide), 30);
    ctx.strokeStyle = C.cream;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(p.x - 26, p.y - 26, 52, 52, 9);
    ctx.stroke();
    paintReach(ctx, state, picked.cell, reachOf(state, picked), wide, at);
    if (frame.nextRange) paintReach(ctx, state, picked.cell, frame.nextRange, wide, at, true);
  }
  paintGhost(ctx, state, frame, at);

  for (const s of state.shots) {
    if (s.kind === 'crane') continue;
    const to = place({ x: s.tx, y: s.ty }, wide);
    drawShot(ctx, { ...s, ...at(place(s, wide), 18), tx: to.x, ty: to.y });
  }
  // A load whose crane was scrapped still comes down.
  for (const s of state.shots) if (s.kind === 'crane' && !machineById(state, s.by)) drawLoad(ctx, s.spec, at(place({ x: s.tx, y: s.ty }, wide), 40), s.fall / FALL_SECONDS);
  for (const m of state.marks) if (m.kind !== 'leak') drawMark(ctx, round(place(m, wide), spread(m)), m, reduced);
  if (state.marks.some((m) => m.kind === 'leak' && m.age < 0.14)) {
    const shed = at(place(field.sheds, wide), 32);
    ctx.fillStyle = 'rgba(255,246,220,0.65)';
    ctx.fillRect(shed.x - 30, shed.y - 30, 60, 60);
  }
  if (state.elapsed < state.haltUntil) for (const [, p] of spot) drawStop(ctx, at({ x: p.x, y: p.y - 24 }, 16), 1);
  for (const p of state.pops) {
    // The rules let a pop drift in their own frame; on the turned board that is
    // sideways, so take it back to where it began and let it rise up the screen.
    const risen = 22 * (1.1 - p.life);
    const from = place({ x: p.x, y: p.y + risen }, wide);
    drawPop(ctx, { ...p, ...at({ x: from.x, y: from.y - risen }, 30, 18) });
  }
}

/** What the picture depends on between waves, when nothing moves by itself. */
const restKey = (state: GameState, frame: Frame): string =>
  [state.wave, state.inspecting, state.machines.map((m) => m.aim).join(), shown(state), state.showRanges, state.condition, state.caps.length, frame.nextRange,
    frame.hover?.col, frame.hover?.row, state.selected?.col, state.selected?.row, state.brass >= 0 && armed(state)].join('|');
let lastRest = '';

/** Draw one frame. `reduced` drops everything that only moves for show. */
export function render(ctx: CanvasRenderingContext2D, state: GameState, reduced: boolean, frame: Frame): void {
  const dt = reduced ? Infinity : Math.max(0, Math.min(0.1, state.elapsed - clock));
  clock = state.elapsed;
  const run = `${state.yard}|${state.run}`;
  if (run !== lastRun) poses.clear();
  lastRun = run;
  const { width: w, height: h } = ctx.canvas;
  const fresh = readyStill(state, frame, w, h);
  // A quiet yard between waves is not painted again until something changes.
  const moving = state.phase === 'wave' || state.pops.length > 0 || state.marks.length > 0 || [...poses.values()].some((p) => !atRest(p));
  const rest = moving ? '' : restKey(state, frame);
  if (!fresh && !moving && rest === lastRest) return;
  lastRest = rest;

  const picture = still as HTMLCanvasElement;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = false;
  if (fresh) ctx.drawImage(picture, 0, 0);
  else patches.drain((x, y, pw, ph) => ctx.drawImage(picture, x, y, pw, ph, x, y, pw, ph));
  ctx.imageSmoothingEnabled = true;
  const scale = w / frame.lw;
  ctx.setTransform(scale, 0, 0, h / frame.lh, BLEED * scale, BLEED * scale);
  paintMoving(ctx, state, reduced, frame, dt, scale);
}
