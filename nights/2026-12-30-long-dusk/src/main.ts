import {
  T, WARM, PALE, STAR, boulder, brambles, carving, cup, doorway, either, flatStone, ladder, lampRoot, millHouse, moths, mushrooms,
  paint, person, ring, shoes, slab, smallDoor, snore, star, puddle, thoughts, spark, valley, walker, wheel, handAt,
} from './art.ts';
import type { Facing, Thought } from './art.ts';
import { glimmer, next as onward } from './lead.ts';
import { drawMap, TALL, WIDE } from './map.ts';
import { glow, hash, sheet } from './pixels.ts';
import { BALES, HALL, PLACES, PLACE_ORDER, POND, STARS } from './places.ts';
import type { Way, XY } from './places.ts';
import {
  BAITED, WEIR, beside, blockedBy, canGive, catchLight, closest, copyStep, findCup, ground, inHall, isLit, key, lamplit,
  mothsAt, pathTo, ringsMet, same, sceneOver, shadow, starHere, steps as hops, strideFor, through, tile, useCup, walkFrom, widthAt,
} from './rules.ts';
import type { LooseLight, State, Step } from './rules.ts';
import { forget, keepSound, load, newSave, soundChosen, soundWanted, store } from './save.ts';
import type { Save } from './save.ts';
import { blip, hum, layers, mood, rest, sound } from './sound.ts';
import { CARVINGS, FIRST, GIFT, ORREL_WAKES, TOGETHER, TOLD, TOP, VALLEY, carry, goal, talk, wide } from './story.ts';
import type { Who } from './story.ts';
import { bale, horizon, littleOne, shade, sitting, standing } from './valley-art.ts';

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
let eye = { x: 0, y: 0 }; // the same in whole pixels: what is drawn
let stood = { x: 0, y: 0 }; // where the walker was drawn with it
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
  // In the hall both of you have to be in the picture, so there it holds still.
  const [ex, ey] = scene ? SCENE.eye : ahead ? aheadEye() : rest2 ? [12.5, 2] : look2 ? look2.at : hallOn() && inHall(s.at) ? HALL_EYE : [me.x, me.y];
  const tall = s.place === 'valley' ? -2.5 * T : 0; // no need to see all of the tall grass
  const tx = fit(ex * T + 8, VW, w, tall, tall);
  let ty = fit(ey * T + 4, VH, h, Math.ceil(104 / scale), Math.ceil(68 / scale));
  // Never let the words hide the walker.
  if (cover) ty = Math.max(ty, me.y * T + 26 - cover / scale);
  cam.x += (tx - cam.x) * k;
  cam.y += (ty - cam.y) * k;
  // Following the walker, the distance between the two is what counts, and it only changes
  // when it is well past half a pixel: rounded apart they tremble against each other for
  // as long as the walk lasts.
  const keep = (was: number, is: number): number => (Math.abs(is - was) < 0.85 ? was : Math.round(is));
  const near = (c: number, free: boolean, at: number, was: number, stood: number): number => (free ? Math.round(at) - keep(stood - was, at - c) : keep(was, c));
  const mine = ex === me.x && ey === me.y;
  eye.x = near(cam.x, mine && Math.abs(tx - (ex * T + 8 - VW / 2)) < 0.01, me.x * T, eye.x, stood.x);
  eye.y = near(cam.y, mine && Math.abs(ty - (ey * T + 4 - VH / 2)) < 0.01, me.y * T, eye.y, stood.y);
  stood = { x: Math.round(me.x * T), y: Math.round(me.y * T) };
}

const HALL_EYE: XY = [9.5, 23];
const hallOn = (): boolean => s.place === 'underroot' && !s.flags.copy;
/** For a moment the camera goes to see what you have changed. A tap brings it back. */
let look2: { at: XY; left: number } | null = null;
function glance(at: XY, left = 1.7): void { look2 = { at, left }; }

// ---------------------------------------------------------------- the walker

const me = {
  x: s.at[0] as number, y: s.at[1] as number, face: 'down' as Facing, phase: 0, lift: 0,
  from: s.at, step: null as Step | null, t: 0, len: 1, path: [] as Step[], first: true, last: true,
};
let still = 0;
type Want =
  | { kind: 'cup' | 'person'; id: string; at: XY } | { kind: 'carving'; id: number; at: XY }
  | { kind: 'light'; id: LooseLight; at: XY } | { kind: 'way' | 'ladder' | 'moths' | 'brambles' | 'bale'; at: XY }
  | { kind: 'ground'; at: XY };
let want: Want | null = null;
let pads: { x: number; y: number; t: number }[] = [];
let ripples: { x: number; y: number; t: number; hit: boolean }[] = [];
let bursts: { x: number; y: number; t: number }[] = [];
/** Lights on their way through the air. `home` ones land in the lantern. */
let flies: { a: XY; b: XY; t: number; len: number; high: number; home: boolean; then?: () => void }[] = [];
let bits: { x: number; y: number; vx: number; vy: number; t: number; life: number; kind: 'spark' | 'moth' | 'moss' }[] = [];
let thought: { what: Thought; need: number; have: number; t: number } | null = null;
const late: Record<string, number> = {}; // when a light that is still in the air reaches its stone
let givenAt = -99; // when the wheel or the root got its light
let bumped = -9;
let gone: { x: number; y: number; t: number } | null = null; // the copycat, on its way out
let empty = s.lantern ? 0 : 1; // how far your eyes have got used to having no light of your own
let looked = 0; // seconds spent looking for the carvings that are left here
let time = 0;
let turn = 0;
let quiet = 0; // seconds since something last got further
const shy = { x: SHY_START[0] as number, y: SHY_START[1] as number };
const bait = { x: OVER_BROOK[0] as number, y: OVER_BROOK[1] as number };
const copy = { x: s.copy[0] as number, y: s.copy[1] as number };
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
    let cheap = Infinity;
    for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]] as const) {
      const a: XY = [t.at[0] + dx, t.at[1] + dy];
      // Not behind it, if there is another side: that hides both of you.
      const c = (w.cost.get(key(a)) ?? Infinity) + (dy < 0 ? 2.5 : 0);
      if (c < cheap) { best = a; cheap = c; }
    }
    me.path = pathTo(w, best ?? closest(w, t.at).at);
  } else me.path = pathTo(w, closest(w, t.at).at);
  if (!me.path.length && !me.step) arrive();
}

function beginStep(): void {
  const next = me.path.shift();
  if (!next) return;
  // Somebody big is still on their way through here. Wait for them.
  if (herding().some((h) => [next.at, ...next.over, s.at].some((q) => Math.hypot(q[0] - h.x, q[1] - h.y) < 1.7 || same(q, h.to)))) { me.path.unshift(next); return; }
  const kind = tile(s, next.at[0], next.at[1]);
  if (kind !== 'walk') { me.path = []; return; }
  me.first = still > 0.05;
  me.last = !me.path.length && !follow && !down.size;
  me.from = s.at;
  me.step = next;
  me.t = 0;
  const dx = next.at[0] - s.at[0];
  const dy = next.at[1] - s.at[1];
  me.len = next.over.length ? 0.24 + next.over.length * 0.13 : Math.hypot(dx, dy) / PACE * (me.first || me.last ? 1.25 : 1);
  me.face = Math.abs(dx) >= Math.abs(dy) && dx ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
  if (hallOn()) {
    const c = copyStep(s, next.at);
    s = c.s;
    if (c.bump) { bumped = time + me.len * 0.6; puff(s.copy, 5, 'spark', 0.6); blip.bump(); told(TOLD.bump); }
  }
  s.at = next.at;
  still = 0;
}

let steps = 0;
function landed(): void {
  const st = me.step!;
  me.step = null;
  me.lift = 0;
  steps++;
  if (st.over.length && !save.met.includes('hop')) save.met.push('hop');
  if (st.over.length) blip.hop(st.over.length); else if (steps % 2) blip.step(steps >> 1);
  look();
  if (s.flags.barefoot && !st.over.length && !calm.matches) puff([s.at[0], s.at[1] + 0.35], 2, 'moss', 0.25);
  if (!me.path.length && !follow && !down.size && meet()) return;
  if (s.place === 'clearing' && s.at[1] === 33) { stop(); return; }
  if (s.place === 'mill' && !s.flags.weir && beside(s.at, WEIR)) { got('weir', WEIR); return; }
  const way = PLACES[s.place].ways.find((v) => same(v.at, s.at));
  if (way) { travel(way); return; }
  if (time - keptAt > 1 || (!me.path.length && !follow)) keep();
  if (!me.path.length && !follow) {
    const said = $('told').textContent;
    arrive();
    if ($('told').textContent === said) stillWater();
  }
}

/** What a look at the water shows, for those who have it read to them. Again only when it has changed. */
const waterSaid = new Map<string, string>();
function stillWater(reach = 3): void {
  const say = (what: string, text: string): boolean => {
    if (waterSaid.get(what) === text) return false;
    waterSaid.set(what, text);
    told(text);
    return true;
  };
  const near = (x: number, y: number): boolean => Math.abs(x - s.at[0]) + Math.abs(y - s.at[1]) <= reach;
  const star = STARS.find((q) => q.place === s.place && near(...q.at));
  if (star) {
    const here = s.stars.includes(s.place);
    if (say(`${s.place} puddle`, here ? TOLD.puddleStar : s.lantern ? TOLD.puddleDark : TOLD.puddleLight(star.at[0] - s.at[0], star.at[1] - s.at[1]))) return;
  }
  const rows = PLACES[s.place].rows;
  if (!rows.some((row, y) => [...row].some((_, x) => near(x, y) && isStill(x, y)))) return;
  say(`${s.place} water`, !s.lantern || (s.place === 'clearing' && s.stars.length === STARS.length) ? TOLD.waterLights : TOLD.waterDark);
}
/** The brook in the clearing and all the water at the mill run, and running water shows nothing. */
const isStill = (x: number, y: number): boolean => s.place !== 'mill' && ground(s, x, y) === '~' && !(s.place === 'clearing' && y >= 20 && y <= 22);

/** With all three, the pond answers: lines of light join them. 0 to 1, from when you come near. */
let joined = 0;
function join(dt: number): void {
  if (s.place !== 'clearing' || s.stars.length < STARS.length) { joined = 0; return; }
  if (!joined) {
    if (mode !== 'play' || Math.hypot(me.x - POND[0]![0], me.y - POND[0]![1]) > 6) return;
    blip.star(3);
    told(TOLD.joined);
  }
  joined = calm.matches ? 1 : Math.min(1, joined + dt / 4);
}

