// Two rough rooms, each with one idea for the light. Nothing is saved.
import { carving, cup, handAt, T, walker, WARM, MOSS } from '../src/art.ts';
import type { Facing } from '../src/art.ts';
import { glow, lump, sheet } from '../src/pixels.ts';
import type { Ctx } from '../src/pixels.ts';
import { blip, rest, sound } from '../src/sound.ts';
import { bale, standing } from '../src/valley-art.ts';
import * as C from './cast.ts';
import type { XY } from './cast.ts';
import { paint } from './ground.ts';
import * as S from './sweep.ts';

const $ = <E extends HTMLElement>(id: string): E => document.getElementById(id) as E;
const stage = $<HTMLCanvasElement>('stage');
const g = stage.getContext('2d')!;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const same = C.same;
const FACES: Facing[] = ['up', 'right', 'down', 'left'];
const PULL = 20; // how far to pull before it counts, in px on the glass
const mid = (x: number): number => Math.round(x * T) + 8;
const foot = (y: number): number => Math.round(y * T) + 13;

let room: 'a' | 'b' = 'a';
let playing = false; let won = false;
let scale = 2; let VW = 0; let VH = 0;
let cam: [number, number] = [0, 0];
let ground = paint(C.CAST_MAP, 'mill');
let time = 0;
let found = false; let carve = 0;

// ------------------------------------------------------------------ the walker
const me = { at: [0, 0] as XY, x: 0, y: 0, from: [0, 0] as XY, t: 1, path: [] as XY[], face: 'up' as Facing, phase: 0 };
let goal: XY | null = null;
const rows = (): readonly string[] => (room === 'a' ? C.CAST_MAP : S.SWEEP_MAP);

// --------------------------------------------------------------------- room A
let cast = C.castStart();
interface Fly { from: XY; to: XY; t: number; len: number; stays: boolean; phase: 'out' | 'hang' | 'home'; wake: XY[] }
let flying: Fly[] = [];
let aim: { dir: number; x: number; y: number } | null = null;
let armed = false; // the keyboard's way of aiming
let queued = -1;
let moss = new Map<string, { at: XY; k: number; want: boolean; wait: number }>();
let thrown = 0; let called = 0; let turned = false;
let shake = 0;
let blooms: { x: number; y: number; t: number }[] = [];
let drops: { x: number; y: number; t: number }[] = [];

function grow(): void {
  const want = new Set(cast.lit.flatMap((l) => C.wake(l).map(String)));
  for (const [k, m] of moss) if (!want.has(k) && m.want) { m.want = false; m.wait = 0; }
  for (const l of cast.lit) C.wake(l).forEach((at, i) => { const k = `${at}`; const m = moss.get(k); if (!m) moss.set(k, { at, k: 0, want: true, wait: calm.matches ? 0 : 0.03 + i * 0.085 }); else m.want = true; });
}
function toss(d: number): void {
  if (!cast.have || won) { shake = 0.3; blip.no(); return; }
  const f = C.flight(cast, C.DIRS[d]!);
  const len = Math.abs(f.to[0] - cast.at[0]) + Math.abs(f.to[1] - cast.at[1]);
  me.face = FACES[d]!;
  if (!len) { shake = 0.3; blip.no(); return; }
  const l = { at: f.to, from: cast.at };
  if (!same(cast.at, C.castStart().at) && C.wet(...cast.at) && f.stays) turned = true;
  cast.have--; thrown += f.stays ? 1 : 0;
  flying.push({ from: cast.at, to: f.to, t: 0, len, stays: f.stays, phase: 'out', wake: C.wake(l) });
  if (f.stays) { cast.lit.push(l); grow(); }
  blip.hop(d + 2); tell(); pips();
}
function call(at: XY): void {
  const l = cast.lit.find((o) => same(o.at, at));
  if (!l || flying.some((f) => f.phase === 'out' && same(f.to, at))) return;
  if (!C.canCall(cast, l)) { shake = 0.3; blip.no(); say('That light is holding you up.'); return; }
  cast.lit = cast.lit.filter((o) => o !== l); called++;
  me.path = me.path.filter((p) => C.canStand(cast, ...p));
  // You may be halfway onto a tile of this moss: then you go back to where you came from.
  flying.push({ from: l.at, to: l.at, t: 0, len: 1, stays: false, phase: 'home', wake: [] });
  grow(); blip.take(); tell();
}

