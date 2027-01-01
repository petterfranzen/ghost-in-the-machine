// Draws the yard. The ground, the plots, the track and the sheds never change
// between frames and the machines' bases only when you build, so they are kept as
// one still picture. A frame puts that picture back over the patches the last
// frame drew on, then draws what moves.

import { LAMP_REACH, SHED_CONDITION, cellCentre } from './config.ts';
import { H, TILE, W, fieldOf } from './field.ts';
import { shown } from './input.ts';
import { drawHeat, drawHurry, drawJaws, drawMark, drawStop, puffs, spread } from './fx.ts';
import { C, lampFor, paintGround, paintHill, paintPlot, paintShedLamp, paintSheds, paintSignal, paintTrack } from './paint.ts';
import {
  drawBadge, drawBeams, drawBrakeRods, drawCap, drawCrane, drawFlash, drawHealth, drawLamp, drawLoad, drawMachineBase, drawMachineTop, drawPop, drawSand, drawShot, drawWagon, halfLength, JIB, PIVOT,
} from './sprites.ts';
import { Glide, MOVE, Works, easeOut, falling, part } from './motion.ts';
import { WORKING, WORK_ROOM, drawWorkBase, drawWorkTop } from './works.ts';
import { bleed, DRIVE, knock, knocks, press, stroke } from './punch.ts';
import { Patches, onStamp } from './stamps.ts';
import { POP_FONT, drawLink, drawStripe } from './sprites.ts';
import { linksAt, reachOf, standing } from './pairs.ts';
import { VETERAN } from './rules.ts';
import { costOf, dealFor, dealSeed, lampBearer, machineAt, machineById, nextWave, statsOf } from './state.ts';
import { FALL_SECONDS, LIFT_SECONDS, caught, hurries, inReach, pace, pickTargets } from './update.ts';
import { BLEED, place, railPoint } from './view.ts';
import { planWave } from './waves.ts';
import type { Lost } from './punch.ts';
import type { Field } from './field.ts';
import type { GameState } from './state.ts';
import type { Work } from './motion.ts';
import type { Cell, Machine, Mark, Place, Shot, SpecKey, Vec, Wagon } from './types.ts';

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

/** What hurries a machine only for a while, and so is shown while it does. */
const FLEETING = new Set(['rush', 'head', 'hold']);

/** How fast a machine swings round, in radians a second. */
const TURN_RATE = 8;

/** What a machine was doing on the last frame, kept by its id. */
interface Pose {
  aim: number;
  /** How far out a crane's hook hangs, and how high its load. */
  reach: number;
  h: number;
  /** A brake's beams, a stretch of rail each: how far shut, how hard they have just
   *  bitten, and the wagons between them. */
  grips: { shut: number; nip: number; ids: number[] }[];
}
const poses = new Map<number, Pose>();
/** What each wagon's bar still shows of strength it has just lost. */
const losses = new Map<number, Lost>();
/** Machines on their way up, or down, by the clock on the wall: a yard may be built in
 *  while it is paused, and half a second is half a second at double speed too. */
const works = new Works<Machine>();
/** The rings that show how far machines reach. */
const rings = new Glide();
/** Each wagon as it was last drawn, and how long ago it was stopped. */
interface Seen { w: Wagon; p: Vec; ang: number; held: boolean; stopped: number }
const seen = new Map<number, Seen>();
/** Wagons rolling on into the sheds, and which way each wreck was going. */
const arriving: { w: Wagon; p: Vec; ang: number; age: number }[] = [];
const heading = new WeakMap<Mark, Vec | null>();
let wall = 0;
let clock = 0;
let lastRun = '';

// ---- the still picture

let ground: HTMLCanvasElement | null = null;
let still: HTMLCanvasElement | null = null;
let groundKey = '';
let stillKey = '';
/** The still picture as it was before its last change, and how far the change has come. */
let before: HTMLCanvasElement | null = null;
let fade = 1;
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

const isVeteran = (state: GameState, m: Machine): boolean => state.rules.veteran > 0 && m.wrecks >= VETERAN;

