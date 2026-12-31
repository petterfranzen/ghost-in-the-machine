// The look of the places and of everything in them. Colours come from the
// first Lantern Moss; the mill and Underroot get ramps of their own.

import { PLACES } from './places.ts';
import type { PlaceId } from './places.ts';
import { dither, glow, hash, line, lump, noise, rgb, sheet, sprite } from './pixels.ts';
import type { Ctx, RGB } from './pixels.ts';
import { ground } from './rules.ts';
import type { State } from './rules.ts';
import { bale, plume } from './valley-art.ts';

export const T = 16;
export const WARM: RGB = [255, 214, 150];
export const PALE: RGB = [150, 200, 235];

interface Look {
  floor: string[]; path: string[]; water: string[]; leaf: string[]; deep: string; rock: string[]; flowers: string[]; bank: string[];
}
const LOOK: Record<PlaceId, Look> = {
  clearing: {
    floor: ['#22352b', '#2b4235', '#324b3a', '#39553f', '#456b4c'],
    path: ['#3a382f', '#4a4436', '#575040', '#645b48'],
    water: ['#1a2238', '#212c46', '#2b3a58', '#4a5b7c'],
    leaf: ['#141c1c', '#1a2622', '#20312a', '#2a4033', '#36523d'],
    deep: '#10171a', rock: ['#2a2b38', '#373946', '#474a56', '#5d616b'],
    flowers: ['#d9c9a8', '#c9b9d8'], bank: ['#2b2723', '#3d382d'],
  },
  mill: {
    floor: ['#24383a', '#2c4544', '#34514b', '#3f5e52', '#50735c'],
    path: ['#453a30', '#57493a', '#695845', '#7a6951'],
    water: ['#12303a', '#174049', '#1f5560', '#4d8f92'],
    leaf: ['#122022', '#172b2c', '#1e3a38', '#294d45', '#386353'],
    deep: '#0e191c', rock: ['#2c3438', '#3a4448', '#4c575a', '#657173'],
    flowers: ['#e8b67c', '#d9c9a8'], bank: ['#2d2a26', '#443b30'],
  },
  underroot: {
    floor: ['#35281f', '#443326', '#4f3c2c', '#5c4733', '#6d563c'],
    path: ['#4a3a2a', '#5a4733', '#69543c', '#786147'],
    water: ['#17162c', '#1c1c36', '#232441', '#3c3d63'],
    leaf: ['#1a1216', '#241a1b', '#302321', '#3e2d27', '#50392e'],
    deep: '#150f13', rock: ['#2f2a30', '#403941', '#524a51', '#6b6166'],
    flowers: ['#8fb8d6', '#b9d8e6'], bank: ['#3b2925', '#a08260'],
  },
  valley: {
    floor: ['#4b3349', '#68474f', '#875f55', '#a87b5c', '#cba06b'],
    path: ['#584050', '#6f5258', '#896860', '#a5836b'],
    water: ['#241d49', '#2e2659', '#3b316b', '#9a76a2'],
    leaf: ['#22162e', '#2e1e3a', '#3f2a47', '#573a55', '#7a5563'],
    deep: '#1d1328', rock: ['#33274a', '#493a5c', '#64516e', '#87707f'],
    flowers: ['#ffd992', '#f2a58f'], bank: ['#3a2740', '#573b4c'],
  },
};
const STONE = ['#2f353b', '#373d43', '#4b5158', '#5b6269', '#6a7178', '#828a90'];
const MOSS = ['#2f4f38', '#3f6045', '#527a52', '#6d9660', '#8fb271'];

const [TREE, CLIFF, FLOOR, PATH, PLANK, WATER, HOLLOW, GROWN, BED, ROOT] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
const MAT: Record<string, number> = {
  '#': TREE, '^': CLIFF, cliff: CLIFF, ladder: CLIFF, ':': PATH, '=': PLANK, '~': WATER, water: WATER, stone: WATER,
  _: HOLLOW, hollow: HOLLOW, moss: GROWN, bed: BED, root: ROOT,
};