// --------------------------------------------------------------------- room B
interface Beast { at: XY; home: XY; x: number; y: number; to: XY | null; t: number; dir: Facing; heed: number; alone: number; path: XY[]; on: boolean; going: boolean; set: boolean }
let bales: Beast[] = [];
let dark: S.Shade | null = null;
const look = { a: 0, len: 0, see: 0, stone: 0 };
let led = 0;
const baleAt = (x: number, y: number, but?: Beast): boolean => bales.some((b) => b !== but && (same(b.at, [x, y]) || (b.to && same(b.to, [x, y]))));
const sunk = (b: Beast): boolean => S.water(...b.at);

function bales2(dt: number): void {
  dark = S.shadeFrom(me.at);
  const tip = dark?.tiles.at(-1);
  const held = bales.find((b) => b.on);
  for (const b of bales) {
    const shaded = !!dark?.tiles.some((t) => same(t, b.at));
    if (!dark) b.on = false;
    // Once it has settled in the water, the shade has to leave it before it can lead it away again.
    if (!shaded) b.set = false;
    if (shaded && !b.on && !b.set && !held && !same(b.at, me.at)) { b.heed += dt; if (b.heed > (sunk(b) ? 0.9 : 0.25)) { b.on = true; b.going = false; blip.bale(); } } else if (!shaded) b.heed = 0;
    b.alone = shaded || b.on || same(b.at, me.at) || b.going || S.side(me.at[1]) !== S.side(b.home[1]) || same(b.at, b.home) ? 0 : b.alone + dt;
    if (b.alone > (sunk(b) ? 30 : 14)) b.going = true;
    if (!b.to) {
      const to = b.on ? tip : b.going ? b.home : null;
      if (to && !same(to, b.at) && !same(b.at, me.at)) {
        const next = S.way(b.at, to, (x, y) => same(me.at, [x, y]) || same(me.from, [x, y]) && me.t < 1 || me.path[0] && same(me.path[0], [x, y]) || baleAt(x, y, b))[0];
        if (next) { if (b.on) { led++; tell(); } b.to = next; b.t = 0; b.dir = next[0] > b.at[0] ? 'right' : next[0] < b.at[0] ? 'left' : next[1] > b.at[1] ? 'down' : 'up'; }
      } else if (b.going) b.going = false;
    }
    if (b.to) {
      b.t += dt * 3;
      if (b.t >= 1) { b.at = b.to; b.to = null; if (sunk(b)) { b.on = false; b.set = true; b.heed = 0; drops.push({ x: b.at[0], y: b.at[1], t: 0 }); blip.place(2); tell(); } }
    }
    const k = b.to ? b.t : 0;
    b.x = b.at[0] + (b.to ? (b.to[0] - b.at[0]) * k : 0); b.y = b.at[1] + (b.to ? (b.to[1] - b.at[1]) * k : 0);
  }
  // The shade swings round rather than jumping.
  if (dark) {
    const a = Math.atan2(dark.dir[1], dark.dir[0]);
    const q = S.STONES[dark.stone]!;
    const len = (Math.max(Math.abs(me.at[0] - q[0]), Math.abs(me.at[1] - q[1])) + 1) * Math.hypot(...dark.dir);
    if (look.see < 0.05 || look.stone !== dark.stone || calm.matches) { look.a = a; look.len = calm.matches ? len : 0.5; look.stone = dark.stone; }
    const turn = Math.atan2(Math.sin(a - look.a), Math.cos(a - look.a));
    const k = 1 - Math.exp(-dt * 11);
    look.a += turn * k; look.len += (len - look.len) * k;
  }
  look.see += ((dark ? 1 : 0) - look.see) * (calm.matches ? 1 : 1 - Math.exp(-dt * 9));
  if (dark?.wall && S.at(...dark.wall) === '*' && !found) { found = true; blip.carving(1); }
}