/** What a brake has on the rails it covers, `k` of the way out from its middle. */
function paintOnRails(c: CanvasRenderingContext2D, state: GameState, field: Field, m: Machine, wide: boolean, k: number, mark?: (line: Vec[]) => void): void {
  if (m.key !== 'brake' || k <= 0) return;
  for (const s of stretches(state, m.cell, reachOf(state, m), wide)) {
    const cut = Math.round((s.line.length / 2) * (1 - k));
    const line = cut > 0 ? s.line.slice(cut, s.line.length - cut) : s.line;
    if (line.length < 2) continue;
    mark?.(line);
    beneath(c, coverAt(field, s.at[0]), wide, () => (m.spec === 'sand' ? drawSand(c, line) : drawBeams(c, line, 15.5, m.spec === 'clasp', otherRails(field, s.at[0].route, wide))));
  }
}

/** Keep the still picture as it is on the screen now, for the next one to come up over. */
function keepStill(w: number, h: number): void {
  const old = still as HTMLCanvasElement;
  if (!before || before.width !== w || before.height !== h) {
    before = document.createElement('canvas');
    before.width = w;
    before.height = h;
    fade = 1;
  }
  const c = before.getContext('2d', { alpha: false }) as CanvasRenderingContext2D;
  c.globalAlpha = easeOut(fade);
  c.drawImage(old, 0, 0);
  c.globalAlpha = 1;
  fade = 0;
}

/** Bring the still picture up to date. True when it had to be painted again. Machines
 *  that are being worked on are left out of it. With `soft` it comes up over the old one. */
