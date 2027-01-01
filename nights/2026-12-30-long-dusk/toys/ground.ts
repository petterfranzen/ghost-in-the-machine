// The ground of a room, painted once, in the colours of the places it could belong to.
import { LOOK, T } from '../src/art.ts';
import { dither, hash, lump, noise, rgb, sheet } from '../src/pixels.ts';
import type { RGB } from '../src/pixels.ts';

export function paint(rows: readonly string[], place: 'mill' | 'valley'): HTMLCanvasElement {
  const look = LOOK[place];
  const W = rows[0]!.length; const H = rows.length;
  const { c, g } = sheet(W * T, H * T);
  const kind = (x: number, y: number): number => { const k = rows[Math.max(0, Math.min(H - 1, y))]![Math.max(0, Math.min(W - 1, x))]!; return '#n*'.includes(k) ? 0 : '~i'.includes(k) ? 1 : 2; };
  const w = W * T; const h = H * T;
  const mat = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) mat[y * w + x] = kind((x + Math.round((noise(x, y, 7, 1) - 0.5) * 7)) >> 4, (y + Math.round((noise(x, y, 7, 2) - 0.5) * 7)) >> 4);
  const m = (x: number, y: number): number => mat[Math.max(0, Math.min(h - 1, y)) * w + Math.max(0, Math.min(w - 1, x))]!;
  const C = { floor: look.floor.map(rgb), water: look.water.map(rgb), rock: look.rock.map(rgb), bank: look.bank.map(rgb) };
  const ramp = (cols: RGB[], v: number): RGB => cols[Math.max(0, Math.min(cols.length - 1, Math.floor(v * cols.length)))]!;
  const img = g.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const k = m(x, y);
    const n = noise(x, y, 19, 3) * 0.62 + noise(x, y, 6, 4) * 0.38 + (dither(x, y) - 0.5) * 0.1;
    let o: RGB;
    if (k === 1) {
      let up = 0; while (up < 4 && m(x, y - up - 1) === 1) up++;
      o = up < 1 ? C.bank[1]! : up < 3 ? C.bank[0]! : up === 3 ? C.water[2]! : ramp(C.water.slice(0, 3), 0.1 + n * 0.75);
    } else if (k === 0) {
      const lip = m(x, y + 2) || m(x, y - 1) || m(x - 1, y) || m(x + 1, y);
      o = lip ? C.rock[3]! : m(x, y + 12) ? ramp(C.rock.slice(1), noise(x, y * 2.2, 9, 5) * 0.6 + noise(x * 2, y, 5, 6) * 0.4) : ramp(C.rock.slice(0, 2), n);
    } else o = ramp(C.floor, n - (m(x, y - 3) === 0 ? 0.22 : 0) + (m(x, y + 2) === 1 ? 0.25 : 0));
    img.data.set([o[0], o[1], o[2], 255], (y * w + x) * 4);
  }
  g.putImageData(img, 0, 0);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (kind(x, y) === 2) for (let i = 0; i < Math.floor(hash(x, y, 20) * 3.4); i++) {
      const fx = x * T + 2 + Math.floor(hash(x, y, 21 + i) * 12); const fy = y * T + 4 + Math.floor(hash(x, y, 31 + i) * 11);
      g.fillStyle = look.floor[hash(x, y, 41 + i) > 0.5 ? 4 : 3]!;
      g.fillRect(fx, fy - 2, 1, 2); g.fillRect(fx + 2, fy - 3, 1, 3); g.fillRect(fx + 4, fy - 1, 1, 1);
    }
    if (kind(x, y) === 0 && hash(x, y, 9) > 0.72) lump(g, x * T + 8, y * T + 9, 6, 4, look.leaf.slice(1, 4), x * 7 + y, 0.3);
  }
  return c;
}