/** Paints a whole place as it stands. `over` holds the leaves you walk behind. */
export function paint(s: State): { base: HTMLCanvasElement; over: HTMLCanvasElement } {
  const p = PLACES[s.place];
  const look = LOOK[s.place];
  const W = p.rows[0]!.length;
  const H = p.rows.length;
  const w = W * T;
  const h = H * T;
  const tiles: number[] = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) tiles.push(MAT[ground(s, x, y)] ?? FLOOR);
  const at = (tx: number, ty: number): number =>
    tiles[Math.max(0, Math.min(H - 1, ty)) * W + Math.max(0, Math.min(W - 1, tx))]!;

  // Wobble the edges between tiles, so that nothing looks laid out on a grid.
  const mat = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const exact = at(x >> 4, y >> 4);
      let m = exact;
      if (exact !== PLANK) {
        const jx = Math.round((noise(x, y, 7, 1) - 0.5) * 9);
        const jy = Math.round((noise(x, y, 7, 2) - 0.5) * 9);
        m = at((x + jx) >> 4, (y + jy) >> 4);
        if (m === PLANK) m = exact;
      }
      mat[y * w + x] = m;
    }
  }
  const m = (x: number, y: number): number => mat[Math.max(0, Math.min(h - 1, y)) * w + Math.max(0, Math.min(w - 1, x))]!;
  const wet = (k: number): boolean => k === WATER || k === HOLLOW;
  const wall = (k: number): boolean => k === TREE || k === CLIFF;
  const ramp = (cols: RGB[], v: number): RGB => cols[Math.max(0, Math.min(cols.length - 1, Math.floor(v * cols.length)))]!;
  const C = {
    floor: look.floor.map(rgb), path: look.path.map(rgb), water: look.water.map(rgb), leaf: look.leaf.map(rgb),
    rock: look.rock.map(rgb), bank: look.bank.map(rgb), moss: MOSS.map(rgb), deep: rgb(look.deep),
    wood: ['#3b2f27', '#54432f', '#6b563b', '#80694a'].map(rgb), root: ['#3a2a22', '#523a2b', '#6b4d37', '#86654a'].map(rgb),
    bed: ['#2d3a3c', '#3c4a49', '#4d5b56', '#667067'].map(rgb),
  };

  const { c: base, g } = sheet(w, h);
  const img = g.createImageData(w, h);
  const under = s.place === 'underroot';
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const k = mat[y * w + x]!;
      const d = (dither(x, y) - 0.5) * 0.1;
      const n = noise(x, y, 19, 3) * 0.62 + noise(x, y, 6, 4) * 0.38 + d;
      let c: RGB;
      if (wet(k)) {
        let up = 0;
        while (up < 9 && wet(m(x, y - up - 1)) && y - up > 0) up++;
        const deepWall = k === HOLLOW ? 7 : 3;
        if (up < 1) c = C.bank[1]!;
        else if (up < deepWall) c = C.bank[0]!;
        else if (up === deepWall && k === WATER) c = C.water[2]!;
        else if (!wet(m(x, y + 1)) || !wet(m(x + 1, y)) || !wet(m(x - 1, y))) c = C.water[k === WATER ? 2 : 3]!;
        else c = ramp(C.water.slice(0, 3), 0.1 + n * 0.75);
      } else if (k === CLIFF) {
        const open = !wall(m(x, y - 1));
        const rows = noise(x, y * 2.2, 9, 5) * 0.6 + noise(x * 2, y, 5, 6) * 0.4 + d;
        c = open || !wall(m(x, y - 2)) ? C.floor[4]! : !wall(m(x, y - 4)) && hash(x >> 1, 7) > 0.4 ? C.floor[3]! : ramp(C.rock, rows);
        if (!wall(m(x, y + 2))) c = C.rock[0]!;
      } else if (k === TREE) {
        if (under) {
          const lip = !wall(m(x, y + 1)) || !wall(m(x - 1, y)) || !wall(m(x + 1, y));
          const face = !wall(m(x, y + 9)) && !lip;
          c = lip ? C.leaf[4]! : face ? ramp(C.leaf.slice(1, 4), n * 0.7 + noise(x * 2, y, 5, 8) * 0.3) : ramp(C.leaf.slice(0, 2), n);
        } else c = C.deep;
      } else if (k === PLANK) {
        const across = s.place === 'clearing' ? y % 5 === 0 : x % 5 === 0;
        c = across ? C.wood[0]! : ramp(C.wood.slice(1), n);
      } else {
        const cols = k === PATH ? C.path : k === GROWN ? C.moss : k === BED ? C.bed : k === ROOT ? C.root : C.floor;
        let v = n;
        if (k === GROWN) v = n * 0.7 + hash(x >> 1, y >> 1) * 0.3;
        if (k === ROOT) v = 0.5 + Math.sin(x * 0.9 + noise(x, y, 11, 6) * 6) * 0.4;
        if (k === BED) v = Math.min(noise(x, y, 5, 11), noise(x, y, 5, 12)) * 1.5;
        if (wall(m(x, y - 3))) v -= 0.22;
        else if (wall(m(x, y - 6))) v -= 0.1;
        if (wet(m(x, y + 1)) || wet(m(x, y + 2))) v += 0.25;
        c = ramp(cols, v);
      }
      // The higher up the valley, the closer the sun behind the top.
      if (s.place === 'valley') { const f = Math.max(0, 1 - y / h) ** 1.4 * (wet(k) ? 0.16 : 0.3); c = [c[0] + (255 - c[0]) * f, c[1] + (170 - c[1]) * f, c[2] + (96 - c[2]) * f]; }
      img.data.set([c[0], c[1], c[2], 255], (y * w + x) * 4);
    }
  }
  g.putImageData(img, 0, 0);

  const { c: over, g: top } = sheet(w, h);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const k = at(x, y);
      const px = x * T;
      const py = y * T;
      const r = hash(x, y, 20);
      if (k === FLOOR && p.rows[y]![x] === '.') {
        const plants = Math.floor(r * 3.4);
        for (let i = 0; i < plants; i++) {
          const fx = px + 2 + Math.floor(hash(x, y, 21 + i) * 12);
          const fy = py + 4 + Math.floor(hash(x, y, 31 + i) * 11);
          g.fillStyle = look.floor[hash(x, y, 41 + i) > 0.5 ? 4 : 3]!;
          if (under) { g.fillRect(fx, fy, 2, 1); continue; }
          g.fillRect(fx, fy - 2, 1, 2);
          g.fillRect(fx + 2, fy - 3, 1, 3);
          g.fillRect(fx + 4, fy - 1, 1, 1);
          if (hash(x, y, 51 + i) > 0.86) { g.fillStyle = look.flowers[i % 2]!; g.fillRect(fx + 2, fy - 4, 1, 1); g.fillRect(fx + 1, fy - 3, 1, 1); }
        }
      }
      if (k === GROWN) {
        for (let i = 0; i < 4; i++) {
          g.fillStyle = MOSS[3 + (i & 1)]!;
          g.fillRect(px + Math.floor(hash(x, y, 60 + i) * 14), py + Math.floor(hash(x, y, 70 + i) * 14), 2, 1);
        }
      }
      if (k === WATER && r > 0.86 && at(x, y - 1) === WATER && s.place === 'clearing') {
        lump(g, px + 8, py + 9, 4, 2.5, MOSS.slice(0, 3), x);
      }
    }
  }
  if (!under) {
    // Tree crowns, back to front. Where there is floor above one, its top is
    // painted again in `over`, so that you pass behind it.
    for (let y = -1; y <= H; y++) {
      for (let x = -1; x <= W; x++) {
        if (at(x, y) !== TREE) continue;
        const edge = [[0, 1], [0, -1], [1, 0], [-1, 0]].some(([a, b]) => at(x + a!, y + b!) !== TREE);
        if (s.place === 'valley') {
          // No trees here: grass, higher than your head.
          for (let i = 0; i < (edge ? 2 : 1); i++) {
            const gx = x * T + 8 + i * 6 - 3 + Math.round(hash(x, y, 80 + i) * 4);
            const gy = y * T + 9 + i * 5;
            plume(g, gx, gy, x * 57 + y * 7 + i, 1 - y / H);
            if (!wall(at(x, y - 1)) || !wall(at(x, y - 2))) plume(top, gx, gy, x * 57 + y * 7 + i, 1 - y / H);
          }
          continue;
        }
        const cx = x * T + 8 + Math.round((hash(x, y, 80) - 0.5) * 5);
        const cy = y * T + (at(x, y + 1) === TREE ? 8 : 3) + Math.round((hash(x, y, 81) - 0.5) * 4);
        const r = edge ? 10 + hash(x, y, 82) * 2.5 : 9;
        const cols = edge ? look.leaf : look.leaf.slice(0, 3);
        if (at(x, y + 1) !== TREE) { g.fillStyle = look.bank[0]!; g.fillRect(cx - 2, cy + 6, 4, 9); g.fillStyle = look.bank[1]!; g.fillRect(cx - 2, cy + 6, 1, 8); }
        const openTop = !wall(at(x, y - 1));
        lump(g, cx, cy, r, r * 0.88, cols, x * 31 + y, 0.22);
        if (openTop) lump(top, cx, cy, r, r * 0.88, cols, x * 31 + y, 0.22);
      }
    }
  } else {
    // Roots through the earth, with a few small doors.
    for (let i = 0; i < 26; i++) {
      const x0 = hash(i, 1, 90) * w;
      const y0 = hash(i, 2, 90) * h;
      g.fillStyle = hash(i, 3, 90) > 0.5 ? '#3e2d27' : '#2f2220';
      let x = x0;
      for (let j = 0; j < 60; j++) {
        x += Math.sin(j / 9 + i) * 0.9;
        if (m(Math.round(x), Math.round(y0 + j)) === TREE) g.fillRect(Math.round(x), Math.round(y0 + j), 2, 1);
      }
    }
  }
  return { base, over };
}

// ------------------------------------------------------------------- people

