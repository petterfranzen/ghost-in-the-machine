// The small prints, made in code as solid shapes with no outline: the weather,
// the goods, the nine tools and the hedge. The tools use the plates' own
// classes (p = pale print, h-* = one ripe colour each, see styles.css); the
// goods and the weather sit on paper, so they carry ink-friendly colours.
// The crops live in plants.ts.
import type { Good } from './cards.ts';
import type { Weather } from './calendar.ts';
import type { RegularId } from './orders.ts';

const svg = (box: string, body: string, cls: string): string =>
  `<svg class="${cls}" viewBox="${box}" aria-hidden="true" focusable="false">${body}</svg>`;
const n1 = (n: number): string => n.toFixed(1);

// A leaf from (x,y) to (x+dx,y+dy), w wide at its middle.
const leaf = (x: number, y: number, dx: number, dy: number, w: number, attrs: string): string => {
  const l = Math.hypot(dx, dy) || 1, ox = (-dy / l) * w, oy = (dx / l) * w;
  return `<path ${attrs} d="M${n1(x)} ${n1(y)} Q${n1(x + dx * 0.45 + ox)} ${n1(y + dy * 0.45 + oy)} ${n1(x + dx)} ${n1(y + dy)} Q${n1(x + dx * 0.45 - ox)} ${n1(y + dy * 0.45 - oy)} ${n1(x)} ${n1(y)}z"/>`;
};
// Five round petals and an eye.
const flower = (x: number, y: number, r: number, petal: string, eye: string): string => {
  let o = '';
  for (let a = -90; a < 270; a += 72) {
    const q = (a * Math.PI) / 180;
    o += `<circle ${petal} cx="${n1(x + Math.cos(q) * r * 0.58)}" cy="${n1(y + Math.sin(q) * r * 0.58)}" r="${n1(r * 0.46)}"/>`;
  }
  return `${o}<circle ${eye} cx="${x}" cy="${y}" r="${n1(r * 0.27)}"/>`;
};
// An ear of corn: pairs of grains up a stalk, one at the tip.
const ear = (x: number, top: number, pairs: number, s: number, attrs: string): string => {
  let o = `<ellipse ${attrs} cx="${x}" cy="${n1(top)}" rx="${n1(1.25 * s)}" ry="${n1(2.3 * s)}"/>`;
  for (let i = 0; i < pairs; i += 1) for (const side of [-1, 1]) {
    const cx = x + side * 1.9 * s, cy = top + (2.6 + i * 3.1) * s;
    o += `<ellipse ${attrs} cx="${n1(cx)}" cy="${n1(cy)}" rx="${n1(1.3 * s)}" ry="${n1(2.2 * s)}" transform="rotate(${side * 28} ${n1(cx)} ${n1(cy)})"/>`;
  }
  return o;
};

// ---- the regulars

