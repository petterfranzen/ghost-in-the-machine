import {
  T, WARM, PALE, boulder, brambles, carving, cup, doorway, flatStone, ladder, lampRoot, millHouse, moths, mushrooms,
  paint, person, slab, smallDoor, snail, spark, valley, walker, wheel, handAt,
} from './art.ts';
import type { Facing } from './art.ts';
import { drawMap, MAP_AT, MAP_SIZE } from './map.ts';
import { glow, hash, sheet } from './pixels.ts';
import { HALL, PLACES, PLACE_ORDER, SNAIL } from './places.ts';
import type { PlaceId, XY } from './places.ts';
import {
  BAITED, WEIR, beside, blockedBy, canGive, catchLight, closest, copyStep, findCup, ground, inHall, isLit, key, lamplit,
  mothsAt, pathTo, same, sceneOver, strideFor, tile, useCup, walkFrom,
} from './rules.ts';
import type { Did, LooseLight, State, Step } from './rules.ts';
import { forget, keepSound, load, newSave, soundWanted, store } from './save.ts';
import type { Save } from './save.ts';
import { blip, hum, rest, sound } from './sound.ts';
import {
  AGAIN, CARVINGS, EMPTY, ENOUGH, GIFT, HOME, LIGHTS, NAMES, NOT_YET, ORREL_WAKES, REMARKS, VALLEY, goal, lightsOut, mothLine, talk, wide,
} from './story.ts';
import type { Line } from './story.ts';

const $ = <E extends HTMLElement = HTMLElement>(id: string): E => document.getElementById(id) as E;
const stage = $<HTMLCanvasElement>('stage');
const g = stage.getContext('2d')!;
const calm = matchMedia('(prefers-reduced-motion: reduce)');

const PACE = 5.4; // tiles a second
const SHY_START: XY = [11, 28];
const OVER_BROOK: XY = [9, 21];

let save: Save = load() ?? newSave();
let s: State = save.state;
let mode: 'title' | 'play' | 'talk' | 'panel' | 'valley' | 'scene' = 'title';

// ------------------------------------------------------------------ the view

let VW = 195;
let VH = 422;
let scale = 2;
let cam = { x: 0, y: 0 };
let dark = sheet(1, 1);

function resize(): void {
  const w = innerWidth;
  const h = innerHeight;
  scale = Math.max(2, Math.floor(Math.min(w / 190, h / 250)));
  VW = Math.ceil(w / scale);
  VH = Math.ceil(h / scale);
  stage.width = VW;
  stage.height = VH;
  stage.style.width = `${VW * scale}px`;
  stage.style.height = `${VH * scale}px`;
  g.imageSmoothingEnabled = false;
  dark = sheet(VW, VH);
  aim(1);
}

let base: HTMLCanvasElement;
let over: HTMLCanvasElement;
let before: { base: HTMLCanvasElement; x: number; y: number; r: number } | null = null;

/** Repaints the place; a change spreads out from the stone that caused it. */
function repaint(from?: XY): void {
  const old = base;
  ({ base, over } = paint(scene && !scene.taken ? { ...s, lit: [...s.lit, 'H'] } : s));
  before = from && old && !calm.matches ? { base: old, x: from[0] * T + 8, y: from[1] * T + 8, r: 0 } : null;
}

let cover = 0; // where the top of the words on the page is, in screen pixels; 0 when there are none
function covered(el: HTMLElement | null): void { cover = el ? el.getBoundingClientRect().top : 0; }

/** Moves the camera towards the walker; `k` 1 jumps there. */
function aim(k: number): void {
  const p = PLACES[s.place];
  const w = p.rows[0]!.length * T;
  const h = p.rows.length * T;
  const fit = (at: number, view: number, size: number, a: number, b: number): number =>
    size + a + b <= view ? (size - view) / 2 : Math.max(-a, Math.min(size + b - view, at - view / 2));
  const [ex, ey] = scene ? SCENE.eye : [me.x, me.y];
  const tx = fit(ex * T + 8, VW, w, 0, 0);
  let ty = fit(ey * T + 4, VH, h, Math.ceil(104 / scale), Math.ceil(68 / scale));
  // Never let the words hide the walker.
  if (cover) ty = Math.max(ty, me.y * T + 26 - cover / scale);
  cam.x += (tx - cam.x) * k;
  cam.y += (ty - cam.y) * k;
}

// ---------------------------------------------------------------- the walker

const me = {
  x: s.at[0] as number, y: s.at[1] as number, face: 'down' as Facing, phase: 0, lift: 0,
  from: s.at, step: null as Step | null, t: 0, len: 1, path: [] as Step[],
};
let still = 0;
type Want =
  | { kind: 'cup' | 'person'; id: string; at: XY } | { kind: 'carving'; id: number; at: XY }
  | { kind: 'light'; id: LooseLight; at: XY } | { kind: 'way' | 'ladder' | 'snail' | 'moths' | 'brambles'; at: XY }
  | { kind: 'ground'; at: XY };
let want: Want | null = null;
let pads: { x: number; y: number; t: number }[] = [];
let ripples: { x: number; y: number; t: number; hit: boolean }[] = [];
let bursts: { x: number; y: number; t: number }[] = [];
let time = 0;
let turn = 0;
let quiet = 0; // seconds since something last got further
const shy = { x: SHY_START[0] as number, y: SHY_START[1] as number };
const bait = { x: OVER_BROOK[0] as number, y: OVER_BROOK[1] as number };
const copy = { x: s.copy[0] as number, y: s.copy[1] as number };
const slug = { x: SNAIL[0] as number, y: SNAIL[1] as number };
const swarm = { x: 0, y: 0 };

function stop(): void { me.path = []; want = null; follow = null; }

function walkTo(at: XY): number {
  const w = walkFrom(s);
  const c = closest(w, at);
  me.path = pathTo(w, c.at);
  return c.off;
}

/** Sets off towards something, to do whatever there is to do with it. */
function goFor(t: Want): void {
  want = t;
  const w = walkFrom(s);
  if (t.kind === 'cup' || t.kind === 'person') {
    let best: XY | null = null;
    for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]] as const) {
      const a: XY = [t.at[0] + dx, t.at[1] + dy];
      if (w.cost.has(key(a)) && (!best || w.cost.get(key(a))! < w.cost.get(key(best))!)) best = a;
    }
    me.path = pathTo(w, best ?? closest(w, t.at).at);
  } else me.path = pathTo(w, closest(w, t.at).at);
  if (!me.path.length && !me.step) arrive();
}

