// Everything that decides what you can do. No drawing and no clock, so the
// solver in tools/solve.ts walks the same world as the player.

import { HALL, LAMP_REACH, MOTH_HOME, MOTH_PERCH, MOTH_SIGHT, PLACES, SNAIL, START } from './places.ts';
import type { Cup, Ground, PlaceId, XY } from './places.ts';

export type Flag =
  | 'shy' | 'bait' | 'weir' | 'copy' // the four lights, once caught
  | 'orrel' | 'barefoot' | 'wheel' | 'root' | 'ladder' | 'seen';

export interface State {
  place: PlaceId;
  at: XY;
  lantern: number;
  lit: string[];
  flags: Partial<Record<Flag, boolean>>;
  /** Where the copycat stands in its hall. */
  copy: XY;
  /** Steps left before it has its wits back after bumping into a pillar. */
  dizzy?: number;
  carvings: number[];
}

export const fresh = (): State => ({
  place: START.place, at: START.at, lantern: 0, lit: [], flags: {}, copy: HALL.light, carvings: [],
});

export const same = (a: XY, b: XY): boolean => a[0] === b[0] && a[1] === b[1];
const far = (a: XY, b: XY): number => Math.hypot(a[0] - b[0], a[1] - b[1]);

export const isLit = (s: State, cup: string): boolean => s.lit.includes(cup);
export const cupsHere = (s: State): Cup[] => PLACES[s.place].cups;
export const findCup = (id: string): Cup => {
  for (const p of Object.values(PLACES)) for (const c of p.cups) if (c.id === id) return c;
  throw new Error(`no stone ${id}`);
};

/** What a tile is made of right now. */
export function ground(s: State, x: number, y: number): Ground | string {
  const p = PLACES[s.place];
  const ch = p.rows[y]?.[x] ?? '#';
  const shift = p.shifts[ch];
  if (!shift) return ch;
  let on = shift.cup ? isLit(s, shift.cup) : !!s.flags[shift.flag as Flag];
  // With the wheel turning, the race runs low and the ford is always dry.
  if (s.place === 'mill' && s.flags.wheel) on = ch === 'c';
  return on ? shift.on : shift.off;
}

const GAPS = new Set(['~', '_', 'water', 'hollow']);
const FLOOR = new Set(['.', ':', '=', 'n', 'moss', 'bed', 'stone', 'root', 'ladder', 'open']);

export function mothsAt(s: State): XY | null {
  if (s.flags.wheel) return null;
  let best: XY = MOTH_HOME;
  let near = Infinity;
  for (const c of PLACES.mill.cups) {
    const d = far(c.at, MOTH_HOME);
    if (isLit(s, c.id) && d <= MOTH_SIGHT && d < near && MOTH_PERCH[c.id]) { near = d; best = MOTH_PERCH[c.id]!; }
  }
  return best;
}

/** Is there light on this tile, without the lantern? */
export function lamplit(s: State, x: number, y: number): boolean {
  const p = PLACES[s.place];
  if (!p.dark || s.flags.root) return true;
  if (p.glows.some((g) => far(g.at, [x, y]) <= g.r)) return true;
  return p.cups.some((c) => isLit(s, c.id) && far(c.at, [x, y]) <= LAMP_REACH);
}

export type Tile = 'walk' | 'gap' | 'solid' | 'dark' | 'snail' | 'moths';

export function tile(s: State, x: number, y: number): Tile {
  const g = ground(s, x, y);
  if (GAPS.has(g)) return 'gap';
  const p = PLACES[s.place];
  const at: XY = [x, y];
  if (!FLOOR.has(g) && !/\d/.test(g)) return 'solid';
  if (p.cups.some((c) => same(c.at, at)) || p.people.some((n) => same(n.at, at))) return 'solid';
  if (s.place === 'mill') { const m = mothsAt(s); if (m && same(m, at)) return 'moths'; }
  if (s.place === 'underroot' && s.lantern > 0 && same(SNAIL, at)) return 'snail';
  if (s.lantern === 0 && !lamplit(s, x, y)) return 'dark';
  return 'walk';
}