/** Standing in a star's puddle without a light: from now on it is there for good. */
function starStays(): void {
  const p = starHere(s);
  if (!p) return;
  s = { ...s, stars: [...s.stars, p] };
  risen = time;
  told(TOLD.star);
  blip.star(s.stars.length);
  keep();
}
let risen = -99;

/** Both on a ring, and both standing still: that is the whole trick. */
function meet(): boolean {
  if (!hallOn() || !ringsMet(s)) return false;
  gone = { x: s.copy[0], y: s.copy[1], t: 0 };
  got('copy', [s.copy[0], s.copy[1] - 0.5]);
  return true;
}

/** The walk is over. Do what it was for, or say why it stopped short. */
function arrive(): void {
  if (want?.kind === 'cup' && herding().length) return; // let them lie down first
  const t = want;
  want = null;
  if (!t) return;
  const near = beside(s.at, t.at);
  if (t.kind !== 'ground' && Math.abs(t.at[0] - me.x) + Math.abs(t.at[1] - me.y) > 0) {
    const dx = t.at[0] - me.x;
    const dy = t.at[1] - me.y;
    me.face = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
  }
  if (t.kind === 'moths') { think('moths', TOLD.moths); return; }
  if (t.kind === 'bale') { think('bale', TOLD.bale); return; }
  if (t.kind === 'brambles') { told(TOLD.brambles); blip.no(); puff([t.at[0], t.at[1]], 8, 'spark', 0.6); glance([11, 13]); return; }
  if (t.kind === 'light') { if (t.id === 'bait' && !isLit(s, 'A')) think('stone', TOLD.over); else if (t.id === 'weir' && !near) think('water', TOLD.water); return; }
  if (t.kind === 'ladder') {
    if (s.at[1] > 3 || !near) { think('later', TOLD.ladder); return; }
    s.flags.ladder = true;
    told(TOLD.ladderDown);
    blip.place();
    changed([18, 3]);
    glance([18, 5], 1.2);
    return;
  }
  if (!near) { why(t.at); return; }
  if (t.kind === 'cup') useStone(t.id);
  if (t.kind === 'person') chat(t.id as Who);
  if (t.kind === 'carving') readCarving(t.id);
}

/** Every light that is still yours, in the lantern or in a stone. */
const owned = (): number => s.lantern + s.lit.filter((k) => !findCup(k).gift && k !== 'Z').length;

/** Shows, in a picture, what it was that stopped you. */
function why(at: XY): void {
  if (s.flags.barefoot && tile(s, at[0], at[1]) === 'gap') {
    const n = widthAt(s, at);
    if (n && n <= owned()) { reach(at); think('wide', wide(n, s.lantern), n, s.lantern); } else think('water', TOLD.water);
    return;
  }
  const by = blockedBy(s, at);
  if (by === 'moths') { think('moths', TOLD.moths); return; }
  if (by === 'bale') { think('bale', TOLD.bale); return; }
  if (by === 'dark' || (s.lantern === 0 && !lamplit(s, at[0], at[1]))) { think('empty', TOLD.dark); return; }
  if (s.flags.barefoot) {
    const need = strideFor(s, at);
    // Wider than all your lights together: there is another way over, and it starts at a stone.
    if (need !== null && need > owned()) { think('stone', TOLD.tooWide); return; }
    if (need !== null && need > s.lantern) { reach(at); think('wide', wide(need, s.lantern), need, s.lantern); return; }
  }
  const k = ground(s, at[0], at[1]);
  if (k === '~' || k === 'water' || k === '_' || k === 'hollow' || strideFor(s, at) !== null) think('water', TOLD.water);
}
/**
 * What bare feet are for. Until you have hopped once, the closest water you could
 * cross from here shows it: moss comes up from bank to bank, and a pale you goes over.
 */
let shown = 0; // how many times it has been shown
let nextDemo = 0;
let demo: { from: XY; to: XY; over: XY[]; t: number } | null = null;
const DEMO = 2.6;
function showHop(dt: number): void {
  if (!s.flags.barefoot || save.met.includes('hop')) { demo = null; return; }
  if (demo && (demo.t += dt) < DEMO) return;
  demo = null;
  if (me.step || me.path.length || still < 0.5 || time < nextDemo) return;
  nextDemo = time + 0.5;
  const w = walkFrom(s, 0);
  let best = 5.5;
  for (const [k, c] of w.cost) {
    const from: XY = [k % 64, Math.floor(k / 64)];
    if (c >= best) continue;
    const hop = hops(s, from).find((st) => st.over.length && !w.cost.has(st.at[1] * 64 + st.at[0]));
    if (hop) { best = c; demo = { from, to: hop.at, over: hop.over, t: 0 }; }
  }
  if (demo && !shown++ && best > 2.5) glance([(demo.from[0] + demo.to[0]) / 2, demo.from[1]], 2.2);
}

/** The moss grows out as far as your lights can carry it, and no further. */
function reach(at: XY): void {
  const dx = at[0] - s.at[0];
  const dy = at[1] - s.at[1];
  const way = Math.abs(dx) > Math.abs(dy) ? [[Math.sign(dx), 0], [0, Math.sign(dy)]] : [[0, Math.sign(dy)], [Math.sign(dx), 0]];
  for (const [ax, ay] of way) {
    if ((!ax && !ay) || tile(s, s.at[0] + ax!, s.at[1] + ay!) !== 'gap') continue;
    for (let i = 1; i <= s.lantern && tile(s, s.at[0] + ax! * i, s.at[1] + ay! * i) === 'gap'; i++) pads.push({ x: s.at[0] + ax! * i, y: s.at[1] + ay! * i, t: -0.12 * i });
    return;
  }
}

function travel(way: Way): void {
  const { to, land } = way;
  const veil = $('veil');
  veil.classList.add('is-on');
  stop();
  const held = mode;
  mode = 'panel';
  setTimeout(() => {
    s = through(s, way);
    s.copy = HALL.light;
    put(land);
    quiet = 0;
    if (!save.been.includes(to)) save.been.push(to);
    repaint();
    look();
    aim(1);
    hum(to);
    keep();
    hud();
    $('place').textContent = PLACES[to].name;
    veil.classList.remove('is-on');
    mode = held;
    told(PLACES[to].name);
    openScene();
  }, calm.matches ? 0 : 260);
}

function put(at: XY): void {
  s.at = at;
  me.x = at[0];
  me.y = at[1];
  me.step = null;
  me.path = [];
  still = 0;
  look2 = null;
  thought = null;
  flies = [];
  bits = [];
  gone = null;
  herd = [];
  fading = [];
  looked = 0;
  silence();
  const m = mothsAt(s);
  if (m) [swarm.x, swarm.y] = m;
  [copy.x, copy.y] = s.copy;
  if (isLit(s, 'A')) [bait.x, bait.y] = BAITED; else [bait.x, bait.y] = OVER_BROOK;
}

// --------------------------------------------------------- what things do

function changed(from?: XY, wait = 0): void {
  quiet = 0;
  save.state = s;
  repaint(from);
  if (before) before.r = -260 * wait;
  keep();
  hud();
}
/** Writes everything down, where you stand included: whoever comes back goes on from there. */
let keptAt = 0;
function keep(): void { if (away) return; keptAt = time; save.state = s; store(save); }

/** Sends a light through the air. With reduced motion it is simply there. */
function fly(a: XY, b: XY, home: boolean, then?: () => void, len = 0.42, wait = 0): void {
  if (calm.matches) { then?.(); return; }
  flies.push({ a, b, t: -wait / len, len, high: 1 + Math.hypot(a[0] - b[0], a[1] - b[1]) * 0.22, home, then });
}
function puff(at: XY, n: number, kind: 'spark' | 'moth' | 'moss', wide = 1): void {
  if (calm.matches) return;
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.283;
    const v = kind === 'spark' ? 0.8 + Math.random() * 1.6 : 0.1;
    bits.push({ x: at[0] + Math.cos(a) * 0.2 * wide, y: at[1] + Math.sin(a) * 0.15 * wide, vx: Math.cos(a) * v * wide, vy: Math.sin(a) * v * 0.7 * wide - (kind === 'spark' ? 0.5 : 0), t: 0, life: kind === 'moss' ? 1.6 : 0.7 + Math.random() * 0.5, kind });
  }
}
function bloom(at: XY): void { bursts.push({ x: at[0], y: at[1], t: 0 }); puff(at, 14, 'spark'); }

function got(id: LooseLight, from: XY): void {
  s = catchLight(s, id);
  me.path = [];
  want = null;
  follow = null;
  changed();
  told(carry(s.lantern));
  if (id === 'copy') { blip.great(); told(`${TOLD.rings} ${carry(s.lantern)}`); bursts.push({ x: from[0], y: from[1], t: 0 }); }
  fly(from, [me.x, me.y - 0.4], true, () => { bloom([me.x, me.y - 0.5]); blip.caught(s.lantern); }, id === 'copy' ? 1.1 : 0.4);
}

let usedAt = -1;
function useStone(id: string): void {
  const c = findCup(id);
  if (c.gift) {
    if (isLit(s, id)) { bloom([c.at[0], c.at[1] - 0.7]); blip.caught(1); return; }
    // The other one has the light: say so, in a picture.
    if (s.flags.wheel) { think('wheel', TOLD.gaveWheel); return; }
    if (s.flags.root) { think('root', TOLD.gaveRoot); return; }
    if (!canGive(s)) { think('later', TOLD.keeps); return; }
    if (!s.lantern) { think('empty', TOLD.empty); blip.no(); return; }
    ask(c.gift, () => give(id));
    return;
  }
  if (time - usedAt < 0.4) return; // a double tap is one tap
  usedAt = time;
  const lit = isLit(s, id);
  const next = useCup(s, id);
  const swarmed = mothsAt(s);
  if (!next) { if (!lit) { think('empty', TOLD.empty); blip.no(); } return; }
  const was = s.bales;
  s = next;
  const bowl: XY = [c.at[0], c.at[1] - 0.5];
  const hand: XY = [me.x, me.y - 0.3];
  if (lit) { blip.take(); puff(bowl, 5, 'spark', 0.6); fly(bowl, hand, true, undefined, 0.32); } else {
    late[id] = calm.matches ? 0 : time + 0.42;
    fly(hand, bowl, false, () => { bloom(bowl); blip.place(s.lit.length); });
    if (calm.matches) { bloom(bowl); blip.place(s.lit.length); }
  }
  changed(c.at, lit ? 0 : 0.42);
  told(carry(s.lantern));
  if (s.place === 'valley') cast(id, was, lit);
  const to = mothsAt(s);
  if (to && swarmed && !same(to, swarmed)) {
    // Look at where they were and where they go, if the two of them are out of sight.
    glance([(to[0] + swarmed[0]) / 2, (to[1] + swarmed[1]) / 2], 2.2);
    told(TOLD.mothsGone);
  }
  if (id === 'Z') { setTimeout(() => openView('ledge'), calm.matches ? 0 : 1700); mode = 'panel'; }
}