export const SKIN = '#eddcb2';
/** The one who takes the lights: the same hood, in the colours of deep water. */
export const OTHER = { h: '#3b4a6b', H: '#50638c', f: '#cfd6ea', e: '#2b2a2e', c: '#6f86b4', C: '#8ea4cf', d: '#546795' };
export const CLOAK = { h: '#4c5c44', H: '#5f7054', f: SKIN, e: '#2b2a2e', c: '#86996b', C: '#9bae7d', d: '#66774f' };
export const WALK = {
  down: ['....hhhh....', '...hHHhhh...', '..hHHhhhhh..', '..hhffffhh..', '..hfeffefh..', '..hffffffh..', '...hffffh...', '..cchhhhcc..', '.cccCccccdc.', '.ccCccccccd.', '.ccCccccdcd.', '.cccccccdcd.', '.cdccccccdd.', '..dccccdcd..', '..dddddddd..'],
  up: ['....hhhh....', '...hHHhhh...', '..hHHhhhhh..', '..hHhhhhhh..', '..hhhhhhhh..', '..hhhhhhhh..', '...hhhhhh...', '..cchhhhcc..', '.cccCccccdc.', '.ccCccccccd.', '.ccCccccdcd.', '.cccccccdcd.', '.cdccccccdd.', '..dccccdcd..', '..dddddddd..'],
  side: ['....hhhh....', '...hHHhhh...', '..hHHhhhhh..', '..hHhhffff..', '..hhhhffef..', '..hhhhffff..', '...hhhhff...', '...cchhhc...', '..cccCcccc..', '..ccCccccd..', '..cccccccd..', '.cccccccdd..', '.cdccccccd..', '..dcccccdd..', '..dddddddd..'],
};
const art = new Map<string, HTMLCanvasElement>();
const once = (id: string, make: () => HTMLCanvasElement): HTMLCanvasElement => {
  let c = art.get(id);
  if (!c) { c = make(); art.set(id, c); }
  return c;
};
const drawn = (id: string, w: number, h: number, f: (g: Ctx) => void): HTMLCanvasElement =>
  once(id, () => { const { c, g } = sheet(w, h); f(g); return c; });

export type Facing = 'down' | 'up' | 'left' | 'right';

/** x, y is the middle of the feet. `phase` runs 0..1 over two steps. */
export function walker(g: Ctx, x: number, y: number, face: Facing, phase: number, moving: boolean, lift: number, bare: boolean, other = false): void {
  const key = face === 'left' || face === 'right' ? 'side' : face;
  const body = once(`walk-${key}${other ? '-other' : ''}`, () => sprite(WALK[key], other ? OTHER : CLOAK));
  const step = moving ? Math.sin(phase * Math.PI * 2) : 0;
  const bob = moving ? Math.round(Math.abs(step)) : 0;
  g.fillStyle = 'rgba(8,10,16,0.35)';
  g.fillRect(x - 5, y - 1, 10, 2);
  g.fillRect(x - 4, y - 2, 8, 4);
  const top = y - 17 - lift - bob;
  for (const [i, sx] of [[1, -3], [-1, 1]] as const) {
    const up = step * i > 0.3 ? 1 : 0;
    const dx = key === 'side' ? Math.round(step * i * 1.5) : 0;
    g.fillStyle = bare ? SKIN : '#2b3628';
    g.fillRect(x + sx + dx, y - 3 - up - lift, 2, 3);
  }
  g.save();
  g.translate(x, top);
  if (face === 'left') g.scale(-1, 1);
  const edge = once(`edge-${key}`, () => sprite(WALK[key], Object.fromEntries(Object.keys(CLOAK).map((k) => [k, '#14161c']))));
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1]] as const) g.drawImage(edge, -6 + dx, dy);
  g.drawImage(body, -6, 0);
  // The lantern hangs from a hand.
  if (key !== 'up') {
    g.fillStyle = '#3a3328';
    g.fillRect(4, 8, 3, 1);
    g.fillRect(4, 9, 1, 1); g.fillRect(6, 9, 1, 1);
    g.fillRect(3, 10, 5, 5);
  }
  g.restore();
}
export const handAt = (face: Facing): number => (face === 'left' ? -6 : 5);

const MIRREN = ['.....bbw......', '....wwwwb.....', 'yyyywewwbb....', '..yywwww.b....', '.....www......', '......ww......', '......www.....', '.......ww.....', '......www.....', '.....www......', '.....wwggg....', '....aaagggg...', '....aaaaggggg.', '....aAaaaggggg', '....aaaaagggGg', '....aAaaaggGGg', '....aaaaagGGG.', '.....aaaagGG..', '......aaGG....', '.......o.o....', '.......o.o....', '.......o.o....', '.......o.o....', '......oo.oo...'];
const TANSY = ['.......rr...', '.....rrrrp..', '....rRRr....', '...rRRrrrr..', '..mmmmmmmm..', '..memmmmem..', '..mmmppmmm..', '..mmmppmmm..', '..smmmmmms..', '.pssSssssSp.', '..ssSsssSs..', '..ssssssss..', '...pp..pp...'];

export function person(g: Ctx, id: string, x: number, y: number, t: number, awake: boolean): void {
  if (id === 'orrel') { orrel(g, x, y, t, awake); return; }
  const tall = id === 'mirren';
  const c = once(id, () => tall
    ? sprite(MIRREN, { b: '#3a4657', w: '#d6dbdc', y: '#d9a35b', e: '#1e2128', a: '#e2d3b4', A: '#c4b390', g: '#76889a', G: '#566678', o: '#b98a56' })
    : sprite(TANSY, { r: '#8d5a63', R: '#a8707a', p: '#d79f92', m: '#5a4b52', e: '#16131a', s: '#8a86a6', S: '#a5a1bd' }));
  const bob = Math.sin(t * (tall ? 1.3 : 1.9)) > 0.5 ? 1 : 0;
  g.fillStyle = 'rgba(8,10,16,0.35)';
  g.fillRect(x - 5, y - 1, 11, 2);
  g.drawImage(c, x - (c.width >> 1), y - c.height + bob, c.width, c.height - bob);
}

function orrel(g: Ctx, x: number, y: number, t: number, awake: boolean): void {
  const c = drawn('orrel', 54, 46, (k) => {
    k.fillStyle = 'rgba(8,10,16,0.35)';
    k.fillRect(3, 40, 48, 4);
    lump(k, 27, 24, 24, 20, STONE, 5, 0.08);
    lump(k, 18, 7, 13, 5, MOSS.slice(0, 4), 3, 0.3);
    lump(k, 34, 5, 11, 4, MOSS.slice(0, 4), 4, 0.3);
    lump(k, 46, 38, 7, 5, MOSS.slice(0, 3), 6, 0.3);
    lump(k, 7, 39, 7, 4, MOSS.slice(0, 3), 7, 0.3);
    k.fillStyle = '#2f353b';
    k.fillRect(24, 13, 6, 5); k.fillRect(25, 12, 4, 7); // the hollow in the brow
    k.fillStyle = '#23282d';
    k.fillRect(25, 25, 4, 5); k.fillRect(24, 29, 6, 2); // the nose
    k.fillRect(21, 34, 12, 1); k.fillRect(20, 33, 1, 1); k.fillRect(33, 33, 1, 1);
  });
  const by = y - 43;
  g.drawImage(c, x - 27, by);
  g.fillStyle = '#23282d';
  const blink = !awake || t % 5.3 > 5.1;
  for (const ex of [-14, 8]) {
    if (blink) { g.fillRect(x + ex, by + 25, 7, 1); g.fillRect(x + ex + 1, by + 26, 5, 1); } else {
      g.fillRect(x + ex, by + 23, 7, 4);
      g.fillStyle = '#f1dfae';
      g.fillRect(x + ex + 2, by + 23, 3, 3);
      g.fillStyle = '#23282d';
      g.fillRect(x + ex, by + 22, 7, 1);
    }
  }
}

