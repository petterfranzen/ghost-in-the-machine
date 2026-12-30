// Walks every state the slice can be in, over the game's own rules, and says
// whether it can be finished, how many moves that takes, and whether there is
// anywhere you could get stuck for good or lose a carving.   node tools/solve.ts

import { HALL, PLACES } from '../src/places.ts';
import type { XY } from '../src/places.ts';
import {
  BAITED, WEIR, across, catchLight, closest, copyStep, cupsHere, fresh, isLit, key, pathTo, ringsMet, sceneOver, useCup, walkFrom,
} from '../src/rules.ts';
import type { State } from '../src/rules.ts';

export interface Move { name: string; to: State }

const sorted = (s: State): string => {
  const w = walkFrom(s);
  const room = Math.min(...w.cost.keys());
  return [s.place, room, s.lantern, [...s.lit].sort().join(''), Object.keys(s.flags).sort().join(','), [...s.carvings].sort().join('')].join('|');
};

/** Fewest taps that bring the copycat over from one way in, or null if it can't be done. */
export function hallTaps(s: State, start: XY): XY[] | null {
  const from: State = { ...s, at: start, copy: across(start) };
  let front: { t: State; way: XY[] }[] = [{ t: from, way: [] }];
  const seen = new Set<string>();
  while (front.length) {
    const next: typeof front = [];
    for (const { t, way } of front) {
      for (let y = HALL.y0; y <= HALL.y1; y++) for (let x = HALL.x0; x < HALL.pool; x++) {
        const u = hallTap(t, [x, y]);
        if (ringsMet(u)) return [...way, [x, y]];
        const k = `${key(u.at)},${key(u.copy)}`;
        if (!seen.has(k)) { seen.add(k); next.push({ t: u, way: [...way, [x, y]] }); }
      }
    }
    front = next;
  }
  return null;
}

/** Where the two of you are after one tap, walked the way the game walks it. */
export function hallTap(t: State, goal: XY): State {
  let u = t;
  for (const st of pathTo(walkFrom(t), goal)) u = copyStep(u, st.at).s;
  return u;
}

export function moves(s: State, carvings = false): Move[] {
  const out: Move[] = [];
  const w = walkFrom(s);
  const near = (at: XY): XY | null => { const c = closest(w, at); return c.off <= 1.01 ? c.at : null; };
  const add = (name: string, at: XY, f: (t: State) => State | null): void => {
    const a = near(at);
    const to = a && f({ ...s, at: a });
    if (to) out.push({ name, to });
  };
  for (const c of cupsHere(s)) {
    // A stone can be used from any bank you can reach, and which one matters.
    for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]] as const) {
      const at: XY = [c.at[0] + dx, c.at[1] + dy];
      const to = w.cost.has(key(at)) ? useCup({ ...s, at }, c.id) : null;
      const verb = isLit(s, c.id) ? 'take' : c.gift ? 'give' : 'light';
      if (to) out.push({ name: `${verb} ${c.name} from ${at}`, to: sceneOver(to) });
    }
  }
  for (const v of PLACES[s.place].ways) {
    if (w.cost.has(key(v.at))) out.push({ name: `go: ${v.name}`, to: { ...s, place: v.to, at: v.land } });
  }
  if (s.place === 'clearing') {
    if (!s.flags.shy) add('catch the shy light', [11, 27], (t) => catchLight(t, 'shy'));
    if (!s.flags.bait && isLit(s, 'A')) add('take the baited light', BAITED, (t) => catchLight(t, 'bait'));
    if (!s.flags.ladder) add('kick down the ladder', [18, 3], (t) => ({ ...t, flags: { ...t.flags, ladder: true } }));
  }
  if (s.place === 'mill' && !s.flags.weir) add('take the weir light', WEIR, (t) => catchLight(t, 'weir'));
  if (s.place === 'underroot') {
    if (!s.flags.copy && w.cost.has(key([6, 21])) && hallTaps(s, HALL.enter)) {
      out.push({ name: 'catch the copycat', to: catchLight({ ...s, at: [6, 21] }, 'copy') });
    }
    if (s.flags.copy && !s.flags.barefoot) add('talk to Tansy', [7, 14], (t) => ({ ...t, flags: { ...t.flags, barefoot: true } }));
  }
  if (carvings) {
    for (const c of PLACES[s.place].carvings) {
      if (!s.carvings.includes(c.id)) add(`carving ${c.id}`, c.at, (t) => ({ ...t, carvings: [...t.carvings, c.id] }));
    }
  }
  return out;
}

