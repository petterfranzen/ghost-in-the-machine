// The things that only the valley has: the Bales, the standing stones and their
// shadows, the small ones in the grass, and what you see from the top.

import { WALK, OTHER, CLOAK } from './art.ts';
import type { Facing } from './art.ts';
import { dither, glow, hash, lump, noise, sheet, sprite } from './pixels.ts';
import type { Ctx } from './pixels.ts';

const HAIR = ['#2b2542', '#40375c', '#5b4f78', '#7d7096', '#a598b3', '#cdc0cc'];
const FACE = '#ecd0b0';
const kept = new Map<string, HTMLCanvasElement>();
const drawn = (id: string, w: number, h: number, f: (g: Ctx) => void): HTMLCanvasElement => {
  let c = kept.get(id);
  if (!c) { const made = sheet(w, h); f(made.g); c = made.c; kept.set(id, c); }
  return c;
};

/** A big shaggy back, combed down on both sides. */
function coat(g: Ctx, cx: number, cy: number, rx: number, ry: number, seed: number): void {
  lump(g, cx, cy, rx, ry, HAIR, seed, 0.1);
  for (let i = 0; i < 54; i++) {
    const u = (hash(i, seed, 1) * 2 - 1) * 0.94;
    const v = hash(i, seed, 2) * 1.5 - 0.72;
    if (u * u + v * v > 0.86) continue;
    const x = Math.round(cx + u * rx);
    const y = Math.round(cy + v * ry);
    const lit = 0.55 - u * 0.3 - v * 0.5;
    g.fillStyle = HAIR[Math.max(0, Math.min(5, Math.round(lit * 5) + (i % 2 ? 1 : -1)))]!;
    for (let k = 0; k < 4; k++) g.fillRect(x + Math.round(u * k * 0.7), y + k, 1, 1);
  }
  // A ragged hem.
  for (let x = Math.ceil(cx - rx * 0.9); x < cx + rx * 0.9; x++) {
    const u = (x - cx) / rx;
    const y = Math.floor(cy + Math.sqrt(Math.max(0, 1 - u * u)) * ry);
    g.fillStyle = HAIR[(x + seed) % 3 ? 0 : 1]!;
    g.fillRect(x, y - 1, 1, 1 + Math.floor(hash(x, seed, 7) * 3.5));
  }
}
/** The face: soft, small for all that hair, with eyes that would rather not. */
function face(g: Ctx, x: number, y: number, shut: boolean): void {
  g.fillStyle = HAIR[1]!; g.fillRect(x - 5, y - 4, 10, 8); g.fillRect(x - 4, y + 4, 8, 1);
  g.fillStyle = '#c99c86'; g.fillRect(x - 4, y - 3, 8, 6); g.fillRect(x - 3, y + 3, 6, 1);
  g.fillStyle = FACE; g.fillRect(x - 3, y - 3, 6, 6); g.fillRect(x - 4, y - 2, 8, 3);
  g.fillStyle = '#2b2542';
  if (shut) { g.fillRect(x - 3, y, 2, 1); g.fillRect(x + 1, y, 2, 1); } else { g.fillRect(x - 3, y - 1, 1, 2); g.fillRect(x + 2, y - 1, 1, 2); }
  g.fillStyle = '#b5716f'; g.fillRect(x - 1, y + 1, 2, 1);
  // The fringe falls over it.
  g.fillStyle = HAIR[4]!; for (const [dx, n] of [[-5, 5], [-4, 3], [-2, 2], [0, 1], [2, 2], [4, 4]] as const) g.fillRect(x + dx, y - 5, 1, n);
  g.fillStyle = HAIR[3]!; for (const [dx, n] of [[-3, 2], [1, 2], [3, 2]] as const) g.fillRect(x + dx, y - 5, 1, n);
}

