// Room A: the light can be thrown. It flies straight, skims the water, and stays in
// the first thing that can hold it. Moss lives under its path for as long as it stays.
export type XY = readonly [number, number];
export const RANGE = 5;
export const DIRS: readonly XY[] = [[0, -1], [1, 0], [0, 1], [-1, 0]];
// # rock, . ground, ~ water, o stone, i post in the water, n hollow in the rock, L a light, X the way out
export const CAST_MAP = [
  '############',
  '######o#####',
  '###..L..####',
  '###~~~~~~###',
  '###~~~~~~###',
  '###~~~~~~###',
  '###...@..###',
  '##.o......##',
  '##........##',
  '#~~~~~~~~~~#',
  '#~~~~~~~i~~#',
  '#~~~~~~~~~~#',
  'n~~~~~~~i~~#',
  '#~~i~~~~~~~#',
  '#~~~~~~~~~~#',
  '##........##',
  '##...X.o..##',
  '############',
];
export interface Lit { at: XY; from: XY }
export interface Cast { at: XY; have: number; lit: Lit[]; picked: boolean }
export const same = (a: XY, b: XY): boolean => a[0] === b[0] && a[1] === b[1];
export const tile = (x: number, y: number): string => CAST_MAP[y]?.[x] ?? '#';
const find = (c: string): XY => { const y = CAST_MAP.findIndex((r) => r.includes(c)); return [CAST_MAP[y]!.indexOf(c), y]; };
export const castStart = (): Cast => ({ at: find('@'), have: 1, lit: [], picked: false });
export const holds = (x: number, y: number): boolean => 'oin'.includes(tile(x, y));
export const wet = (x: number, y: number): boolean => tile(x, y) === '~';

/** The tiles of water under a thrown light, the one you threw from included. */
export function wake(l: Lit): XY[] {
  const dx = Math.sign(l.at[0] - l.from[0]); const dy = Math.sign(l.at[1] - l.from[1]);
  const out: XY[] = [];
  for (let x = l.from[0], y = l.from[1]; x !== l.at[0] || y !== l.at[1]; x += dx, y += dy) if (wet(x, y)) out.push([x, y]);
  return out;
}
export const mossy = (lit: Lit[], x: number, y: number): boolean => lit.some((l) => wake(l).some((t) => t[0] === x && t[1] === y));
export function canStand(s: Cast, x: number, y: number): boolean {
  const c = tile(x, y);
  return '.@LX'.includes(c) || (c === '~' && mossy(s.lit, x, y));
}
/** Where a throw ends, and whether it stays there. */
export function flight(s: Cast, d: XY, from = s.at): { to: XY; stays: boolean } {
  let [x, y] = from;
  for (let i = 0; i < RANGE; i++) {
    const nx = x + d[0]; const ny = y + d[1];
    if (holds(nx, ny)) return s.lit.some((l) => same(l.at, [nx, ny])) ? { to: [x, y], stays: false } : { to: [nx, ny], stays: true };
    if (tile(nx, ny) === '#') break;
    x = nx; y = ny;
  }
  return { to: [x, y], stays: false };
}
/** A light only comes home if that leaves you something to stand on. */
export const canCall = (s: Cast, l: Lit): boolean => !wet(...s.at) || mossy(s.lit.filter((o) => o !== l), ...s.at);