export interface Step { at: XY; over: XY[] }

/** Every tile you can reach in one step or one hop. `stride` is how wide a gap may be. */
export function steps(s: State, from: XY, stride = s.flags.barefoot ? s.lantern : 0, through?: Tile): Step[] {
  const out: Step[] = [];
  const [x, y] = from;
  const ok = (dx: number, dy: number): boolean => { const k = tile(s, x + dx, y + dy); return k === 'walk' || k === through; };
  for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]] as const) {
    if (ok(dx, dy)) { out.push({ at: [x + dx, y + dy], over: [] }); continue; }
    const over: XY[] = [];
    let k = 1;
    while (k <= stride && tile(s, x + dx * k, y + dy * k) === 'gap') { over.push([x + dx * k, y + dy * k]); k++; }
    if (over.length && ok(dx * k, dy * k)) out.push({ at: [x + dx * k, y + dy * k], over });
  }
  for (const [dx, dy] of [[1, -1], [1, 1], [-1, 1], [-1, -1]] as const) {
    if (ok(dx, dy) && ok(dx, 0) && ok(0, dy)) out.push({ at: [x + dx, y + dy], over: [] });
  }
  return out;
}

export interface Walk { cost: Map<number, number>; from: Map<number, { prev: number; step: Step }> }
export const key = (at: XY): number => at[1] * 64 + at[0];

/** The cheapest way to everywhere you can get to from here. */
export function walkFrom(s: State, stride?: number, through?: Tile): Walk {
  const cost = new Map([[key(s.at), 0]]);
  const from: Walk['from'] = new Map();
  const open: { at: XY; c: number }[] = [{ at: s.at, c: 0 }];
  while (open.length) {
    let b = 0;
    for (let i = 1; i < open.length; i++) if (open[i]!.c < open[b]!.c) b = i;
    const { at, c } = open.splice(b, 1)[0]!;
    if (c > cost.get(key(at))!) continue;
    for (const st of steps(s, at, stride, through)) {
      const straight = st.at[0] === at[0] || st.at[1] === at[1];
      const nc = c + (st.over.length ? st.over.length * 1.2 + 4 : straight ? 1 : 1.42);
      if (nc < (cost.get(key(st.at)) ?? Infinity)) {
        cost.set(key(st.at), nc);
        from.set(key(st.at), { prev: key(at), step: st });
        open.push({ at: st.at, c: nc });
      }
    }
  }
  return { cost, from };
}

export function pathTo(w: Walk, goal: XY): Step[] {
  const out: Step[] = [];
  let k = key(goal);
  for (;;) {
    const f = w.from.get(k);
    if (!f) return out.reverse();
    out.push(f.step);
    k = f.prev;
  }
}

/** The reachable tile closest to a point, and how far off it is. */
export function closest(w: Walk, goal: XY): { at: XY; off: number } {
  let best: XY = [0, 0];
  let off = Infinity;
  let cheap = Infinity;
  for (const [k, c] of w.cost) {
    const at: XY = [k % 64, Math.floor(k / 64)];
    const d = far(at, goal);
    if (d < off - 1e-6 || (d < off + 1e-6 && c < cheap)) { best = at; off = d; cheap = c; }
  }
  return { at: best, off };
}

/** How long a stride you would need to stand on or beside this tile; null if none would do. */
export function strideFor(s: State, goal: XY): number | null {
  for (let n = 1; n <= 6; n++) if (closest(walkFrom(s, n), goal).off <= 1.01) return n;
  return null;
}

/** The one thing that keeps you from a tile, if it isn't the width of a gap. */
export function blockedBy(s: State, goal: XY): 'dark' | 'snail' | 'moths' | null {
  for (const k of ['dark', 'snail', 'moths'] as const) if (closest(walkFrom(s, undefined, k), goal).off <= 1.01) return k;
  return null;
}

export const beside = (a: XY, b: XY): boolean => far(a, b) <= 1.01;

// ------------------------------------------------------------ what you can do

