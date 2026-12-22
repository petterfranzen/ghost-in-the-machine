// The small prints, made in code as solid shapes with no outline: the weather,
// the goods, the nine tools and the hedge. The tools use the plates' own
// classes (p = pale print, h-* = one ripe colour each, see styles.css); the
// goods and the weather sit on paper, so they carry ink-friendly colours.
// The crops live in plants.ts.
import type { Good } from './cards.ts';
import type { Weather } from './calendar.ts';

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
