// The glasshouse plate. Everything is one SVG behind the planter buttons; w,h
// in px, weather is today's sky. Frost is crystal ferns growing down from the
// ridge beside every glazing bar: they ARE the Frost gauge, so how far they
// reach is how close the Frost is to the glass.
import type { Weather } from './calendar.ts';
import { f1 } from './plants.ts';

function frostFerns(w: number, bench: number, step: number, frost: number): string {
  if (frost <= 0) return '';
  let d = '';
  for (let i = 0; i * step < w + 1; i += 1) for (const side of [-1, 1]) {
    const len = (bench - 14) * Math.min(1, frost * (0.72 + 0.34 * Math.abs(Math.sin(i * 2.3 + side))));
    const lean = side * step * 0.3 * Math.min(1, 0.4 + frost), x0 = i * step + side * 2;
    const at = (t: number): [number, number] => [x0 + lean * t * t, 14 + len * t];
    d += `M${f1(x0)} 14 Q${f1(x0)} ${f1(14 + len * 0.6)} ${f1(at(1)[0])} ${f1(at(1)[1])}`;
    for (let t = 0.06; t < 0.97; t += 9 / Math.max(len, 9)) {
      const [x, y] = at(t), b = (1 - t) * step * 0.26 + 3;
      d += `M${f1(x)} ${f1(y)} l${f1(-b)} ${f1(b * 0.7)} M${f1(x)} ${f1(y)} l${f1(b)} ${f1(b * 0.7)}`;
    }
  }
  const veil = `<rect y="14" width="${w}" height="${f1((bench - 14) * Math.min(1, frost))}" fill="#EAF4F8" opacity="${(0.1 + frost * 0.22).toFixed(2)}"/>`;
  return `${veil}<path d="${d}" fill="none" stroke="#F4FAFC" stroke-width="${w < 620 ? 0.9 : 1.3}" stroke-linecap="round" opacity="${w < 620 ? 0.65 : 0.8}"/>`;
}

const SKY: Record<Weather, [string, string]> = {
  sun: ['#2F78A3', '#7FB6CC'], fair: ['#2A6A95', '#6FA6C0'], rain: ['#27506E', '#4F7C94'],
  frost: ['#1B3F66', '#7F9FC0'], drought: ['#8A5A3A', '#D9A566'], gale: ['#1C3346', '#486478'],
};

// staging: how deep the bench along the bottom is. shelf: the y of a second
// bench higher up, for the phone's two rows of planters.
export function glasshouse(w: number, h: number, weather: Weather, frost: number, uid = 'sky', staging = 58, shelf = 0): string {
  const [a, b] = SKY[weather], eave = Math.round(h * 0.3), ridge = 14, bench = h - staging;
  const bars = Math.max(6, Math.round(w / 88)), step = w / bars;
  let o = '', x = 0;
  o += `<defs><linearGradient id="${uid}" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>`;
  o += `<rect width="${w}" height="${h}" fill="url(#${uid})"/>`;
  if (weather === 'sun' || weather === 'drought' || weather === 'fair') o += `<circle cx="${f1(w * 0.8)}" cy="${f1(eave * 0.72)}" r="${weather === 'fair' ? 20 : 27}" fill="#F7E3A6"/><circle cx="${f1(w * 0.8)}" cy="${f1(eave * 0.72)}" r="44" fill="#F7E3A6" opacity=".22"/>`;
  if (weather === 'fair' || weather === 'rain' || weather === 'gale') for (const [cx, cy, s] of [[0.24, 0.5, 1], [0.62, 0.34, 0.8], [0.88, 0.95, 1.1]]) o += `<path transform="translate(${f1(w * cx)} ${f1(eave * cy)}) scale(${s})" fill="#EAF2F2" opacity="${weather === 'fair' ? 0.85 : 0.42}" d="M-44 12 q-2 -16 16 -16 q6 -18 26 -12 q16 -8 24 8 q20 0 20 20z"/>`;
  o += `<path d="M0 ${f1(bench)} V${f1(bench - 34)} Q${f1(w * 0.18)} ${f1(bench - 66)} ${f1(w * 0.36)} ${f1(bench - 36)} T${f1(w * 0.7)} ${f1(bench - 42)} T${w} ${f1(bench - 52)} V${f1(bench)}z" fill="#123A52" opacity=".55"/>`;
  if (weather === 'rain') for (let i = 0; i < 46; i += 1) {
    x = (i * 137.5) % w;
    const y = (i * 71.3) % bench;
    o += `<path d="M${f1(x)} ${f1(y)} l-5 15" stroke="#CFE3EA" stroke-width="1.4" opacity=".6"/>`;
  }
  o += frostFerns(w, bench, step, frost);
  o += `<g stroke="#F3EDDC" fill="none"><path stroke-width="3" d="M0 ${eave} H${w}"/><path stroke-width="5" d="M0 ${ridge} H${w}"/>`;
  for (let i = 0; i <= bars; i += 1) {
    x = i * step;
    o += `<path stroke-width="${i % 2 ? 1.6 : 3.4}" d="M${f1(x)} ${ridge} V${f1(bench)}"/>`;
  }
  for (let y = eave + 62; y < bench - 20; y += 62) o += `<path stroke-width="1.4" d="M0 ${y} H${w}"/>`;
  o += `</g><path d="M${f1(w * 0.08)} ${ridge} L${f1(w * 0.3)} ${f1(bench)} h${f1(w * 0.09)} L${f1(w * 0.17)} ${ridge}z" fill="#fff" opacity=".10"/><path d="M${f1(w * 0.55)} ${ridge} L${f1(w * 0.77)} ${f1(bench)} h${f1(w * 0.03)} L${f1(w * 0.58)} ${ridge}z" fill="#fff" opacity=".10"/>`;
  o += `<rect y="${f1(bench)}" width="${w}" height="${staging}" fill="#4A3024"/><rect y="${f1(bench)}" width="${w}" height="7" fill="#8A6045"/><rect y="${f1(bench + 7)}" width="${w}" height="4" fill="#3B251B"/>`;
  if (shelf) o += `<rect y="${f1(shelf)}" width="${w}" height="8" fill="#8A6045"/><rect y="${f1(shelf + 8)}" width="${w}" height="4" fill="#3B251B"/>`;
  return `<svg class="house" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" preserveAspectRatio="none" aria-hidden="true">${o}</svg>`;
}