/** Puts a light in a stone or takes it back. Returns null if you can't. */
export function useCup(s: State, id: string): State | null {
  const c = findCup(id);
  if (isLit(s, id)) {
    if (c.gift || id === 'Z') return null; // the ledge stone gives its light back by itself, see `sceneOver`
    return { ...s, lantern: s.lantern + 1, lit: s.lit.filter((k) => k !== id) };
  }
  if (s.lantern === 0) return null;
  // Orrel wakes and hands the light straight back.
  if (id === 'O') return s.flags.orrel ? null : { ...s, flags: { ...s.flags, orrel: true } };
  if (c.gift) {
    if (!canGive(s)) return null;
    // The other lights come to see, and stay with you. Without this you could
    // give one away and be cut off from the rest for good.
    return { ...s, lantern: s.lantern - 1 + s.lit.length, lit: [id], flags: { ...s.flags, [c.gift]: true } };
  }
  const flags = id === 'Z' ? { ...s.flags, seen: true } : s.flags;
  return { ...s, lantern: s.lantern - 1, lit: [...s.lit, id], flags };
}

/**
 * The ledge stone holds a light only for as long as the last scene goes on.
 * So a lit ledge stone in a save means that the scene has yet to be seen, and
 * afterwards you have the three lights that every carving can be reached with.
 */
export const sceneOver = (s: State): State =>
  isLit(s, 'Z') ? { ...s, lantern: s.lantern + 1, lit: s.lit.filter((k) => k !== 'Z') } : s;

export const canGive = (s: State): boolean => !!s.flags.barefoot && !s.flags.wheel && !s.flags.root;

export type LooseLight = 'shy' | 'bait' | 'weir' | 'copy';
export const LIGHT_PLACE: Record<LooseLight, PlaceId> = { shy: 'clearing', bait: 'clearing', weir: 'mill', copy: 'underroot' };
export const WEIR: XY = [11, 4];
/** Where the second light settles, next to the lit brook stone. */
export const BAITED: XY = [16, 24];

export const catchLight = (s: State, id: LooseLight): State =>
  ({ ...s, lantern: s.lantern + 1, flags: { ...s.flags, [id]: true } });

/** How many steps you get, once it has walked into a pillar. */
export const DIZZY = 8;

export type Did = 'step' | 'bump' | 'slip' | 'caught';

/**
 * The copycat does what you do, the other way round. It never lets you touch
 * it, unless it has just walked into a pillar: then it sees stars, and stands
 * still for a few steps. `s.at` is where you were and `to` where you are now.
 */
export function copyStep(s: State, to: XY): { s: State; did: Did } {
  const t: State = { ...s, at: to };
  let did: Did = 'step';
  if (s.dizzy) t.dizzy = s.dizzy - 1;
  else {
    let [x, y] = s.copy;
    const pillar = (a: number, b: number): boolean => ground(s, a, b) === 'o';
    const free = (a: number, b: number): boolean =>
      a >= HALL.x0 && a <= HALL.x1 && b >= HALL.y0 && b <= HALL.y1 && tile(t, a, b) === 'walk' && !same([a, b], to);
    const dx = Math.sign(to[0] - s.at[0]);
    const dy = Math.sign(to[1] - s.at[1]);
    if (dx) { if (free(x - dx, y)) x -= dx; else if (pillar(x - dx, y)) did = 'bump'; }
    if (dy) { if (free(x, y + dy)) y += dy; else if (pillar(x, y + dy)) did = 'bump'; }
    t.copy = [x, y];
    if (did === 'bump') t.dizzy = DIZZY;
  }
  if (!beside(to, t.copy)) return { s: t, did };
  if (t.dizzy || s.dizzy) return { s: t, did: 'caught' };
  t.copy = far(HALL.light, to) > far(HALL.other, to) ? HALL.light : HALL.other;
  return { s: t, did: 'slip' };
}
export const inHall = (at: XY): boolean => at[1] >= HALL.y0 && at[0] >= HALL.x0 && at[0] <= HALL.x1;
