// What can be done right now, and the shortest way from here to something that
// can't be done yet. The trail follows it, and tools/solve.ts walks it from
// every state there is.

import { HALL, PLACES } from './places.ts';
import type { XY } from './places.ts';
import { BAITED, WEIR, catchLight, cupsHere, isLit, key, sceneOver, steps, through, tile, useCup } from './rules.ts';
import type { State, Tile } from './rules.ts';

export interface Move {
  name: string;
  /** What you would tap, and the tile it is done from. */
  what: XY;
  from: XY;
  kind: 'cup' | 'way' | 'light' | 'carving' | 'ladder' | 'person';
  id: string;
  to: State;
}

/** Worked out once for each state: planning asks the same thing over and over. */
const floods = new Map<string, Set<number>>();

/** Every tile you can get to, without asking how far it is. */
export function flood(s: State): Set<number> {
  const id = `${s.place}|${s.at}|${s.lantern}|${[...s.lit].sort().join('')}|${Object.keys(s.flags).sort().join()}|${s.place === 'valley' ? s.bales.join(' ') : ''}`;
  const known = floods.get(id);
  if (known) return known;
  const room = spread(s);
  if (floods.size > 50000) floods.clear();
  floods.set(id, room);
  return room;
}

function spread(s: State): Set<number> {
  const seen = new Set([key(s.at)]);
  const open: XY[] = [s.at];
  const known = new Map<number, Tile>();
  const read = (x: number, y: number): Tile => {
    const k = key([x, y]);
    return known.get(k) ?? known.set(k, tile(s, x, y)).get(k)!;
  };
  while (open.length) for (const { at } of steps(s, open.pop()!, undefined, undefined, true, read)) if (!seen.has(key(at))) { seen.add(key(at)); open.push(at); }
  return seen;
}

/** One name for every state in which the same things can be done. */
export const nameOf = (s: State, room: Set<number>): string =>
  [s.place, Math.min(...room), s.lantern, [...s.lit].sort().join(''), Object.keys(s.flags).sort().join(','), [...s.carvings].sort().join(''), s.bales.join(' ')].join('|');

const AROUND = [[0, 0], [0, -1], [1, 0], [0, 1], [-1, 0]] as const;

export function moves(s: State, room = flood(s)): Move[] {
  const out: Move[] = [];
  const add = (kind: Move['kind'], id: string, name: string, what: XY, f: (t: State) => State | null, every = false): void => {
    for (const [dx, dy] of AROUND) {
      const from: XY = [what[0] + dx, what[1] + dy];
      if (!room.has(key(from))) continue;
      const to = f({ ...s, at: from });
      if (to) out.push({ name, what, from, kind, id, to });
      if (!every) return;
    }
  };
  // A stone can be used from any bank you can reach, and which one matters.
  for (const c of cupsHere(s)) {
    const verb = isLit(s, c.id) ? 'take' : c.gift ? 'give' : 'light';
    add('cup', c.id, `${verb} ${c.name}`, c.at, (t) => { const to = useCup(t, c.id); return to && sceneOver(to); }, true);
  }
  for (const v of PLACES[s.place].ways) {
    if (room.has(key(v.at))) out.push({ name: `go: ${v.name}`, what: v.at, from: v.at, kind: 'way', id: v.to, to: through(s, v) });
  }
  const flag = (k: 'ladder' | 'barefoot' | 'end') => (t: State): State => ({ ...t, flags: { ...t.flags, [k]: true } });
  if (s.place === 'clearing') {
    if (!s.flags.shy) add('light', 'shy', 'catch the shy light', [11, 27], (t) => catchLight(t, 'shy'));
    if (!s.flags.bait && isLit(s, 'A')) add('light', 'bait', 'take the baited light', BAITED, (t) => catchLight(t, 'bait'));
    if (!s.flags.ladder) add('ladder', 'ladder', 'kick down the ladder', [18, 3], flag('ladder'));
  }
  if (s.place === 'mill' && !s.flags.weir) add('light', 'weir', 'take the weir light', WEIR, (t) => catchLight(t, 'weir'));
  if (s.place === 'underroot') {
    if (!s.flags.copy && room.has(key(HALL.enter))) {
      out.push({ name: 'catch the copycat', what: HALL.rings.you, from: HALL.rings.you, kind: 'light', id: 'copy', to: catchLight({ ...s, at: HALL.rings.you, copy: HALL.light }, 'copy') });
    }
    if (s.flags.copy && !s.flags.barefoot) add('person', 'tansy', 'talk to Tansy', [7, 14], flag('barefoot'));
  }
  if (s.place === 'valley' && !s.flags.end) add('person', 'other', 'sit down by the other Lantern', [12, 2], flag('end'));
  for (const c of PLACES[s.place].carvings) {
    if (!s.carvings.includes(c.id)) add('carving', String(c.id), `carving ${c.id}`, c.at, (t) => ({ ...t, carvings: [...t.carvings, c.id] }));
  }
  return out;
}

/** The fewest moves from here to a state that will do, the closest first. Carvings only count if they are what it is about. */
export function plan(s: State, done: (t: State) => boolean, carvings = false): Move[] {
  const room = flood(s);
  const seen = new Set([nameOf(s, room)]);
  const far = (m: Move): number => Math.hypot(m.what[0] - s.at[0], m.what[1] - s.at[1]);
  const allowed = (t: State, r: Set<number>): Move[] => moves(t, r).filter((m) => carvings || m.kind !== 'carving');
  let front = allowed(s, room).sort((a, b) => far(a) - far(b)).map((m) => [m]);
  while (front.length) {
    const hit = front.find((w) => done(w[w.length - 1]!.to));
    if (hit) return hit;
    const next: Move[][] = [];
    for (const way of front) {
      const t = way[way.length - 1]!.to;
      const r = flood(t);
      const id = nameOf(t, r);
      if (seen.has(id)) continue;
      seen.add(id);
      for (const m of allowed(t, r)) next.push([...way, m]);
    }
    front = next;
  }
  return [];
}