function beginStep(): void {
  const next = me.path.shift();
  if (!next) return;
  const kind = tile(s, next.at[0], next.at[1]);
  if (kind !== 'walk') { me.path = []; return; }
  me.from = s.at;
  me.step = next;
  me.t = 0;
  const dx = next.at[0] - s.at[0];
  const dy = next.at[1] - s.at[1];
  me.len = next.over.length ? 0.24 + next.over.length * 0.13 : Math.hypot(dx, dy) / PACE;
  me.face = Math.abs(dx) >= Math.abs(dy) && dx ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
  did = 'step';
  if (s.place === 'underroot' && !s.flags.copy && inHall(next.at) && inHall(s.at)) ({ s, did } = copyStep(s, next.at));
  s.at = next.at;
  still = 0;
}

let steps = 0;
let did: Did = 'step';
let dodged = 0;
function landed(): void {
  const st = me.step!;
  me.step = null;
  me.lift = 0;
  steps++;
  if (st.over.length) blip.hop(st.over.length); else if (steps % 2) blip.step(steps >> 1);
  look();
  if (s.place === 'underroot' && !s.flags.copy) {
    if (!inHall(s.at)) { s.copy = HALL.light; s.dizzy = 0; }
    if (did === 'caught') { got('copy'); return; }
    if (did === 'bump') {
      stop();
      bursts.push({ x: s.copy[0], y: s.copy[1] - 0.6, t: 0 });
      blip.no();
      note(REMARKS.bump);
      return;
    }
    if (did === 'slip') { stop(); blip.no(); note(dodged++ ? REMARKS.slipAgain : REMARKS.slip); return; }
  }
  if (s.place === 'clearing' && s.at[1] === 33) { stop(); note(REMARKS.back); return; }
  if (s.place === 'mill' && !s.flags.weir && beside(s.at, WEIR)) { got('weir'); return; }
  const way = PLACES[s.place].ways.find((v) => same(v.at, s.at));
  if (way) { travel(way.to, way.land); return; }
  if (!me.path.length && !follow) arrive();
}

/** The walk is over. Do what it was for, or say why it stopped short. */
function arrive(): void {
  const t = want;
  want = null;
  if (!t) return;
  const near = beside(s.at, t.at);
  if (t.kind !== 'ground' && Math.abs(t.at[0] - me.x) + Math.abs(t.at[1] - me.y) > 0) {
    const dx = t.at[0] - me.x;
    const dy = t.at[1] - me.y;
    me.face = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
  }
  if (t.kind === 'moths') { note(mothLine(s)); return; }
  if (t.kind === 'snail') { note(REMARKS.snail); return; }
  if (t.kind === 'brambles') { note(REMARKS.brambles); return; }
  if (t.kind === 'light') { if (t.id === 'bait' && !isLit(s, 'A')) note(REMARKS.over); else if (t.id === 'copy' && inHall(s.at)) note(REMARKS.turned); else if (t.id === 'weir' && !near) note(REMARKS.weir); return; }
  if (t.kind === 'ladder') {
    if (s.at[1] > 3 || !near) { note(REMARKS.ladder); return; }
    s.flags.ladder = true;
    note(REMARKS.ladderDown);
    blip.place();
    changed([18, 3]);
    return;
  }
  if (!near) { note(why(t.at)); return; }
  if (t.kind === 'cup') useStone(t.id);
  if (t.kind === 'person') chat(t.id as 'orrel' | 'mirren' | 'tansy');
  if (t.kind === 'carving') readCarving(t.id);
}

function why(at: XY): string {
  const by = blockedBy(s, at);
  if (by === 'moths') return mothLine(s);
  if (by === 'snail') return REMARKS.snail;
  if (by === 'dark' || (s.lantern === 0 && !lamplit(s, at[0], at[1]))) return `${REMARKS.dark} ${lightsOut(s)}`;
  if (s.flags.barefoot) {
    const need = strideFor(s, at);
    if (need !== null && need > s.lantern) return wide(need, s.lantern);
  }
  const k = ground(s, at[0], at[1]);
  return k === '~' || k === 'water' || k === '_' || k === 'hollow' || strideFor(s, at) !== null ? REMARKS.water : '';
}

function travel(to: PlaceId, land: XY): void {
  const veil = $('veil');
  veil.classList.add('is-on');
  stop();
  const held = mode;
  mode = 'panel';
  setTimeout(() => {
    s.place = to;
    s.copy = HALL.light;
    s.dizzy = 0;
    put(land);
    if (!save.been.includes(to)) { save.been.push(to); quiet = 0; }
    repaint();
    look();
    aim(1);
    hum(to);
    keep();
    hud();
    $('place').textContent = PLACES[to].name;
    veil.classList.remove('is-on');
    mode = held;
    if (!openScene() && to === 'mill' && s.at[1] > 27 && blockedBy(s, [7, 25]) === 'moths') note(REMARKS.mothsBehind);
  }, calm.matches ? 0 : 260);
}

function put(at: XY): void {
  s.at = at;
  me.x = at[0];
  me.y = at[1];
  me.step = null;
  me.path = [];
  still = 0;
  const m = mothsAt(s);
  if (m) [swarm.x, swarm.y] = m;
  [slug.x, slug.y] = snailHome();
  [copy.x, copy.y] = s.copy;
  if (isLit(s, 'A')) [bait.x, bait.y] = BAITED; else [bait.x, bait.y] = OVER_BROOK;
}
const snailHome = (): XY => (s.lantern > 0 ? SNAIL : [11.4, 12.6]);

// --------------------------------------------------------- what things do

function changed(from?: XY): void {
  quiet = 0;
  save.state = s;
  repaint(from);
  keep();
  hud();
}
function keep(): void { save.state = s; store(save); }

function got(id: LooseLight): void {
  s = catchLight(s, id);
  me.path = [];
  want = null;
  follow = null;
  bursts.push({ x: me.x, y: me.y - 0.5, t: 0 });
  blip.caught();
  changed();
  note(id === 'shy' || s.lantern === 1 ? LIGHTS[id] : `${LIGHTS[id]} You carry ${['no', 'one', 'two', 'three', 'four'][s.lantern]}.`);
}

let usedAt = -1;
function useStone(id: string): void {
  const c = findCup(id);
  if (c.gift) {
    if (isLit(s, id)) return;
    if (s.flags.wheel || s.flags.root) { note(ENOUGH); return; }
    if (!canGive(s)) { note(NOT_YET); return; }
    if (!s.lantern) { note(EMPTY); return; }
    const q = GIFT[c.gift];
    const away = s.lit.length > 0;
    const moths = c.gift === 'root' && (isLit(s, 'E') || isLit(s, 'F'));
    ask(q.ask, q.yes, q.no, () => {
      s = useCup(s, id)!;
      bursts.push({ x: c.at[0], y: c.at[1], t: 0 });
      blip.great();
      changed(c.at);
      speak([...q.done, { who: '', text: away ? HOME.away + (moths ? HOME.moths : '') : HOME.here }]);
    });
    return;
  }
  if (time - usedAt < 0.4) return; // a double tap is one tap
  usedAt = time;
  const lit = isLit(s, id);
  const next = useCup(s, id);
  const swarmed = mothsAt(s);
  if (!next) { if (!lit) { note(EMPTY); blip.no(); } return; }
  s = next;
  bursts.push({ x: c.at[0], y: c.at[1] - 0.4, t: 0 });
  if (lit) blip.take(); else blip.place();
  changed(c.at);
  if (s.place === 'mill') {
    const to = mothsAt(s);
    if (to && swarmed && !same(to, swarmed)) note(isLit(s, 'E') ? REMARKS.mothsLane : isLit(s, 'F') ? REMARKS.mothsFar : REMARKS.mothsBack);
  }
  if (id === 'Z') { setTimeout(openValley, calm.matches ? 0 : 1100); mode = 'panel'; }
}