function readyStill(state: GameState, frame: Frame, w: number, h: number, soft: boolean): boolean {
  const { wide } = frame;
  const field = fieldOf(state.yard);
  const size = `${state.yard}|${wide}|${w}|${h}`;
  const lit = armed(state) ? 'all' : state.selected ? `${state.selected.col},${state.selected.row}` : '';
  const lamp = lampFor(state.condition / SHED_CONDITION);
  const ready = state.machines.filter((m) => !works.busy(m.id));
  const built = `${size}|${lit}|${lamp}|${state.machines.map((m) => `${m.spec ?? m.key}${m.cell.col},${m.cell.row}:${m.level}${m.aim}${works.busy(m.id)}`).join(' ')}|${state.rules.lamp > 0}`;
  if (built === stillKey) return false;
  if (soft && still && size === groundKey) keepStill(w, h);
  else fade = 1;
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
  const raised = (cell: Cell): boolean => works.going.some((k) => k.kind === 'raise' && k.m.cell.col === cell.col && k.m.cell.row === cell.row);
  // Sand first: beams may lie over it.
  for (const sand of [true, false]) for (const m of state.machines) if ((m.spec === 'sand') === sand && !raised(m.cell)) paintOnRails(c, state, field, m, wide, 1);
  for (const m of ready) {
    drawMachineBase(c, m, centre(m.cell, wide));
    if (m.aim) drawBadge(c, m.aim, centre(m.cell, wide));
    if (isVeteran(state, m)) drawStripe(c, centre(m.cell, wide));
  }
  for (const l of standing(state)) if (!raised(l.a) && !raised(l.b)) drawLink(c, centre(l.a, wide), centre(l.b, wide), l.strong);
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
const atRest = (p: Pose): boolean => Math.abs(p.reach - JIB) < 0.4 && p.h > 0.98 && p.grips.every((g) => g.shut === 0);

const poseOf = (m: Machine): Pose => {
  let pose = poses.get(m.id);
  if (!pose) poses.set(m.id, (pose = { aim: m.key === 'crane' ? -0.6 : 0, reach: JIB, h: 1, grips: [] }));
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
    // The weight lies a moment where it fell.
    if (dt !== Infinity && state.marks.some((k) => k.by === m.id && k.kind === 'thud' && k.age < (m.spec === 'ball' ? 0.14 : 0.08))) return Object.assign(pose, { h: 0 });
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

const pickedMachine = (state: GameState): Machine | undefined => (state.inspecting === null ? undefined : machineById(state, state.inspecting));

/** The square the machine in hand would go on, if it can. */
function ghostCell(state: GameState, frame: Frame): Cell | null {
  const cell = frame.hover ?? state.selected;
  return shown(state) && cell && fieldOf(state.yard).canPlant(cell.col, cell.row) && !machineAt(state, cell) ? cell : null;
}

/** Every ring that should be showing, by what it is for and where: how far it reaches. */
function reaches(state: GameState, frame: Frame): Map<string, number> {
  const want = new Map<string, number>();
  const on = (kind: string, cell: Cell, range: number): unknown => want.set(`${kind},${cell.col},${cell.row}`, range);
  if (state.showRanges) for (const m of state.machines) on('all', m.cell, reachOf(state, m));
  const picked = pickedMachine(state);
  if (picked) on('all', picked.cell, reachOf(state, picked));
  if (picked && frame.nextRange) on('next', picked.cell, frame.nextRange);
  const cell = ghostCell(state, frame);
  const key = shown(state);
  if (cell && key) on('all', cell, statsOf({ key, spec: null, level: 1 }, state.rules).range);
  return want;
}

/** A machine's reach: a ring, and the rails it covers lit up inside it. It opens out
 *  as it comes: `show` is how far it has got. */
function paintReach(c: CanvasRenderingContext2D, state: GameState, cell: Cell, ring: number, range: number, wide: boolean, at: Marker, show: number, solid: boolean): void {
  const r = ring * TILE * (0.8 + 0.2 * show);
  // The lit rails go all the way out at once, also while the ring is smaller than that.
  const p = at(centre(cell, wide), Math.max(r, solid ? 0 : range * TILE) + 6);
  c.globalAlpha = show;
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
  c.globalAlpha = 0.7 * show;
  if (solid) return void (c.globalAlpha = 1);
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

/** The armed machine on the square under the mouse, or on the one picked. */
function paintGhost(c: CanvasRenderingContext2D, state: GameState, frame: Frame, at: Marker): void {
  const cell = ghostCell(state, frame);
  const key = shown(state);
  if (!key || !cell) return;
  const ghost = { key, spec: null as SpecKey | null, level: 1 };
  // The first machine on a night shift brings the light, so show how far it falls.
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
function paintMoving(ctx: CanvasRenderingContext2D, state: GameState, reduced: boolean, frame: Frame, dt: number, passed: number, scale: number): void {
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

  // Machines on their way up or down: first what lies on the ground.
  const busy = new Map<number, Work<Machine>>();
  for (const k of works.going) {
    if (k.kind !== 'gone') busy.set(k.id, k);
    const p = at(centre(k.m.cell, wide), WORK_ROOM);
    if (k.kind === 'raise') paintOnRails(ctx, state, field, k.m, wide, easeOut(part(k.age, 0.22, 0.44)), (line) => along(line.filter((_, i) => i % 2 === 0 || i === line.length - 1), 20));
    drawWorkBase(ctx, k, p, isVeteran(state, k.m));
    if (k.kind === 'raise' && k.age > WORKING) for (const l of standing(state)) {
      if (![l.a, l.b].some((c) => c.col === k.m.cell.col && c.row === k.m.cell.row)) continue;
      const [a, b] = [centre(l.a, wide), centre(l.b, wide)];
      at({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, 22);
      drawLink(ctx, a, b, l.strong);
    }
  }

  // The one blow each wagon is showing just now. Only so many wagons are drawn out of
  // the ordinary in a frame, so that a crowd stays smooth and readable.
  const struck = reduced ? new Map<number, never>() : knocks(state.marks);
  let spare = 6;
  const live = state.marks.filter((m) => m.age < 0.4).length;
  const room = live > 24 ? 0.35 : live > 12 ? 0.55 : 1;

  // Beams close where there is a wagon between them and it feels them.
  for (const m of state.machines) {
    if (m.key !== 'brake' || m.spec === 'sand' || busy.get(m.id)?.kind === 'raise') continue;
    const inside = state.phase === 'wave' ? inReach(state, m).filter((w) => !w.oiled && w.key !== 'mail') : [];
    const pose = poseOf(m);
    for (const [i, s] of stretches(state, m.cell, reachOf(state, m), wide).entries()) {
      const [a, b] = [s.at[0], s.at[s.at.length - 1]];
      const ids = inside.filter((w) => w.route === a.route && w.dist >= a.dist - 0.2 && w.dist <= b.dist + 0.2).map((w) => w.id);
      const grip = (pose.grips[i] ??= { shut: 0, nip: 0, ids: [] });
      grip.nip = ids.some((id) => !grip.ids.includes(id)) && !reduced ? 1 : Math.max(0, grip.nip - dt / 0.2);
      grip.ids = ids;
      grip.shut = ids.length > 0 ? Math.min(1, grip.shut + dt / 0.09) : Math.max(0, grip.shut - dt / 0.16);
      if (grip.shut === 0) continue;
      along(s.line.filter((_, i) => i % 2 === 0 || i === s.line.length - 1), 19);
      beneath(ctx, coverAt(field, a), wide, () => drawBeams(ctx, s.line, 15.5 - 3 * grip.shut - 2.2 * grip.nip, m.spec === 'clasp', otherRails(field, a.route, wide)));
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

  const spot = new Map<number, Vec>();
  const angles = new Map<number, number>();
  const dragged: { p: Vec; rail: number; half: number; much: number; id: number; sand: boolean }[] = [];
  const beamed = new Set(state.machines.flatMap((m) => (m.key === 'brake' ? poseOf(m).grips.flatMap((g) => g.ids) : [])));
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
    const rail = ang;
    angles.set(w.id, rail);
    // What a blow does to it: a shove away from where it came, a lean, a wagon pressed
    // down by a weight or thrown up by a cap. The rules know nothing of it.
    const q = { ...p };
    let size = 1;
    let lit = false;
    const blow = struck.get(w.id);
    if (blow) {
      const { mark: m, hit } = blow;
      const how = hit.glance ? 0.1 : 0.35 + 0.65 * hit.power;
      const back = knock(m.age) * how * (w.key === 'loco' ? 0.6 : 1);
      if (m.kind === 'thud' || m.kind === 'set') size -= 0.17 * how * press(m.age);
      else if (m.from) {
        const way = m.kind === 'bang' && Math.hypot(m.x - field.pointAt(w).x, m.y - field.pointAt(w).y) < 6 ? rail + (w.id % 2 ? 1.57 : -1.57) : bearing(place(m.from, wide), p);
        q.x += Math.cos(way) * 7 * back;
        q.y += Math.sin(way) * 7 * back;
        if (m.kind === 'bang') size += (m.look === 'charge' ? 0.2 : 0.11) * how * press(m.age);
      }
      if (m.kind === 'derail' && !hit.glance) ang += (0.2 + 0.2 * hit.power) * Math.sin(Math.min(1, m.age / 0.34) * Math.PI);
      else if (hit.power > 0.5) ang += (w.id % 2 ? 0.16 : -0.16) * back;
      lit = m.age < 0.07 && (hit.cracked || hit.power > 0.55);
    }
    // Stopped short, it runs on a little and is pulled back.
    const held = state.elapsed < w.heldUntil || state.elapsed < state.haltUntil;
    const last = seen.get(w.id);
    const stopped = held ? (last?.held ? last.stopped + dt : 0) : 9;
    if (held && !reduced && stopped < 0.4) {
      const run = (w.key === 'loco' ? 4 : 6) * Math.exp(-8 * stopped) * Math.sin(stopped * 24);
      q.x += Math.cos(rail) * run;
      q.y += Math.sin(rail) * run;
    }
    seen.set(w.id, { w, p, ang: rail, held, stopped });
    const special = (Math.abs(size - 1) > 0.015 || lit) && spare > 0;
    if (special) spare -= 1;
    // Sparks off the wheels while beams drag on it, a plume where it ploughs through sand.
    if (!reduced && w.slow < 0.97 && dragged.length < 10 && !(state.elapsed < w.heldUntil)) dragged.push({ p, rail, half, much: 1 - w.slow, id: w.id, sand: !beamed.has(w.id) });
    // A ghost wagon is faint until a brake has it: then it can be hit, and looks it.
    if (w.key === 'ghost' && !caught(state, w)) ctx.globalAlpha = 0.5;
    if (special) {
      at(q, half * size + 16);
      ctx.save();
      ctx.translate(q.x, q.y);
      ctx.scale(size, size);
      drawWagon(ctx, w.key, { x: 0, y: 0 }, ang, w.golden);
      ctx.restore();
      if (lit) drawFlash(ctx, w.key, q, ang, size);
    } else drawWagon(ctx, w.key, q, ang, w.golden, scale);
    ctx.globalAlpha = 1;
    if (state.elapsed < w.heldUntil) {
      const shut = reduced ? undefined : state.marks.find((m) => m.look === 'clasp' && m.age < 0.1 && m.hits.some((h) => h.id === w.id));
      drawJaws(ctx, at(p, half + 24), half, rail, shut ? 1 - shut.age / 0.1 : 0);
    }
    if (w.heat > 0.01 * w.maxHp) drawHeat(ctx, at(p, half + 12), half, ang, reduced ? 0 : state.elapsed + w.id);
    hide(ctx, over, wide, p, Math.abs(nose.x) + 30, Math.abs(nose.y) + 30);
  }

  // One that got through rolls on into the dark of the shed.
  for (const a of arriving) {
    const k = part(a.age, 0, MOVE);
    const on = 26 * easeOut(k);
    const p = at({ x: a.p.x + Math.cos(a.ang) * on, y: a.p.y + Math.sin(a.ang) * on }, halfLength(a.w.key) + 16);
    if (k < 1) {
      ctx.save();
      ctx.globalAlpha = 1 - falling(k);
      ctx.translate(p.x, p.y);
      ctx.scale(1 - 0.3 * k, 1 - 0.3 * k);
      drawWagon(ctx, a.w.key, { x: 0, y: 0 }, a.ang, a.w.golden);
      ctx.restore();
    }
    if (a.age > 0.1) puffs(ctx, at(a.p, 44), a.age - 0.1, 0.32, 7, 30, a.w.key === 'loco' ? 10 : 7, '#EBD9B4', a.w.id);
  }

  if (dragged.length > 0) {
    // Each kind in two strokes, a dark one and a bright one.
    ctx.lineCap = 'round';
    for (const [colour, width, sand] of [['rgba(20,37,45,0.55)', 4, false], ['#FFF0B8', 2, false], ['rgba(96,70,38,0.4)', 9, true], ['#F3E2B6', 6, true]] as const) {
      ctx.strokeStyle = colour;
      ctx.lineWidth = width;
      ctx.beginPath();
      for (const { p, rail, half, much, id, sand: ploughs } of dragged) {
        if (ploughs !== sand) continue;
        const [cx, sy] = [Math.cos(rail), Math.sin(rail)];
        if (colour[0] === 'r') at(p, half + 30);
        for (const side of [-9, 9]) {
          const beat = (state.elapsed * 7 + id * 0.37 + (side > 0 ? 0.5 : 0)) % 1;
          const from = -half - 2 - 6 * beat;
          const to = from - (4 + 18 * much) * (1 - beat);
          ctx.moveTo(p.x + cx * from - sy * side, p.y + sy * from + cx * side);
          ctx.lineTo(p.x + cx * to - sy * side, p.y + sy * to + cx * side);
        }
      }
      ctx.stroke();
    }
  }

  const cranes: { m: Machine; pose: Pose }[] = [];
  for (const m of state.machines) {
    const pose = settle(state, m, wide, dt);
    if (busy.has(m.id)) continue;
    if (m.key === 'crane') {
      cranes.push({ m, pose });
      continue;
    }
    const stats = statsOf(m, state.rules);
    if (m.key === 'brake') {
      const tight = pose.grips.reduce((most, g) => Math.max(most, g.shut - 0.35 * g.nip), 0);
      if (m.spec !== 'sand' && tight > 0) drawBrakeRods(ctx, m.spec, at(centre(m.cell, wide), 25), tight);
      continue;
    }
    const push = reduced || stats.rate === 0 ? 0 : stroke(m.cooldown, 1 / (stats.rate * pace(state, m)));
    // A twin slings from one side and then the other.
    const sway = m.spec === 'twin' && push > 0 ? ((m.turns % 2 ? 0.3 : -0.3) * push) / DRIVE : 0;
    drawMachineTop(ctx, m, centre(m.cell, wide), pose.aim, scale, push, sway);
  }

  for (const k of works.going) if (k.m.key !== 'crane') drawWorkTop(ctx, k, centre(k.m.cell, wide), poses.get(k.id)?.aim ?? -0.6);

  for (const id of losses.keys()) if (!state.wagons.some((w) => w.id === id)) losses.delete(id);
  for (const w of state.wagons) {
    const share = Math.max(0, w.hp / w.maxHp);
    const was = losses.get(w.id) ?? { from: share, held: 0 };
    // With reduced motion the lost piece shows a moment too, then is gone at once.
    losses.set(w.id, bleed(was, share, was.held > 0 ? passed : dt));
  }
  const hills = hillBoxes(field);
  const hurt = rolling.filter((w) => w.hp > 0 && w.hp < w.maxHp && !hills.some((box) => within(field.pointAt(w), box))).sort((a, b) => b.dist - a.dist);
  const lifts = stackBars(hurt.map((w) => spot.get(w.id) as Vec));
  hurt.forEach((w, i) => {
    const p = spot.get(w.id) as Vec;
    const y = p.y - lifts[i];
    drawHealth(ctx, { x: p.x, y }, w.hp / w.maxHp, scale, losses.get(w.id)?.from);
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

  for (const k of works.going) if (k.m.key === 'crane') drawWorkTop(ctx, k, centre(k.m.cell, wide), poses.get(k.id)?.aim ?? -0.6);

  // A lever that hurries a machine for a while shows for as long as it does.
  if (state.phase === 'wave') for (const m of state.machines) {
    if (m.key !== 'brake' && hurries(state, m).some(([rule]) => FLEETING.has(rule))) drawHurry(ctx, at(centre(m.cell, wide), 34), reduced ? 0 : state.elapsed + m.id);
  }

  // Over the jibs, so that a crane never hides the lamp it carries.
  const bearer = state.rules.lamp > 0 ? lampBearer(state) : undefined;
  if (bearer) {
    const p = centre(bearer.cell, wide);
    at({ x: p.x + 17, y: p.y - 17 }, 9);
    drawLamp(ctx, p);
  }

  const picked = pickedMachine(state);
  if (picked) {
    const p = at(centre(picked.cell, wide), 30);
    ctx.strokeStyle = C.cream;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(p.x - 26, p.y - 26, 52, 52, 9);
    ctx.stroke();
  }
  for (const { key, v, to, show } of rings.all()) {
    const [kind, col, row] = key.split(',');
    paintReach(ctx, state, { col: +col, row: +row }, v, to, wide, at, show, kind === 'next');
  }
  paintGhost(ctx, state, frame, at);

  for (const s of state.shots) {
    if (s.kind === 'crane') continue;
    const to = place({ x: s.tx, y: s.ty }, wide);
    drawShot(ctx, { ...s, ...at(place(s, wide), 18), tx: to.x, ty: to.y });
  }
  // A load whose crane was scrapped still comes down.
  for (const s of state.shots) if (s.kind === 'crane' && !machineById(state, s.by)) drawLoad(ctx, s.spec, at(place({ x: s.tx, y: s.ty }, wide), 40), s.fall / FALL_SECONDS);
  for (const m of state.marks) {
    if (m.kind === 'leak' || m.age > 0.6) continue;
    const p = place(m, wide);
    // Raising a machine makes its own dust, when its slate lands.
    if (m.kind === 'build' && works.going.some((k) => Math.hypot(centre(k.m.cell, wide).x - p.x, centre(k.m.cell, wide).y - p.y) < 4)) continue;
    const way = m.from && Math.hypot(m.from.x - m.x, m.from.y - m.y) > 1 ? bearing(place(m.from, wide), p) : undefined;
    drawMark(ctx, round(p, spread(m)), m, reduced, { way, rail: m.hits[0] && angles.get(m.hits[0].id), room, rolling: heading.get(m) ?? undefined });
  }
  if (state.marks.some((m) => m.kind === 'leak' && m.age < 0.14)) {
    const shed = at(place(field.sheds, wide), 32);
    ctx.fillStyle = 'rgba(255,246,220,0.65)';
    ctx.fillRect(shed.x - 30, shed.y - 30, 60, 60);
  }
  if (state.elapsed < state.haltUntil) for (const [, p] of spot) drawStop(ctx, at({ x: p.x, y: p.y - 24 }, 16), 1);
  for (const p of state.pops) {
    if (p.name) {
      ctx.font = POP_FONT;
      const half = ctx.measureText(p.text).width / 2 + 6;
      const q = place(p, wide);
      drawPop(ctx, { ...p, ...at({ x: Math.max(half - BLEED, Math.min((wide ? H : W) + BLEED - half, q.x)), y: Math.max(16, q.y - 30) }, half, 18) });
      continue;
    }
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
/** Was the whole board painted on the last frame, and not only the patches drawn on? */
let whole = false;

/** See which wagons are gone since the last frame: those that reached the sheds roll
 *  on in, and what is left of a wreck goes the way it was going. */
function followWagons(state: GameState, wide: boolean, reduced: boolean, passed: number): void {
  for (let i = arriving.length - 1; i >= 0; i -= 1) if ((arriving[i].age += passed) > 0.45) arriving.splice(i, 1);
  for (const m of state.marks) {
    if (m.kind !== 'wreck' || reduced || heading.has(m)) continue;
    const p = place(m, wide);
    const was = [...seen.values()].find((s) => s.w.key === m.wagon && Math.hypot(s.p.x - p.x, s.p.y - p.y) < 20 && !state.wagons.includes(s.w));
    heading.set(m, was && !was.held ? { x: Math.cos(was.ang), y: Math.sin(was.ang) } : null);
  }
  const routes = fieldOf(state.yard).routes;
  const through = state.marks.some((m) => m.kind === 'leak' && m.age < 0.12);
  for (const [id, s] of seen) {
    if (state.wagons.some((w) => w.id === id)) continue;
    seen.delete(id);
    if (!reduced && through && s.w.hp > 0 && s.w.dist >= routes[s.w.route].length - 0.3 && arriving.length < 6) arriving.push({ ...s, age: 0 });
  }
}

/** Draw one frame. `reduced` drops everything that only moves for show. */
export function render(ctx: CanvasRenderingContext2D, state: GameState, reduced: boolean, frame: Frame, now = performance.now()): void {
  const passed = Math.max(0, Math.min(0.1, state.elapsed - clock));
  const dt = reduced ? Infinity : passed;
  clock = state.elapsed;
  // Real time, but a late frame is never made up for with a jump.
  const tick = Math.max(0, Math.min(0.05, (now - wall) / 1000));
  wall = now;
  const run = `${state.yard}|${state.run}`;
  const plans = state.machines.map((m) => ({ id: m.id, look: m.spec ?? m.key, level: m.level, m }));
  const other = run !== lastRun;
  if (other) {
    poses.clear();
    losses.clear();
    seen.clear();
    arriving.length = 0;
    rings.clear();
  }
  lastRun = run;
  if (other || reduced) works.adopt(plans);
  else works.follow(plans, tick);
  rings.step(reaches(state, frame), reduced ? Infinity : tick);
  followWagons(state, frame.wide, reduced, passed);
  const { width: w, height: h } = ctx.canvas;
  fade = Math.min(1, fade + tick / MOVE);
  // Finished work joins the still picture once that has stopped changing. It looks the
  // same there as it does here, so it goes straight in.
  const joins = works.done && fade === 1;
  if (joins) works.clear();
  const fresh = readyStill(state, frame, w, h, !joins && !other && !reduced);
  // A quiet yard between waves is not painted again until something changes.
  const moving = state.phase === 'wave' || state.pops.length > 0 || state.marks.length > 0 || works.going.length > 0 || arriving.length > 0 || fade < 1 || !rings.still
    || [...poses.values()].some((p) => !atRest(p));
  const rest = moving ? '' : restKey(state, frame);
  if (!fresh && !moving && rest === lastRest) return;
  lastRest = rest;

  const picture = still as HTMLCanvasElement;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = false;
  if (fade < 1) {
    ctx.drawImage(before as HTMLCanvasElement, 0, 0);
    ctx.globalAlpha = easeOut(fade);
    ctx.drawImage(picture, 0, 0);
    ctx.globalAlpha = 1;
    whole = true;
  } else if (fresh || whole) {
    ctx.drawImage(picture, 0, 0);
    patches = new Patches(w, h);
    whole = false;
  } else patches.drain((x, y, pw, ph) => ctx.drawImage(picture, x, y, pw, ph, x, y, pw, ph));
  ctx.imageSmoothingEnabled = true;
  const scale = w / frame.lw;
  ctx.setTransform(scale, 0, 0, h / frame.lh, BLEED * scale, BLEED * scale);
  paintMoving(ctx, state, reduced, frame, dt, passed, scale);
}