// --------------------------------------------------------------------- walking
const free = (x: number, y: number): boolean => (room === 'a' ? C.canStand(cast, x, y) : S.land(x, y) ? !baleAt(x, y) : bales.some((b) => same(b.at, [x, y]) && !b.to && sunk(b)));
/** The way there, or to the nearest spot to it that can be reached. */
function route(to: XY): XY[] {
  const back = new Map<string, XY | null>([[`${me.at}`, null]]); const todo = [me.at]; let best = me.at;
  const far = (p: XY): number => Math.hypot(p[0] - to[0], p[1] - to[1]);
  for (const p of todo) { if (far(p) < far(best) - 0.01) best = p; for (const d of C.DIRS) { const n: XY = [p[0] + d[0], p[1] + d[1]]; if (!back.has(`${n}`) && free(...n)) { back.set(`${n}`, p); todo.push(n); } } }
  const out: XY[] = []; for (let p: XY | null = best; p && !same(p, me.at); p = back.get(`${p}`) ?? null) out.unshift(p);
  return out;
}
function walk(dt: number): void {
  if (me.t < 1) { me.t = Math.min(1, me.t + dt * 4.6); me.phase = (me.phase + dt * 2.5) % 1; }
  if (me.t >= 1) {
    if (queued >= 0) { const d = queued; queued = -1; me.path = []; toss(d); }
    if (goal && !aim) me.path = route(goal);
    if (held.length && !armed) { const d = C.DIRS[held.at(-1)!]!; me.face = FACES[held.at(-1)!]!; me.path = [[me.at[0] + d[0], me.at[1] + d[1]]]; }
    const n = won || aim ? undefined : me.path.shift();
    if (n && free(...n)) {
      me.from = me.at; me.at = n; cast.at = n; me.t = Math.max(0, me.t - 1);
      me.face = n[0] > me.from[0] ? 'right' : n[0] < me.from[0] ? 'left' : n[1] > me.from[1] ? 'down' : 'up';
      if (room === 'a' && C.wet(...n)) { blip.hop(n[0] + n[1]); drops.push({ x: n[0], y: n[1], t: 0 }); } else blip.step(n[0] + n[1]);
      if (room === 'a' && C.tile(...n) === 'L' && !cast.picked) { cast.picked = true; cast.have++; blooms.push({ x: n[0], y: n[1], t: 0 }); blip.caught(2); pips(); tell(); }
    } else { me.path = []; me.from = me.at; }
    if (rows()[me.at[1]]![me.at[0]] === 'X' && !won && me.t >= 1) win();
  }
  me.x = me.from[0] + (me.at[0] - me.from[0]) * me.t; me.y = me.from[1] + (me.at[1] - me.from[1]) * me.t;
}

// ----------------------------------------------------------------------- words
function say(text: string): void { const h = $('hint'); if (text) h.textContent = text; h.classList.toggle('is-on', !!text); }
function tell(): void {
  if (room === 'a') say(!thrown ? 'Press on yourself, pull towards the stone, let go.' : !called ? (cast.picked ? 'Tap a light, or the lantern, to call it back.' : '') : cast.picked && !turned ? 'You can throw from the moss too.' : '');
  else say(!led ? 'Walk around the tall stone.' : led < 4 ? 'Step back, and the shade grows.' : '');
}
function pips(): void {
  const l = $('lantern'); l.hidden = room === 'b';
  const all = cast.picked ? 2 : 1;
  l.innerHTML = Array.from({ length: all }, (_, i) => `<i class="pip${i < cast.have ? ' is-lit' : ''}"></i>`).join('');
  l.setAttribute('aria-label', `${cast.have} of ${all} lights in the lantern. Call one back`);
}
function win(): void {
  won = true; me.path = []; goal = null; say(''); blip.great();
  $('end-text').textContent = found ? 'Out, and you found the carving.' : 'Out.';
  $('end-other').textContent = room === 'a' ? 'Room B' : 'Room A';
  setTimeout(() => { if (won) { $('end').hidden = false; $('end-other').focus(); } }, 700);
}
function enter(r: 'a' | 'b'): void {
  room = r; playing = true; won = false; found = false; carve = 0;
  cast = C.castStart(); flying = []; moss = new Map(); aim = null; armed = false; queued = -1; goal = null; held = []; thrown = called = led = 0; turned = false; blooms = []; drops = [];
  bales = S.all('b').map((at) => ({ at, home: at, x: at[0], y: at[1], to: null, t: 0, dir: 'left', heed: 0, alone: 0, path: [], on: false, going: false, set: false }));
  look.see = 0;
  me.at = me.from = r === 'a' ? cast.at : S.all('@')[0]!; me.t = 1; me.path = []; me.face = 'up'; me.x = me.at[0]; me.y = me.at[1];
  ground = paint(rows(), r === 'a' ? 'mill' : 'valley');
  document.body.classList.remove('is-title'); $('title').hidden = true; $('end').hidden = true;
  pips(); tell(); size(); camera(1); stage.focus({ preventScroll: true });
}