const heard = new Set<string>();
function chat(id: 'orrel' | 'mirren' | 'tansy'): void {
  if (id === 'orrel' && !s.flags.orrel && s.lantern > 0) {
    s = useCup(s, 'O')!;
    bursts.push({ x: 11, y: 13, t: 0 });
    blip.great();
    changed([20, 15]);
    speak(ORREL_WAKES);
    return;
  }
  let lines = talk(id, s, save.met.includes(id));
  const first = lines[0]!.text;
  if (heard.has(first) && AGAIN[first]) lines = AGAIN[first];
  heard.add(first);
  if (id !== 'orrel' || s.flags.orrel) if (!save.met.includes(id)) save.met.push(id);
  speak(lines, () => {
    if (id === 'tansy' && s.flags.copy && !s.flags.barefoot) {
      s.flags.barefoot = true;
      bursts.push({ x: me.x, y: me.y, t: 0 });
      blip.great();
      changed();
      note('You take your shoes off. The moss is warm. Now you can cross gaps as wide as the lights you carry.');
    } else keep();
  });
}

function readCarving(id: number): void {
  const first = !s.carvings.includes(id);
  if (first) s.carvings = [...s.carvings, id];
  blip.carving();
  speak([{ who: 'carving', text: CARVINGS[id]! }], () => { if (first) { changed(); note(`Carvings found: ${s.carvings.length} of 6.`); } }, id);
}

/** Lifts the fog from the map around the walker. */
function look(): void {
  const p = PLACES[s.place];
  const W = p.rows[0]!.length;
  const seen = [...save.seen[s.place]];
  const r = p.dark ? 6 : 8;
  for (let y = Math.max(0, s.at[1] - r); y <= Math.min(p.rows.length - 1, s.at[1] + r); y++) {
    for (let x = Math.max(0, s.at[0] - r); x <= Math.min(W - 1, s.at[0] + r); x++) {
      if (Math.hypot(x - s.at[0], y - s.at[1]) <= r + 0.3) seen[y * W + x] = '1';
    }
  }
  save.seen[s.place] = seen.join('');
}

// ------------------------------------------------------------- the moving parts

function update(dt: number): void {
  time += dt;
  if (s.flags.wheel) turn += dt * 0.7;
  for (const list of [pads, ripples, bursts]) for (const p of list) p.t += dt;
  pads = pads.filter((p) => p.t < 1.4);
  ripples = ripples.filter((p) => p.t < 0.6);
  bursts = bursts.filter((p) => p.t < 1.1);
  if (before) { before.r += dt * 260; if (before.r > 520) before = null; }

  if (scene) playScene(dt);
  if (mode === 'play') {
    save.seconds += dt;
    quiet += dt;
    if (quiet > 100) { quiet = -200; note(goal(s, save.been).hint); }
    still += dt;
    if (!me.step && follow) lead();
    if (!me.step && me.path.length) beginStep();
    if (!me.step && !me.path.length && want && !follow) arrive();
    if (me.step) {
      me.t += dt / me.len;
      me.phase = (me.phase + dt * 2.6) % 1;
      const k = Math.min(1, me.t);
      me.x = me.from[0] + (s.at[0] - me.from[0]) * k;
      me.y = me.from[1] + (s.at[1] - me.from[1]) * k;
      const gap = me.step.over;
      if (gap.length) {
        me.lift = Math.round(Math.sin(k * Math.PI) * (3 + gap.length * 2));
        const n = Math.min(gap.length - 1, Math.floor(k * gap.length));
        for (let i = 0; i <= n; i++) if (!pads.some((p) => p.x === gap[i]![0] && p.y === gap[i]![1])) pads.push({ x: gap[i]![0], y: gap[i]![1], t: 0 });
      }
      if (me.t >= 1) landed();
    }
    lights(dt);
  }
  const ease = (o: { x: number; y: number }, to: XY, v: number): void => {
    const d = Math.hypot(to[0] - o.x, to[1] - o.y);
    const k = d <= v * dt ? 1 : (v * dt) / d;
    o.x += (to[0] - o.x) * k;
    o.y += (to[1] - o.y) * k;
  };
  ease(copy, s.copy, PACE);
  ease(slug, snailHome(), 2.4);
  const m = mothsAt(s);
  if (m) ease(swarm, m, 7);
  ease(bait, isLit(s, 'A') ? BAITED : OVER_BROOK, 5);
  aim(calm.matches ? 1 : 1 - Math.exp(-dt * 7));
}

/** The light by the pond backs off from anyone moving, and is curious about anyone standing still. */
function lights(dt: number): void {
  if (s.place !== 'clearing') return;
  if (!s.flags.shy) {
    const dx = shy.x - me.x;
    const dy = shy.y - me.y;
    const d = Math.hypot(dx, dy) || 0.01;
    const free = (x: number, y: number): boolean => y >= 22.6 && y < 31.4 && tile(s, Math.round(x), Math.round(y)) === 'walk';
    const go = (vx: number, vy: number): void => {
      if (free(shy.x + vx * dt, shy.y)) shy.x += vx * dt;
      if (free(shy.x, shy.y + vy * dt)) shy.y += vy * dt;
    };
    if (still < 0.25 && d < 4) go((dx / d) * PACE * 0.86, (dy / d) * PACE * 0.86);
    else if (still > 0.9 && d < 8) go((-dx / d) * 1.7, (-dy / d) * 1.7);
    if (d < 1.05) got('shy');
  } else if (!s.flags.bait && isLit(s, 'A') && Math.hypot(bait.x - BAITED[0], bait.y - BAITED[1]) < 0.2 && beside(s.at, BAITED) && !me.step) got('bait');
}

// The first time you come down into Underroot, the copycat is there before you.
// It takes its light out of the first stone, the moss lets go, and off it runs.
// That is all the game has to say about getting a light back.
const SCENE = { eye: [18, 5] as XY, by: [17, 7] as XY, stone: [16, 7] as XY, take: 1.5, look: 2.3, run: 3, end: 4.6, off: [[17, 7], [17, 8], [18, 9], [18, 13]] as XY[] };
let scene: { t: number; taken: boolean } | null = null;

