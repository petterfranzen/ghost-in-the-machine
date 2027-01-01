// Room B: the light you carry throws the shade of a tall stone away from you. Where you
// stand turns it, how far off you stand makes it long, and a Bale goes where it is darkest.
import type { XY } from './cast.ts';
export const NEAR = 3;
// # rock, . ground, ~ water, T tall stone, b Bale, X the way out, * rock with something on it
export const SWEEP_MAP = [
  '############',
  '####.X..####',
  '###.....####',
  '#######.####',
  '#~~~~~~~~~~#',
  '#..........#',
  '#..........#',
  '#..........#',
  '*..T...b...#',
  '#..........#',
  '#........T.#',
  '#..........#',
  '####.#######',
  '#~~~~~~~~~~#',
  '#..........#',
  '#..........#',
  '#..b...T...#',
  '#..........#',
  '#..........#',
  '#..........#',
  '#....@.....#',
  '############',
];
export const at = (x: number, y: number): string => SWEEP_MAP[y]?.[x] ?? '#';
export const all = (c: string): XY[] => SWEEP_MAP.flatMap((r, y) => [...r].flatMap((k, x) => (k === c ? [[x, y] as XY] : [])));
export const STONES = all('T');
export const land = (x: number, y: number): boolean => '.@bX'.includes(at(x, y));
export const water = (x: number, y: number): boolean => at(x, y) === '~';
export const open = (x: number, y: number): boolean => land(x, y) || water(x, y);

export interface Shade { stone: number; dir: XY; tiles: XY[]; wall: XY | null }
export function shadeFrom(p: XY): Shade | null {
  // Only the nearest stone counts, so there is never more than one shade to think about.
  const off = STONES.map((q) => Math.max(Math.abs(p[0] - q[0]), Math.abs(p[1] - q[1])) + Math.hypot(p[0] - q[0], p[1] - q[1]) / 100);
  const i = off.indexOf(Math.min(...off));
  if (off[i]! >= NEAR + 1) return null;
  const q = STONES[i]!;
  const dx = q[0] - p[0]; const dy = q[1] - p[1];
  const a = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4);
  const dir: XY = [Math.round(Math.cos(a)), Math.round(Math.sin(a))];
  const tiles: XY[] = [];
  let wall: XY | null = null;
  for (let k = 1; k <= Math.max(Math.abs(dx), Math.abs(dy)) + 1; k++) {
    const t: XY = [q[0] + dir[0] * k, q[1] + dir[1] * k];
    if (!open(...t)) { wall = t; break; }
    tiles.push(t);
  }
  return { stone: i, dir, tiles, wall };
}
/** The way for a Bale, which walks on land, and into water but never along it. */
export function way(from: XY, to: XY, taken: (x: number, y: number) => boolean): XY[] {
  const key = (p: XY): string => `${p}`;
  const back = new Map<string, XY | null>([[key(from), null]]);
  const todo: XY[] = [from];
  let best = from;
  const far = (p: XY): number => Math.hypot(p[0] - to[0], p[1] - to[1]);
  for (const p of todo) {
    if (far(p) < far(best)) best = p;
    if (water(...p) && p !== from) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const n: XY = [p[0] + dx!, p[1] + dy!];
      if (back.has(key(n)) || !open(...n) || taken(...n) || (water(...p) && water(...n))) continue;
      back.set(key(n), p); todo.push(n);
    }
  }
  const out: XY[] = [];
  for (let p: XY | null = best; p && key(p) !== key(from); p = back.get(key(p)) ?? null) out.unshift(p);
  return out;
}
/** Which bank something is on: a Bale only goes home while you are on its side of the water. */
export const side = (y: number): number => (y < 4 ? 2 : y < 13 ? 1 : 0);