export interface BaleLook { x: number; y: number; dir: 'left' | 'right' | 'up' | 'down'; walking: boolean; wet: boolean; t: number; seed: number }
/** x, y is the middle of its feet. */
export function bale(g: Ctx, b: BaleLook): void {
  const { x, y, walking, wet, seed } = b;
  const side = b.dir === 'left' ? -1 : 1;
  const step = walking ? Math.sin(b.t * 13) : 0;
  const breath = walking ? Math.round(Math.abs(step)) : Math.sin(b.t * 1.3 + seed) > 0.3 ? 1 : 0;
  if (wet && !walking) {
    // Only the back shows, broad enough to stand on, and a face that keeps its chin up.
    const c = drawn(`wet${seed}`, 36, 26, (k) => {
      lump(k, 18, 13, 16, 10.5, HAIR, seed + 3, 0.08);
      for (let i = 0; i < 26; i++) { const a = hash(i, seed, 3) * 6.283; const r = Math.sqrt(hash(i, seed, 4)) * 0.8; k.fillStyle = HAIR[i % 3 ? 4 : 5]!; k.fillRect(Math.round(18 + Math.cos(a) * r * 13), Math.round(10 + Math.sin(a) * r * 6), 3, 1); }
      k.clearRect(0, 22, 36, 4);
      k.fillStyle = '#8f78a4'; k.fillRect(5, 21, 26, 1);
    });
    g.drawImage(c, x - 18, y - 17);
    face(g, x + side * 13, y - 1, Math.sin(b.t * 0.9 + seed) < 0.5);
    g.fillStyle = 'rgba(214,178,204,0.55)';
    const w = 17 + (Math.sin(b.t * 1.6 + seed) > 0 ? 1 : 0);
    g.fillRect(x - w, y + 4, 9, 1); g.fillRect(x + w - 9, y + 5, 9, 1); g.fillRect(x - 6, y + 6, 12, 1);
    return;
  }
  const up = wet ? 8 : 0; // wading: the legs are under water
  g.fillStyle = 'rgba(24,16,40,0.45)';
  if (!wet) { g.fillRect(x - 14, y - 2, 28, 4); g.fillRect(x - 11, y - 3, 22, 6); }
  const c = drawn(`dry${seed}`, 36, 32, (k) => coat(k, 18, 14, 15.5, 12.5, seed));
  if (walking) {
    if (!wet) for (const [i, lx] of [[0, -10], [1, -4], [2, 4], [3, 10]] as const) {
      const lift = (i % 2 ? step : -step) > 0.2 ? 2 : 0;
      g.fillStyle = HAIR[0]!; g.fillRect(x + lx - 1, y - 9, 3, 9 - lift);
      g.fillStyle = FACE; g.fillRect(x + lx - 1, y - 1 - lift, 3, 1);
    }
    g.drawImage(c, x - 18, y - 32 + up - breath);
    if (b.dir !== 'up') face(g, b.dir === 'down' ? x : x + side * 12, y - 16 + up - breath, false);
    if (wet) { g.fillStyle = 'rgba(214,178,204,0.7)'; g.fillRect(x - 17, y + 4, 34, 1); g.fillRect(x - 21 - Math.round(step * 2), y + 6, 9, 1); g.fillRect(x + 13 + Math.round(step * 2), y + 6, 9, 1); }
    return;
  }
  // Lying down: low and wide, chin on the grass.
  g.drawImage(c, 0, 0, 36, 32, x - 18, y - 25 + breath, 36, 29 - breath);
  face(g, x + side * 9, y - 5, Math.sin(b.t * 0.9 + seed) < 0.6);
}