function openScene(): boolean {
  if (s.place !== 'underroot' || s.flags.copy || isLit(s, 'H') || save.met.includes('stone') || s.at[1] > 2) return false;
  scene = { t: 0, taken: false };
  mode = 'scene';
  repaint();
  return true;
}
function playScene(dt: number): void {
  const q = scene!;
  q.t += dt;
  if (!q.taken && q.t >= SCENE.take) {
    q.taken = true;
    blip.take();
    bursts.push({ x: SCENE.stone[0], y: SCENE.stone[1] - 0.4, t: 0 });
    repaint(SCENE.stone);
  }
  if (q.t >= SCENE.end) closeScene();
}
function closeScene(): void {
  if (!scene) return;
  const cut = !scene.taken;
  scene = null;
  mode = 'play';
  if (cut) repaint(SCENE.stone);
  save.met.push('stone');
  keep();
  note(s.lantern ? REMARKS.taken : REMARKS.takenEmpty);
}
/** Where the copycat is in that scene, and how much of it is left to see. */
function sceneCopy(): { x: number; y: number; face: Facing; walking: boolean; see: number } {
  const { t } = scene!;
  const face: Facing = t < SCENE.look ? 'left' : t < SCENE.run ? 'up' : 'down';
  if (t < SCENE.run || calm.matches) return { x: SCENE.by[0], y: SCENE.by[1], face: t < SCENE.look ? 'left' : 'up', walking: false, see: calm.matches && t > SCENE.end - 0.6 ? 0 : 1 };
  const k = (t - SCENE.run) / (SCENE.end - SCENE.run);
  const at = k * (SCENE.off.length - 1);
  const i = Math.min(SCENE.off.length - 2, Math.floor(at));
  const [a, b] = [SCENE.off[i]!, SCENE.off[i + 1]!];
  return { x: a[0] + (b[0] - a[0]) * (at - i), y: a[1] + (b[1] - a[1]) * (at - i), face, walking: true, see: Math.min(1, (1 - k) * 3) };
}

/** Is this stone drawn alight? The ledge stone stays awake, once it is. */
const glowing = (id: string): boolean => isLit(s, id) || (id === 'Z' && !!s.flags.seen) || (id === 'H' && !!scene && !scene.taken);

// -------------------------------------------------------------------- drawing

type Thing = { y: number; draw: () => void };