// --------------------------------------------------------------------- picture
function size(): void {
  const w = innerWidth; const h = innerHeight;
  scale = Math.max(2, Math.floor(Math.min(w / 190, h / 250)));
  VW = Math.ceil(w / scale); VH = Math.ceil(h / scale);
  stage.width = VW; stage.height = VH; stage.style.width = `${VW * scale}px`; stage.style.height = `${VH * scale}px`;
}
function camera(k: number): void {
  const w = rows()[0]!.length * T; const h = rows().length * T;
  const fit = (at: number, view: number, all: number, a: number, b: number): number => (all + a + b <= view ? (all + b - a - view) / 2 : Math.max(-a, Math.min(all + b - view, at - view / 2)));
  cam[0] += (fit(me.x * T + 8, VW, w, 0, 0) - cam[0]) * k;
  cam[1] += (fit(me.y * T + 4, VH, h, Math.ceil(66 / scale), Math.ceil(68 / scale)) - cam[1]) * k;
}
function tuft(c: Ctx, at: XY, k: number, t: number): void {
  const r = 8.5 * k; if (r < 1) return;
  const x = at[0] * T + 8; const y = at[1] * T + 9 + (calm.matches ? 0 : Math.round(Math.sin(t * 1.6 + at[0] + at[1]) * 0.5));
  c.fillStyle = 'rgba(8,12,24,0.35)'; c.fillRect(Math.round(x - r), y + 3, Math.round(r * 2), 5);
  lump(c, x, y, r, r * 0.8, MOSS, at[0] * 31 + at[1], 0.3);
}
/** Where a light in the air is, and how high. */
function place(f: Fly): { x: number; y: number; up: number } {
  const e = f.phase === 'out' ? 1 - (1 - Math.min(1, f.t)) ** 2 : f.phase === 'hang' ? 1 : Math.min(1, f.t) ** 1.6;
  const b = f.phase === 'home' ? [me.x, me.y] : f.to; const a = f.phase === 'home' ? f.to : f.from;
  return { x: a[0]! + (b[0]! - a[0]!) * e, y: a[1]! + (b[1]! - a[1]!) * e, up: 9 + Math.sin(e * Math.PI) * 5 };
}
function fly(dt: number): void {
  for (const f of [...flying]) {
    const was = f.t;
    f.t += f.phase === 'hang' ? dt / 0.28 : calm.matches ? dt / 0.15 : f.phase === 'out' ? dt * 11 / (f.len + 1) : dt * 2.6;
    if (f.phase === 'out' && !calm.matches) { const a = Math.floor(was * f.len); const p = place(f); if (Math.floor(f.t * f.len) > a) { drops.push({ x: p.x, y: p.y, t: 0 }); blip.hop(a + 1); } }
    if (f.t < 1) continue;
    f.t = 0;
    if (f.phase === 'out' && f.stays) { flying = flying.filter((o) => o !== f); blooms.push({ x: f.to[0], y: f.to[1], t: 0 }); blip.place(cast.lit.length); if (C.tile(...f.to) === 'n' && !found) { found = true; blip.carving(1); } } else if (f.phase === 'out') f.phase = 'hang'; else if (f.phase === 'hang') f.phase = 'home'; else { flying = flying.filter((o) => o !== f); cast.have++; blip.tap(); pips(); }
  }
}
const night = sheet(1, 1);
const strip = sheet(1, 1);
function draw(): void {
  const cx = Math.round(cam[0]); const cy = Math.round(cam[1]);
  g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false;
  g.fillStyle = room === 'a' ? '#1a2224' : '#241b36'; g.fillRect(0, 0, VW, VH);
  g.translate(-cx, -cy); g.drawImage(ground, 0, 0);
  const things: { y: number; draw: () => void }[] = [];
  const mx = Math.round(me.x * T) + 8 + (shake > 0 && !calm.matches ? Math.round(Math.sin(shake * 60)) : 0); const my = foot(me.y);
  const on = bales.find((b) => room === 'b' && same(b.at, me.at) && sunk(b));
  const lights: [number, number, number][] = [];
  const carry = room === 'b' || cast.have > 0;
  for (const d of drops) { const r = 2 + Math.floor(d.t * 12); g.globalAlpha = Math.max(0, 0.6 - d.t); g.fillStyle = '#b9dcd8'; const x = mid(d.x); const y = Math.round(d.y * T) + 10; g.fillRect(x - r, y, 3, 1); g.fillRect(x + r - 3, y, 3, 1); g.fillRect(x - (r >> 1), y + (r >> 1), r, 1); g.globalAlpha = 1; }

  if (room === 'a') {
    for (const m of moss.values()) tuft(g, m.at, m.k, time);
    C.CAST_MAP.forEach((r, y) => [...r].forEach((k, x) => {
      const lit = cast.lit.some((l) => same(l.at, [x, y])) && !flying.some((f) => f.phase === 'out' && same(f.to, [x, y]));
      if (lit) lights.push([mid(x), y * T + 2, 46]);
      if (k === 'o' || k === 'i') { things.push({ y: foot(y), draw: () => cup(g, mid(x), foot(y) + 1, x + y, lit) }); }
      if (k === 'n') things.push({ y: foot(y), draw: () => { g.fillStyle = '#12161c'; g.fillRect(x * T + 7, y * T + 2, 9, 11); g.fillStyle = '#4c575a'; g.fillRect(x * T + 6, y * T + 13, 10, 2); if (lit) { g.fillStyle = '#ffd996'; g.fillRect(x * T + 9, y * T + 6, 5, 6); g.fillStyle = '#fff6dc'; g.fillRect(x * T + 11, y * T + 8, 2, 3); } } });
      if (k === 'L' && !cast.picked) { const up = calm.matches ? 0 : Math.round(Math.sin(time * 2) * 1.5); lights.push([mid(x), y * T + 6, 34]); things.push({ y: foot(y), draw: () => lamp(mid(x), y * T + 7 + up) }); }
    }));
    for (const f of flying) { const p = place(f); const x = mid(p.x); const y = Math.round(p.y * T + 12 - p.up); lights.push([x, y, 58]); things.push({ y: 9999, draw: () => { if (!calm.matches && f.phase !== 'hang') for (let i = 1; i < 6; i++) { const q = place({ ...f, t: Math.max(0, f.t - i * 0.035) }); g.globalAlpha = 0.6 - i * 0.1; g.fillStyle = '#ffd996'; g.fillRect(mid(q.x) - 1, Math.round(q.y * T + 12 - q.up) - 1, 3, 3); } g.globalAlpha = 1; lamp(x, y); } }); }
  } else {
    if (look.see > 0.03) shadeStrip();
    S.STONES.forEach((q, i) => things.push({ y: foot(q[1]), draw: () => standing(g, mid(q[0]), foot(q[1]), i) }));
    bales.forEach((b, i) => { const wet = S.water(Math.round(b.x), Math.round(b.y)); things.push({ y: foot(b.y) - (wet ? 3 : 0), draw: () => { bale(g, { x: mid(b.x), y: foot(b.y), dir: b.dir as 'left', walking: !!b.to, wet, t: calm.matches && !b.to ? 0 : time, seed: i + 1 }); if (b.heed > 0 && !b.on && !b.to) { g.fillStyle = '#ffe9bd'; g.fillRect(mid(b.x) - 1, foot(b.y) - 32, 2, 5); g.fillRect(mid(b.x) - 1, foot(b.y) - 25, 2, 2); } } }); });
  }
  const X = rows().findIndex((r) => r.includes('X')); const xx = rows()[X]!.indexOf('X');
  lights.push([mid(xx), X * T + 8, 30]);
  g.fillStyle = '#fff0cc'; g.globalAlpha = 0.5; g.fillRect(xx * T + 2, X * T + 3, 12, 11); g.globalAlpha = 1; g.fillStyle = '#ffd996'; for (const [a, b, w, h] of [[1, 2, 2, 13], [13, 2, 2, 13], [2, 1, 12, 2]] as const) g.fillRect(xx * T + a, X * T + b, w, h);

  things.push({ y: my + (on ? 6 : 0), draw: () => walker(g, mx, my, me.face, me.phase, me.t < 1, on ? 7 : aim ? 2 : 0, false) });
  const hx = mx + handAt(me.face); const hy = my - 6 - (aim ? 4 : 0) - (on ? 7 : 0);
  if (carry) { lights.push([mx, my - 8, room === 'b' ? 92 : 62]); things.push({ y: my + 0.5 + (on ? 6 : 0), draw: () => { if (me.face !== 'up') { g.fillStyle = '#ffd996'; g.fillRect(hx - 1, hy - 1, 3, 4); } } }); }
  things.sort((a, b) => a.y - b.y).forEach((t) => t.draw());

  // Dusk, and the holes the lights make in it.
  const d = night.g; if (night.c.width !== VW || night.c.height !== VH) { night.c.width = VW; night.c.height = VH; }
  d.globalCompositeOperation = 'source-over'; d.clearRect(0, 0, VW, VH); d.fillStyle = room === 'a' ? 'rgba(9,14,34,0.4)' : 'rgba(22,14,52,0.5)'; d.fillRect(0, 0, VW, VH);
  d.globalCompositeOperation = 'destination-out';
  for (const [x, y, r] of lights) d.drawImage(glow(r, [0, 0, 0], 1, 9), x - cx - r, y - cy - r);
  g.drawImage(night.c, cx, cy);
  for (const [x, y, r] of lights) g.drawImage(glow(r, WARM, 0.22), x - r, y - r);
  for (const b of blooms) { const r = 20 + Math.floor((calm.matches ? 0.5 : b.t) * 6) * 9; g.globalAlpha = Math.max(0, 1 - b.t * 1.8); g.drawImage(glow(r, WARM, 0.6), mid(b.x) - r, b.y * T + 4 - r); g.globalAlpha = 1; }

  if (room === 'a' && playing) { aiming(mx, my); ghost(mx, my); }
  if (found) {
    carve = Math.min(1, carve + (calm.matches ? 1 : 0.03)); g.globalAlpha = carve;
    const y = room === 'a' ? 11.2 * T : 7.2 * T; const id = room === 'a' ? 2 : 6;
    // It sits on the rock face, next to where the light or the shade fell.
    const x = Math.max(cx + 2, -20);
    g.fillStyle = '#23282d'; g.fillRect(x - 1, Math.round(y) - 41, 66, 40); g.drawImage(picture(id), x, Math.round(y) - 40); g.globalAlpha = 1;
  }
}
const pictures = new Map<number, HTMLCanvasElement>();
function picture(id: number): HTMLCanvasElement { let c = pictures.get(id); if (!c) { const s = sheet(64, 38); carving(s.g, id); c = s.c; pictures.set(id, c); } return c; }
function lamp(x: number, y: number): void { g.fillStyle = '#ffd996'; g.fillRect(x - 3, y - 2, 6, 4); g.fillRect(x - 2, y - 3, 4, 6); g.fillStyle = '#fff6dc'; g.fillRect(x - 1, y - 2, 2, 4); }
function dots(mx: number, my: number, dir: number, strong: number): void {
  const f = C.flight(cast, C.DIRS[dir]!); const d = C.DIRS[dir]!;
  const n = Math.abs(f.to[0] - me.at[0]) + Math.abs(f.to[1] - me.at[1]);
  g.globalAlpha = strong;
  for (let i = 1; i <= n * 2; i++) { const x = mx + d[0] * i * 8; const y = my - 5 + d[1] * i * 8; if (i < n * 2) { g.fillStyle = '#fff0cc'; g.fillRect(x - 1, y - 1, 2, 2); } }
  const x = mid(f.to[0]); const y = foot(f.to[1]) - (f.stays ? 12 : 4);
  g.fillStyle = f.stays ? '#ffd996' : '#9fb3c4';
  for (let i = 0; i < 20; i++) { if (!f.stays && i % 5 > 2) continue; const a = i / 20 * Math.PI * 2; const r = f.stays ? 11 : 5; g.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r), f.stays ? 2 : 1, f.stays ? 2 : 1); }
  g.globalAlpha = 1;
}
function aiming(mx: number, my: number): void {
  if (!aim && !armed) return;
  if (!cast.have) return;
  if (aim && aim.dir >= 0) { dots(mx, my, aim.dir, 1); return; }
  g.fillStyle = '#ffd996'; for (const d of C.DIRS) { const o = calm.matches ? 15 : 15 + Math.round(Math.sin(time * 7)); g.fillRect(mx + d[0] * o - 1, my - 7 + d[1] * o - 1, 3, 3); }
}
/** Until the first throw, a faint one shows what the hand should do. */
function ghost(mx: number, my: number): void {
  if (thrown || aim || armed || me.t < 1 || flying.length) return;
  const dir = C.flight(cast, C.DIRS[0]!).stays ? 0 : -1;
  if (dir < 0) { // not in line yet: the stone that is waiting glimmers
    g.globalAlpha = calm.matches ? 0.6 : 0.4 + Math.sin(time * 3) * 0.3; g.drawImage(glow(20, WARM, 0.8), mid(6) - 20, 1 * T - 20); g.globalAlpha = 1; return;
  }
  const k = calm.matches ? 0.7 : (time % 1.8) / 1.2; const d = C.DIRS[dir]!;
  if (k > 1) return;
  const o = Math.round(Math.min(1, k * 1.3) * 34);
  dots(mx, my, dir, 0.35);
  g.globalAlpha = 0.8 * (1 - k * 0.6); g.fillStyle = '#fff6dc'; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; g.fillRect(Math.round(mx + d[0] * o + Math.cos(a) * 6), Math.round(my - 7 + d[1] * o + Math.sin(a) * 6), 2, 2); } g.globalAlpha = 1;
}
function shadeStrip(): void {
  const w = rows()[0]!.length * T; const h = rows().length * T;
  if (strip.c.width !== w || strip.c.height !== h) { strip.c.width = w; strip.c.height = h; }
  const k = strip.g; k.clearRect(0, 0, w, h); k.fillStyle = '#160d3a';
  const q = S.STONES[look.stone]!; const x0 = q[0] * T + 8; const y0 = q[1] * T + 11; const n = look.len * T - 4;
  for (let i = 0; i < n; i += 2) {
    const x = x0 + Math.cos(look.a) * i; const y = y0 + Math.sin(look.a) * i;
    if (S.at(Math.floor(x / T), Math.floor(y / T)) === '#' && i > 10) break;
    const r = 5 + i / 26 - Math.max(0, 6 - (n - i)) * 0.6;
    for (let a = -Math.ceil(r); a <= r; a++) { const b = Math.sqrt(Math.max(0, r * r - a * a)) * 0.85; k.fillRect(Math.round(x + a), Math.round(y - b), 1, Math.round(b * 2)); }
  }
  g.globalAlpha = 0.66 * look.see; g.drawImage(strip.c, 0, 0); g.globalAlpha = 1;
}