/** Tall, thin and leaning. There are no others like it in the forest. */
export function standing(g: Ctx, x: number, y: number, seed: number): void {
  const s = seed % 4;
  const c = drawn(`standing${s}`, 24, 50, (k) => {
    const lean = [3, -3, 2, -2][s]!;
    k.fillStyle = 'rgba(24,16,40,0.45)'; k.fillRect(4, 45, 16, 4); k.fillRect(6, 44, 12, 6);
    for (let i = 0; i < 36; i++) {
      const h = i / 36;
      const half = 2.2 + Math.sin(h * 2.2 + 0.5) * 3 + (noise(i, s, 5, 3) - 0.5) * 1.6;
      const mid = 12 + lean * (1 - h);
      for (let a = Math.round(mid - half); a <= Math.round(mid + half); a++) {
        const u = (a - mid) / half;
        const v = 0.62 - u * 0.42 + (noise(a, i, 4, s) - 0.5) * 0.4 + (dither(a, i) - 0.5) * 0.15;
        k.fillStyle = ['#2e2740', '#443b56', '#61566f', '#867991', '#b3a2ab'][Math.max(0, Math.min(4, Math.floor(v * 5)))]!;
        k.fillRect(a, 11 + i, 1, 1);
      }
    }
    // A band of old marks, and grass at the foot.
    k.fillStyle = '#2e2740'; for (let i = 0; i < 3; i++) k.fillRect(10 + Math.round(lean * 0.6), 20 + i * 4, 4, 1);
    for (let i = 0; i < 9; i++) { k.fillStyle = i % 2 ? '#c79a5e' : '#8d6650'; k.fillRect(5 + i * 2 - (i % 2), 44 - (i * 5) % 4, 1, 5); }
  });
  g.drawImage(c, x - 12, y - 47);
}

/** A strip of shade over the ground, from (x0, y0) as far as (x1, y1), in pixels. It thins out at the edges. */
export function shade(g: Ctx, x0: number, y0: number, x1: number, y1: number, strength: number): void {
  const flat = y0 === y1;
  const n = Math.abs(flat ? x1 - x0 : y1 - y0);
  const dir = Math.sign(flat ? x1 - x0 : y1 - y0);
  for (let i = 0; i < n; i++) {
    const half = 6 + Math.min(2, i / 30) - (n - i < 5 ? 5 - (n - i) : 0);
    g.fillStyle = `rgba(26,16,62,${(0.7 * strength).toFixed(2)})`;
    const a = Math.round((flat ? x0 : y0) + dir * i);
    if (flat) g.fillRect(a, y0 - half, 1, half * 2); else g.fillRect(x0 - half, a, half * 2, 1);
    g.fillStyle = `rgba(26,16,62,${(0.35 * strength).toFixed(2)})`;
    if ((a >> 1) % 2) continue;
    if (flat) { g.fillRect(a, y0 - half - 1, 1, 1); g.fillRect(a, y0 + half, 1, 1); } else { g.fillRect(x0 - half - 1, a, 1, 1); g.fillRect(x0 + half, a, 1, 1); }
  }
}

/** Somebody in a hood, sitting in the grass with the lantern beside them. */
export function sitting(g: Ctx, x: number, y: number, look: Facing, other: boolean, lantern: 'open' | 'shut' | 'none'): void {
  const key = look === 'left' || look === 'right' ? 'side' : look;
  const rows = [...WALK[key].slice(0, 11), '.cccccccccd.', 'ccccccccccdd', '.dddddddddd.'];
  const id = `sit-${key}-${other}`;
  let c = kept.get(id);
  if (!c) { c = sprite(rows, other ? OTHER : CLOAK); kept.set(id, c); }
  g.fillStyle = 'rgba(24,16,40,0.45)'; g.fillRect(x - 7, y - 2, 14, 4);
  g.save(); g.translate(x, y - 14); if (look === 'left') g.scale(-1, 1);
  g.drawImage(c, -6, 0);
  g.restore();
  if (lantern === 'none') return;
  const lx = x + (other ? -11 : 7);
  g.fillStyle = '#3a3328'; g.fillRect(lx, y - 7, 5, 6); g.fillRect(lx + 1, y - 9, 3, 1);
  g.fillStyle = lantern === 'open' ? '#ffe9a8' : '#6b5a45'; g.fillRect(lx + 1, y - 5, 3, 3);
}