function render(): void {
  if (mode === 'valley') { valley(g, VW, VH, time, talkAt); return; }
  const cx = Math.round(cam.x);
  const cy = Math.round(cam.y);
  const p = PLACES[s.place];
  g.fillStyle = s.place === 'underroot' ? '#150f13' : '#10171a';
  g.fillRect(0, 0, VW, VH);
  g.drawImage(base, -cx, -cy);
  if (before) {
    // What was there before still shows outside the growing circle.
    g.save();
    g.beginPath();
    g.rect(0, 0, VW, VH);
    g.arc(before.x - cx, before.y - cy, before.r, 0, 7, true);
    g.clip('evenodd');
    g.drawImage(before.base, -cx, -cy);
    g.restore();
  }
  g.save();
  g.translate(-cx, -cy);
  const x0 = Math.floor(cx / T) - 2;
  const y0 = Math.floor(cy / T) - 1;
  const x1 = Math.ceil((cx + VW) / T) + 2;
  const y1 = Math.ceil((cy + VH) / T) + 5;
  const things: Thing[] = [];
  const mid = (x: number): number => Math.round(x * T) + 8;
  const foot = (y: number): number => Math.round(y * T) + 14;

  for (let y = Math.max(0, y0); y < Math.min(p.rows.length, y1); y++) {
    for (let x = Math.max(0, x0); x < Math.min(p.rows[0]!.length, x1); x++) {
      const ch = p.rows[y]![x]!;
      const k = ground(s, x, y);
      if ((k === '~' || k === 'water') && !calm.matches) glint(x, y);
      if (k === 'stone') flatStone(g, mid(x), y * T + 16);
      if (ch === 'o') things.push({ y: foot(y), draw: () => boulder(g, mid(x), foot(y) + 1, x * 7 + y) });
      if (ch === 'm') things.push({ y: foot(y), draw: () => mushrooms(g, mid(x), foot(y), x + y) });
      if (ch === 'n') things.push({ y: foot(y) + 1, draw: () => doorway(g, mid(x), foot(y) + 4) });
    }
  }
  for (const q of pads) {
    const r = q.t < 0.15 ? 4 : q.t > 1.1 ? 3 : 7;
    g.fillStyle = '#3f6045'; g.fillRect(mid(q.x) - r, q.y * T + 8 - (r >> 1), r * 2, r + 2);
    g.fillStyle = '#8fb271'; g.fillRect(mid(q.x) - r + 1, q.y * T + 8 - (r >> 1), r * 2 - 2, Math.max(2, r - 2));
  }
  // The light falls on the ground first. Only a little of it goes over the things that stand there,
  // so that the walker keeps their colours in the middle of it.
  const hx = mid(me.x) + handAt(me.face);
  const hy = foot(me.y) - 9 - me.lift;
  const lampR = 26 + s.lantern * 14;
  const shine = (lamp: number, stone: number): void => {
    g.globalCompositeOperation = 'lighter';
    if (s.lantern) g.drawImage(glow(lampR, WARM, lamp), hx - lampR, hy - lampR);
    for (const c of p.cups) if (glowing(c.id)) g.drawImage(glow(58, WARM, stone), mid(c.at[0]) - 58, c.at[1] * T - 56);
    g.globalCompositeOperation = 'source-over';
  };
  shine(0.24, 0.32);
  for (const c of p.cups) {
    if (c.id === 'O') continue;
    const lit = glowing(c.id);
    if (c.gift === 'wheel') things.push({ y: foot(9), draw: () => wheel(g, mid(9.3), 8 * T + 6, turn, lit) });
    else if (c.gift === 'root') things.push({ y: foot(c.at[1]), draw: () => lampRoot(g, mid(c.at[0]), foot(c.at[1]) + 2, lit) });
    else things.push({ y: foot(c.at[1]), draw: () => cup(g, mid(c.at[0]), foot(c.at[1]) + 2, c.id.charCodeAt(0), lit) });
  }
  for (const n of p.people) things.push({ y: foot(n.at[1]), draw: () => person(g, n.id, mid(n.at[0]), foot(n.at[1]) + (n.id === 'orrel' ? 2 : 0), time, !!s.flags.orrel) });
  for (const c of p.carvings) things.push({ y: foot(c.at[1]) - 2, draw: () => slab(g, mid(c.at[0]), foot(c.at[1]) - 1, s.carvings.includes(c.id), time + c.id) });
  if (s.place === 'clearing') {
    if (!s.flags.orrel) for (const y of [15.4]) things.push({ y: foot(y), draw: () => { brambles(g, mid(20.6), foot(y)); brambles(g, mid(21.8), foot(y) - 2); } });
    things.push({ y: 6 * T, draw: () => ladder(g, mid(18), 4 * T, 6 * T, !!s.flags.ladder) });
  }
  if (s.place === 'mill') {
    things.push({ y: 9 * T, draw: () => millHouse(g, 3 * T, 9 * T, !!s.flags.wheel) });
    if (mothsAt(s)) things.push({ y: foot(swarm.y) + 1, draw: () => moths(g, mid(swarm.x), foot(swarm.y), time, calm.matches) });
    if (s.flags.wheel && !calm.matches) {
      for (let i = 0; i < 6; i++) {
        const k = (time * 0.12 + i / 6) % 1;
        things.push({ y: 9 * T + 1, draw: () => { g.fillStyle = `rgba(222,214,214,${(0.4 * (1 - k)).toFixed(2)})`; const r = 2 + Math.floor(k * 5); g.fillRect(3 * T + 76 + Math.round(Math.sin(k * 5 + i) * 5), 9 * T - 92 - Math.round(k * 46), r, r); } });
      }
    }
  }
  if (s.place === 'underroot') {
    things.push({ y: foot(slug.y) - 4, draw: () => snail(g, mid(slug.x), foot(slug.y) + 3, s.lantern > 0) });
    for (const [x, y] of [[4, 13], [6, 13], [8, 13], [10, 13]] as const) things.push({ y: 0, draw: () => smallDoor(g, mid(x), y * T, !!s.flags.root) });
  }
  const feet = foot(me.y);
  things.push({ y: feet, draw: () => walker(g, mid(me.x), feet, me.face, me.phase, !!me.step, me.lift, !!s.flags.barefoot) });
  if (s.place === 'underroot' && !s.flags.copy) {
    const other: Record<Facing, Facing> = { left: 'right', right: 'left', up: 'up', down: 'down' };
    things.push({ y: foot(copy.y), draw: () => { g.globalAlpha = 0.45; walker(g, mid(copy.x), foot(copy.y), other[me.face], me.phase, !!me.step, 0, false); g.globalAlpha = 1; } });
  }
  const imp = scene ? sceneCopy() : null;
  if (imp) things.push({ y: foot(imp.y), draw: () => { g.globalAlpha = 0.6 * imp.see; walker(g, mid(imp.x), foot(imp.y), imp.face, scene!.t * 2.6 % 1, imp.walking, 0, false); g.globalAlpha = 1; } });
  things.sort((a, b) => a.y - b.y).forEach((t) => t.draw());
  g.drawImage(over, 0, 0);

  // Light
  shine(0.07, 0.1);
  g.globalCompositeOperation = 'lighter';
  for (const b of bursts) { const r = 20 + Math.floor(b.t * 7) * 10; g.globalAlpha = Math.max(0, 1 - b.t); g.drawImage(glow(r, WARM, 0.6), mid(b.x) - r, b.y * T + 8 - r); g.globalAlpha = 1; }
  if (s.place === 'mill') for (const x of [3 * T + 19, 3 * T + 81]) g.drawImage(glow(26, [240, 150, 80], s.flags.wheel ? 0.5 : 0.3), x - 26, 9 * T - 34 - 26);
  g.globalCompositeOperation = 'source-over';
  g.restore();

  if (p.dark) {
    const d = dark.g;
    d.globalCompositeOperation = 'source-over';
    d.clearRect(0, 0, VW, VH);
    d.fillStyle = s.flags.root ? 'rgba(12,8,14,0.38)' : 'rgba(9,6,12,0.8)';
    d.fillRect(0, 0, VW, VH);
    d.globalCompositeOperation = 'destination-out';
    const hole = (x: number, y: number, r: number, k = 1): void => { d.drawImage(glow(r, [0, 0, 0], k, 9), Math.round(x - cx - r), Math.round(y - cy - r)); };
    if (s.lantern) { hole(hx, hy, 66 + s.lantern * 16); hole(hx, hy, 50); } else hole(mid(me.x), feet - 6, 26, 0.7);
    if (scene?.taken) { const q = sceneCopy(); hole(mid(q.x), foot(q.y) - 9, 60, q.see); }
    for (const c of p.cups) if (glowing(c.id)) { hole(mid(c.at[0]), c.at[1] * T + 4, 118); hole(mid(c.at[0]), c.at[1] * T + 4, 80); }
    for (const l of p.glows) hole(mid(l.at[0]), l.at[1] * T + 8, l.r * T + 16, 0.95);
    g.drawImage(dark.c, 0, 0);
  }

  g.save();
  g.translate(-cx, -cy);
  if (p.dark) {
    g.globalCompositeOperation = 'lighter';
    for (let y = 0; y < p.rows.length; y++) for (let x = 0; x < p.rows[0]!.length; x++) if (p.rows[y]![x] === 'm') g.drawImage(glow(30, PALE, 0.3), mid(x) - 30, y * T - 24);
    g.globalCompositeOperation = 'source-over';
  }
  for (const v of p.ways) exit(v.at, p.rows[0]!.length, p.rows.length);
  const bob = (i: number): number => (calm.matches ? 0 : Math.round(Math.sin(time * 1.8 + i) * 2));
  if (s.place === 'clearing') {
    if (!s.flags.shy) spark(g, mid(shy.x), Math.round(shy.y * T) + 5 + bob(0), 20);
    if (!s.flags.bait) spark(g, mid(bait.x), Math.round(bait.y * T) + 4 + bob(2), 20);
  }
  if (s.place === 'mill' && !s.flags.weir) spark(g, mid(WEIR[0]), WEIR[1] * T + 4 + bob(1), 22);
  if (imp && scene!.taken && imp.see > 0.3) spark(g, mid(imp.x) + handAt(imp.face), foot(imp.y) - 8, 20);
  if (s.place === 'underroot' && !s.flags.copy) {
    spark(g, mid(copy.x), foot(copy.y) - 8, 20);
    // One star for every two steps before it has its wits back.
    const n = Math.ceil((s.dizzy ?? 0) / 2);
    for (let i = 0; i < n; i++) {
      const a = (calm.matches ? 0.6 : time * 3) + (i * 6.283) / n;
      const x = mid(copy.x) + Math.round(Math.cos(a) * 9);
      const y = foot(copy.y) - 22 + Math.round(Math.sin(a) * 3);
      g.fillStyle = '#ffe9a8';
      g.fillRect(x - 1, y, 3, 1);
      g.fillRect(x, y - 1, 1, 3);
    }
  }
  for (let i = 0; i < s.lantern; i++) {
    const a = (calm.matches ? 0 : time * 1.5) + (i * 6.283) / Math.max(1, s.lantern);
    const r = i === 0 ? 0 : 6;
    spark(g, Math.round(hx + Math.cos(a) * r), Math.round(hy + 3 + Math.sin(a) * r * 0.6), 9);
  }
  if (me.path.length > 2 && want && !follow) {
    g.fillStyle = 'rgba(241,223,174,0.45)';
    me.path.forEach((st, i) => { if (i % 2) g.fillRect(mid(st.at[0]) - 1, st.at[1] * T + 9, 2, 2); });
  }
  for (const r of ripples) {
    const n = 4 + Math.floor(r.t * 26);
    g.fillStyle = `rgba(241,223,174,${(0.75 * (1 - r.t / 0.6)).toFixed(2)})`;
    for (let a = 0; a < 6.283; a += r.hit ? 0.12 : 0.26) g.fillRect(Math.round(r.x + Math.cos(a) * n), Math.round(r.y + Math.sin(a) * n * 0.55), 1, 1);
  }
  if (!calm.matches) {
    for (let i = 0; i < 16; i++) {
      const w = VW + 40;
      const h = VH + 40;
      const mx = ((hash(i, 1) * w + time * (3 + (i % 4)) - cx * 0.3) % w + w) % w;
      const my = ((hash(i, 2) * h + Math.sin(time * 0.5 + i) * 9 - cy * 0.3) % h + h) % h;
      g.fillStyle = p.dark ? 'rgba(150,200,235,0.3)' : 'rgba(255,226,170,0.28)';
      if (Math.sin(time * 0.9 + i * 2) > -0.4) g.fillRect(cx + Math.round(mx) - 20, cy + Math.round(my) - 20, 1, 1);
    }
  }
  g.restore();
}