export interface Report { states: number; stuck: string[]; best: Record<string, string[]>; first: Record<string, number>; lost: string[] }

export function solve(): Report {
  const start = fresh();
  const id0 = sorted(start);
  const seen = new Map<string, { s: State; prev: string; by: string; n: number }>([[id0, { s: start, prev: '', by: '', n: 0 }]]);
  const back = new Map<string, string[]>();
  const queue = [id0];
  const beside: string[][] = [[], [], [], [], [], []];
  const ends: string[] = [];
  const best: Record<string, string[]> = {};
  const first: Record<string, number> = {};
  const story = (id: string): string[] => {
    const out: string[] = [];
    for (let k = id; seen.get(k)!.prev; k = seen.get(k)!.prev) out.push(seen.get(k)!.by);
    return out.reverse();
  };
  for (let i = 0; i < queue.length; i++) {
    const id = queue[i]!;
    const { s, n } = seen.get(id)!;
    for (const f of Object.keys(s.flags)) first[f] ??= n;
    for (const c of PLACES[s.place].carvings) if (closest(walkFrom(s), c.at).off <= 1.01) { first[`carving ${c.id}`] ??= n; beside[c.id]!.push(id); }
    if (s.flags.seen) { ends.push(id); best[s.flags.wheel ? 'wheel' : s.flags.root ? 'root' : 'neither'] ??= story(id); }
    for (const m of moves(s)) {
      const k = sorted(m.to);
      (back.get(k) ?? back.set(k, []).get(k)!).push(id);
      if (!seen.has(k)) { seen.set(k, { s: m.to, prev: id, by: m.name, n: n + 1 }); queue.push(k); }
    }
  }
  /** The states from which none of these can be reached any more. */
  const never = (these: string[]): string[] => {
    const good = new Set(these);
    const q = [...these];
    while (q.length) for (const p of back.get(q.pop()!) ?? []) if (!good.has(p)) { good.add(p); q.push(p); }
    return [...seen.keys()].filter((k) => !good.has(k)).map((k) => `${k}  <-  ${story(k).join(' / ')}`);
  };
  // The walk goes on after the last scene, so this looks past it too.
  const lost = beside.flatMap((these, n) => never(these).map((k) => `carving ${n}: ${k}`));
  return { states: seen.size, stuck: never(ends), best, first, lost };
}

if (process.argv[1]?.endsWith('solve.ts')) {
  const r = solve();
  console.log(`${r.states} states, ${r.stuck.length} with no way on`);
  for (const s of r.stuck.slice(0, 8)) console.log('  stuck:', s);
  console.log(`${r.lost.length} from which a carving can no longer be reached`);
  for (const s of r.lost.slice(0, 8)) console.log('  lost:', s);
  if (r.stuck.length || r.lost.length) process.exitCode = 1;
  for (const [k, v] of Object.entries(r.best)) console.log(`\nshortest with the ${k} (${v.length} moves):\n  ${v.join('\n  ')}`);
  console.log('\nfirst possible after this many moves:', r.first);
  const s: State = { ...fresh(), place: 'underroot' };
  for (const x of [5, 6, 7]) console.log(`taps to bring the copycat over, coming in at ${x}:`, hallTaps(s, [x, HALL.y0])?.map(String).join(' / '));
}