/** The small ones: round, dark, all eyes. `out` is how much of one shows above the grass. */
export function littleOne(g: Ctx, x: number, y: number, seed: number, out: number, t: number): void {
  const h = Math.round(9 * out);
  if (h < 2) return;
  const c = drawn(`little${seed % 3}`, 12, 12, (k) => {
    lump(k, 6, 7, 5, 4.8, ['#2a2036', '#3c2d48', '#533f5c', '#75597a'], seed, 0.1);
    k.fillStyle = '#533f5c';
    if (seed % 3 === 0) { k.fillRect(2, 1, 2, 3); k.fillRect(8, 1, 2, 3); } else if (seed % 3 === 1) { k.fillRect(5, 0, 1, 3); k.fillRect(4, 0, 1, 1); } else { k.fillRect(1, 3, 2, 2); k.fillRect(9, 3, 2, 2); }
  });
  const hop = out >= 1 && Math.sin(t * 2.2 + seed * 1.9) > 0.86 ? 1 : 0;
  g.drawImage(c, 0, 0, 12, h + 3, x - 6, y - h - hop, 12, h + 3);
  if (t % 4.1 > 3.95 - (seed % 3) * 0.05) return;
  g.fillStyle = '#ffe9c0';
  const e = y - h + 5 - hop;
  g.fillRect(x - 3, e, 2, 2); g.fillRect(x + 1, e, 2, 2);
  g.fillStyle = '#1a1226'; g.fillRect(x - 2, e, 1, 1); g.fillRect(x + 2, e, 1, 1);
}

/** Waving straw, taller than you, where the valley ends. `t` is 0 without motion. */
export function plume(g: Ctx, x: number, y: number, seed: number, warm: number): void {
  const blades = warm + (hash(seed, 9) - 0.5) * 0.7 > 0.5 ? ['#6d4a4c', '#a37352', '#d9a765', '#f2d08c'] : ['#4a3350', '#6f4f62', '#9a7272', '#c9a08a'];
  for (let i = 0; i < 5; i++) {
    const h = 15 + Math.floor(hash(seed, i, 1) * 15);
    const bend = (hash(seed, i, 2) - 0.45) * 9;
    const bx = x - 7 + i * 3 + Math.floor(hash(seed, i, 3) * 3);
    for (let k = 0; k < h; k++) {
      const q = k / h;
      g.fillStyle = blades[q > 0.68 ? 2 : q > 0.3 ? 1 : 0]!;
      g.fillRect(Math.round(bx + bend * q * q), y - k, 1, 1);
    }
    for (let k = 0; k < 7; k++) {
      const q = 1 - k / (h * 1.4);
      const w = k === 0 ? 1 : k < 5 ? 3 : 2;
      g.fillStyle = blades[k < 3 ? 3 : 2]!;
      g.fillRect(Math.round(bx + bend * q * q) - (w >> 1), y - h + k, w, 1);
    }
  }
}