// ------------------------------------------------------------------- things

export function cup(g: Ctx, x: number, y: number, seed: number, lit: boolean): void {
  const c = drawn(`cup${seed % 3}`, 20, 24, (k) => {
    k.fillStyle = 'rgba(8,10,16,0.35)';
    k.fillRect(2, 20, 16, 3);
    lump(k, 10, 12, 7.5, 10, STONE, seed, 0.1);
    lump(k, 5, 20, 5, 3, MOSS.slice(0, 4), seed + 1, 0.3);
    lump(k, 15, 21, 4, 2, MOSS.slice(0, 4), seed + 2, 0.3);
    k.fillStyle = '#262b30';
    k.fillRect(8, 6, 4, 6); k.fillRect(7, 7, 6, 4);
    k.fillRect(9, 13, 2, 5);
    k.fillStyle = '#868e94';
    k.fillRect(8, 12, 4, 1);
  });
  g.drawImage(c, x - 10, y - 22);
  if (lit) {
    g.fillStyle = '#ffd996'; g.fillRect(x - 3, y - 15, 6, 4); g.fillRect(x - 2, y - 16, 4, 6); g.fillRect(x - 1, y - 9, 2, 5);
    g.fillStyle = '#fff6dc'; g.fillRect(x - 1, y - 15, 2, 4);
  }
}

export function boulder(g: Ctx, x: number, y: number, seed: number): void {
  const c = drawn(`rock${seed % 5}`, 22, 20, (k) => {
    k.fillStyle = 'rgba(8,10,16,0.3)';
    k.fillRect(2, 16, 18, 3);
    lump(k, 11, 10, 9, 8, STONE.slice(0, 5), seed % 5, 0.2);
    lump(k, 8 + (seed % 3) * 2, 4, 6, 3, MOSS.slice(0, 3), seed % 5, 0.3);
  });
  g.drawImage(c, x - 11, y - 18);
}

export function mushrooms(g: Ctx, x: number, y: number, seed: number): void {
  for (let i = 0; i < 3; i++) {
    const mx = x - 6 + i * 5;
    const my = y - 2 - ((seed + i * 7) % 3) * 2;
    const h = 4 + ((seed + i * 5) % 4);
    g.fillStyle = '#b9c7cf'; g.fillRect(mx, my - h, 2, h);
    g.fillStyle = '#7fb3d4'; g.fillRect(mx - 2, my - h - 2, 6, 2);
    g.fillStyle = '#b9e2f2'; g.fillRect(mx - 1, my - h - 3, 4, 1);
  }
}

export function slab(g: Ctx, x: number, y: number, found: boolean, t: number): void {
  const c = drawn('slab', 14, 18, (k) => {
    k.fillStyle = 'rgba(8,10,16,0.3)'; k.fillRect(1, 15, 12, 3);
    k.fillStyle = '#5b6269'; k.fillRect(1, 3, 12, 13); k.fillRect(2, 1, 10, 2);
    k.fillStyle = '#737b82'; k.fillRect(2, 2, 8, 1); k.fillRect(1, 3, 1, 11);
    k.fillStyle = '#373d43'; k.fillRect(12, 4, 1, 12);
    k.fillRect(5, 4, 3, 3); k.fillRect(4, 7, 5, 6); k.fillRect(9, 8, 2, 3);
  });
  g.drawImage(c, x - 7, y - 17);
  if (!found && t % 2.6 < 0.5) {
    // A slanting gleam across the stone, warm. A cross would look like a star.
    g.fillStyle = '#efb562';
    const k = Math.floor((t % 2.6) * 6);
    for (let i = 0; i < 5; i++) g.fillRect(x + 4 - i, y - 15 + k * 2 + i, 2, 1);
  }
}

export function snail(g: Ctx, x: number, y: number, shy: boolean): void {
  const c = drawn('snail', 34, 30, (k) => {
    k.fillStyle = '#8d7a6b'; k.fillRect(3, 23, 28, 5); k.fillRect(1, 25, 32, 3);
    k.fillStyle = '#a8947f'; k.fillRect(4, 22, 24, 1); k.fillRect(26, 14, 6, 12);
    lump(k, 15, 13, 12, 12, ['#3f2c33', '#5a3d43', '#7a5450', '#99705f', '#b98f73'], 4, 0.05);
    k.fillStyle = '#4a333a';
    for (let a = 0; a < 15; a += 0.12) k.fillRect(Math.round(15 + Math.cos(a) * (10 - a * 0.62)), Math.round(13 + Math.sin(a) * (10 - a * 0.62)), 1, 1);
  });
  g.drawImage(c, x - 17, y - 27);
  g.fillStyle = '#a8947f';
  const up = shy ? 2 : 7;
  g.fillRect(x + 10, y - 13 - up, 1, up); g.fillRect(x + 14, y - 13 - up, 1, up);
  g.fillStyle = '#16131a'; g.fillRect(x + 10, y - 14 - up, 1, 1); g.fillRect(x + 14, y - 14 - up, 1, 1);
}

export function moths(g: Ctx, x: number, y: number, t: number, still: boolean): void {
  for (let i = 0; i < 22; i++) {
    const a = i * 2.4;
    const r = 3 + (i % 7) * 1.7;
    const w = still ? 0 : Math.sin(t * (0.7 + (i % 3) * 0.2) + i) * 3;
    const mx = Math.round(x + Math.cos(a) * r * 1.4 + w);
    const my = Math.round(y - 8 + Math.sin(a) * r + w * 0.6);
    const open = still || Math.sin(t * 6 + i * 1.7) > 0;
    g.fillStyle = i % 4 ? '#cfc3b0' : '#e8ddc6';
    if (open) { g.fillRect(mx - 2, my, 2, 2); g.fillRect(mx + 1, my, 2, 2); } else { g.fillRect(mx - 1, my - 1, 1, 3); g.fillRect(mx + 1, my - 1, 1, 3); }
    g.fillStyle = '#6b6058'; g.fillRect(mx, my, 1, 2);
  }
}