// ----------------------------------------------------------------------- hands
const spot = (e: PointerEvent): { x: number; y: number; at: XY } => { const x = e.clientX / scale + Math.round(cam[0]); const y = e.clientY / scale + Math.round(cam[1]); return { x, y, at: [Math.floor(x / T), Math.floor(y / T)] }; };
let finger = -1; let down = 0; let lead = false; let first: XY = [0, 0];
stage.addEventListener('pointerdown', (e) => {
  if (!playing || won || finger >= 0) return;
  finger = e.pointerId; stage.setPointerCapture(finger); down = time; lead = false; armed = false;
  const p = spot(e); first = p.at;
  const near = Math.hypot(p.x - (me.x * T + 8), p.y - (me.y * T + 5)) * scale < 32;
  if (room === 'a' && near) { aim = { dir: -1, x: e.clientX, y: e.clientY }; me.path = []; goal = null; blip.tap(); return; }
  // A stone is drawn taller than its tile, so the tile above counts too.
  if (room === 'a') { const l = cast.lit.map((o) => ({ o, d: Math.hypot(p.x - (o.at[0] * T + 8), p.y - (o.at[1] * T + 4)) * scale })).sort((a, b) => a.d - b.d)[0]; if (l && l.d < 30 && (same(p.at, l.o.at) || !free(...p.at))) { call(l.o.at); first = [-1, -1]; return; } }
  me.path = []; goal = p.at; lead = true;
});
stage.addEventListener('pointermove', (e) => {
  if (e.pointerId !== finger) return;
  if (aim) { const x = e.clientX - aim.x; const y = e.clientY - aim.y; const far = Math.hypot(x, y); const d = far < PULL ? -1 : Math.abs(x) > Math.abs(y) ? (x > 0 ? 1 : 3) : y > 0 ? 2 : 0; if (d !== aim.dir) { aim.dir = d; if (d >= 0) { me.face = FACES[d]!; blip.tap(); } } return; }
  if (lead && time - down > 0.18) goal = spot(e).at;
});
const up = (e: PointerEvent): void => {
  if (e.pointerId !== finger) return;
  finger = -1;
  if (aim) { if (e.type === 'pointerup') { if (aim.dir >= 0) queued = aim.dir; else if (!same(first, me.at)) pending = first; } aim = null; return; }
  if (lead) { lead = false; if (time - down > 0.3) { goal = null; me.path = []; } else { const to = goal; goal = null; if (to) { pending = to; } } }
};
let pending: XY | null = null;
stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
const KEYS: Record<string, number> = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3, w: 0, d: 1, s: 2, a: 3 };
let held: number[] = [];
stage.addEventListener('keydown', (e) => {
  if (!playing || won) return;
  const d = KEYS[e.key];
  if (d !== undefined) { e.preventDefault(); pending = goal = null; if (armed) { queued = d; armed = false; } else if (!e.repeat) held = [...held.filter((k) => k !== d), d]; return; }
  if (room !== 'a') return;
  if (e.key === ' ') { e.preventDefault(); armed = !armed && cast.have > 0; held = []; }
  if (e.key === 'Escape') armed = false;
  if (e.key === 'c') home();
});
addEventListener('keyup', (e) => { const d = KEYS[e.key]; if (d !== undefined) held = held.filter((k) => k !== d); });
addEventListener('blur', () => { held = []; });
$('a').onclick = () => enter('a'); $('b').onclick = () => enter('b');
$('again').onclick = $('end-again').onclick = () => enter(room);
$('end-other').onclick = () => enter(room === 'a' ? 'b' : 'a');
$('rooms').onclick = () => { playing = false; won = false; say(''); $('end').hidden = true; $('title').hidden = false; document.body.classList.add('is-title'); $('a').focus(); };
/** The lantern itself calls back the light that has been out the longest, wherever it is. */
const home = (): void => { const l = cast.lit.find((o) => C.canCall(cast, o)) ?? cast.lit[0]; if (l && !won) call(l.at); };
$('lantern').onclick = () => { home(); stage.focus({ preventScroll: true }); };
let loud = false;
$('sound').onclick = () => { loud = !loud; $('sound').setAttribute('aria-pressed', String(loud)); $('sound').textContent = loud ? 'Sound on' : 'Sound'; sound(loud, room === 'a' ? 'mill' : 'valley'); stage.focus({ preventScroll: true }); };
document.addEventListener('visibilitychange', () => rest(document.hidden));
addEventListener('resize', () => { size(); camera(1); });