function glint(x: number, y: number): void {
  for (let i = 0; i < 2; i++) {
    const k = (time * 0.16 + hash(x, y, i)) % 1;
    if (k > 0.3) continue;
    g.fillStyle = s.place === 'mill' ? '#4d8f92' : '#4a5b7c';
    const w = 2 + Math.floor(Math.sin((k / 0.3) * Math.PI) * 5);
    g.fillRect(x * T + 3 + Math.floor(hash(x, y, i + 4) * 6), y * T + 5 + Math.floor(hash(x, y, i + 8) * 9) + (s.place === 'mill' ? Math.floor(k * 20) : 0), w, 1);
  }
}

function exit(at: XY, W: number, H: number): void {
  if (s.place === 'clearing' && at[0] === 23 && !s.flags.orrel) return;
  const near = Math.hypot(me.x - at[0], me.y - at[1]) < 2.5; // no arrow on top of the walker
  const [dx, dy] = at[0] <= 1 ? [-1, 0] : at[0] >= W - 1 ? [1, 0] : at[1] <= 1 ? [0, -1] : [0, H > 0 ? 1 : 0];
  const k = calm.matches ? 1 : Math.floor(time * 2.5) % 3;
  const x = at[0] * T + 8 - dx! * 12 + dx! * k;
  const y = at[1] * T + 8 - dy! * 12 + dy! * k;
  g.globalCompositeOperation = 'lighter';
  g.drawImage(glow(26, [190, 170, 230], 0.45), at[0] * T + 8 - 26, at[1] * T + 8 - 26);
  g.globalCompositeOperation = 'source-over';
  if (near) return;
  for (const [edge, colour] of [[1, '#1a1524'], [0, '#ffe7b8']] as const) {
    g.fillStyle = colour;
    for (let i = 0; i < 6; i++) {
      const w = 3 + edge * 2;
      const h = 1 + edge * 2;
      if (dx) { g.fillRect(x - dx * i - 1 - edge, y - i - edge, w, h); g.fillRect(x - dx * i - 1 - edge, y + i - edge, w, h); } else { g.fillRect(x - i - edge, y - dy! * i - 1 - edge, h, w); g.fillRect(x + i - edge, y - dy! * i - 1 - edge, h, w); }
    }
  }
}

// ---------------------------------------------------------------------- input

/** Taps meant for a box that has just closed go nowhere until this moment. */
let deaf = 0;
let follow: { sx: number; sy: number } | null = null;
let press: { id: number; sx: number; sy: number; t: number } | null = null;

const world = (sx: number, sy: number): [number, number] =>
  [(sx / scale + Math.round(cam.x)) / T - 0.5, (sy / scale + Math.round(cam.y)) / T - 0.5];

function thingsHere(): { want: Want; x: number; y: number; r: number }[] {
  const p = PLACES[s.place];
  const out: { want: Want; x: number; y: number; r: number }[] = [];
  const add = (want: Want, r = 1.15, dy = -0.25): void => { out.push({ want, x: want.at[0], y: want.at[1] + dy, r }); };
  for (const c of p.cups) if (c.id !== 'O') add({ kind: 'cup', id: c.id, at: c.at }, c.gift ? 1.3 : 0.98);
  for (const n of p.people) add({ kind: 'person', id: n.id, at: n.at }, n.id === 'orrel' ? 1.9 : 1.2, n.id === 'orrel' ? -0.8 : -0.4);
  for (const c of p.carvings) add({ kind: 'carving', id: c.id, at: c.at });
  for (const v of p.ways) if (tile(s, v.at[0], v.at[1]) === 'walk') add({ kind: 'way', at: v.at }, 1.2, 0);
  if (s.place === 'clearing') {
    if (!s.flags.shy) add({ kind: 'light', id: 'shy', at: [Math.round(shy.x), Math.round(shy.y)] });
    if (!s.flags.bait) add({ kind: 'light', id: 'bait', at: [Math.round(bait.x), Math.round(bait.y)] });
    if (!s.flags.ladder) add({ kind: 'ladder', at: [18, 3] }, 1.2, 0.5);
    if (!s.flags.orrel) add({ kind: 'brambles', at: [21, 15] }, 1.3, 0);
  }
  if (s.place === 'mill') {
    if (!s.flags.weir) add({ kind: 'light', id: 'weir', at: WEIR });
    const m = mothsAt(s);
    if (m) add({ kind: 'moths', at: m }, 1.3);
  }
  if (s.place === 'underroot') {
    if (!s.flags.copy) add({ kind: 'light', id: 'copy', at: s.copy });
    if (s.lantern) add({ kind: 'snail', at: SNAIL }, 1.3);
  }
  return out;
}

function tap(sx: number, sy: number): void {
  const [x, y] = world(sx, sy);
  let best: Want | null = null;
  let near = Infinity;
  for (const t of thingsHere()) {
    const d = (Math.hypot(t.x - x, t.y - y) / t.r) * (t.want.kind === 'light' ? 0.6 : 1);
    if (d <= 1 && d < near) { near = d; best = t.want; }
  }
  const at = best?.at ?? [Math.round(x), Math.round(y)] as XY;
  ripples.push({ x: at[0] * T + 8, y: at[1] * T + (best ? 4 : 9), t: 0, hit: !!best });
  blip.tap();
  if (best) { goFor(best); return; }
  want = { kind: 'ground', at };
  if (walkTo(at) <= 1.5) want = me.path.length ? { kind: 'ground', at: me.path[me.path.length - 1]!.at } : null;
}