/** `panes` is how many of the two windows are lit. */
export function millHouse(g: Ctx, x: number, y: number, panes: number): void {
  const c = drawn(`mill${panes}`, 108, 92, (k) => {
    k.fillStyle = '#5f5348'; k.fillRect(6, 44, 96, 46);
    for (let i = 0; i < 90; i++) {
      k.fillStyle = hash(i, 1) > 0.5 ? '#6d6054' : '#52473e';
      k.fillRect(6 + Math.floor(hash(i, 2) * 90), 46 + Math.floor(hash(i, 3) * 40), 5, 2);
    }
    k.fillStyle = '#3b2f27';
    for (const bx of [6, 38, 70, 99]) k.fillRect(bx, 44, 3, 46);
    k.fillRect(6, 64, 96, 2);
    for (let r = 0; r < 40; r++) {
      const inset = Math.floor((40 - r) * 0.42);
      for (let bx = inset; bx < 108 - inset; bx++) {
        const row = Math.floor(r / 5);
        const tile = (bx + (row % 2) * 4) % 8 === 0;
        k.fillStyle = r % 5 === 4 || tile ? '#2c2a38' : hash(Math.floor((bx + (row % 2) * 4) / 8), row, 7) > 0.6 ? '#4b4659' : '#3d394b';
        k.fillRect(bx, 6 + r, 1, 1);
      }
    }
    k.fillStyle = '#52473e'; k.fillRect(78, 0, 10, 16); k.fillStyle = '#6d6054'; k.fillRect(77, 0, 12, 3);
    k.fillStyle = '#2b2320'; k.fillRect(49, 66, 14, 24); k.fillStyle = '#6b4a35'; k.fillRect(51, 68, 10, 22);
    k.fillStyle = '#d9a35b'; k.fillRect(58, 79, 2, 2);
    for (const [wx, warm] of [[18, panes > 1], [80, panes > 0]] as const) {
      k.fillStyle = '#2b2320'; k.fillRect(wx, 50, 14, 12);
      k.fillStyle = warm ? '#ffd996' : '#22263a'; k.fillRect(wx + 1, 51, 12, 10);
      if (!warm) { k.fillStyle = '#39405a'; k.fillRect(wx + 2, 52, 3, 1); k.fillRect(wx + 8, 57, 3, 1); }
      k.fillStyle = '#2b2320'; k.fillRect(wx + 6, 50, 1, 12); k.fillRect(wx, 55, 14, 1);
    }
  });
  g.drawImage(c, x - 6, y - 90);
}

export function wheel(g: Ctx, x: number, y: number, turn: number, lit: boolean): void {
  const R = 17;
  g.fillStyle = '#33291f';
  for (let i = 0; i < 8; i++) {
    const a = turn + (i * Math.PI) / 4;
    line(g, x, y, x + Math.cos(a) * R, y + Math.sin(a) * R, 2);
  }
  g.fillStyle = '#6b563b';
  for (let a = 0; a < 6.283; a += 0.05) g.fillRect(Math.round(x + Math.cos(a) * R), Math.round(y + Math.sin(a) * R), 2, 2);
  g.fillStyle = '#80694a';
  for (let i = 0; i < 8; i++) {
    const a = turn + (i * Math.PI) / 4 + 0.39;
    g.fillRect(Math.round(x + Math.cos(a) * (R + 1)) - 2, Math.round(y + Math.sin(a) * (R + 1)) - 2, 5, 5);
  }
  g.fillStyle = lit ? '#fff6dc' : '#262b30';
  g.fillRect(x - 3, y - 3, 7, 7);
  if (!lit) { g.fillStyle = '#80694a'; g.fillRect(x - 4, y - 4, 9, 1); g.fillRect(x - 4, y + 4, 9, 1); g.fillRect(x - 4, y - 4, 1, 9); g.fillRect(x + 4, y - 4, 1, 9); }
}

export function lampRoot(g: Ctx, x: number, y: number, lit: boolean): void {
  const c = drawn('lamproot', 40, 44, (k) => {
    const cols = ['#33241e', '#4a3529', '#644936', '#7f6046', '#9a7a59'];
    for (let i = 0; i < 9; i++) lump(k, 20 + Math.sin(i * 0.8) * 3, 6 + i * 4, 6 + i * 0.7, 5, cols, i, 0.1);
    lump(k, 6, 39, 7, 4, cols, 3); lump(k, 34, 39, 7, 4, cols, 4);
    k.fillStyle = '#1b1314'; k.fillRect(17, 19, 8, 11); k.fillRect(16, 21, 10, 7);
  });
  g.drawImage(c, x - 20, y - 42);
  if (lit) {
    g.fillStyle = '#ffd996'; g.fillRect(x - 3, y - 22, 8, 9);
    g.fillStyle = '#fff6dc'; g.fillRect(x - 1, y - 20, 4, 6);
  }
}

export function ladder(g: Ctx, x: number, top: number, bottom: number, down: boolean): void {
  g.fillStyle = '#9a8258';
  if (!down) { g.fillRect(x - 5, top - 4, 10, 6); g.fillStyle = '#6b563b'; g.fillRect(x - 5, top - 2, 10, 1); g.fillRect(x - 5, top + 1, 10, 1); return; }
  g.fillRect(x - 5, top - 3, 1, bottom - top + 3); g.fillRect(x + 4, top - 3, 1, bottom - top + 3);
  g.fillStyle = '#c2a874';
  for (let y = top; y < bottom; y += 5) g.fillRect(x - 5, y, 10, 2);
}

export function brambles(g: Ctx, x: number, y: number): void {
  const c = drawn('bramble', 36, 28, (k) => {
    for (let i = 0; i < 7; i++) {
      k.fillStyle = i % 2 ? '#3b2b33' : '#513a42';
      for (let a = 0; a < 6.283; a += 0.06) k.fillRect(Math.round(18 + Math.cos(a) * (6 + i * 1.5) + Math.sin(i * 3) * 4), Math.round(15 + Math.sin(a + i) * (4 + i)), 2, 1);
    }
    for (let i = 0; i < 16; i++) { k.fillStyle = i % 3 ? '#39553f' : '#b9798a'; k.fillRect(Math.floor(hash(i, 5) * 32), Math.floor(hash(i, 6) * 24), 2, 2); }
  });
  g.drawImage(c, x - 18, y - 26);
}

export function doorway(g: Ctx, x: number, y: number): void {
  g.fillStyle = '#6b4d37';
  g.fillRect(x - 3, y - 34, 7, 4); g.fillRect(x - 3, y - 31, 2, 8); g.fillRect(x + 2, y - 31, 2, 8);
  g.fillStyle = '#86654a'; g.fillRect(x - 3, y - 34, 7, 1);
}

/** Two small eyes look out of the door until somebody sleeps. */
export function smallDoor(g: Ctx, x: number, y: number, up: boolean, t: number, drowsy = false): void {
  g.fillStyle = '#86654a'; g.fillRect(x - 5, y - 11, 10, 11); g.fillRect(x - 4, y - 13, 8, 2);
  g.fillStyle = '#4f3530'; g.fillRect(x - 3, y - 10, 6, 10); g.fillRect(x - 2, y - 11, 4, 1);
  if (!up) { g.fillStyle = '#ffd996'; g.fillRect(x - 1, y - 8, 2, 2); return; }
  g.fillStyle = '#2b2024'; g.fillRect(x - 3, y - 8, 6, 4);
  // With the wheel humming in the roots they lie with their eyes shut, side by side.
  if (drowsy) { g.fillStyle = '#e8dcb8'; g.fillRect(x - 3, y - 6, 2, 1); g.fillRect(x + 1, y - 6, 2, 1); return; }
  if (t % 4.7 > 4.5) return;
  const look = t % 9 > 6 ? 1 : 0;
  g.fillStyle = '#e8dcb8'; g.fillRect(x - 2 + look, y - 7, 1, 2); g.fillRect(x + 1 + look, y - 7, 1, 2);
}

