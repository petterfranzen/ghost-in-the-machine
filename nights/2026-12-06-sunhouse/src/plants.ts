// A sunprint plant: solid shapes, no outlines. g = growth 0..1 (every growth
// point changes the drawing). Unripe: every part has class "p" (pale print).
// Ripe: heads get "h-<colour>". viewBox 0 0 60 90, soil at y=88. The pale
// print and the ripe colours live in styles.css, so the plate can repaint them.
import { cropAs } from './cards.ts';
import type { Strains } from './cards.ts';

export const f1 = (n: number): string => n.toFixed(1);
const stem = (x0: number, x1: number, h: number, w = 1.8): string =>
  `<path class="s" stroke-width="${w}" d="M${f1(x0)} 88 Q${f1(x0)} ${f1(88 - h * 0.55)} ${f1(x1)} ${f1(88 - h)}"/>`;
// A pointed leaf from (x,y) towards (x+dx, y+dy), half-width w.
const blade = (x: number, y: number, dx: number, dy: number, w: number): string => {
  const nx = -dy, ny = dx, l = Math.hypot(dx, dy) || 1;
  const cx = x + dx / 2, cy = y + dy / 2, ox = (nx / l) * w, oy = (ny / l) * w;
  return `<path class="p" d="M${f1(x)} ${f1(y)} Q${f1(cx + ox)} ${f1(cy + oy)} ${f1(x + dx)} ${f1(y + dy)} Q${f1(cx - ox)} ${f1(cy - oy)} ${f1(x)} ${f1(y)}z"/>`;
};
const dot = (cls: string, x: number, y: number, rx: number, ry = rx, rot = 0): string =>
  `<ellipse class="${cls}" cx="${f1(x)}" cy="${f1(y)}" rx="${f1(rx)}" ry="${f1(ry)}"${rot ? ` transform="rotate(${rot} ${f1(x)} ${f1(y)})"` : ''}/>`;

const HEAD_COLOUR: Record<string, string> = {
  wheat: 'gold', rye: 'rust', chamomile: 'white', marigold: 'orange', sage: 'leaf', sweetpea: 'rose', poppy: 'red', lavender: 'violet',
};
// A strain keeps its crop's shape but not its colour, and may stand taller or
// lower, so you can tell at a glance what a planter holds.
const STRAIN_LOOK: Record<string, { head: string; eye?: string; tall?: number; wide?: number }> = {
  millwheat: { head: 'white', tall: 0.88, wide: 1.12 }, longstraw: { head: 'orange', tall: 1.06, wide: 0.92 },
  winterrye: { head: 'ice', tall: 0.94 }, scatterrye: { head: 'leaf', wide: 1.15 },
  balmdaisy: { head: 'rose', eye: 'white' }, gooddaisy: { head: 'gold', eye: 'rust', wide: 1.12 },
  atticsage: { head: 'rust' }, woodysage: { head: 'gold', wide: 1.12 },
  albumpea: { head: 'violet', eye: 'gold' }, scentedpea: { head: 'white', eye: 'rose' },
  showpoppy: { head: 'orange', wide: 1.1 }, fieldpoppy: { head: 'rose', tall: 0.9 },
  smokegold: { head: 'rust', eye: 'gold' }, embergold: { head: 'red', eye: 'gold' },
  lowlavender: { head: 'rose', tall: 0.72, wide: 1.1 }, tallavender: { head: 'violet', tall: 1.06, wide: 1.12 },
};

