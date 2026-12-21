// Ink-line drawings, made in code: the three regulars, the weather, the goods,
// the tools and the hedge. Lines are drawn with the ink colour; soft
// watercolour washes come from CSS classes (wash-sage, ...), so the drawings
// follow the page's palette. The crops moved to plants.ts (sunprints, not ink).
import type { Good } from './cards.ts';
import type { Weather } from './calendar.ts';
import type { RegularId } from './orders.ts';

const svg = (box: string, body: string, cls = 'ink'): string =>
  `<svg class="${cls}" viewBox="${box}" aria-hidden="true" focusable="false">${body}</svg>`;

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

// The hedge: a solid clump of seven dark-green bushes, standing on the staging.
export function hedgeSvg(): string {
  let bush = '';
  for (let i = 0; i < 7; i += 1) bush += `<circle cx="${10 + i * 12}" cy="${26 - (i % 2) * 5}" r="9"/>`;
  return `<svg class="hedge" viewBox="0 0 92 44" aria-hidden="true" focusable="false"><g fill="#2E5D4B">${bush}</g><path d="M2 40 q46 -6 88 0" fill="none" stroke="#8A6045" stroke-width="3"/></svg>`;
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