/** While a finger is held down, keep walking towards it. */
function lead(): void {
  const [x, y] = world(follow!.sx, follow!.sy);
  if (Math.hypot(x - me.x, y - me.y) < 0.7) { me.path = []; return; }
  walkTo([Math.round(x), Math.round(y)]);
}

stage.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
stage.addEventListener('contextmenu', (e) => e.preventDefault());
stage.addEventListener('pointerdown', (e) => {
  if (press) return;
  if (mode === 'talk' || mode === 'valley') { advance(); return; }
  if (mode === 'scene') { closeScene(); return; }
  if (mode !== 'play') return;
  if (performance.now() < deaf) return;
  try { stage.setPointerCapture(e.pointerId); } catch { /* a pointer that is already gone */ }
  press = { id: e.pointerId, sx: e.clientX, sy: e.clientY, t: performance.now() };
  follow = null;
  hush();
  tap(e.clientX, e.clientY);
});
stage.addEventListener('pointermove', (e) => {
  if (!press || e.pointerId !== press.id || mode !== 'play') return;
  if (follow) { follow = { sx: e.clientX, sy: e.clientY }; return; }
  if (Math.hypot(e.clientX - press.sx, e.clientY - press.sy) > 14) { want = null; follow = { sx: e.clientX, sy: e.clientY }; }
});
const release = (e: PointerEvent): void => {
  if (!press || e.pointerId !== press.id) return;
  press = null;
  if (follow) { follow = null; me.path = []; }
};
stage.addEventListener('pointerup', release);
stage.addEventListener('pointercancel', release);

const KEYS: Record<string, XY> = {
  ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0],
};
const down = new Set<string>();
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === 'Tab') { trap(e); return; }
  if (mode === 'scene' && (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); closeScene(); return; }
  if (e.key === 'Escape' && mode === 'panel' && !$('panel').hidden) { closePanel(); return; }
  if (mode !== 'play') return;
  const onButton = document.activeElement instanceof HTMLButtonElement;
  if (KEYS[e.key]) { e.preventDefault(); down.add(e.key); want = null; hush(); } else if ((e.key === 'Enter' || e.key === ' ') && !onButton) {
    e.preventDefault();
    const near = thingsHere().filter((t) => t.want.kind !== 'way')
      .sort((a, b) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y))[0];
    if (near && Math.hypot(near.x - me.x, near.y - me.y) < 3) goFor(near.want);
  } else if (e.key === 'm') openMap();
});
/** Keeps Tab inside whatever box is open. */
function trap(e: KeyboardEvent): void {
  const box = ['panel', 'talk', 'title'].map((id) => $(id)).find((b) => !b.hidden);
  if (!box) return;
  const all = [...box.querySelectorAll('button')].filter((b) => b.offsetParent !== null || b.getClientRects().length > 0);
  if (!all.length) return;
  const i = all.indexOf(document.activeElement as HTMLButtonElement);
  e.preventDefault();
  all[i < 0 ? 0 : (i + (e.shiftKey ? all.length - 1 : 1)) % all.length]!.focus();
}
addEventListener('keyup', (e) => down.delete(e.key));
addEventListener('blur', () => { down.clear(); press = null; follow = null; });

function keysLead(): void {
  if (me.step || !down.size || mode !== 'play') return;
  let dx = 0;
  let dy = 0;
  for (const k of down) { dx += KEYS[k]![0]; dy += KEYS[k]![1]; }
  dx = Math.sign(dx);
  dy = Math.sign(dy);
  if (!dx && !dy) return;
  const all = [...walkNext()];
  const go = all.find((q) => Math.sign(q.at[0] - s.at[0]) === dx && Math.sign(q.at[1] - s.at[1]) === dy)
    ?? all.find((q) => dx && Math.sign(q.at[0] - s.at[0]) === dx && q.at[1] === s.at[1])
    ?? all.find((q) => dy && Math.sign(q.at[1] - s.at[1]) === dy && q.at[0] === s.at[0]);
  if (go) me.path = [go];
}
function* walkNext(): Generator<Step> {
  const w = walkFrom(s);
  for (const { prev, step } of w.from.values()) if (prev === key(s.at)) yield step;
}

// ----------------------------------------------------------- words on the page

let noteTimer = 0;
function note(text: string): void {
  if (!text) return;
  $('note').textContent = text;
  $('note').classList.add('is-on');
  covered($('note'));
  clearTimeout(noteTimer);
  noteTimer = window.setTimeout(hush, 2600 + text.length * 55);
}
function hush(): void { $('note').classList.remove('is-on'); if ($('talk').hidden) covered(null); }

let lines: Line[] = [];
let talkAt = 0;
let after: (() => void) | undefined;

function speak(what: Line[], then?: () => void, pic?: number): void {
  stop();
  hush();
  lines = what;
  talkAt = 0;
  after = then;
  if (mode !== 'valley') mode = 'talk';
  const c = $<HTMLCanvasElement>('talk-pic');
  c.hidden = pic === undefined;
  if (pic !== undefined) carving(c.getContext('2d')!, pic);
  $('talk-choice').hidden = true;
  $('talk-next').hidden = false;
  document.body.classList.add('is-talking');
  $('talk').hidden = false;
  showLine();
}
function showLine(): void {
  const l = lines[talkAt]!;
  $('talk').dataset.who = l.who || 'none';
  $('talk-who').textContent = NAMES[l.who];
  $('talk-who').hidden = !l.who;
  $('talk-text').textContent = l.text;
  $('talk-next').textContent = talkAt < lines.length - 1 ? 'Go on' : 'Done';
  covered($('talk'));
  blip.talk(l.who);
  $('talk-next').focus({ preventScroll: true });
}
function advance(): void {
  if ($('talk').hidden || !$('talk-choice').hidden) return;
  if (++talkAt < lines.length) { showLine(); return; }
  closeTalk();
  const f = after;
  after = undefined;
  f?.();
}
function closeTalk(): void {
  $('talk').hidden = true;
  covered(null);
  deaf = performance.now() + 350;
  document.body.classList.remove('is-talking');
  if (mode === 'talk') mode = 'play';
  stage.focus({ preventScroll: true });
}
function ask(text: string, yes: string, no: string, then: () => void): void {
  speak([{ who: '', text }]);
  $('talk-next').hidden = true;
  $('talk-choice').hidden = false;
  $('talk-yes').textContent = yes;
  $('talk-no').textContent = no;
  covered($('talk'));
  $('talk-no').focus({ preventScroll: true });
  $('talk-yes').onclick = () => { closeTalk(); then(); };
  $('talk-no').onclick = () => { closeTalk(); };
}
$('talk-next').addEventListener('click', advance);

