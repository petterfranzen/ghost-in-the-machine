// Ink-line drawings, made in code: the crops at each growth stage, the three
// regulars, the weather, the goods and the hedge. Lines are drawn with the ink
// colour; soft watercolour washes come from CSS classes (wash-sage, ...), so
// the drawings follow the page's palette.
import { CROPS } from './cards.ts';
import type { Good } from './cards.ts';
import type { Weather } from './calendar.ts';
import type { RegularId } from './orders.ts';

const svg = (box: string, body: string, cls = 'ink'): string =>
  `<svg class="${cls}" viewBox="${box}" aria-hidden="true" focusable="false">${body}</svg>`;

// ---- crops

type Head = 'ear' | 'daisy' | 'leafy' | 'pea' | 'cup' | 'spike';
const HEAD: Record<string, [Head, string]> = {
  wheat: ['ear', 'ochre'], rye: ['ear', 'rust'], chamomile: ['daisy', 'cream'], marigold: ['daisy', 'ochre'],
  sage: ['leafy', 'sage'], sweetpea: ['pea', 'rose'], poppy: ['cup', 'rust'], lavender: ['spike', 'violet'],
};

// 0 seed, 1 sprout, 2 leafing, 3 in bud, 4 ripe.
export function stageOf(growth: number, days: number, ripe: boolean): number {
  if (ripe) return 4;
  return Math.min(3, Math.floor((growth / days) * 4));
}

const leaf = (x: number, y: number, dir: number, size = 7): string =>
  `<path class="wash-sage" d="M${x} ${y} q${dir * size} ${-size * 0.9} ${dir * size * 1.6} ${-size * 0.2} q${-dir * size * 0.7} ${size * 0.9} ${-dir * size * 1.6} ${size * 0.2}z"/>`;

function head(kind: Head, wash: string, x: number, y: number): string {
  switch (kind) {
    case 'ear': {
      let g = `<path d="M${x} ${y + 12} L${x} ${y - 6}"/>`;
      for (let i = 0; i < 5; i += 1) {
        const yy = y + 8 - i * 3.5;
        g += `<ellipse class="wash-${wash}" cx="${x - 2.4}" cy="${yy}" rx="2" ry="3" transform="rotate(-25 ${x - 2.4} ${yy})"/>`;
        g += `<ellipse class="wash-${wash}" cx="${x + 2.4}" cy="${yy}" rx="2" ry="3" transform="rotate(25 ${x + 2.4} ${yy})"/>`;
      }
      return g + `<path d="M${x} ${y - 6} l-2 -6 M${x} ${y - 6} l2 -6"/>`;
    }
    case 'daisy': {
      let g = '';
      for (let a = 0; a < 360; a += 40) g += `<ellipse class="wash-${wash}" cx="${x}" cy="${y - 6}" rx="2.4" ry="5.4" transform="rotate(${a} ${x} ${y})"/>`;
      return g + `<circle class="wash-ochre" cx="${x}" cy="${y}" r="3.2"/>`;
    }
    case 'leafy': {
      let g = '';
      for (let i = 0; i < 4; i += 1) g += leaf(x, y + 6 - i * 5, i % 2 ? 1 : -1, 6) + leaf(x, y + 4 - i * 5, i % 2 ? -1 : 1, 5);
      return g + `<path d="M${x} ${y + 10} L${x} ${y - 12}"/>`;
    }
    case 'pea': {
      const flower = (fx: number, fy: number): string =>
        `<path class="wash-${wash}" d="M${fx} ${fy} c-6 -1 -7 -8 -1 -9 c2 0 3 2 1 4 c4 -4 8 0 4 4z"/>`;
      return `<path d="M${x} ${y + 8} c6 -4 -4 -10 2 -16 c3 -3 7 0 5 3"/>${flower(x - 5, y + 2)}${flower(x + 6, y - 4)}${flower(x - 2, y - 10)}`;
    }
    case 'cup':
      return `<path class="wash-${wash}" d="M${x - 9} ${y - 4} q1 10 9 11 q8 -1 9 -11 q-4 3 -9 -1 q-5 4 -9 1z"/><circle class="wash-ink" cx="${x}" cy="${y + 1}" r="2.2"/>`;
    case 'spike': {
      let g = `<path d="M${x} ${y + 12} L${x} ${y - 12}"/>`;
      for (let i = 0; i < 7; i += 1) g += `<ellipse class="wash-${wash}" cx="${x + (i % 2 ? 2 : -2)}" cy="${y + 8 - i * 3}" rx="2.2" ry="1.8"/>`;
      return g;
    }
  }
}