// Cut-paper profiles, the way an album of the time kept its people: one solid
// shape each, told apart by outline and one coloured thing. No features drawn.
export function portraitSvg(id: RegularId): string {
  const face = 'Q44.6 20.4 45 26.2 Q46.6 29.4 49.2 32.4 Q49 34 46.2 34.2 L46.8 36.4 L45.6 37.6 L46.4 39.4 Q46.6 43.6 42.4 44.6 Q39 45.2 37.6 46.4';
  const body: Record<RegularId, string> = {
    baker: `<path d="M20 33 Q17.6 13.4 32.6 12.6 Q42.4 12.6 44 19 ${face} Q36.8 50.2 40 52 Q54.6 54.4 57 64 H7 Q8.4 54.6 20.6 51.8 Q25.4 50 24.4 43 Q20.8 39.6 20 33z"/><circle cx="16.4" cy="36.4" r="6.6"/><path fill="#D9764A" d="M44.8 21.6 Q42.6 9.4 30.6 9.8 Q16 10.6 17 29.4 Q18.6 32.4 22.4 33.4 Q28 23.4 44.8 21.6z"/><path fill="#D9764A" d="M20.4 31 Q12.4 26.6 9.6 28.4 Q11.6 31.4 18.4 33.4z"/>`,
    apothecary: `<path d="M19 27.6 Q15.4 23.6 18 18.6 Q17.4 12.6 24 11.4 Q29 7.6 36.4 9.4 Q43.4 10.4 44 18.4 Q44.8 21 45 26.2 Q46.6 29.4 49.4 32.6 Q49 34.2 46.2 34.4 L47 36.4 L45.8 37.6 Q48.6 42.4 48.4 51 Q42.4 48.4 38.6 45.6 Q37.8 47 38 50 L41 53 Q54.6 55.4 57 64 H7 Q8.4 55.6 21 53 L22.6 42 Q17.6 36.4 19 27.6z"/><path fill="#FFFDF4" d="M21.8 42.6 Q28.4 48.6 38.4 46.6 L42.6 54.4 L36.4 57.6 L33.4 52.4 Q25.6 52.4 20.4 48.4z"/><circle cx="41" cy="26.4" r="4" fill="none" stroke="#F2BE45" stroke-width="2.2"/><path d="M37 26 L28.6 25" fill="none" stroke="#F2BE45" stroke-width="2.2" stroke-linecap="round"/>`,
    florist: `<path d="M21.6 30 Q22 20 33 20 L44 20 Q44.6 22 44.8 26.6 Q46.2 29.6 48.8 32.2 Q48.6 33.8 45.8 34 L46.4 36.2 L45.2 37.4 L46 39.2 Q46 43.2 42 44.2 Q38.8 44.8 37.4 46 Q37 50.4 40 52 Q53.4 54.2 55.8 64 H9 Q10.4 54.6 22.4 52.2 Q26 51 25.6 47 Q18.4 47.4 17.4 42.6 Q21.2 40.6 21.6 30z"/><path d="M6.4 27.2 Q18 19.4 33 18.8 Q48.6 17.8 58.4 21 Q59.8 22.6 57.6 23.6 Q46 22.4 33.4 24.2 Q18.4 26.2 8.4 30.4 Q5.6 29.8 6.4 27.2z"/><path d="M19 23 Q19 8.4 32 7.6 Q43.6 7.4 45 20.4z"/>${flower(24.4, 18.4, 8.4, 'fill="#F08FA6"', 'fill="#FFFDF4"')}`,
  };
  return svg('0 0 64 64', `<rect width="64" height="64" fill="#D8E6EA"/><g fill="#1D5478">${body[id]}</g>`, 'portrait');
}

// The basket, a small solid mark.
export function basketSvg(): string {
  return svg('0 0 24 20', '<path fill="none" stroke="currentColor" stroke-width="2.4" d="M5.4 9 Q12 -5 18.6 9"/><path fill="currentColor" d="M1 8 H23 V11 H1z M2.6 12.2 H21.4 L19.4 20 H4.6z"/>', 'basket-art');
}

// The stove's flame.
export function flameSvg(): string {
  return svg('0 0 20 24', '<path fill="#D2603F" d="M10 0 Q12 6 16 9.6 Q20 14 17.6 19 Q15 24 10 24 Q5 24 2.4 19 Q0 13.6 4.6 9 Q5.6 11.4 7.2 12 Q6.6 5 10 0z"/><path fill="#F2BE45" d="M10.4 11 Q14.4 15.4 13.6 18.6 Q12.6 22 10 22 Q7 22 6.6 18.8 Q6.6 15.4 10.4 11z"/>', 'flame');
}

// ---- the almanac pages, each a one-colour print