function hud(): void {
  $('goal-text').textContent = goal(s, save.been).now;
  $('lantern').replaceChildren(...[0, 1, 2, 3].map((i) => {
    const e = document.createElement('i');
    e.className = i < s.lantern ? 'pip is-lit' : 'pip';
    return e;
  }));
  $('lantern').setAttribute('aria-label', `Lights in the lantern: ${s.lantern}`);
}
$('goal').addEventListener('click', () => { closeScene(); if (mode === 'play' && performance.now() > deaf) note(goal(s, save.been).hint); });

let opener: HTMLElement | null = null;
function openPanel(which: 'map' | 'menu' | 'end'): void {
  opener = document.activeElement as HTMLElement;
  stop();
  hush();
  mode = 'panel';
  for (const k of ['map', 'menu', 'end']) $(`panel-${k}`).hidden = k !== which;
  $('panel').hidden = false;
  $('panel').setAttribute('aria-labelledby', `${which}-title`);
  $(`${which}-close`).focus({ preventScroll: true });
}
function closePanel(): void {
  const ended = !$('panel-end').hidden;
  $('panel').hidden = true;
  deaf = performance.now() + 350;
  $('sure').hidden = true;
  $('again').hidden = false;
  mode = 'play';
  opener?.focus({ preventScroll: true });
  if (!ended) return;
  // The last scene has been seen to its end, whichever way the card was closed.
  $('panel-end').hidden = true;
  document.body.classList.remove('is-valley');
  s = sceneOver(s);
  bursts.push({ x: me.x, y: me.y - 0.5, t: 0 });
  changed();
  note(s.flags.ladder ? REMARKS.afterAgain : REMARKS.after);
}
function openMap(): void {
  closeScene();
  if (mode !== 'play' || performance.now() < deaf) return;
  const c = $<HTMLCanvasElement>('map');
  [c.width, c.height] = MAP_SIZE;
  drawMap(c.getContext('2d')!, save);
  $('map-names').replaceChildren(...PLACE_ORDER.map((id) => {
    const e = document.createElement('span');
    e.textContent = save.been.includes(id) ? PLACES[id].name : '?';
    e.className = save.been.includes(id) ? '' : 'is-far';
    const [x, y, w] = MAP_AT[id];
    e.style.left = `${((x + w / 2) / MAP_SIZE[0]) * 100}%`;
    e.style.top = `${(y / MAP_SIZE[1]) * 100}%`;
    return e;
  }));
  $('map-count').textContent = `Carvings found: ${s.carvings.length} of 6`;
  openPanel('map');
}
$('open-map').addEventListener('click', openMap);
$('open-menu').addEventListener('click', () => { closeScene(); if (mode === 'play' && performance.now() > deaf) openPanel('menu'); });
for (const k of ['map', 'menu', 'end']) $(`${k}-close`).addEventListener('click', closePanel);
$('panel').addEventListener('pointerdown', (e) => { if (e.target === $('panel')) closePanel(); });

const SOUND = ['sound', 'title-sound'];
function showSound(on: boolean): void {
  for (const id of SOUND) { $(id).setAttribute('aria-pressed', String(on)); $(id).textContent = on ? 'Sound: on' : 'Sound: off'; }
}
let loud = soundWanted();
showSound(loud);
for (const id of SOUND) $(id).addEventListener('click', () => { loud = !loud; sound(loud, s.place); keepSound(loud); showSound(loud); });
$('again').addEventListener('click', () => { $('again').hidden = true; $('sure').hidden = false; $('sure-no').focus(); });
$('sure-no').addEventListener('click', () => { $('sure').hidden = true; $('again').hidden = false; $('again').focus(); });
$('sure-yes').addEventListener('click', () => { forget(); save = newSave(); start(); closePanel(); intro(); });

// ------------------------------------------------------- beginning and end

function start(): void {
  s = save.state;
  [shy.x, shy.y] = SHY_START;
  put(s.at);
  me.face = s.at[1] > 30 ? 'up' : 'down';
  before = null;
  repaint();
  look();
  aim(1);
  hud();
  hum(s.place);
  $('place').textContent = PLACES[s.place].name;
}
function intro(): void {
  speak([
    { who: '', text: 'It has been dusk for as long as anyone can remember.' },
    { who: '', text: 'Your lantern is empty. You are almost sure that it didn\u2019t use to be.' },
  ], () => note('Tap where you want to go, or hold your finger down and lead.'));
}
$('begin').addEventListener('click', () => {
  document.body.classList.remove('is-title');
  $('title').hidden = true;
  mode = 'play';
  if (loud) sound(true, s.place);
  const isNew = save.seconds < 1;
  keep();
  if (isNew) { intro(); return; }
  stage.focus({ preventScroll: true });
  if (isLit(s, 'Z')) openValley(); // left in the middle of the last scene
  else openScene();
});

function openValley(): void {
  document.body.classList.add('is-valley');
  mode = 'valley';
  time = 0;
  speak(VALLEY, () => {
    const min = Math.max(1, Math.round(save.seconds / 60));
    const left = 6 - s.carvings.length;
    $('end-text').textContent = `That was the first part, in ${min} ${min === 1 ? 'minute' : 'minutes'}. Who that is, and what they want with the lights, is still being written. ${left ? `Your walk isn\u2019t over, though: ${left === 1 ? 'one carving is' : `${left} carvings are`} still out there, and you have three lights to go looking with.` : 'You found all six carvings, too.'}`;
    openPanel('end');
  });
}

let last = 0;
function frame(now: number): void {
  const dt = Math.min(0.05, (now - last) / 1000 || 0);
  last = now;
  if (press && !follow && mode === 'play' && now - press.t > 280) { want = null; follow = { sx: press.sx, sy: press.sy }; }
  keysLead();
  update(dt);
  render();
  requestAnimationFrame(frame);
}
addEventListener('resize', resize);
document.addEventListener('visibilitychange', () => { rest(document.hidden); if (document.hidden && mode !== 'title') keep(); });

if (save.seconds >= 1) $('begin').textContent = 'Carry on';
resize();
start();
requestAnimationFrame(frame);

// For the browser checks in tests/: where a tile is on the screen, and how things stand.
Object.assign(window, {
  longDusk: {
    state: () => ({ ...s, mode, busy: !!me.step || me.path.length > 0, shy: [shy.x, shy.y], me: [me.x, me.y] }),
    ways: () => PLACES[s.place].ways.map((v) => v.at),
    screen: (x: number, y: number) => [((x + 0.5) * T - Math.round(cam.x)) * scale, ((y + 0.5) * T - Math.round(cam.y)) * scale],
  },
});