/** The flat stone that shows when the pond drops. */
export function flatStone(g: Ctx, x: number, y: number): void {
  lump(g, x, y - 7, 8, 6, STONE.slice(1), 8, 0.1);
}

/** A shallow puddle, small enough to stand in. */
export function puddle(g: Ctx, x: number, y: number): void {
  for (let j = -5; j <= 5; j++) {
    const w = Math.round(7.5 * Math.sqrt(1 - (j / 5.6) ** 2)) + (hash(x, y + j, 3) > 0.6 ? 1 : 0);
    g.fillStyle = j < -3 ? '#1b1a2c' : j > 3 ? '#4b4a68' : '#2b2a45';
    g.fillRect(x - w, y + j, w * 2, 1);
  }
}

/** A star in still water. `see` is how much of it there is, `big` for one that can stay. */
export function star(g: Ctx, x: number, y: number, see: number, big = false): void {
  g.globalAlpha = see;
  if (big) {
    g.globalCompositeOperation = 'lighter';
    g.drawImage(glow(13, STAR, 0.45), x - 13, y - 13);
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = '#a9c4ee'; g.fillRect(x - 3, y, 7, 1); g.fillRect(x, y - 3, 1, 7);
    g.fillStyle = '#d5e4ff'; g.fillRect(x - 1, y - 1, 3, 3);
  }
  g.fillStyle = '#f4f8ff'; g.fillRect(x, y, 1, 1);
  if (!big) { g.globalAlpha = see * 0.45; g.fillStyle = '#a9c4ee'; g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3); }
  g.globalAlpha = 1;
}
export const STAR = [150, 190, 255] as const;

export function spark(g: Ctx, x: number, y: number, r = 14): void {
  g.globalCompositeOperation = 'lighter';
  g.drawImage(glow(r, WARM, 0.5), x - r, y - r);
  g.globalCompositeOperation = 'source-over';
  g.fillStyle = '#ffd996'; g.fillRect(x - 2, y - 1, 4, 2); g.fillRect(x - 1, y - 2, 2, 4);
  g.fillStyle = '#fff6dc'; g.fillRect(x - 1, y - 1, 2, 2);
}

/** A ring of small mushrooms on the floor. It lights when somebody stands in it. */
export function ring(g: Ctx, x: number, y: number, lit: boolean, strength: number, t: number): void {
  if (lit) { g.globalAlpha = strength; g.drawImage(glow(20, WARM, 0.55), x - 20, y - 23); g.globalAlpha = 1; }
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * 6.283;
    const mx = Math.round(x + Math.cos(a) * 11);
    const my = Math.round(y - 3 + Math.sin(a) * 6);
    const up = lit && Math.sin(t * 5 + i) > 0.4 ? 1 : 0;
    g.fillStyle = '#b9c7cf'; g.fillRect(mx, my - 2, 1, 3);
    g.fillStyle = lit ? '#ffd996' : '#7fb3d4'; g.fillRect(mx - 1, my - 3 - up, 3, 2);
    g.fillStyle = lit ? '#fff6dc' : '#b9e2f2'; g.fillRect(mx, my - 3 - up, 1, 1);
  }
}

/** A pair of shoes, left side by side. */
export function shoes(g: Ctx, x: number, y: number): void {
  for (const dx of [-4, 1]) { g.fillStyle = '#2b3628'; g.fillRect(x + dx, y - 4, 3, 4); g.fillStyle = '#46573f'; g.fillRect(x + dx, y - 4, 3, 1); }
}

/** Somebody asleep. */
export function snore(g: Ctx, x: number, y: number, t: number): void {
  for (let i = 0; i < 3; i++) {
    const k = (t / 4 + i / 3) % 1;
    const n = 3 + Math.floor(k * 3);
    const zx = x + Math.round(k * 12 + Math.sin(k * 7) * 2);
    const zy = y - Math.round(k * 20);
    g.globalAlpha = Math.min(1, k * 6, (1 - k) * 2) * 0.85;
    g.fillStyle = '#e6dff0';
    g.fillRect(zx, zy, n, 1); g.fillRect(zx, zy + n - 1, n, 1);
    for (let j = 1; j < n - 1; j++) g.fillRect(zx + n - 1 - j, zy + j, 1, 1);
    g.globalAlpha = 1;
  }
}

export type Thought = 'moths' | 'snail' | 'later' | 'stone' | 'water' | 'empty' | 'wide' | 'wheel' | 'root' | 'bale';

const flame = (g: Ctx, x: number, y: number, lit: boolean): void => {
  if (lit) { g.fillStyle = '#c9762f'; g.fillRect(x - 3, y - 2, 6, 5); g.fillRect(x - 2, y - 4, 4, 8); g.fillStyle = '#ffe9a8'; g.fillRect(x - 1, y - 2, 2, 4); return; }
  g.fillStyle = '#7d7488';
  g.fillRect(x - 2, y - 4, 4, 1); g.fillRect(x - 2, y + 3, 4, 1); g.fillRect(x - 3, y - 3, 1, 6); g.fillRect(x + 2, y - 3, 1, 6);
};
const lamp = (g: Ctx, x: number, y: number, lit: boolean): void => {
  g.fillStyle = '#3a3328'; g.fillRect(x - 3, y - 7, 6, 1); g.fillRect(x - 4, y - 6, 1, 2); g.fillRect(x + 3, y - 6, 1, 2);
  g.fillRect(x - 5, y - 4, 10, 10);
  g.fillStyle = lit ? '#ffd996' : '#8d8598'; g.fillRect(x - 3, y - 2, 6, 6);
  if (lit) { g.fillStyle = '#fff6dc'; g.fillRect(x - 1, y - 1, 2, 4); }
};

/** A picture over the walker's head: what is in the way, or what is missing. */
/** The wheel or the root, small enough for a bubble. */
function small(g: Ctx, what: 'wheel' | 'root', x: number, m: number, lit: boolean): void {
  g.save();
  g.translate(x, what === 'wheel' ? m : m + 9);
  g.scale(0.45, 0.45);
  if (what === 'wheel') wheel(g, 0, 0, 0.2, lit); else lampRoot(g, 0, 0, lit);
  g.restore();
}

/** One light between the two that could have it, and an arrow to the one you stand by. */
export function either(g: Ctx, here: 'wheel' | 'root'): void {
  const { width: w, height: h } = g.canvas;
  g.imageSmoothingEnabled = false;
  g.fillStyle = '#2a2340'; g.fillRect(0, 0, w, h);
  for (const [what, x] of [['wheel', 13], ['root', w - 13]] as const) {
    if (what === here) { g.fillStyle = '#463a63'; g.fillRect(x - 12, 3, 24, h - 6); }
    g.save(); g.globalAlpha = what === here ? 1 : 0.6; g.translate(x, what === 'wheel' ? h / 2 : h / 2 + 13); g.scale(0.58, 0.58);
    if (what === 'wheel') wheel(g, 0, 0, 0.2, false); else lampRoot(g, 0, 0, false);
    g.restore();
  }
  flame(g, w / 2, h / 2, true);
}