/** The one light you give away. The others come home by themselves. */
function give(id: string): void {
  const c = findCup(id);
  const gift = GIFT[c.gift!];
  const away = s.lit.length;
  const at: XY = c.gift === 'wheel' ? [9.3, 8] : [c.at[0], c.at[1] - 0.7];
  s = useCup(s, id)!;
  me.face = at[1] < me.y ? 'up' : at[0] < me.x ? 'left' : 'right';
  late[id] = calm.matches ? 0 : time + 1.1;
  givenAt = calm.matches ? -99 : time + 1.1;
  const landed = (): void => { bloom(at); blip.great(); };
  fly([me.x, me.y - 0.3], at, false, landed, 1.1);
  if (calm.matches) landed();
  changed(c.at, 1.1);
  glance([(at[0] + me.x) / 2 - (c.gift === 'wheel' ? 1.5 : -1), at[1] - 1], 4.2);
  for (let i = 0; i < away; i++) fly([me.x + (i % 2 ? 9 : -8), me.y - 7 - i], [me.x, me.y - 0.4], true, () => { puff([me.x, me.y - 0.4], 6, 'spark'); blip.caught(i + 1); }, 1.3, 2.6 + i * 0.5);
  told(`${TOLD[c.gift!]} ${carry(s.lantern)}`);
  const where = s.place;
  setTimeout(() => { if (s.place === where) say(gift.who as Who, [gift.text]); }, calm.matches ? 0 : 2300);
  setTimeout(() => { if (s.place === where) lakeAnswers(c.gift!); }, calm.matches ? 2600 : 5600);
}

/** The lake in the clearing changes with it. You are not there, so the picture goes and looks. */
let away = false;
function lakeAnswers(gift: 'wheel' | 'root'): void {
  if (mode !== 'play' || me.step || me.path.length) { setTimeout(() => { if (s.place !== 'clearing') lakeAnswers(gift); }, 600); return; }
  const real = s;
  const stood: XY = [me.x, me.y];
  const veil = $('veil');
  const cut = calm.matches ? 0 : 260;
  const after = (ms: number, then: () => void): void => { setTimeout(then, ms); };
  mode = 'panel';
  stop();
  veil.classList.add('is-on');
  after(cut, () => {
    away = true;
    silence();
    thought = null;
    flies = [];
    s = { ...real, place: 'clearing', flags: { ...real.flags, [gift]: false } };
    [me.x, me.y] = [-60, -60];
    look2 = { at: LAKE, left: 99 };
    $('place').textContent = PLACES.clearing.name;
    repaint();
    aim(1);
    veil.classList.remove('is-on');
  });
  after(cut + 900, () => {
    s = { ...s, flags: real.flags };
    repaint(LAKE_FROM[gift]);
    puff(LAKE_FROM[gift], 16, 'moss', 5);
    blip.great();
  });
  after(cut + 3300, () => veil.classList.add('is-on'));
  after(cut * 2 + 3300, () => {
    s = real;
    away = false;
    $('place').textContent = PLACES[s.place].name;
    put(s.at);
    [me.x, me.y] = stood;
    repaint();
    aim(1);
    veil.classList.remove('is-on');
    mode = 'play';
  });
}
const LAKE: XY = [7, 7];
const LAKE_FROM: Record<'wheel' | 'root', XY> = { wheel: [7, 7], root: [4, 9.5] };

// ------------------------------------------------------------ in the valley

/** How fast a shadow grows, in tiles a second. Whoever follows it walks at its tip. */
const GROW = 4.6;
interface Walk { i: number; id: string; from: XY; to: XY; x: number; y: number; dir: 'left' | 'right' | 'up' | 'down'; done: boolean }
let herd: Walk[] = [];
let fading: { id: string; t: number; far: number }[] = [];
const herding = (): Walk[] => herd.filter((h) => !h.done);

/** How many tiles of the shadow of a lit stone have grown by now. */
function grown(id: string): number {
  const all = shadow(id).length;
  return calm.matches ? all : Math.max(0, Math.min(all, (time - (late[id] ?? -99)) * GROW));
}
/** A light has gone into a stone, or come out of it: the shadow comes or goes, and the Bales with it. */
function cast(id: string, was: XY[], lit: boolean): void {
  const lane = shadow(id);
  if (!lane.length) return;
  if (lit) { if (!calm.matches) fading.push({ id, t: 0, far: lane.length }); return; }
  told(TOLD.shadow);
  const end = lane[lane.length - 1]!;
  let walks = false;
  s.bales.forEach((to, i) => {
    const from = was[i]!;
    if (same(from, to)) return;
    walks = true;
    if (calm.matches) return;
    const dir = to[0] > from[0] ? 'right' : to[0] < from[0] ? 'left' : to[1] > from[1] ? 'down' : 'up';
    herd = [...herd.filter((h) => h.i !== i), { i, id, from, to, x: from[0], y: from[1], dir, done: false }];
    setTimeout(() => { if (s.place === 'valley') blip.bale(); }, 420 + lane.findIndex((q) => same(q, from)) / GROW * 1000);
  });
  if (walks) told(TOLD.baleWalks);
  // Look at the whole of it: where you are, and where the shadow ends.
  glance([(me.x + end[0]) / 2, (me.y + end[1]) / 2], 0.42 + lane.length / GROW + 0.9);
}
function walkBales(dt: number): void {
  for (const f of fading) f.t += dt / 0.45;
  fading = fading.filter((f) => f.t < 1);
  for (const h of herding()) {
    const first = shadow(h.id)[0]!;
    const tip = grown(h.id) - 1;
    const own = Math.abs(h.from[0] - first[0]) + Math.abs(h.from[1] - first[1]);
    const all = Math.abs(h.to[0] - first[0]) + Math.abs(h.to[1] - first[1]);
    const k = Math.max(0, Math.min(1, (tip - own) / (all - own)));
    h.x = h.from[0] + (h.to[0] - h.from[0]) * k;
    h.y = h.from[1] + (h.to[1] - h.from[1]) * k;
    if (k >= 1) { h.done = true; puff([h.to[0], h.to[1] + 0.3], 6, 'moss', 3); }
  }
}
/** How much higher you stand on a back that sticks out of the water. */
function perch(): number {
  if (s.place !== 'valley') return 0;
  const d = Math.min(9, ...s.bales.filter((b) => PLACES.valley.rows[b[1]]![b[0]] === '~').map((b) => Math.hypot(b[0] - me.x, b[1] - me.y)));
  return Math.round(7 * Math.max(0, 1 - d));
}

// The first time in the valley: the one you saw from the ledge is a little way
// ahead, with a lantern so bright that a Bale shuffles off into the gap.
const AHEAD: [number, XY][] = [[0, [12, 34]], [0.9, [12, 34]], [1.5, [12, 32]], [2.1, [12, 28]], [2.9, [14, 28]], [3.5, [17, 26]], [4.4, [18, 23]]];
const SHUFFLE: [number, XY][] = [[0, [15, 34]], [0.5, [15, 34]], [1.4, [16, 34]], [2.6, [16, 34]], [4.4, [12, 33]]];
const AHEAD_END = 5.4;
let ahead: { t: number } | null = null;
function along(path: [number, XY][], t: number): { x: number; y: number; dx: number; dy: number } {
  const i = Math.max(0, path.filter((q) => q[0] <= t).length - 1);
  const [t0, a] = path[i]!;
  const [t1, b] = path[i + 1] ?? [t0 + 1, a];
  const k = Math.min(1, (t - t0) / (t1 - t0));
  return { x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k, dx: Math.sign(b[0] - a[0]), dy: Math.sign(b[1] - a[1]) };
}
const aheadEye = (): XY => { const q = along(AHEAD, Math.min(2.2, ahead!.t)); return [12.5, Math.max(30.5, q.y)]; };
function closeAhead(): void {
  if (!ahead) return;
  ahead = null;
  mode = 'play';
  save.met.push('ahead');
  keep();
  told(TOLD.ahead);
}