/** From the top: the sun on the edge of the world, and the rope that holds it there. */
export function horizon(g: Ctx, w: number, h: number, t: number, still: boolean): void {
  const sky = ['#2a1c44', '#43264f', '#6a3356', '#9a4657', '#c96455', '#e98d58', '#f8bb6c', '#ffdf98'];
  const hz = Math.floor(h * 0.6);
  for (let y = 0; y < hz; y++) {
    const v = (y / hz) ** 0.85 * (sky.length - 1);
    for (let i = 0; i < 4; i++) {
      g.fillStyle = sky[Math.min(sky.length - 1, Math.floor(v + dither(i, y)))]!;
      for (let x = i; x < w; x += 4) g.fillRect(x, y, 1, 1);
    }
  }
  g.fillStyle = sky[sky.length - 1]!; g.fillRect(0, hz, w, 10);
  const sx = Math.floor(w * 0.5);
  const r = Math.min(Math.floor(w * 0.27), Math.floor(h * 0.2));
  const sy = hz - Math.floor(r * 0.35);
  g.globalCompositeOperation = 'lighter';
  g.drawImage(glow(Math.floor(r * 2.4), [255, 190, 110], 0.5, 9), sx - Math.floor(r * 2.4), sy - Math.floor(r * 2.4));
  g.globalCompositeOperation = 'source-over';
  for (let y = -r; y <= r; y++) {
    const half = Math.round(Math.sqrt(r * r - y * y));
    g.fillStyle = y < -r * 0.3 ? '#fff3c9' : y < r * 0.2 ? '#ffe6a2' : '#ffd07c';
    g.fillRect(sx - half, sy + y, half * 2, 1);
  }
  // The rope: twice round the sun, and down to somebody's hands on either side.
  const sway = still ? 0 : Math.sin(t * 0.8) * 1.5;
  const rope = (at: (k: number) => [number, number], n: number): void => {
    for (let i = 0; i <= n; i++) { const [x, y] = at(i / n); g.fillStyle = i % 5 < 3 ? '#7a4636' : '#4b2738'; g.fillRect(Math.round(x), Math.round(y), 2, 3); }
  };
  for (const d of [-0.12, 0.1]) rope((k) => { const u = k * 2 - 1; const y = d + (1 - u * u) * 0.2; return [sx + u * r * Math.sqrt(1 - d * d), sy + y * r]; }, r * 3);
  const far = ['#6b3652', '#4f2a4a', '#38203f'];
  far.forEach((c, i) => {
    const y0 = hz + i * Math.floor((h - hz) * 0.17);
    g.fillStyle = c;
    for (let x = 0; x < w; x++) { const y = Math.floor(y0 - noise(x + i * 211, 0, 52 - i * 9, i + 30) * (16 - i * 2) * (i ? 1 : Math.min(1, Math.abs(x - sx) / (r * 1.4)))) + 6; g.fillRect(x, y, 1, h - y); }
    if (i === 0) for (const side of [-1, 1]) {
      const end: [number, number] = [sx + side * Math.floor(w * 0.44), hz + 5];
      const from: [number, number] = [sx + side * r * 0.98, sy + 1];
      rope((k) => [from[0] + (end[0] - from[0]) * k, from[1] + (end[1] - from[1]) * k + Math.sin(k * Math.PI) * (5 + sway)], Math.floor(w * 0.3));
      for (let n = 0; n < 5; n++) { const px = end[0] - side * n * 5; const py = end[1] + 1 - Math.floor(n * 0.5); g.fillStyle = '#2c1836'; g.fillRect(px - 1, py - 5, 3, 6); g.fillRect(px, py - 7, 2, 2); g.fillRect(side > 0 ? px - 4 : px + 2, py - 4, 3, 1); }
    }
  });
  // The hill you sit on.
  const top = h - Math.floor(h * 0.17);
  for (let x = 0; x < w; x++) {
    const e = Math.floor(top + ((x - w / 2) / w) ** 2 * 46 - noise(x, 3, 20, 9) * 3);
    g.fillStyle = '#1d1128'; g.fillRect(x, e, 1, h - e);
    if (hash(x, 2) > 0.55) { g.fillStyle = hash(x, 5) > 0.7 ? '#e39a62' : '#4a2a42'; g.fillRect(x, e - 2 - Math.floor(hash(x, 3) * 5), 1, 5); }
  }
  g.save(); g.translate(sx, top); g.scale(2, 2);
  sitting(g, 9, 1, 'up', false, 'none');
  sitting(g, -9, 1, 'up', true, 'none');
  g.fillStyle = 'rgba(255,190,110,0.9)'; for (const px of [-9, 9]) g.fillRect(px - 2, -14, 4, 1);
  [[-24, 0], [-32, 3], [24, 0], [33, 2], [0, 2]].forEach(([x, y], i) => {
    const c = kept.get(`little${i % 3}`);
    if (!c) littleOne(g, 0, -99, i, 1, 0);
    const hop = !still && Math.sin(t * 2.2 + i * 1.9) > 0.86 ? 1 : 0;
    g.drawImage(kept.get(`little${i % 3}`)!, x! - 6, y! - 9 - hop);
  });
  g.restore();
}