// ------------------------------------------------------------------------ time
function step(dt: number): void {
  time += dt;
  if (!playing) return;
  shake = Math.max(0, shake - dt);
  if (pending && me.t >= 1) { me.path = route(pending); pending = null; }
  walk(dt);
  if (room === 'a') {
    fly(dt);
    for (const [k, m] of moss) { if (m.wait > 0) { m.wait -= dt; continue; } m.k = Math.max(0, Math.min(1, m.k + (m.want ? dt : -dt) * (calm.matches ? 7 : 5))); if (!m.want && !m.k) moss.delete(k); }
  } else bales2(dt);
  for (const b of blooms) b.t += dt; blooms = blooms.filter((b) => b.t < 0.6);
  for (const d of drops) d.t += dt; drops = drops.filter((d) => d.t < 0.6);
  camera(1 - Math.exp(-dt * 7));
}
let last = 0;
function frame(now: number): void { const dt = Math.min(0.05, (now - last) / 1000); last = now; step(dt); draw(); requestAnimationFrame(frame); }
size(); camera(1); requestAnimationFrame((t) => { last = t; frame(t); });
// For the checks in toys/play.mjs.
(window as unknown as { toy: object }).toy = { get: () => ({ room, at: me.at, still: me.t >= 1 && !me.path.length && !pending && queued < 0, have: cast.have, flying: flying.length, lit: cast.lit, bales: bales.map((b) => ({ at: b.at, to: b.to, on: b.on })), won, found, cam, scale }), run: (s: number) => { for (let i = 0; i < s * 60; i++) step(1 / 60); } };