export function plantSvg(cropId: string, growth: number, ripe: boolean): string {
  const crop = CROPS[cropId];
  const stage = stageOf(growth, crop.days, ripe);
  const [kind, wash] = HEAD[cropId];
  const ground = '<path d="M6 62 q24 -5 48 0" class="soil"/><path d="M12 64 l3 -1 M30 63 l2 1 M44 64 l3 -1" />';
  let body = ground;
  if (stage === 0) body += '<ellipse class="wash-ochre" cx="30" cy="58" rx="3" ry="2"/>';
  if (stage >= 1) {
    const top = [0, 50, 40, 30, 26][stage];
    body += `<path d="M30 60 C29 ${top + 14} 31 ${top + 8} 30 ${top}"/>`;
    body += leaf(30, 54, -1, 6) + leaf(30, 54, 1, 6);
    if (stage >= 2) body += leaf(30, 46, -1, 8) + leaf(30, 44, 1, 8);
    if (stage >= 3) body += leaf(30, 38, -1, 7) + leaf(30, 36, 1, 7);
    if (stage === 3) body += `<ellipse class="wash-${wash}" cx="30" cy="${top - 2}" rx="3.4" ry="5"/>`;
    if (stage === 4) body += head(kind, wash, 30, 18);
  }
  return svg('0 0 60 70', body, `ink plant plant--s${stage}`);
}

// ---- the regulars

export function portraitSvg(id: RegularId): string {
  const face = '<circle class="wash-cream" cx="30" cy="25" r="11"/><path d="M26 25 h.1 M34 25 h.1" class="dots"/><path d="M27 30 q3 2 6 0"/>';
  const shoulders = (wash: string): string => `<path class="wash-${wash}" d="M10 58 q2 -18 20 -20 q18 2 20 20z"/>`;
  if (id === 'baker') {
    return svg('0 0 60 60', `${shoulders('cream')}<path class="wash-ochre" d="M18 44 h24 v14 h-24z"/>${face}<path class="wash-rust" d="M18 20 q12 -14 24 0 q-12 -5 -24 0z"/><circle class="wash-rust" cx="30" cy="10" r="4"/>`);
  }
  if (id === 'apothecary') {
    return svg('0 0 60 60', `${shoulders('slate')}<path d="M27 40 l3 6 l3 -6"/>${face}<circle cx="25.5" cy="25" r="3"/><circle cx="34.5" cy="25" r="3"/><path d="M28.5 25 h3"/><path class="wash-cream" d="M21 31 q9 12 18 0 q-9 4 -18 0z"/><path d="M20 19 q10 -9 20 0"/>`);
  }
  return svg('0 0 60 60', `${shoulders('sage')}${face}<path class="wash-ochre" d="M12 18 q18 -8 36 0 q-18 4 -36 0z"/><path class="wash-ochre" d="M21 16 q9 -12 18 0z"/><circle class="wash-rose" cx="40" cy="13" r="3.4"/><path d="M38 15 l-3 3"/>`);
}

// ---- the weather

export function weatherSvg(w: Weather): string {
  const sun = (cx: number, cy: number, r: number): string => {
    let rays = '';
    for (let a = 0; a < 360; a += 45) {
      const rad = (a * Math.PI) / 180;
      rays += `<path d="M${(cx + Math.cos(rad) * (r + 2)).toFixed(1)} ${(cy + Math.sin(rad) * (r + 2)).toFixed(1)} L${(cx + Math.cos(rad) * (r + 5)).toFixed(1)} ${(cy + Math.sin(rad) * (r + 5)).toFixed(1)}"/>`;
    }
    return `<circle class="wash-ochre" cx="${cx}" cy="${cy}" r="${r}"/>${rays}`;
  };
  const cloud = (dx: number, dy: number): string =>
    `<path class="wash-cloud" transform="translate(${dx} ${dy})" d="M8 22 q-5 0 -5 -4 q0 -4 5 -4 q1 -6 8 -6 q6 0 8 5 q5 0 5 5 q0 4 -5 4z"/>`;
  const body: Record<Weather, string> = {
    sun: sun(16, 16, 6),
    fair: sun(11, 11, 4.5) + cloud(2, 4),
    rain: cloud(0, -2) + '<path d="M10 24 l-2 5 M16 24 l-2 5 M22 24 l-2 5" class="rain"/>',
    frost: '<path d="M16 4 v24 M5.6 10 l20.8 12 M5.6 22 l20.8 -12" class="frostline"/><path d="M13 6 l3 3 l3 -3 M13 26 l3 -3 l3 3" class="frostline"/>',
    drought: sun(16, 11, 5) + '<path d="M4 26 h24 M10 26 l2 -3 l3 3 M19 26 l2 -2 l2 2" class="crack"/>',
    gale: '<path d="M3 10 h16 q5 0 5 -4 q0 -3 -3 -3" /><path d="M3 17 h22 q4 0 4 4 q0 3 -3 3"/><path d="M6 24 h10"/><path class="wash-slate" d="M20 8 q4 4 0 8 q6 -2 6 -4z"/>',
  };
  return svg('0 0 32 32', body[w], `ink weather weather--${w}`);
}

// ---- goods