/** At the top: you sit down, they shut their lantern, and the small ones dare to come. */
const SEAT: XY = [13, 2];
const REST = { sit: 0.7, shut: 2.9, out: 3.5, hello: 5.6, end: 9 };
const SMALL: { hide: XY; by: XY }[] = [
  { hide: [6.4, 2.2], by: [10.2, 2.7] }, { hide: [17, 2.3], by: [14.9, 2.6] }, { hide: [7.4, 3], by: [11.1, 3.3] }, { hide: [16.4, 3], by: [14, 3.4] },
  { hide: [7.6, 1.2], by: [10, 1.4] }, { hide: [15.8, 1.2], by: [15.2, 1.5] }, { hide: [9.2, 3.1], by: [12.5, 3.6] },
];
let rest2: { t: number; from: XY } | null = null;
let restSaid = 0;
const seated = (): boolean => s.place === 'valley' && !!s.flags.end && same(s.at, SEAT) && !me.step && !me.path.length;
function sitDown(): void {
  s.flags.end = true;
  rest2 = { t: 0, from: [me.x, me.y] };
  restSaid = 0;
  mode = 'scene';
  stop();
  s.at = SEAT;
  me.step = null;
  silence();
  mood('hush');
  changed();
  told(TOLD.together);
}
function playRest(dt: number): void {
  const q = rest2!;
  const was = q.t;
  q.t += dt;
  const k = Math.min(1, q.t / REST.sit);
  me.x = q.from[0] + (SEAT[0] - q.from[0]) * k;
  me.y = q.from[1] + (SEAT[1] - q.from[1]) * k;
  me.phase = (me.phase + dt * 2.6) % 1;
  me.face = k < 1 ? (SEAT[0] > q.from[0] ? 'right' : 'left') : 'left';
  if (!restSaid && q.t > 0.9) { restSaid = 1; say('other', TOGETHER.slice(0, 1)); }
  if (was < REST.shut && q.t >= REST.shut) blip.take();
  SMALL.forEach((_, i) => { const at = REST.out + i * 0.3; if (was < at && q.t >= at) blip.little(i); });
  if (restSaid < 2 && q.t > REST.hello) { restSaid = 2; say('other', TOGETHER.slice(1)); }
  if (q.t >= REST.end) lookOut();
}
/** From the grass to the edge of the world. */
function lookOut(): void {
  if (!rest2) return;
  rest2 = null;
  mode = 'panel';
  [me.x, me.y] = SEAT;
  $('veil').classList.add('is-on');
  setTimeout(() => { $('veil').classList.remove('is-on'); openView('top'); }, calm.matches ? 0 : 420);
}
/** How far the small ones have come out, and where they are. */
function smallOnes(): { x: number; y: number; out: number }[] {
  return SMALL.map(({ hide, by }, i) => {
    if (!s.flags.end) return { x: hide[0], y: hide[1], out: Math.hypot(hide[0] - me.x, hide[1] - me.y) < 3 ? 0.25 : 0.6 };
    const k = !rest2 ? 1 : calm.matches ? (rest2.t > REST.out ? 1 : 0) : Math.max(0, Math.min(1, (rest2.t - REST.out - i * 0.3) / 1.6));
    return { x: hide[0] + (by[0] - hide[0]) * k, y: hide[1] + (by[1] - hide[1]) * k - Math.abs(Math.sin(k * Math.PI * 4)) * 0.2, out: 0.6 + Math.min(0.4, k * 2) };
  });
}
const shutNow = (): boolean => !!s.flags.end && !(rest2 && rest2.t < REST.shut);

function chat(id: Who): void {
  if (id === 'other' && !s.flags.end) { sitDown(); return; }
  if (id === 'orrel' && !s.flags.orrel) {
    if (!s.lantern) { think('empty', TOLD.asleep); blip.no(); return; }
    s = useCup(s, 'O')!;
    bloom([11, 12.4]);
    blip.great();
    changed();
    say(id, ORREL_WAKES, 0.9);
    setTimeout(() => { if (s.place === 'clearing') { glance([19, 15], 2); told(TOLD.open); repaint([20, 15]); blip.place(2); } }, calm.matches ? 0 : 5200);
    return;
  }
  const lines = talk(id, s, save.met.includes(id));
  if (!save.met.includes(id)) save.met.push(id);
  if (id === 'tansy' && s.flags.copy && !s.flags.barefoot) {
    s.flags.barefoot = true;
    bloom([me.x, me.y]);
    puff([me.x, me.y + 0.3], 12, 'moss', 4);
    blip.great();
    changed();
    told(TOLD.barefoot);
  } else keep();
  say(id, lines);
}