export function pageSvg(id: string): string {
  const s = (d: string, w = 2): string => `<path class="s" stroke-width="${w}" d="${d}"/>`;
  const f = (d: string): string => `<path class="p" fill-rule="evenodd" d="${d}"/>`;
  const rays = (cx: number, cy: number, r0: number, r1: number, from: number, to: number, step: number): string => {
    let d = '';
    for (let a = from; a <= to; a += step) { const q = (a * Math.PI) / 180; d += `M${n1(cx + Math.cos(q) * r0)} ${n1(cy + Math.sin(q) * r0)} L${n1(cx + Math.cos(q) * r1)} ${n1(cy + Math.sin(q) * r1)}`; }
    return d;
  };
  const hand = (x: number, y: number, k: number, turn: number): string => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${k})">${s('M-3.6 0 V-8 M-1.2 0 V-10 M1.2 0 V-9.4 M3.6 0 V-7 M-3.4 3 L-7.4 -2', 2)}${f('M-4.8 -1 H4.8 V4 Q4.6 8 2.6 9 V14 H-2.6 V9 Q-4.6 8 -4.8 4z')}</g>`;
  const p = 'class="p"';
  const body: Record<string, string> = {
    longlight: `${f('M9 24 A9 9 0 0 1 27 24z')}${s(rays(18, 24, 12, 17, 180, 360, 22.5), 1.8)}${s('M3 27.6 H33 M8 31 H28', 1.8)}`,
    manyhands: hand(8.6, 19, 0.92, -14) + hand(18, 16, 1.12, 0) + hand(27.4, 19, 0.92, 14),
    millwheel: `${f('M18 4.4 A11 11 0 1 1 17.9 4.4z M18 7.4 A8 8 0 1 0 18.1 7.4z')}${s(rays(18, 15.4, 0, 9, 0, 315, 45), 1.8)}${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<rect ${p} x="15.2" y="1.2" width="5.6" height="3" transform="rotate(${a + 12} 18 15.4)"/>`).join('')}<circle ${p} cx="18" cy="15.4" r="2.6"/>${s('M1.6 31.4 q4 -3.4 8 0 t8 0 t8 0 t8 0', 2.2)}`,
    patience: `${f('M2 18 L8.4 11.4 L14.8 18 V31 H2z M6.6 23 V31 H10.4 V23z')}${f('M11.6 12.4 L19 4.6 L26.4 12.4 V31 H16 V17z M19 21 V27 H23 V21z')}${f('M27.4 19.6 L30.4 15.8 L34.6 20.8 V31 H27.4z')}${s('M22.4 5.4 q-1.6 -2 .4 -4', 1.6)}`,
    coldframe: `${s('M5 20 L31 9 M5 20 V30 M31 9 V30 M14 16.2 V30 M22.6 12.6 V30', 2)}${f('M3 28.4 H33 V32 H3z')}${leaf(9.6, 28, -3, -7, 2.4, p)}${leaf(9.6, 28, 3, -5.4, 2.2, p)}${leaf(18.2, 28, -3, -9, 2.6, p)}${leaf(18.2, 28, 3, -7, 2.4, p)}${leaf(26.8, 28, -3, -10, 2.8, p)}${leaf(26.8, 28, 3, -8, 2.6, p)}`,
    hardy: `${s('M18 32 V12', 2.6)}${[[27, 11], [20.6, 10], [15, 7.6]].map(([y, r]) => leaf(18, y, -r, -5, 4, p) + leaf(18, y, r, -5, 4, p)).join('')}${leaf(18, 13, 0, -9, 4, p)}${s(`${rays(6, 7, 0, 4.4, 0, 300, 60)}${rays(30, 7, 0, 4.4, 0, 300, 60)}`, 1.4)}`,
    bees: `${f('M6 29 Q5 25.6 7 24 H25 Q27 25.6 26 29z M7.6 22.8 Q6.6 19.6 8.8 18.2 H23.2 Q25.4 19.6 24.4 22.8z M9.6 17 Q8.8 13.8 11 12.6 H21 Q23.2 13.8 22.4 17z M12.4 11.4 Q12.8 7 16 7 Q19.2 7 19.6 11.4z M3 30.2 H29 V32.6 H3z')}${[[28.6, 9.6], [31, 17.4], [5.4, 9]].map(([x, y]) => `<ellipse ${p} cx="${x}" cy="${y}" rx="2.4" ry="1.5"/><ellipse ${p} cx="${x - 0.4}" cy="${y - 2.4}" rx="1" ry="1.7"/>`).join('')}`,
    cellar: `${f('M4 32 V16 Q4 3 18 3 Q32 3 32 16 V32z M7.4 29 H28.6 V16 Q28.6 6.4 18 6.4 Q7.4 6.4 7.4 16z')}${s('M7.4 19.4 H28.6', 1.8)}${[[10, 13.4], [15.6, 12.4], [21.2, 13.4]].map(([x, y]) => `<rect ${p} x="${x}" y="${y}" width="4" height="${18.6 - y}"/>`).join('')}${[[11.4, 26], [18, 26], [24.6, 26]].map(([x, y]) => `<circle ${p} cx="${x}" cy="${y}" r="2.9"/>`).join('')}`,
    barrel: `${f('M8.4 11 H27.6 Q31.4 21.4 27.6 32 H8.4 Q4.6 21.4 8.4 11z M7 15 V16.6 H29 V15z M7 26.4 V28 H29 V26.4z')}${[[11, 5.6], [18, 3.8], [25, 5.6]].map(([x, y]) => f(`M${x} ${y - 3} Q${x + 2.4} ${y + 1} ${x} ${y + 2.4} Q${x - 2.4} ${y + 1} ${x} ${y - 3}z`)).join('')}`,
    earlythaw: `${f('M2 2 H34 V5 H31 L29.4 13 L27.6 5 H24 L22 10 L20 5 H14.6 L12.4 15 L10 5 H7.6 L6 10.4 L4.4 5 H2z')}${s('M17 33 Q15 14.6 21.6 14 Q25.4 13.8 25.6 18', 1.7)}${leaf(17, 33, -7.4, -12, 2.4, p)}${leaf(17, 33, 7, -7, 2.2, p)}${leaf(25.6, 17.4, 0, 9.8, 3.4, p)}${leaf(25.2, 17.4, -5.6, 7.4, 2.8, p)}${leaf(26, 17.4, 5.6, 7.4, 2.8, p)}<circle ${p} cx="25.6" cy="17.4" r="1.9"/>${f('M12.4 17.4 q1.8 2.8 0 3.8 q-1.8 -1 0 -3.8z')}`,
  };
  return svg('0 0 36 34', body[id] ?? '', 'tool page-art');
}

// ---- the weather

export function weatherSvg(w: Weather): string {
  const sun = (cx: number, cy: number, r: number, c: string): string => {
    let rays = '';
    for (let a = 0; a < 360; a += 45) {
      const q = (a * Math.PI) / 180, x = Math.cos(q), y = Math.sin(q);
      rays += `M${n1(cx + x * (r + 2.6))} ${n1(cy + y * (r + 2.6))} L${n1(cx + x * (r + 5.4))} ${n1(cy + y * (r + 5.4))}`;
    }
    return `<circle fill="${c}" cx="${cx}" cy="${cy}" r="${r}"/><path stroke="${c}" stroke-width="2.4" stroke-linecap="round" d="${rays}"/>`;
  };
  const cloud = (dy: number, c: string): string => `<path fill="${c}" transform="translate(0 ${dy})" d="M8 24 a5.5 5.5 0 0 1 -.4 -11 a8 8 0 0 1 15 -1.6 a6.4 6.4 0 0 1 1.6 12.6z"/>`;
  const wind = (d: string): string => `<path fill="none" stroke="#4B6069" stroke-width="3" stroke-linecap="round" d="${d}"/>`;
  const body: Record<Weather, string> = {
    sun: sun(16, 16, 6.4, '#D9942A'),
    fair: sun(20, 11, 4.8, '#D9942A') + cloud(3, '#86A5B3'),
    rain: `${cloud(-3, '#5F8296')}<path stroke="#2F78A3" stroke-width="2.6" stroke-linecap="round" d="M10 24.5 l-1.6 4.5 M17 24.5 l-1.6 4.5 M24 24.5 l-1.6 4.5"/>`,
    frost: '<path fill="none" stroke="#2F78A3" stroke-width="2.6" stroke-linecap="round" d="M16 4 V28 M5.6 10 L26.4 22 M5.6 22 L26.4 10 M12.6 6.4 L16 9.6 L19.4 6.4 M12.6 25.6 L16 22.4 L19.4 25.6"/>',
    drought: `${sun(16, 11.6, 5, '#C9562F')}<path fill="#8A6045" d="M2 24 h9 l1.6 3 -1 3 H2z M13.6 24 h7 l-1.4 3 1.6 3 h-7 l1 -3z M23 24 h7 v6 h-6.6 l-1.8 -3z"/>`,
    gale: wind('M4 11 H18 a4 4 0 1 0 -3.6 -5.6') + wind('M4 17.4 H25 a4 4 0 1 1 -3.8 5.4') + wind('M4 23.8 H14 a2.8 2.8 0 1 1 -2.6 4'),
  };
  return svg('0 0 32 32', body[w], `weather weather--${w}`);
}

// ---- goods

export function goodSvg(g: Good): string {
  const cut = 'fill="#FFFBF0"';
  const body: Record<Good, string> = {
    grain: `<path stroke="#B8801C" stroke-width="1.7" stroke-linecap="round" d="M12 23 V8"/>${ear(12, 3.6, 4, 1.18, 'fill="#B8801C"')}`,
    flour: `<path fill="#17303F" d="M8.4 2 Q12 3.6 15.6 2 L14.8 6 H9.2z M7.6 7.4 H16.4 Q21.6 13 19.8 21 Q12 23.6 4.2 21 Q2.4 13 7.6 7.4z"/>${ear(12, 12, 2, 0.95, cut)}`,
    herbs: `<path stroke="#3E6B4F" stroke-width="1.7" stroke-linecap="round" d="M12 23 V7"/>${leaf(12, 8.4, 0, -7.4, 3.8, 'fill="#3E6B4F"')}${[[13.4, 7], [19.4, 8.4]].map(([y, s]) => leaf(12, y, -s, -5.4, 4.2, 'fill="#3E6B4F"') + leaf(12, y, s, -5.4, 4.2, 'fill="#3E6B4F"')).join('')}`,
    dried: `<path fill="#8A6045" d="M8.4 1.4 L11 8 H13 L15.6 1.4 L13.2 2.6 L12 1 L10.8 2.6z"/><rect fill="#D07A4C" x="8.8" y="7.6" width="6.4" height="2.6"/>${[[-7.6, 10.4], [-4, 12.4], [0, 13], [4, 12.4], [7.6, 10.4]].map(([dx, dy]) => leaf(12, 10, dx, dy, 3, 'fill="#8A6045"')).join('')}`,
    blooms: `<path stroke="#3E6B4F" stroke-width="2" stroke-linecap="round" d="M12 23 V13"/>${leaf(12, 21.4, 7, -4.4, 2.6, 'fill="#3E6B4F"')}${flower(12, 8.2, 8, 'fill="#C2506C"', 'fill="#F2BE45"')}`,
    pressed: `<path fill="#6B4A72" fill-rule="evenodd" d="M2 2 H22 V22 H2z M4.8 4.8 V19.2 H19.2 V4.8z"/><path stroke="#6B4A72" stroke-width="1.6" d="M12 18.6 V11"/>${flower(12, 10.4, 5.4, 'fill="#6B4A72"', cut)}`,
  };
  return svg('0 0 24 24', body[g], 'good-art');
}

// The hedge: a solid clump of bushes standing on the staging, or, once cut
// back for the year, the stubs it leaves.
export function hedgeSvg(cut = false): string {
  let o = '';
  if (cut) for (let i = 0; i < 6; i += 1) o += `<path stroke="#6E8F78" stroke-width="4" stroke-linecap="round" d="M${11 + i * 14} 44 l${i % 2 ? 2 : -2} ${-9 - (i % 3) * 3}"/>`;
  else {
    const at = [[12, 32, 12], [80, 32, 12], [28, 24, 14], [64, 24, 14], [46, 17, 15], [36, 34, 13], [58, 34, 13]];
    for (const [x, y, r] of at) o += `<circle fill="#2E5D4B" cx="${x}" cy="${y}" r="${r}"/>`;
    for (const [x, y, r] of at) o += `<path fill="none" stroke="#5E9079" stroke-width="2" stroke-linecap="round" d="M${n1(x - r * 0.6)} ${n1(y - r * 0.15)} A${n1(r * 0.62)} ${n1(r * 0.62)} 0 0 1 ${n1(x - r * 0.05)} ${n1(y - r * 0.62)}"/>`;
  }
  return svg('0 0 92 46', o, 'hedge');
}

// The flower that tops a year's column on the end page.
export function pressedFlowerSvg(): string {
  return svg('0 0 20 20', flower(10, 10, 9, 'fill="#D2603F"', 'fill="#F2BE45"'), 'pressed');
}

// The nine tools, as pale prints with one ripe colour each: six practices
// (watering can, straw mulch, bell cloche, feed sack, shears, compost box) and
// three processes (a flour sack, a hanging bunch, a flower press).
export function toolSvg(id: string): string {
  const line = (d: string, w: number, cls = 's'): string => `<path class="s ${cls}" stroke-width="${w}" d="${d}"/>`;
  const body: Record<string, string> = {
    water: `<path class="p" d="M12.5 13 H26 L27.6 31 H11z"/><path class="p" d="M12.6 26 L4.6 12.6 L7 11 L12.8 17.6z"/><path class="p" d="M1.4 13.6 L8.6 8.4 L9.8 10.2 L2.6 15.4z"/>${line('M14 13 Q14 4.4 19.4 4.4 Q24.6 4.4 24.8 13', 2.4)}${line('M26.8 16.4 Q34 16.6 33 22.6 Q32 27.4 27.6 27.6', 2.4)}<rect class="h-gold" x="11.9" y="18.6" width="14.8" height="3.2"/>${[[2.2, 19.6], [6.2, 22], [2.8, 27]].map(([x, y]) => `<path class="p" d="M${x} ${y - 2.6} Q${x + 2.4} ${y + 1} ${x} ${y + 1.8} Q${x - 2.4} ${y + 1} ${x} ${y - 2.6}z"/>`).join('')}`,
    mulch: `<path class="p" d="M1.5 31 Q8 14.6 18 14.6 Q28 14.6 34.5 31z"/>${line('M3 24.4 L13.6 19.6 M9 15.6 L18.6 21.4 M19.4 11.6 L15.4 24.4 M27.4 13.4 L19.8 25.8 M33.4 23.4 L22 20.4 M7.4 28.6 L18 26.6 M21.6 28.8 L31 27', 1.9, 'h-gold-l')}`,
    cloche: `<path class="p" opacity=".34" d="M6 29 V18 Q6 6.4 18 6.4 Q30 6.4 30 18 V29z"/>${line('M6 29 V18 Q6 6.4 18 6.4 Q30 6.4 30 18 V29', 2.2)}<circle class="p" cx="18" cy="3.8" r="2.7"/><rect class="p" x="2.6" y="28.4" width="30.8" height="3.4"/>${line('M18 28 V17.4', 2.2, 'h-leaf-l')}${leaf(18, 21.6, -8, -6.6, 4.6, 'class="h-leaf"')}${leaf(18, 19.4, 7.6, -6.8, 4.6, 'class="h-leaf"')}`,
    feed: `<path class="p" d="M10.4 2 Q14 4.4 18 2.6 Q22 4.4 25.6 2 L23 8.6 H13z"/><path class="p" d="M12.4 11.4 H23.6 Q33.4 19 30 31.4 Q18 34 6 31.4 Q2.6 19 12.4 11.4z"/><rect class="h-rust" x="11.6" y="8.2" width="12.8" height="3.6"/>${leaf(13, 28.4, 10.6, -11.6, 8.4, 'fill="#3E6B4F"')}`,
    prune: `<path class="p" d="M16 19.4 L6.6 1.6 Q3 11.4 13.4 21.6z"/><path class="p" d="M20 19.4 L29.4 1.6 Q33 11.4 22.6 21.6z"/>${line('M21 17.6 Q12 22 10.4 31', 4.2, 'h-rust-l')}${line('M15 17.6 Q24 22 25.6 31', 4.2, 'h-rust-l')}<circle class="p" cx="18" cy="19.2" r="2.5"/>`,
    compost: `<path fill="#A9BFA9" d="M7 16 Q11 7.6 18 9 Q26 7.6 29 16z"/>${leaf(17.6, 12, -9.4, -7.4, 5, 'class="h-leaf"')}${leaf(18.4, 12, 8.6, -10, 5.4, 'class="h-leaf"')}<path class="p" d="M3.4 15 H32.6 V19 H3.4z M3.4 21 H32.6 V25 H3.4z M3.4 27 H32.6 V31 H3.4z M6 13 H9.6 V33 H6z M26.4 13 H30 V33 H26.4z"/>`,
    mill: `<path class="p" d="M8.4 10.2 H27.6 L30.4 31 Q18 34 5.6 31z"/><path class="p" d="M7.4 3.4 L10.6 5 L14.2 3 L18 5 L21.8 3 L25.4 5 L28.6 3.4 V8.4 H7.4z"/>${ear(18, 15.4, 4, 1.24, 'class="h-gold"').replaceAll('class="h-gold"', 'fill="#C98A1B"')}<path stroke="#C98A1B" stroke-width="1.8" stroke-linecap="round" d="M18 30 V17"/>`,
    dry: `<rect class="p" x="2" y="1.6" width="32" height="3"/>${line('M18 4 V10', 2)}${line('M18 11 L14 6.6 M18 11 L22 6.6', 2)}<rect class="h-rust" x="13.8" y="10.4" width="8.4" height="3"/>${[[-12.4, 14], [-6.4, 17.4], [0, 19], [6.4, 17.4], [12.4, 14]].map(([dx, dy]) => line(`M18 13 L${18 + dx} ${13 + dy}`, 1.8) + leaf(18 + dx * 0.4, 13 + dy * 0.4, dx * 0.25 - 4, dy * 0.3, 1.8, 'class="p"') + leaf(18 + dx * 0.4, 13 + dy * 0.4, dx * 0.25 + 4, dy * 0.3, 1.8, 'class="p"') + leaf(18 + dx * 0.72, 13 + dy * 0.72, dx * 0.4, dy * 0.4, 3.6, 'class="h-gold"')).join('')}`,
    press: `<path class="p" fill-rule="evenodd" d="M3 5.6 H33 V31.6 H3z M7.4 10 V27.2 H28.6 V10z"/><path class="p" d="M5.4 1.4 H11 V4 H5.4z M25 1.4 H30.6 V4 H25z M7.2 3 H9.2 V6 H7.2z M26.8 3 H28.8 V6 H26.8z"/>${line('M18 26.6 V19', 2)}${leaf(18, 26, 6.4, -4.6, 2.6, 'class="p"')}${leaf(18, 26, -6.4, -4.6, 2.6, 'class="p"')}${flower(18, 16.4, 6.4, 'class="h-rose"', 'class="h-gold"')}`,
  };
  return svg('0 0 36 34', body[id] ?? '', 'tool');
}