export function thoughts(g: Ctx, x: number, y: number, what: Thought, need: number, have: number, t: number): void {
  const w = what === 'wide' ? 12 + need * 11 : what === 'snail' || what === 'moths' || what === 'bale' ? 46 : 28;
  const h = 22;
  const top = y - h - 4 + (t > 0 && t < 0.12 ? 2 : 0);
  const l = x - (w >> 1);
  g.fillStyle = '#17142a';
  g.fillRect(l + 1, top - 1, w - 2, h + 2); g.fillRect(l - 1, top + 1, w + 2, h - 2); g.fillRect(x - 3, top + h, 6, 3); g.fillRect(x - 2, top + h + 3, 4, 2);
  g.fillStyle = '#efe4cb';
  g.fillRect(l + 1, top, w - 2, h); g.fillRect(l, top + 1, w, h - 2); g.fillRect(x - 2, top + h, 4, 2); g.fillRect(x - 1, top + h + 2, 2, 1);
  const m = top + 11;
  const cross = (cx: number): void => { g.fillStyle = '#a63d3d'; for (let i = -6; i <= 6; i++) g.fillRect(cx + i - 1, m + i, 3, 1); };
  if (what === 'wide') { for (let i = 0; i < need; i++) flame(g, l + 12 + i * 11, m, i < have); return; }
  if (what === 'empty') { lamp(g, x, m, false); return; }
  if (what === 'later') { g.fillStyle = '#4b4659'; for (const dx of [-7, -1, 5]) g.fillRect(x + dx, m, 3, 3); return; }
  if (what === 'wheel' || what === 'root') { small(g, what, x, m, true); return; }
  if (what === 'water') {
    for (let r = 0; r < 3; r++) for (let i = 0; i < 18; i++) { g.fillStyle = r === 1 ? '#3f6f8f' : '#5f93b0'; g.fillRect(x - 9 + i, m - 5 + r * 4 + Math.round(Math.sin(i * 0.9 + r * 2)), 1, 2); }
    return;
  }
  if (what === 'stone') {
    g.fillStyle = '#4b5158'; g.fillRect(x - 7, m - 6, 14, 14); g.fillRect(x - 5, m - 8, 10, 2);
    g.fillStyle = '#6a7178'; g.fillRect(x - 5, m - 7, 8, 1); g.fillRect(x - 7, m - 5, 1, 10);
    flame(g, x, m, true);
    return;
  }
  if (what === 'bale') {
    // It lies there, eyes shut, and the light it won't walk in.
    g.save(); g.translate(x - 9, m + 8); g.scale(0.6, 0.6); bale(g, { x: 0, y: 0, dir: 'right', walking: false, wet: false, t: 0, seed: 1 }); g.restore();
    flame(g, x + 15, m, true); cross(x + 15);
    return;
  }
  // Two pictures: the snail and a lantern it won't have, or a lit stone and the moths it draws.
  if (what === 'snail') {
    g.save(); g.translate(x - 11, m + 8); g.scale(0.5, 0.5); snail(g, 0, 0, false); g.restore();
    lamp(g, x + 12, m, true); cross(x + 12);
    return;
  }
  g.fillStyle = '#4b5158'; g.fillRect(x + 6, m - 6, 13, 14); g.fillRect(x + 8, m - 8, 9, 2);
  flame(g, x + 12, m, true);
  for (const [i, dx, dy] of [[0, -16, -4], [1, -10, 2], [2, -4, -2], [3, -15, 5]] as const) {
    const up = Math.sin(t * 16 + i) > 0 ? 1 : 0;
    g.fillStyle = '#6d6078'; g.fillRect(x + dx - 2, m + dy - up, 2, 2); g.fillRect(x + dx + 1, m + dy - up, 2, 2); g.fillStyle = '#2f2838'; g.fillRect(x + dx, m + dy, 1, 2);
  }
}

/** What you see from the ledge. `t` runs from 0 when the picture opens. */
export function valley(g: Ctx, w: number, h: number, t: number, look: number): void {
  const sky = ['#171a2e', '#1f1d37', '#2a2340', '#38294a', '#463450', '#5a4058', '#74505c'];
  const hz = Math.floor(h * 0.52);
  for (let y = 0; y < hz; y++) {
    const v = (y / hz) * (sky.length - 1);
    for (let i = 0; i < 4; i++) {
      g.fillStyle = sky[Math.min(sky.length - 1, Math.floor(v + (((y * 3 + i) % 4) + 0.5) / 4 * 0.6))]!;
      for (let x = i; x < w; x += 4) g.fillRect(x, y, 1, 1);
    }
  }
  for (let i = 0; i < 26; i++) { g.fillStyle = i % 3 ? '#8d86a6' : '#d9c9a8'; g.fillRect(Math.floor(hash(i, 1) * w), Math.floor(hash(i, 2) * hz * 0.7), 1, 1); }
  const ridges = ['#3b2f49', '#2c2a40', '#222a36', '#1b2a2c', '#152220'];
  ridges.forEach((c, i) => {
    const y0 = hz - 26 + i * Math.floor((h - hz) / 5.4);
    g.fillStyle = c;
    for (let x = 0; x < w; x++) {
      const y = Math.floor(y0 + noise(x + i * 300, 0, 46 - i * 5, i) * 30 - (i > 1 ? noise(x, i, 4, 7) * 5 : 0));
      g.fillRect(x, y, 1, h - y);
    }
    if (i === 0 || i === 4) return;
    for (let k = 0; k < 7; k++) {
      const x = Math.floor(((k + hash(k, i, 4) * 0.7) / 7) * w);
      const y = Math.floor(y0 + noise(x + i * 300, 0, 46 - i * 5, i) * 30) + 6 + Math.floor(hash(k, i, 5) * 12);
      const r = 2 + i;
      g.fillStyle = '#3b4149'; g.fillRect(x - r, y - r * 2, r * 2, r * 2 + 1); g.fillRect(x - r + 1, y - r * 2 - 1, r * 2 - 2, 1);
      g.fillStyle = '#565d66'; g.fillRect(x - r, y - r * 2, 1, r * 2);
      g.fillStyle = '#20242b'; g.fillRect(x - 1, y - r - 1, 2, 2);
    }
  });
  // The other one, on the middle ridge, beside the only stone that is lit.
  const x = Math.floor(w * 0.6);
  const y = hz + Math.floor((h - hz) * 0.3);
  g.fillStyle = '#2b3a33'; g.fillRect(x - 24, y, 48, 3); g.fillRect(x - 19, y - 1, 38, 1);
  if (look < 1) { cup(g, x + 12, y + 1, 1, false); return; }
  cup(g, x + 12, y + 1, 1, look < 2);
  if (look < 2) { g.globalCompositeOperation = 'lighter'; g.drawImage(glow(20, WARM, 0.5), x - 8, y - 32); g.globalCompositeOperation = 'source-over'; }
  walker(g, x - 4, y + 1, look < 3 ? 'right' : 'down', 0, false, 0, true, true);
  g.globalCompositeOperation = 'lighter';
  g.drawImage(glow(34, WARM, 0.6), x + 1 - 34, y - 6 - 34);
  g.globalCompositeOperation = 'source-over';
  const n = look < 2 ? 5 : 6;
  for (let i = 0; i < n; i++) {
    const a = t * 0.8 + (i * 6.283) / n;
    g.fillStyle = '#fff6dc';
    g.fillRect(Math.round(x + 1 + Math.cos(a) * 9), Math.round(y - 7 + Math.sin(a) * 5), 2, 2);
  }
  if (look >= 3) { g.fillStyle = SKIN; g.fillRect(x - 11, y - 14, 2, 2); g.fillStyle = '#6f86b4'; g.fillRect(x - 10, y - 12, 2, 4); }
  // You, on the ledge, looking out. You wave back.
  const ex = Math.floor(w * 0.34);
  g.fillStyle = '#0d1416';
  for (let i = 0; i < w; i++) { const e = h - 30 - Math.floor(noise(i, 0, 24, 9) * 7); g.fillRect(i, e, 1, h - e); }
  g.save();
  g.translate(ex, h - 32);
  g.scale(2, 2);
  walker(g, 0, 0, 'up', 0, false, 0, true);
  if (look >= 3.4) { const up = Math.sin(t * 7) > 0 ? 1 : 0; g.fillStyle = '#86996b'; g.fillRect(5, -13, 2, 6); g.fillStyle = SKIN; g.fillRect(5 + up, -16, 2, 3); }
  g.restore();
}