export function goodSvg(g: Good): string {
  const body: Record<Good, string> = {
    grain: '<path d="M12 22 V6"/><ellipse class="wash-ochre" cx="10" cy="9" rx="1.6" ry="2.6"/><ellipse class="wash-ochre" cx="14" cy="9" rx="1.6" ry="2.6"/><ellipse class="wash-ochre" cx="10" cy="14" rx="1.6" ry="2.6"/><ellipse class="wash-ochre" cx="14" cy="14" rx="1.6" ry="2.6"/>',
    flour: '<path class="wash-cream" d="M6 21 q-1 -10 3 -13 l-1 -3 h8 l-1 3 q4 3 3 13z"/><path d="M8 8 h8"/>',
    herbs: '<path d="M12 22 V8"/><path class="wash-sage" d="M12 12 q-6 -1 -6 -6 q5 1 6 6z"/><path class="wash-sage" d="M12 16 q6 -1 6 -6 q-5 1 -6 6z"/>',
    dried: '<path d="M9 22 L12 6 M12 22 V6 M15 22 L12 6"/><path class="wash-ochre" d="M8 14 h8 v2 h-8z"/><path class="wash-sage" d="M12 6 q-4 1 -5 4 M12 6 q4 1 5 4"/>',
    blooms: '<path d="M12 22 V12"/><circle class="wash-rose" cx="12" cy="8" r="4"/><circle class="wash-ochre" cx="12" cy="8" r="1.4"/>',
    pressed: '<path class="wash-cream" d="M4 4 h16 v16 h-16z"/><circle class="wash-rose" cx="12" cy="11" r="3.4"/><path d="M12 14 v4"/>',
  };
  return svg('0 0 24 24', body[g], 'ink good');
}

export function hedgeSvg(): string {
  let bush = '';
  for (let i = 0; i < 7; i += 1) bush += `<circle class="wash-sage" cx="${10 + i * 12}" cy="${26 - (i % 2) * 5}" r="9"/>`;
  return svg('0 0 92 44', `${bush}<path d="M2 40 q46 -6 88 0" class="soil"/><path d="M20 30 l2 -4 M44 26 l2 -3 M70 30 l-2 -4"/>`, 'ink hedge-art');
}

// A pressed flower for the end of a ribbon.
export function pressedFlowerSvg(wash: string): string {
  let petals = '';
  for (let a = 0; a < 360; a += 72) petals += `<ellipse class="wash-${wash}" cx="10" cy="5.5" rx="3" ry="4.4" transform="rotate(${a} 10 10)"/>`;
  return svg('0 0 20 20', `${petals}<circle class="wash-ochre" cx="10" cy="10" r="2"/>`, 'ink pressed');
}

export function basketSvg(): string {
  return svg('0 0 32 24', '<path class="wash-ochre" d="M3 9 h26 l-3 13 h-20z"/><path d="M8 9 q8 -12 16 0"/><path d="M6 14 h20 M7 18 h18"/>', 'ink basket-art');
}

// The practices' tools: a watering can, a straw mulch, a bell cloche, a feed
// sack, pruning shears and a compost heap.
export function toolSvg(id: string): string {
  const body: Record<string, string> = {
    water: '<path class="wash-slate" d="M8 14 h14 v14 h-14z"/><path d="M22 18 l8 -6 l1 2 M8 17 q-5 0 -5 5 M10 14 q5 -6 10 0"/><path d="M31 15 l2 1 M31 13 l2 -1" class="rain"/>',
    mulch: '<path class="wash-ochre" d="M3 28 q15 -14 30 0z"/><path d="M8 25 l5 -3 M14 22 l6 2 M20 20 l5 4 M10 27 l7 -2 M18 26 l8 -1"/>',
    cloche: '<path class="wash-cloud" d="M7 28 q0 -20 11 -20 q11 0 11 20z"/><path d="M18 8 v-3 M15 5 h6 M4 28 h28"/><path d="M18 26 v-6" /><path class="wash-sage" d="M18 22 q-4 -1 -4 -4 q4 1 4 4z"/>',
    feed: '<path class="wash-cream" d="M9 30 q-3 -12 2 -18 l-1 -4 h14 l-1 4 q5 6 2 18z"/><path d="M11 12 h12 M14 20 h6 M17 17 v6"/>',
    prune: '<circle cx="11" cy="26" r="4"/><circle cx="23" cy="26" r="4"/><path d="M13 23 L24 6 M21 23 L10 6"/><path class="wash-rust" d="M24 6 l-3 6 l2 1z"/>',
    compost: '<path class="wash-ochre" d="M4 30 q14 -22 28 0z"/><path d="M10 26 q2 -3 4 0 M18 22 q2 -3 4 0 M22 27 q2 -3 4 0"/><path class="wash-sage" d="M16 14 q-3 -4 0 -7 q3 3 0 7z"/>',
  };
  return svg('0 0 36 34', body[id] ?? '', 'ink tool');
}