export function plant(id: string, g: number, ripe: boolean, strain?: string): string {
  const look = strain ? STRAIN_LOOK[strain] : undefined;
  const H = 14 + 60 * g, h = ripe ? `h-${look?.head ?? HEAD_COLOUR[id]}` : 'p', bud = ripe ? 1 : Math.max(0, (g - 0.5) * 1.3);
  let o = '';
  if (g <= 0) return dot('p', 26, 86, 2.2, 1.6) + dot('p', 34, 86.5, 2.2, 1.6) + stem(30, 30, 7, 1.6) + blade(30, 82, -6, -5, 2) + blade(30, 82, 6, -5, 2);
  if (id === 'wheat' || id === 'rye') {
    const rye = id === 'rye';
    for (const [x, d, k] of [[24, -13, 0.8], [27, -5, 0.95], [30, 1, 1.08], [33, 8, 0.92], [36, 15, 0.78]]) {
      const y = 88 - H * k, tx = x + d * g;
      o += stem(x, tx, H * k, 1.5) + blade(x, 88 - H * k * 0.35, d < 0 ? -9 : 9, -H * 0.28, 1.7);
      if (bud > 0) for (let i = 0; i < 6; i += 1) {
        const yy = y + 9 - i * 3 * bud;
        o += dot(h, tx - 2, yy, 1.8 * bud, 3 * bud, -24) + dot(h, tx + 2, yy, 1.8 * bud, 3 * bud, 24);
        if (rye && ripe) o += `<path class="s ${h}-l" stroke-width=".7" d="M${f1(tx)} ${f1(yy)} l${i % 2 ? 7 : -7} -11"/>`;
      }
    }
  }
  if (id === 'chamomile' || id === 'marigold') {
    const m = id === 'marigold';
    for (const [x, d, k] of [[28, -17, 0.72], [29, -7, 0.98], [31, 4, 0.8], [32, 14, 1], [33, 21, 0.62]].slice(0, m ? 4 : 5)) {
      const y = 88 - H * k, tx = 30 + d * (0.4 + 0.6 * g);
      o += stem(x, tx, H * k, m ? 2.2 : 1.3);
      for (let i = 1; i < 4; i += 1) {
        const ly = 88 - H * k * i * 0.22, lx = x + (tx - x) * i * 0.2;
        o += m ? blade(lx, ly, -9, -4, 2.6) + blade(lx, ly, 9, -4, 2.6) : blade(lx, ly, -7, -5, 0.9) + blade(lx, ly, 7, -5, 0.9) + blade(lx, ly, -7, 0, 0.8) + blade(lx, ly, 7, 0, 0.8);
      }
      if (bud > 0) {
        const r = (m ? 6.6 : 5.6) * bud;
        for (let a = 0; a < 360; a += m ? 30 : 40) {
          const q = (a * Math.PI) / 180;
          o += dot(h, tx + Math.cos(q) * r * 0.75, y + Math.sin(q) * r * 0.6, r * 0.5, r * 0.32, a);
        }
        o += dot(ripe ? `h-${look?.eye ?? (m ? 'rust' : 'gold')}` : 'p', tx, y, r * 0.42, r * 0.36);
      }
    }
  }
  if (id === 'sage') {
    const leaves = look?.head === 'rust' ? 'h-rust' : 'h-leaf';
    for (const [x, d, k] of [[27, -14, 0.7], [29, -5, 0.95], [31, 6, 0.9], [33, 15, 0.66]]) {
      const tx = 30 + d * (0.4 + 0.6 * g);
      o += stem(x, tx, H * k, 2);
      for (let i = 1; i <= 5; i += 1) {
        const t = i / 5, lx = x + (tx - x) * t * t, ly = 88 - H * k * t, s = (11 - i) * (0.5 + 0.5 * g);
        o += blade(lx, ly, -s, -s * 0.55, 3.4).replace('"p"', `"${ripe && i > 2 ? leaves : 'p'}"`) + blade(lx, ly, s, -s * 0.55, 3.4).replace('"p"', `"${ripe && i > 2 ? leaves : 'p'}"`);
      }
      if (ripe) o += dot(look?.head === 'gold' ? 'h-gold' : 'h-violet', tx, 88 - H * k - 4, look ? 2.4 : 1.8, look ? 5 : 4);
    }
  }
  if (id === 'sweetpea') {
    o += '<path class="s cane" stroke-width="1.4" d="M20 88 L30 8 M40 88 L30 8 M24 56 H36"/>';
    const n = Math.round(3 + 6 * g);
    for (let i = 0; i < n; i += 1) {
      const y = 84 - i * 8, s = i % 2 ? 1 : -1, x = 30 + s * (9 - i * 0.8);
      o += `<path class="s" stroke-width="1.5" d="M${f1(30 - s * (9 - i * 0.8))} ${y + 8} Q30 ${y + 2} ${f1(x)} ${y}"/>` + blade(x, y, s * 9, -5, 2.6) + blade(x, y, s * 7, 4, 2.4);
      if (bud > 0 && i > 1 && i % 2 === n % 2) {
        const fx = x + s * 5, fy = y - 5;
        o += dot(h, fx - 2.6, fy, 3.6 * bud, 4.6 * bud, -28) + dot(h, fx + 2.6, fy, 3.6 * bud, 4.6 * bud, 28) + dot(ripe ? `h-${look?.eye ?? 'white'}` : 'p', fx, fy + 2.4, 1.8 * bud, 2.4 * bud);
      }
    }
  }
  if (id === 'poppy') {
    for (const [dx, dy] of [[-14, -8], [-11, -15], [13, -9], [10, -16], [-6, -19]]) o += blade(30, 87, dx * (0.5 + g / 2), dy * (0.5 + g / 2), 2.6);
    ([[28, -13, 0.8], [30, 2, 1.08], [32, 16, 0.7]] as [number, number, number][]).forEach(([x, d, k], i) => {
      const y = 88 - H * k, tx = 30 + d * (0.4 + 0.6 * g), b = bud;
      o += stem(x, tx, H * k, 1.3);
      if (b > 0) o += ripe ? `<path class="${h}" d="M${f1(tx - 9)} ${f1(y - 6)} Q${f1(tx - 10)} ${f1(y + 5)} ${f1(tx)} ${f1(y + 5)} Q${f1(tx + 10)} ${f1(y + 5)} ${f1(tx + 9)} ${f1(y - 6)} Q${f1(tx + 4)} ${f1(y - 9)} ${f1(tx)} ${f1(y - 5)} Q${f1(tx - 4)} ${f1(y - 9)} ${f1(tx - 9)} ${f1(y - 6)}z"/>` + dot('h-ink', tx, y, 2.4, 2) : dot('p', tx, y, 3 * b, 4.4 * b, i * 10);
    });
  }
  if (id === 'lavender') for (let i = -3; i <= 3; i += 1) {
    const k = 1 - Math.abs(i) * 0.07, tx = 30 + i * 7.4 * (0.35 + 0.65 * g), y = 88 - H * k;
    o += stem(30 + i * 1.6, tx, H * k, 1.2) + blade(30 + i * 1.6, 87, i * 4.4 - 1, -H * 0.36, 1.4);
    if (bud > 0) for (let j = 0; j < 6; j += 1) o += dot(h, tx + (j % 2 ? 1.5 : -1.5), y + 10 - j * 2.9 * bud, 2.1 * bud, 1.7 * bud);
  }
  if (!look) return o;
  return `<g transform="translate(30 88) scale(${look.wide ?? 1} ${look.tall ?? 1}) translate(-30 -88)">${o}</g>`;
}

// The planter's plant. growth is in days (as the rules count it); the drawing
// only cares about the fraction of the way to ripe.
export function plantSvg(cropId: string, growth: number, ripe: boolean, strains: Strains = {}): string {
  const days = cropAs(cropId, strains).days;
  return `<svg class="plant" viewBox="0 0 60 90" aria-hidden="true" focusable="false">${plant(cropId, Math.min(1, growth / days), ripe, strains[cropId])}</svg>`;
}