/** The carvings, cut into a slab. */
export function carving(g: Ctx, id: number): void {
  const { width: w, height: h } = g.canvas;
  g.fillStyle = '#4b5158'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (noise(x, y, 5, id) > 0.62) { g.fillStyle = '#545b62'; g.fillRect(x, y, 1, 1); } }
  const cut = (x: number, y: number, a: number, b: number): void => {
    g.fillStyle = '#737b82'; g.fillRect(x + 1, y + 1, a, b);
    g.fillStyle = '#23282d'; g.fillRect(x, y, a, b);
  };
  const hood = (x: number, y: number, full: boolean, dir = 1): void => {
    cut(x + 2, y, 4, 1); cut(x + 1, y + 1, 6, 5); cut(x, y + 6, 8, 9); cut(x + 1, y + 15, 2, 2); cut(x + 5, y + 15, 2, 2);
    g.fillStyle = '#5b6269'; g.fillRect(x + 3, y + 3, 2, 2);
    const lx = dir > 0 ? x + 10 : x - 6;
    cut(dir > 0 ? x + 8 : x - 2, y + 8, 3, 1); cut(lx, y + 9, 5, 6);
    g.fillStyle = full ? '#e6cf98' : '#5b6269'; g.fillRect(lx + 1, y + 10, 3, 4);
  };
  const stone = (x: number, y: number, r: number, lit: boolean): void => {
    for (let i = -r; i <= r; i++) cut(x + i, y - Math.round(Math.sqrt(r * r - i * i) * 1.2), 1, Math.round(Math.sqrt(r * r - i * i) * 1.2) + 1);
    g.fillStyle = lit ? '#e6cf98' : '#5b6269'; g.fillRect(x - 1, y - r, 3, 3);
  };
  const by = h - 8;
  if (id === 0) { stone(46, by, 8, false); hood(18, by - 17, true); g.fillStyle = '#e6cf98'; g.fillRect(37, by - 12, 2, 2); }
  if (id === 1) { hood(12, by - 17, false); for (let i = 0; i < 4; i++) cut(34, by - 16 + i * 5, 26, 2); g.fillStyle = '#e6cf98'; g.fillRect(45, by - 9, 3, 3); }
  if (id === 2) { stone(32, by - 4, 9, true); for (let i = 0; i < 9; i++) { const a = Math.PI * (i / 8); const x = 32 + Math.cos(a) * 26; const y = by - 1 + Math.sin(a) * 3; cut(Math.round(x) - 1, Math.round(y) - 7, 3, 7); cut(Math.round(x) - 1, Math.round(y) - 10, 3, 2); } }
  if (id === 3) { hood(14, by - 17, false); cut(34, by - 6, 24, 2); cut(34, by - 10, 2, 10); cut(56, by - 6, 2, 6); cut(38, by - 10, 5, 4); cut(44, by - 8, 11, 2); }
  if (id === 4) { cut(4, by - 8, 56, 1); for (let i = -10; i <= 10; i++) { const r = Math.round(Math.sqrt(100 - i * i)); g.fillStyle = '#c9b27f'; g.fillRect(32 + i, by - 8 - r, 1, r); } cut(20, by - 13, 24, 1); for (let i = 0; i < 6; i++) { cut(44 + i * 3, by - 14 - i, 3, 1); cut(18 - i * 3, by - 14 - i, 3, 1); } for (const x of [4, 8, 53, 57]) cut(x, by - 22, 2, 5); }
  if (id === 5) { hood(12, by - 17, true); hood(44, by - 17, false, -1); g.fillStyle = '#868e94'; g.fillRect(38, by - 9, 5, 7); }
  // A tall stone, its long shadow, and somebody big walking along in it.
  if (id === 6) {
    g.fillStyle = '#2f343a'; g.fillRect(16, by - 5, 44, 5);
    for (let i = 0; i < 22; i++) cut(11 + (i > 11 ? 0 : 1), by - 22 + i, i > 5 ? 4 : 3, 1);
    stone(4, by, 4, true);
    for (let i = -10; i <= 10; i++) { const r = Math.round(Math.sqrt(100 - i * i)); cut(44 + i, by - 6 - r, 1, r + 2); }
    for (const x of [37, 42, 47, 52]) cut(x, by - 4, 1, 4);
    g.fillStyle = '#868e94'; g.fillRect(51, by - 11, 4, 4); g.fillStyle = '#23282d'; g.fillRect(52, by - 10, 1, 1); g.fillRect(54, by - 10, 1, 1);
  }
  // Somebody with a shut lantern, and a ring of small ones with open eyes.
  if (id === 7) {
    cut(29, by - 17, 6, 1); cut(28, by - 16, 8, 6); cut(26, by - 10, 12, 9);
    g.fillStyle = '#5b6269'; g.fillRect(30, by - 14, 4, 2); g.fillRect(30, by - 5, 4, 4); g.fillStyle = '#23282d'; g.fillRect(31, by - 4, 2, 2);
    for (const [x, y] of [[8, 0], [17, 2], [46, 2], [56, 0], [12, -9], [51, -9]] as const) { cut(x - 3, by - 5 + y, 7, 5); cut(x - 2, by - 6 + y, 5, 1); g.fillStyle = '#e6cf98'; g.fillRect(x - 1, by - 4 + y, 1, 1); g.fillRect(x + 1, by - 4 + y, 1, 1); }
  }
}
