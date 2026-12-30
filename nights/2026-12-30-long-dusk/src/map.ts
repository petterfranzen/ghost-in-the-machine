import { PLACES, PLACE_ORDER } from './places.ts';
import type { PlaceId } from './places.ts';
import type { Ctx } from './pixels.ts';
import { ground, isLit } from './rules.ts';
import type { Save } from './save.ts';

const Q = 3;
/** Left, top and width of each place on the map, in its own pixels. */
export const MAP_AT: Record<PlaceId, [number, number, number]> = {
  clearing: [2, 14, 24 * Q], mill: [82, 14, 26 * Q], underroot: [82, 128, 26 * Q],
};
export const MAP_SIZE: [number, number] = [162, 214];

const INK: Record<PlaceId, { land: string; wet: string }> = {
  clearing: { land: '#4f7354', wet: '#34456a' }, mill: { land: '#55806c', wet: '#256672' }, underroot: { land: '#7a5f43', wet: '#2b2228' },
};

export function drawMap(g: Ctx, save: Save): void {
  g.clearRect(0, 0, ...MAP_SIZE);
  const dashed = (x: number, y: number, w: number, h: number): void => {
    g.fillStyle = '#6f688c';
    for (let i = 0; i < w; i += 6) { g.fillRect(x + i, y, 3, 1); g.fillRect(x + i, y + h - 1, 3, 1); }
    for (let i = 0; i < h; i += 6) { g.fillRect(x, y + i, 1, 3); g.fillRect(x + w - 1, y + i, 1, 3); }
  };
  for (const id of PLACE_ORDER) {
    const p = PLACES[id];
    const [ox, oy, w] = MAP_AT[id];
    if (!save.been.includes(id)) { dashed(ox + 12, oy + 14, w - 24, 50); continue; }
    const s = { ...save.state, place: id };
    p.rows.forEach((row, y) => [...row].forEach((ch, x) => {
      if (save.seen[id][y * row.length + x] !== '1') return;
      const k = ground(s, x, y);
      if (k === '#') return;
      g.fillStyle = k === '~' || k === 'water' || k === '_' || k === 'hollow' ? INK[id].wet
        : k === '^' || k === 'cliff' || k === 'ladder' ? '#5d616b' : ch === 'H' ? '#3d394b' : ch === 'o' ? '#5b6269' : k === 'gate' ? '#513a42'
          : k === 'moss' ? '#8fb271' : INK[id].land;
      g.fillRect(ox + x * Q, oy + y * Q, Q, Q);
    }));
    const dot = (x: number, y: number, c: string, r = 1): void => {
      if (save.seen[id][y * p.rows[0]!.length + x] !== '1') return;
      g.fillStyle = '#17142a'; g.fillRect(ox + x * Q - r - 1, oy + y * Q - r - 1, Q + 2 * r + 2, Q + 2 * r + 2);
      g.fillStyle = c; g.fillRect(ox + x * Q - r, oy + y * Q - r, Q + 2 * r, Q + 2 * r);
    };
    for (const c of p.carvings) if (save.state.carvings.includes(c.id)) dot(...c.at, '#c9b9d8', 0);
    for (const v of p.ways) dot(...v.at, '#d9c9a8', 0);
    for (const c of p.cups) if (c.id !== 'O') dot(...c.at, isLit(s, c.id) || (c.id === 'Z' && s.flags.seen) ? '#ffd996' : '#8a929a');
    if (save.state.place === id) {
      const [x, y] = save.state.at;
      g.fillStyle = '#17142a'; g.fillRect(ox + x * Q - 3, oy + y * Q - 4, 9, 11);
      g.fillStyle = '#4c5c44'; g.fillRect(ox + x * Q, oy + y * Q - 3, 3, 3);
      g.fillStyle = '#eddcb2'; g.fillRect(ox + x * Q + 1, oy + y * Q - 1, 1, 1);
      g.fillStyle = '#b5cc94'; g.fillRect(ox + x * Q - 1, oy + y * Q, 5, 5);
    }
  }
  if (save.state.flags.seen) dashed(14, 140, 50, 50);
}