/** The picture on a slab, and how many you have. No words: only a screen reader gets those. */
let justFound = false;
function readCarving(id: number): void {
  const first = !s.carvings.includes(id);
  justFound = first;
  if (first) { s.carvings = [...s.carvings, id]; looked = 0; changed(); }
  blip.carving(s.carvings.length);
  openTalk('pic');
  const c = $<HTMLCanvasElement>('talk-pic');
  carving(c.getContext('2d')!, id);
  c.setAttribute('aria-label', CARVINGS[id]!);
  $('talk-count').replaceChildren(...pips(8, s.carvings.length));
  $('talk-count').setAttribute('aria-label', `Carvings found: ${s.carvings.length} of 8`);
  $('talk-close').focus({ preventScroll: true });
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
  for (const b of bits) { b.t += dt; b.x += b.vx * dt; b.y += b.vy * dt; }
  bits = bits.filter((b) => b.t < b.life);
  for (const f of flies) f.t += dt / f.len;
  const there = flies.filter((f) => f.t >= 1);
  flies = flies.filter((f) => f.t < 1);
  for (const f of there) f.then?.();
  empty = calm.matches ? (s.lantern ? 0 : 1) : Math.max(0, Math.min(1, empty + (s.lantern ? -dt * 1.6 : dt * 0.8)));
  join(dt);
  if (thought && (thought.t += dt) > 3) thought = null;
  if (gone && (gone.t += dt) > 1.4) gone = null;
  if (look2 && (look2.left -= dt) <= 0) look2 = null;
  speech(dt);
  if (before) { before.r += dt * 260; if (before.r > 520) before = null; }

  if (scene) playScene(dt);
  if (ahead && (ahead.t += dt) >= AHEAD_END) closeAhead();
  if (rest2) playRest(dt);
  if (s.place === 'valley') walkBales(dt);
  if (mode === 'valley') playValley(dt);
  if (mode === 'play') {
    save.seconds += dt;
    quiet += dt;
    drift(dt);
    showHop(dt);
    still += dt;
    if (!me.step && follow) lead();
    if (!me.step && me.path.length) beginStep();
    if (!me.step && !me.path.length && want && !follow) arrive();
    if (!me.step) starStays(); // also when the last light goes into a stone while you stand there
    if (me.step) {
      me.t += dt / me.len;
      me.phase = (me.phase + dt * 2.6) % 1;
      const k = Math.min(1, me.t);
      // A little slower on the first step and the last one.
      const soft = me.step.over.length || me.first === me.last ? k : me.first ? k * (0.75 + 0.25 * k) : 1 - (1 - k) * (0.75 + 0.25 * (1 - k));
      me.x = me.from[0] + (s.at[0] - me.from[0]) * soft;
      me.y = me.from[1] + (s.at[1] - me.from[1]) * soft;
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
  const m = mothsAt(s);
  if (m) ease(swarm, m, 7);
  ease(bait, isLit(s, 'A') ? BAITED : OVER_BROOK, 5);
  aim(calm.matches ? 1 : 1 - Math.exp(-dt * 7));
}

/** The light by the pond backs off from anyone moving, and is curious about anyone standing still. */
function lights(dt: number): void {
  if (s.place !== 'clearing') return;
  // Orrel wakes from the light you carry, once you stop beside them.
  if (!s.flags.orrel && s.lantern && !me.step && still > 0.2 && Math.hypot(me.x - 11, me.y - 14) < 2.6) { stop(); chat('orrel'); }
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
    if (d < 1.05) got('shy', [shy.x, shy.y - 0.2]);
  } else if (!s.flags.bait && isLit(s, 'A') && Math.hypot(bait.x - BAITED[0], bait.y - BAITED[1]) < 0.2 && beside(s.at, BAITED) && !me.step) got('bait', [bait.x, bait.y - 0.2]);
}

// Whoever stands still for a while sees motes set off towards what there is to do
// next. Once the ledge has been seen they are moths, on their way to a carving.
let drifted = 0;
let heading: XY | null = null;
const hunting = (): boolean => !!s.flags.ladder && !!s.flags.end && s.carvings.length < 8;
function drift(dt: number): void {
  const here = PLACES[s.place].carvings.some((c) => !s.carvings.includes(c.id));
  if (s.flags.seen && here) looked += dt;
  if (me.step || still < (hunting() ? 2.5 : 5) || (!hunting() && quiet < 12)) { heading = null; return; }
  if (!heading) heading = onward(s, [shy.x, shy.y]);
  if (!heading) return;
  drifted -= dt;
  const dx = heading[0] - me.x;
  const dy = heading[1] - me.y;
  const d = Math.hypot(dx, dy);
  if (d < 1.6 || drifted > 0 || calm.matches) return;
  drifted = hunting() ? 0.5 : 0.3;
  const side = (Math.random() - 0.5) * 0.7;
  bits.push({ x: me.x + (dx / d) * 0.7 + side, y: me.y + (dy / d) * 0.7 - 0.2 + side * 0.4, vx: (dx / d) * 1.5, vy: (dy / d) * 1.5, t: 0, life: 2.6, kind: hunting() ? 'moth' : 'spark' });
}

// The first time you come down into Underroot, the copycat is there before you.
// It takes its light out of the first stone, the moss lets go, and off it runs.
// That is all the game has to say about getting a light back.
const SCENE = { eye: [18, 5] as XY, by: [17, 7] as XY, stone: [16, 7] as XY, take: 1.5, look: 2.3, run: 3, end: 4.6, off: [[17, 7], [17, 8], [18, 9], [18, 13]] as XY[] };
let scene: { t: number; taken: boolean } | null = null;

function openScene(): boolean {
  if (s.place === 'valley' && !save.met.includes('ahead') && same(s.bales[0]!, BALES[0]!) && s.at[1] > 34) { ahead = { t: 0 }; mode = 'scene'; return true; }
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
  closeAhead();
  if (rest2 && rest2.t > 1.2) lookOut();
  if (!scene) return;
  const cut = !scene.taken;
  scene = null;
  mode = 'play';
  if (cut) repaint(SCENE.stone);
  save.met.push('stone');
  keep();
  told(TOLD.taken);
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

/** Is this stone drawn alight? */
const glowing = (id: string): boolean => (isLit(s, id) && !(late[id]! > time)) || (id === 'H' && !!scene && !scene.taken);

// -------------------------------------------------------------------- drawing

type Thing = { y: number; draw: () => void };

function render(): void {
  if (mode === 'valley' || !$('panel-end').hidden) {
    if (view === 'top') horizon(g, VW, VH, calm.matches ? 0 : time, calm.matches); else valley(g, VW, VH, time - valleyAt, vista);
    return;
  }
  const cx = eye.x;
  const cy = eye.y;
  const p = PLACES[s.place];
  g.fillStyle = s.place === 'underroot' ? '#150f13' : s.place === 'valley' ? '#1d1328' : '#10171a';
  g.fillRect(0, 0, VW, VH);
  g.drawImage(base, -cx, -cy);
  if (before) {
    // What was there before still shows outside the growing circle.
    g.save();
    g.beginPath();
    g.rect(0, 0, VW, VH);
    g.arc(before.x - cx, before.y - cy, Math.max(0, before.r), 0, 7, true);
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
      if (ch === 'i') things.push({ y: foot(y), draw: () => {
        // Never let one hide the walker.
        const near = Math.max(Math.abs(me.x - x) - 0.3, Math.abs(me.y - y + 1.1) - 0.7);
        g.globalAlpha = Math.max(0.35, Math.min(1, 0.35 + near * 1.6));
        standing(g, mid(x), foot(y) + 1, x + y);
        g.globalAlpha = 1;
      } });
      if (ch === 'm') things.push({ y: foot(y), draw: () => mushrooms(g, mid(x), foot(y), x + y) });
      if (ch === 'n') things.push({ y: foot(y) + 1, draw: () => doorway(g, mid(x), foot(y) + 4) });
    }
  }
  if (s.place === 'valley') {
    for (const c of p.cups) if (isLit(s, c.id)) shadeOf(c.id, grown(c.id), 1);
    for (const f of fading) shadeOf(f.id, f.far, 1 - f.t);
  }
  starlight(x0, y0, x1, y1, mid);
  for (const q of pads) {
    if (q.t < 0) continue;
    const r = q.t < 0.15 ? 4 : q.t > 1.1 ? 3 : 7;
    g.fillStyle = '#3f6045'; g.fillRect(mid(q.x) - r, q.y * T + 8 - (r >> 1), r * 2, r + 2);
    g.fillStyle = '#8fb271'; g.fillRect(mid(q.x) - r + 1, q.y * T + 8 - (r >> 1), r * 2 - 2, Math.max(2, r - 2));
  }
  if (demo) demo.over.forEach(([x, y], i) => {
    const t = calm.matches ? 1 : demo!.t - 0.3 - i * 0.18;
    const r = t < 0 ? 0 : t < 0.15 ? 4 : demo!.t > DEMO - 0.4 && !calm.matches ? 3 : 7;
    if (!r) return;
    g.fillStyle = '#3f6045'; g.fillRect(mid(x) - r, y * T + 8 - (r >> 1), r * 2, r + 2);
    g.fillStyle = '#8fb271'; g.fillRect(mid(x) - r + 1, y * T + 8 - (r >> 1), r * 2 - 2, Math.max(2, r - 2));
  });
  if (s.place === 'underroot') {
    const on = hallOn();
    for (const [at, who] of [[HALL.rings.you, me], [HALL.rings.it, copy]] as const) {
      ring(g, mid(at[0]), foot(at[1]) - 1, !on || Math.hypot(who.x - at[0], who.y - at[1]) < 0.3, on ? 1 : 0.5, calm.matches ? 0 : time);
    }
  }
  if (s.flags.barefoot && s.place === 'underroot') shoes(g, mid(7) + 11, foot(14) + 1);
  // The light falls on the ground first. Only a little of it goes over the things that stand there,
  // so that the walker keeps their colours in the middle of it.
  const hx = mid(me.x) + handAt(me.face);
  const hy = foot(me.y) - 9 - me.lift - perch();
  const lampR = 26 + s.lantern * 14;
  // At the top, you shut your lantern too.
  const hushed = s.place === 'valley' && shutNow() && (!!rest2 || seated()) ? (rest2 && !calm.matches ? Math.min(1, (rest2.t - REST.shut) / 0.8) : 1) : 0;
  const shine = (lamp: number, stone: number): void => {
    g.globalCompositeOperation = 'lighter';
    if (s.lantern && !hushed) g.drawImage(glow(lampR, WARM, lamp), hx - lampR, hy - lampR);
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
  if (s.place === 'valley') valleyThings(things, mid, foot);
  for (const n of p.people) if (n.id !== 'other') things.push({ y: foot(n.at[1]), draw: () => person(g, n.id, mid(n.at[0]), foot(n.at[1]) + (n.id === 'orrel' ? 2 : 0), time, !!s.flags.orrel) });
  for (const c of p.carvings) things.push({ y: foot(c.at[1]) - 2, draw: () => slab(g, mid(c.at[0]), foot(c.at[1]) - 1, s.carvings.includes(c.id), time + c.id) });
  if (s.place === 'clearing') {
    if (!s.flags.orrel) for (const y of [15.4]) things.push({ y: foot(y), draw: () => { brambles(g, mid(20.6), foot(y)); brambles(g, mid(21.8), foot(y) - 2); } });
    things.push({ y: 6 * T, draw: () => ladder(g, mid(18), 4 * T, 6 * T, !!s.flags.ladder) });
  }
  if (s.place === 'mill') {
    things.push({ y: 9 * T, draw: () => millHouse(g, 3 * T, 9 * T, panes()) });
    if (panes() > 1 && !calm.matches) {
      for (let i = 0; i < 6; i++) {
        const k = (time * 0.12 + i / 6) % 1;
        things.push({ y: 9 * T + 1, draw: () => { g.fillStyle = `rgba(222,214,214,${(0.4 * (1 - k)).toFixed(2)})`; const r = 2 + Math.floor(k * 5); g.fillRect(3 * T + 76 + Math.round(Math.sin(k * 5 + i) * 5), 9 * T - 92 - Math.round(k * 46), r, r); } });
      }
    }
  }
  if (s.place === 'underroot') {
    if (s.flags.wheel) for (let i = 0; i < 3; i++) {
      // The hum of the wheel, coming down through the lamp-root.
      const k = calm.matches ? (i + 1) / 4 : (time * 0.28 + i / 3) % 1;
      things.push({ y: foot(13) + 1, draw: () => { g.globalAlpha = 0.5 * (1 - k); g.fillStyle = '#9fd0e6'; const r = 8 + k * 40; for (let a = 0; a < 6.283; a += 0.1) g.fillRect(Math.round(mid(5) + Math.cos(a) * r), Math.round(foot(13) - 14 + Math.sin(a) * r * 0.5), 2, 1); g.globalAlpha = 1; } });
    }
    [4, 6, 8, 10].forEach((x, i) => things.push({ y: 0, draw: () => smallDoor(g, mid(x), 13 * T, !(s.flags.root && time > givenAt + 0.7 + i * 0.45), calm.matches ? 0 : time + i * 1.7, !!s.flags.wheel) }));
  }
  if (mothsAt(s)) things.push({ y: foot(swarm.y) + 1, draw: () => moths(g, mid(swarm.x), foot(swarm.y), time, calm.matches) });
  const feet = foot(me.y);
  things.push({ y: feet + (perch() ? 4 : 0), draw: () => { if (seated()) sitting(g, mid(me.x), feet, me.face, false, 'none'); else walker(g, mid(me.x), feet, me.face, me.phase, !!me.step || !!rest2, me.lift + perch(), !!s.flags.barefoot); } });
  if (demo) {
    const q = demo;
    // Over the water once, and a moment on the far side. Without motion it just stands there.
    const k = calm.matches ? 1 : Math.max(0, Math.min(1, (q.t - 0.9) / 0.55));
    const x = q.from[0] + (q.to[0] - q.from[0]) * k;
    const y = q.from[1] + (q.to[1] - q.from[1]) * k;
    const face: Facing = q.to[0] > q.from[0] ? 'right' : q.to[0] < q.from[0] ? 'left' : q.to[1] > q.from[1] ? 'down' : 'up';
    if (q.t > 0.5 || calm.matches) things.push({ y: foot(y) + 1, draw: () => {
      g.globalAlpha = q.t > DEMO - 0.4 && !calm.matches ? 0.35 : 0.75;
      walker(g, mid(x), foot(y), face, 0, k > 0 && k < 1, Math.round(Math.sin(k * Math.PI) * (3 + q.over.length * 2)), true);
      g.globalAlpha = 1;
    } });
  }
  if (s.place === 'underroot' && !s.flags.copy) {
    const other: Record<Facing, Facing> = { left: 'right', right: 'left', up: 'up', down: 'down' };
    things.push({ y: foot(copy.y), draw: () => {
      g.globalAlpha = 0.6;
      const shake = !calm.matches && time > bumped && time < bumped + 0.3 ? Math.round(Math.sin(time * 60) * 1.4) : 0;
      walker(g, mid(copy.x) + shake, foot(copy.y), inHall(s.at) ? other[me.face] : 'up', me.phase, !!me.step && inHall(s.at), 0, false, true);
      g.globalAlpha = 1;
    } });
  }
  if (gone) { const q = gone; things.push({ y: foot(q.y), draw: () => { g.globalAlpha = 0.6 * Math.max(0, 1 - q.t / 1.4); walker(g, mid(q.x), foot(q.y), 'left', 0, false, 0, false, true); g.globalAlpha = 1; } }); }
  const imp = scene ? sceneCopy() : null;
  if (imp) things.push({ y: foot(imp.y), draw: () => { g.globalAlpha = 0.6 * imp.see; walker(g, mid(imp.x), foot(imp.y), imp.face, scene!.t * 2.6 % 1, imp.walking, 0, false, true); g.globalAlpha = 1; } });
  things.sort((a, b) => a.y - b.y).forEach((t) => t.draw());
  g.drawImage(over, 0, 0);
  if (hushed) {
    g.fillStyle = `rgba(28,14,54,${(0.42 * hushed).toFixed(2)})`;
    g.fillRect(cx, cy, VW, VH);
    for (const q of smallOnes()) if (q.out >= 1) { g.fillStyle = '#ffe9c0'; g.fillRect(mid(q.x) - 3, foot(q.y) - 4, 1, 1); g.fillRect(mid(q.x) + 1, foot(q.y) - 4, 1, 1); }
  }

  // Light
  shine(0.07, 0.1);
  g.globalCompositeOperation = 'lighter';
  for (const b of bursts) { const r = 20 + Math.floor(b.t * 7) * 10; g.globalAlpha = Math.max(0, 1 - b.t); g.drawImage(glow(r, WARM, 0.6), mid(b.x) - r, b.y * T + 8 - r); g.globalAlpha = 1; }
  if (s.place === 'mill') [3 * T + 81, 3 * T + 19].forEach((x, i) => { if (panes() > i) g.drawImage(glow(26, [240, 150, 80], 0.5), x - 26, 9 * T - 34 - 26); });
  // A sleeping stone with a hollow in its brow, and somebody with a light.
  if (s.place === 'clearing' && !s.flags.orrel && s.lantern && Math.hypot(me.x - 11, me.y - 14) < 7) { g.globalAlpha = calm.matches ? 0.7 : 0.5 + Math.sin(time * 2.4) * 0.35; g.drawImage(glow(16, WARM, 0.6), mid(11) - 16, foot(14) + 2 - 27 - 16); g.globalAlpha = 1; }
  g.globalCompositeOperation = 'source-over';
  g.restore();

  if (p.dark) {
    const d = dark.g;
    d.globalCompositeOperation = 'source-over';
    d.clearRect(0, 0, VW, VH);
    d.fillStyle = s.flags.root ? 'rgba(12,8,14,0.38)' : 'rgba(9,6,12,0.66)';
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
  starshine(mid);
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
  }
  const held = hushed ? 0 : Math.max(0, s.lantern - flies.filter((f) => f.home).length);
  for (let i = 0; i < held; i++) {
    const a = (calm.matches ? 0 : time * 1.5) + (i * 6.283) / Math.max(1, held);
    const r = i === 0 ? 0 : 6;
    spark(g, Math.round(hx + Math.cos(a) * r), Math.round(hy + 3 + Math.sin(a) * r * 0.6), 9);
  }
  // Whoever has found six carvings has as many small lights for company, and in the end eight.
  const n8 = s.carvings.length;
  if (n8 >= 6) {
    for (let i = 0; i < n8; i++) {
      const a = (calm.matches ? 0 : time * 0.8) + (i * 6.283) / n8;
      g.fillStyle = '#d9c8f2';
      g.fillRect(Math.round(mid(me.x) + Math.cos(a) * 15), Math.round(foot(me.y) - 9 - me.lift + Math.sin(a) * 8), 2, 2);
    }
  }
  for (const f of flies) {
    if (f.t < 0) continue;
    const to: XY = f.home && f.b[1] !== 12.4 ? [me.x, me.y - 0.4] : f.b;
    for (const [lag, r] of [[0.12, 7], [0.06, 9], [0, 15]] as const) {
      const k = Math.max(0, f.t - lag);
      const e = k * k * (3 - 2 * k);
      spark(g, mid(f.a[0] + (to[0] - f.a[0]) * e), Math.round((f.a[1] + (to[1] - f.a[1]) * e - Math.sin(e * Math.PI) * f.high) * T) + 8, r);
    }
  }
  for (const b of bits) {
    const k = b.t / b.life;
    const x = mid(b.x);
    const y = Math.round(b.y * T) + 8;
    g.globalAlpha = Math.min(1, (1 - k) * 2);
    if (b.kind === 'moss') { const w = k < 0.12 || k > 0.8 ? 2 : 4; g.fillStyle = '#5f8a58'; g.fillRect(x - (w >> 1), y, w, 2); g.fillStyle = '#a5c47f'; g.fillRect(x, y, 1, 1); } else if (b.kind === 'moth') {
      const wob = Math.round(Math.sin(b.t * 5 + b.vx) * 3);
      g.fillStyle = '#d9c8f2';
      if (Math.sin(b.t * 22) > 0) { g.fillRect(x - 2, y + wob, 2, 2); g.fillRect(x + 1, y + wob, 2, 2); } else { g.fillRect(x - 1, y + wob - 1, 1, 3); g.fillRect(x + 1, y + wob - 1, 1, 3); }
    } else { g.fillStyle = k < 0.4 ? '#fff0cc' : '#ffd996'; g.fillRect(x, y, k < 0.5 ? 2 : 1, k < 0.5 ? 2 : 1); }
    g.globalAlpha = 1;
  }
  if (heading && calm.matches) {
    const d = Math.hypot(heading[0] - me.x, heading[1] - me.y) || 1;
    g.fillStyle = hunting() ? '#d9c8f2' : '#ffd996';
    if (d > 1.6) for (const n of [1.3, 1.9, 2.5]) g.fillRect(mid(me.x + ((heading[0] - me.x) / d) * n) - 1, Math.round((me.y + ((heading[1] - me.y) / d) * n) * T) + 6, 3, 3);
  }
  if (s.flags.seen) glimmers();
  if (s.place === 'clearing' && !s.flags.orrel) snore(g, mid(11) + 18, foot(14) - 38, calm.matches ? 1.2 : time);
  if (thought) thoughts(g, Math.max(cx + 34, Math.min(cx + VW - 34, mid(me.x))), foot(me.y) - 24, thought.what, thought.need, thought.have, calm.matches ? 0 : thought.t);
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

/** The shadow of the standing stone beside a lit stone, as far as it reaches by now. */
function shadeOf(id: string, far: number, strength: number): void {
  const lane = shadow(id);
  if (!lane.length || far <= 0) return;
  const [a, b] = [lane[0]!, lane[1] ?? lane[0]!];
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const x = (a[0] - dx) * T + 8;
  const y = (a[1] - dy) * T + 11;
  shade(g, x, y, x + dx * Math.round((far + 0.5) * T), y + dy * Math.round((far + 0.5) * T), strength);
}
/** The Bales, the other one with a lantern, and the small ones. */
function valleyThings(things: Thing[], mid: (x: number) => number, foot: (y: number) => number): void {
  const now = calm.matches ? 0 : time;
  s.bales.forEach((b, i) => {
    const h = herd.find((q) => q.i === i);
    let [x, y]: [number, number] = h && !h.done ? [h.x, h.y] : [b[0], b[1]];
    let dir = h ? h.dir : i < 2 ? 'left' as const : 'right' as const;
    let walking = !!h && !h.done && !(h.x === h.from[0] && h.y === h.from[1]);
    if (ahead && i === 0) { const q = along(SHUFFLE, ahead.t); [x, y] = [q.x, q.y]; walking = q.dx !== 0 && !calm.matches; dir = ahead.t < 3.5 && !q.dx ? 'left' : q.dx > 0 ? 'right' : 'left'; }
    const wet = PLACES.valley.rows[Math.round(y)]![Math.round(x)] === '~';
    things.push({ y: foot(y) - (wet ? 2 : 0), draw: () => bale(g, { x: mid(x), y: foot(y), dir, walking, wet, t: now, seed: i + 1 }) });
  });
  const blaze = (x: number, y: number, r: number): void => {
    g.globalCompositeOperation = 'lighter';
    g.drawImage(glow(r, WARM, 0.55), x - r, y - r);
    g.globalCompositeOperation = 'source-over';
  };
  const crown = (x: number, y: number): void => {
    // Six lights, going round a lantern that is nearly full.
    for (let i = 0; i < 6; i++) { const a = now * 1.2 + i * 1.047; spark(g, Math.round(x + Math.cos(a) * 13), Math.round(y - 4 + Math.sin(a) * 7), 10); }
  };
  if (ahead) {
    const q = along(AHEAD, calm.matches ? 0 : ahead.t);
    const hop = ahead.t > 1.5 && ahead.t < 2.1 ? Math.round(Math.sin((ahead.t - 1.5) / 0.6 * Math.PI) * 10) : 0;
    const see = Math.max(0, Math.min(1, (calm.matches ? AHEAD_END - 1 : 4.4) - ahead.t));
    const face: Facing = ahead.t < 0.6 ? 'right' : q.dx > 0 && Math.abs(q.dx) >= Math.abs(q.dy) && ahead.t > 2.1 ? 'right' : 'up';
    if (see) things.push({ y: foot(q.y), draw: () => {
      g.globalAlpha = see;
      blaze(mid(q.x) + handAt(face), foot(q.y) - 9 - hop, 74);
      walker(g, mid(q.x), foot(q.y), face, ahead!.t * 2.6 % 1, !calm.matches && !!(q.dx || q.dy), hop, true, true);
      crown(mid(q.x) + handAt(face), foot(q.y) - 9 - hop);
      g.globalAlpha = 1;
    } });
  }
  const [ox, oy] = PLACES.valley.people[0]!.at;
  things.push({ y: foot(oy), draw: () => {
    const shut = shutNow();
    if (!shut) blaze(mid(ox) - 9, foot(oy) - 5, 92);
    sitting(g, mid(ox), foot(oy), rest2 || seated() ? 'right' : 'up', true, shut ? 'shut' : 'open');
    if (!shut) crown(mid(ox) - 9, foot(oy) - 5);
  } });
  smallOnes().forEach((q, i) => things.push({ y: foot(q.y), draw: () => littleOne(g, mid(q.x), foot(q.y), i, q.out, now) }));
}

/** How many windows of the mill are lit. */
const panes = (): number => (!s.flags.wheel ? 0 : time > givenAt + 1.5 ? 2 : time > givenAt + 0.8 ? 1 : 0);

/** The moss glimmers around a carving that is still to be found: over a wide patch at first, a small one later. */
function glimmers(): void {
  for (const c of PLACES[s.place].carvings) {
    if (s.carvings.includes(c.id)) continue;
    const wide = glimmer(looked);
    const n = Math.min(34, 14 + Math.floor(looked / 4));
    for (let i = 0; i < n; i++) {
      const k = calm.matches ? 0.5 : (time * 0.3 + hash(i, c.id, 3)) % 1;
      const turn = calm.matches ? 0 : Math.floor(time * 0.3 + hash(i, c.id, 3));
      const a = hash(i, turn, 5 + c.id) * 6.283;
      const r = Math.sqrt(hash(i, turn, 6 + c.id)) * wide;
      const x = Math.round((c.at[0] + Math.cos(a) * r) * T) + 8;
      const y = Math.round((c.at[1] + Math.sin(a) * r) * T) + 8;
      const t = ground(s, Math.floor(x / T), Math.floor(y / T));
      if (t === '#' || t === 'H' || t === 'X') continue;
      g.globalAlpha = Math.sin(k * Math.PI);
      g.fillStyle = i % 3 ? '#c9d86f' : '#eef0a0'; // round and mossy: a cross is a star
      g.fillRect(x, y, 2, 2);
      if (k > 0.35 && k < 0.65) { g.fillRect(x - 1, y, 4, 2); g.fillRect(x, y - 1, 2, 4); }
      g.globalAlpha = 1;
    }
  }
}

/** The stars in still water. Any light of your own drowns them, except the ones that have come to stay. */
function starlight(x0: number, y0: number, x1: number, y1: number, mid: (x: number) => number): void {
  const p = PLACES[s.place];
  const wink = (x: number, y: number): number => (calm.matches ? 0.85 : 0.75 + Math.sin(time * (0.7 + hash(x, y, 21)) + x * 3 + y) * 0.25);
  const see = Math.max(empty, joined);
  if (see > 0) {
    for (let y = Math.max(0, y0); y < Math.min(p.rows.length, y1); y++) for (let x = Math.max(0, x0); x < Math.min(p.rows[0]!.length, x1); x++) {
      if (hash(x, y, 20) > 0.3 || !isStill(x, y)) continue;
      star(g, x * T + 3 + Math.floor(hash(x, y, 22) * 10), y * T + 3 + Math.floor(hash(x, y, 23) * 10), see * wink(x, y));
    }
  }
  for (const { place, at } of STARS) {
    if (place !== s.place) continue;
    const y = at[1] * T + 9;
    puddle(g, mid(at[0]), y);
    const see = s.stars.includes(place) ? 1 : empty;
    if (see > 0) star(g, mid(at[0]), y, see * wink(at[0], at[1]), true);
  }
  if (joined) {
    const at = POND.map(([x, y]) => [mid(x), y * T + 8] as const);
    const long = at.map((a, i) => Math.hypot(at[(i + 1) % 3]![0] - a[0], at[(i + 1) % 3]![1] - a[1]));
    const all = long.reduce((a, b) => a + b);
    const gleam = calm.matches || joined < 1 ? -99 : (time * 14) % all; // a glint that goes round
    let n = 0;
    at.forEach((a, i) => {
      const b = at[(i + 1) % 3]!;
      for (let d = 0; d < long[i]! && n < joined * all; d++, n++) {
        const near = Math.max(0, 1 - Math.abs(n - gleam) / 6);
        g.globalAlpha = 0.5 + near * 0.5;
        g.fillStyle = near > 0.5 ? '#f4f8ff' : '#a9c4ee';
        g.fillRect(Math.round(a[0] + ((b[0] - a[0]) * d) / long[i]!), Math.round(a[1] + ((b[1] - a[1]) * d) / long[i]!), 1, 1);
      }
    });
    g.globalAlpha = 1;
  }
  if (s.place === 'clearing') POND.forEach((at, i) => { if (s.stars.includes(STARS[i]!.place)) star(g, mid(at[0]), at[1] * T + 8, wink(at[0], at[1]), true); });
}

/** A star has just come to stay: it shines up round your feet for a moment. Without motion it only shines. */
function starshine(mid: (x: number) => number): void {
  const k = (time - risen) / 3.2;
  const at = STARS.find((q) => q.place === s.place)?.at;
  if (k >= 1 || !at || s.stars[s.stars.length - 1] !== s.place) return;
  const x = mid(at[0]);
  const y = at[1] * T + 9;
  const see = Math.min(1, (1 - k) * 2) * (calm.matches ? 1 : Math.min(1, k * 8));
  g.globalCompositeOperation = 'lighter';
  g.globalAlpha = see;
  g.drawImage(glow(44, STAR, 0.5), x - 44, y - 48);
  g.drawImage(glow(20, STAR, 0.4), x - 20, y - 22);
  g.globalCompositeOperation = 'source-over';
  g.fillStyle = '#d5e4ff';
  for (const lag of [0, 0.22]) {
    const r = calm.matches ? 14 + lag * 40 : (k - lag) * 44;
    if (r <= 0) continue;
    g.globalAlpha = see * (calm.matches ? 0.8 : Math.max(0, 1 - r / 44));
    for (let a = 0; a < 6.283; a += 0.05) g.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r * 0.55), 2, 1);
  }
  g.globalAlpha = 1;
}

function glint(x: number, y: number): void {
  for (let i = 0; i < 2; i++) {
    const k = (time * 0.16 + hash(x, y, i)) % 1;
    if (k > 0.3) continue;
    g.fillStyle = s.place === 'mill' ? '#4d8f92' : s.place === 'valley' ? '#8d6f9e' : '#4a5b7c';
    const w = 2 + Math.floor(Math.sin((k / 0.3) * Math.PI) * 5);
    g.fillRect(x * T + 3 + Math.floor(hash(x, y, i + 4) * 6), y * T + 5 + Math.floor(hash(x, y, i + 8) * 9) + (s.place === 'mill' ? Math.floor(k * 20) : 0), w, 1);
  }
}

function exit(at: XY, W: number, H: number): void {
  if (s.place === 'clearing' && ((at[0] === 23 && !s.flags.orrel) || (at[0] === 6 && !s.flags.seen))) return;
  const near = Math.hypot(me.x - at[0], me.y - at[1]) < 2.5; // no arrow on top of the walker
  const [dx, dy] = at[0] <= 1 ? [-1, 0] : at[0] >= W - 1 ? [1, 0] : at[1] <= 1 ? [0, -1] : [0, H > 0 ? 1 : 0];
  const k = calm.matches ? 1 : Math.floor(time * 2.5) % 3;
  const x = at[0] * T + 8 - dx! * 12 + dx! * k;
  const y = at[1] * T + 8 - dy! * 12 + dy! * k;
  g.globalCompositeOperation = 'lighter';
  g.drawImage(glow(26, [190, 170, 230], 0.45), at[0] * T + 8 - 26, at[1] * T + 8 - 26);
  g.globalCompositeOperation = 'source-over';
  // Nor half under the title or the buttons: all of it shows, or none.
  const up = y - eye.y;
  if (near || up < 8 + 52 / scale || up > VH - 8 - 68 / scale) return;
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
  [(sx / scale + eye.x) / T - 0.5, (sy / scale + eye.y) / T - 0.5];

function thingsHere(): { want: Want; x: number; y: number; r: number }[] {
  const p = PLACES[s.place];
  const out: { want: Want; x: number; y: number; r: number }[] = [];
  const add = (want: Want, r = 1.15, dy = -0.25): void => { out.push({ want, x: want.at[0], y: want.at[1] + dy, r }); };
  for (const c of p.cups) if (c.id !== 'O') add({ kind: 'cup', id: c.id, at: c.at }, c.gift ? 1.3 : 1.1, c.gift ? -0.25 : -0.45);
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
  }
  const m = mothsAt(s);
  if (m) add({ kind: 'moths', at: m }, 1.3);
  if (s.place === 'valley') for (const b of s.bales) if (tile(s, b[0], b[1]) === 'bale') add({ kind: 'bale', at: b }, 1.2, -0.3);
  if (s.place === 'underroot') {
    if (!s.flags.copy) add({ kind: 'light', id: 'copy', at: s.copy });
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
  // Water you can hop is a way over, not a place to stand.
  const hop = me.step ? null : hops(s, s.at).find((st) => st.over.some((o) => same(o, at)));
  if (hop) { walkTo(hop.at); return; }
  // Water right in front of you answers for itself, wherever else the way might lead.
  if (s.flags.barefoot && !me.step && beside(s.at, at) && tile(s, at[0], at[1]) === 'gap') { want = null; me.path = []; why(at); return; }
  const off = walkTo(at);
  // Nowhere closer to go: the walker says why, rather than nothing at all.
  if (off > 0.5 && !me.path.length && !me.step) { want = null; why(at); return; }
  if (off <= 1.5) want = me.path.length ? { kind: 'ground', at: me.path[me.path.length - 1]!.at } : null;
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
  if (mode === 'talk') { if (!$('talk-close').hidden) closeTalk(); return; }
  if (mode === 'valley') { hurryOn(); return; }
  if (mode === 'scene') { closeScene(); return; }
  if (mode !== 'play') return;
  if (performance.now() < deaf) return;
  try { stage.setPointerCapture(e.pointerId); } catch { /* a pointer that is already gone */ }
  press = { id: e.pointerId, sx: e.clientX, sy: e.clientY, t: performance.now() };
  follow = null;
  hush();
  look2 = null;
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
  if (follow) { follow = null; me.path = []; if (!me.step) meet(); }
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
  if (mode === 'valley' && (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); hurryOn(); return; }
  if (e.key === 'Escape' && mode === 'talk') { closeTalk(); return; }
  if (e.key === 'Escape' && mode === 'panel' && !$('panel').hidden) { closePanel(); return; }
  if (mode !== 'play') return;
  const onButton = document.activeElement instanceof HTMLButtonElement;
  if (KEYS[e.key]) {
    e.preventDefault(); down.add(e.key); want = null; hush();
    if (onButton) stage.focus({ preventScroll: true }); // walking on, so Enter is for the forest again
  } else if ((e.key === 'Enter' || e.key === ' ') && !onButton) {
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
addEventListener('keyup', (e) => { down.delete(e.key); if (!down.size && !me.step && mode === 'play') meet(); });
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
/** With `at` and `of`, small dots under it show that there is more to ask for. */
function note(text: string, at = 0, of = 0): void {
  if (!text) return;
  $('note').textContent = text;
  if (of) {
    const row = document.createElement('span');
    row.className = 'steps';
    row.append(...pips(of, at));
    $('note').append(row);
  }
  $('note').classList.add('is-on');
  covered($('note'));
  clearTimeout(noteTimer);
  noteTimer = window.setTimeout(hush, 2600 + text.length * 55);
}
function hush(): void { $('note').classList.remove('is-on'); if ($('talk').hidden) covered(null); }

/** What a picture shows, for those who have it read to them. */
function told(text: string): void { $('told').textContent = text; }

/** A picture over the walker's head: what is missing, or what is in the way. */
function think(what: Thought, text: string, need = 0, have = 0): void {
  silence(); // one bubble at a time
  thought = { what, need, have, t: 0 };
  told(text);
}

// People speak in the forest, not in a box: a line or two over their heads, and
// you can walk off whenever you like.
let saying: { who: Who; at: XY; lines: string[]; i: number; t: number } | null = null;
const HEAD: Record<Who, number> = { orrel: 48, mirren: 27, tansy: 17, other: 22 };
function say(who: Who, lines: string[], wait = 0): void {
  if (!lines.length) return;
  saying = { who, at: PLACES[s.place].people.find((q) => q.id === who)!.at, lines, i: -1, t: calm.matches ? 0 : -wait };
}
function silence(): void { saying = null; $('say').hidden = true; }
function speech(dt: number): void {
  if (!saying) return;
  saying.t += dt;
  const q = saying;
  const over = q.i >= 0 && q.t > (q.i < q.lines.length - 1 ? 2.6 : 5);
  if ((q.i < 0 && q.t >= 0) || (over && q.i < q.lines.length - 1)) {
    q.i++;
    q.t = 0;
    $('say').textContent = q.lines[q.i]!;
    $('say').hidden = false;
    blip.talk(q.who);
  } else if (over || (q.i === q.lines.length - 1 && Math.hypot(me.x - q.at[0], me.y - q.at[1]) > 2.4)) { silence(); return; }
  if (q.i < 0) return;
  const el = $('say');
  const half = el.offsetWidth / 2 + 8;
  const x = ((q.at[0] + 0.5) * T - eye.x) * scale;
  // Under their feet when you don't stand there, so that doors and houses stay in sight.
  const under = q.who !== 'orrel' && q.who !== 'other' && me.y < q.at[1] + 0.6;
  const y = ((q.at[1] + 1) * T - (under ? 0 : HEAD[q.who]) - eye.y) * scale;
  el.classList.toggle('is-under', under);
  const left = Math.max(half, Math.min(innerWidth - half, x));
  el.style.left = `${left}px`;
  el.style.top = `${Math.max(118, y)}px`;
  el.style.setProperty('--tip', `${x - left}px`);
  // No words hanging at the edge when the picture has moved on from whoever said them.
  el.style.visibility = Math.abs(x - left) > half - 20 ? 'hidden' : '';
}

function openTalk(which: 'pic' | 'choice'): void {
  stop();
  hush();
  silence();
  mode = 'talk';
  $('talk-pic').hidden = false;
  for (const id of ['talk-count', 'talk-close']) $(id).hidden = which !== 'pic';
  for (const id of ['talk-text', 'talk-choice']) $(id).hidden = which !== 'choice';
  document.body.classList.add('is-talking');
  $('talk').hidden = false;
  $('talk').setAttribute('aria-label', which === 'pic' ? 'A carving' : 'A choice');
  covered($('talk'));
}
function closeTalk(): void {
  if (justFound && (s.carvings.length === 6 || s.carvings.length === 8)) { bloom([me.x, me.y - 0.5]); blip.great(); if (s.carvings.length === 8) told(TOLD.all); }
  justFound = false;
  $('talk').hidden = true;
  covered(null);
  deaf = performance.now() + 350;
  document.body.classList.remove('is-talking');
  mode = 'play';
  mood('walk');
  stage.focus({ preventScroll: true });
}
/** The one question in the game. Everything goes quiet for it. */
function ask(here: 'wheel' | 'root', then: () => void): void {
  openTalk('choice');
  const c = $<HTMLCanvasElement>('talk-pic');
  either(c.getContext('2d')!, here);
  c.setAttribute('aria-label', TOLD.either);
  mood('hush');
  $('talk-text').textContent = GIFT.ask;
  $('talk-yes').textContent = GIFT.yes;
  $('talk-no').textContent = GIFT.no;
  covered($('talk'));
  $('talk-no').focus({ preventScroll: true });
  $('talk-yes').onclick = () => { closeTalk(); then(); };
  $('talk-no').onclick = closeTalk;
}
$('talk-close').addEventListener('click', closeTalk);

const pips = (of: number, n: number): HTMLElement[] => Array.from({ length: of }, (_, i) => {
  const e = document.createElement('i');
  e.className = i < n ? 'mark is-found' : 'mark';
  return e;
});
function hud(): void {
  layers(s.lantern);
  $('lantern').replaceChildren(...[0, 1, 2, 3].map((i) => {
    const e = document.createElement('i');
    e.className = i < s.lantern ? 'pip is-lit' : 'pip';
    return e;
  }));
  $('lantern').setAttribute('aria-label', `Lights in the lantern: ${s.lantern}`);
}
// Each tap on Hint tells one step more. When things have moved on, it begins again.
let nudged = '';
let hinted = 0;
$('goal').addEventListener('click', () => {
  closeScene();
  if (mode !== 'play' || performance.now() < deaf) return;
  const steps = goal(s, save.been);
  hinted = nudged === steps.join() ? (hinted + 1) % steps.length : 0;
  nudged = steps.join();
  note(steps[hinted]!, hinted + 1, steps.length);
});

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
  $('panel-end').hidden = true;
  document.body.classList.remove('is-valley');
  if (!save.met.includes('top')) save.met.push('top');
  mood('walk');
  keep();
  told(TOLD.other2);
}
const lying = matchMedia('(min-width: 540px) and (max-height: 500px)');
function paintMap(): void {
  const how = lying.matches ? WIDE : TALL;
  const c = $<HTMLCanvasElement>('map');
  [c.width, c.height] = how.size;
  drawMap(c.getContext('2d')!, save, how);
  $('map-names').replaceChildren(...PLACE_ORDER.map((id) => {
    const e = document.createElement('span');
    e.textContent = save.been.includes(id) ? PLACES[id].name : '?';
    // Which places still have something to find, but not where in them.
    if (save.been.includes(id) && (s.carvings.length || s.flags.seen)) {
      const all = PLACES[id].carvings;
      const m = document.createElement('b');
      m.append(...pips(all.length, all.filter((c) => s.carvings.includes(c.id)).length));
      m.setAttribute('role', 'img');
      m.setAttribute('aria-label', `, carvings found: ${all.filter((c) => s.carvings.includes(c.id)).length} of ${all.length}`);
      e.append(m);
    }
    e.className = save.been.includes(id) ? '' : 'is-far';
    const [x, y, w] = how.at[id];
    e.style.left = `${((x + w / 2) / how.size[0]) * 100}%`;
    e.style.top = `${(y / how.size[1]) * 100}%`;
    return e;
  }));
}
lying.addEventListener('change', paintMap);
function openMap(): void {
  closeScene();
  if (mode !== 'play' || performance.now() < deaf) return;
  paintMap();
  openPanel('map');
}
$('open-map').addEventListener('click', openMap);
$('open-menu').addEventListener('click', () => { closeScene(); if (mode === 'play' && performance.now() > deaf) openPanel('menu'); });
for (const k of ['map', 'menu', 'end']) $(`${k}-close`).addEventListener('click', closePanel);
$('panel').addEventListener('pointerdown', (e) => { if (e.target === $('panel') && performance.now() > deaf) closePanel(); });

function showSound(on: boolean): void {
  $('sound').setAttribute('aria-pressed', String(on));
  $('sound').textContent = on ? 'Sound: on' : 'Sound: off';
}
let loud = soundWanted();
showSound(loud);
function setSound(on: boolean): void { loud = on; sound(on, s.place); keepSound(on); showSound(on); layers(s.lantern); }
$('sound').addEventListener('click', () => setSound(!loud));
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
function intro(): void { note(FIRST); stage.focus({ preventScroll: true }); }
function begin(): void {
  document.body.classList.remove('is-title');
  $('title').hidden = true;
  mode = 'play';
  const isNew = save.seconds < 1;
  keep();
  if (isNew) { intro(); stillWater(6); return; }
  stage.focus({ preventScroll: true });
  if (isLit(s, 'Z')) openView('ledge'); // left in the middle of a scene
  else if (s.flags.end && !save.met.includes('top')) openView('top');
  else if (s.flags.seen && !save.been.includes('valley') && s.place === 'clearing' && s.at[1] <= 3) wayOver();
  else {
    if (s.flags.seen && !save.been.includes('valley')) quiet = 60; // there is somewhere new to go
    if (!meet()) openScene(); // left in the last step onto the rings
  }
}
$('begin').addEventListener('click', () => { if (loud) sound(true, s.place); else keepSound(false); layers(s.lantern); begin(); });
$('begin-loud').addEventListener('click', () => { setSound(true); begin(); });

/** What you are looking at: the forest from the ledge, or the sun from the top of the valley. */
let view: 'ledge' | 'top' = 'ledge';
/** Which of its pictures. */
let vista = 0;
let valleyAt = 0; // the clock itself never goes back: everything else is timed by it
let vistaTold = -1;
const VISTA = 3.6; // seconds for each
function openView(which: 'ledge' | 'top'): void {
  view = which;
  document.body.classList.add('is-valley');
  hush();
  silence();
  mode = 'valley';
  mood('wide');
  valleyAt = time;
  vista = 0;
  vistaTold = -1;
}
/** A tap turns the page, once there has been time to see it. The last one is never cut short. */
function hurryOn(): void {
  if (vista < (view === 'top' ? TOP : VALLEY).length - 1 && (vista % 1) * VISTA > 1.2) vista = Math.floor(vista) + 1;
}
/** The light comes back from the ledge stone, and there is a way over the edge that you had not seen. */
function ledgeOver(): void {
  mode = 'play';
  document.body.classList.remove('is-valley');
  deaf = performance.now() + 350;
  s = sceneOver(s);
  mood('walk');
  fly([9, 1.5], [me.x, me.y - 0.4], true, () => bloom([me.x, me.y - 0.5]), 0.6);
  changed();
  wayOver();
}
const OVER_EDGE: XY = [6, 1];
function wayOver(): void {
  quiet = 60; // the motes don't wait to show where it is
  glance([6, 3], 2.4);
  bloom(OVER_EDGE);
  told(TOLD.edge);
}
function playValley(dt: number): void {
  vista += dt / VISTA;
  const n = Math.floor(vista);
  const words = view === 'top' ? TOP : VALLEY;
  if (n >= words.length) {
    vista = words.length - 0.01;
    if (view === 'ledge') { ledgeOver(); return; }
    $('end-count').replaceChildren(...pips(8, s.carvings.length));
    $('end-count').setAttribute('aria-label', `Carvings found: ${s.carvings.length} of 8`);
    openPanel('end');
    deaf = performance.now() + 700; // for those tapping their way through
    return;
  }
  if (n === vistaTold) return;
  vistaTold = n;
  told(words[n]!);
  if (view === 'top') { if (!n) blip.great(); return; }
  if (n === 1) blip.caught(1);
  if (n === 2) blip.take();
  if (n === 3) blip.great();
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
addEventListener('pagehide', () => { if (mode !== 'title') keep(); });

if (save.seconds >= 1) { $('begin').textContent = 'Carry on'; $('begin-loud').textContent = 'Carry on with sound'; }
if (soundChosen()) $('begin-loud').hidden = true; // asked once, and then it is in the menu
resize();
start();
requestAnimationFrame(frame);

// For the browser checks in tests/: where a tile is on the screen, and how things stand.
Object.assign(window, {
  longDusk: {
    state: () => ({ ...s, mode, busy: !!me.step || me.path.length > 0, shy: [shy.x, shy.y], me: [me.x, me.y], heading, looked }),
    herding: () => herding().length,
    ways: () => PLACES[s.place].ways.map((v) => v.at),
    screen: (x: number, y: number) => [((x + 0.5) * T - eye.x) * scale, ((y + 0.5) * T - eye.y) * scale],
  },
});
