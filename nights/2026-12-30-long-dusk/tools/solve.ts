// Walks every state the slice can be in, over the game's own rules, and says
// whether it can be finished, how many moves that takes, and whether there is
// anywhere you could get stuck for good or lose a carving.   node tools/solve.ts

import { HALL, PLACES, PLACE_ORDER, STARS } from '../src/places.ts';
import type { XY } from '../src/places.ts';
import { next, step } from '../src/lead.ts';
import { flood, moves as can, nameOf } from '../src/plan.ts';
import type { Move } from '../src/plan.ts';
import { across, closest, copyStep, fresh, key, pathTo, ringsMet, same, walkFrom } from '../src/rules.ts';
import type { State } from '../src/rules.ts';

const sorted = (s: State): string => nameOf(s, flood(s));

/** The hall is the same whatever else you have done, so each way in is worked out once. */
const hall = new Map<number, XY[]>();

/** Fewest taps that bring the copycat over from one way in, or null if it can't be done. */
export function hallTaps(s: State, start: XY): XY[] | null {
  const from: State = { ...s, at: start, copy: across(start) };
  const known = hall.get(key(start));
  if (known !== undefined) return known;
  let front: { t: State; way: XY[] }[] = [{ t: from, way: [] }];
  const seen = new Set<string>();
  while (front.length) {
    const next: typeof front = [];
    for (const { t, way } of front) {
      for (let y = HALL.y0; y <= HALL.y1; y++) for (let x = HALL.x0; x < HALL.pool; x++) {
        const u = hallTap(t, [x, y]);
        if (ringsMet(u)) { hall.set(key(start), [...way, [x, y]]); return [...way, [x, y]]; }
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

/** What can be done, with the copycat only caught if there really are taps that do it. */
const moves = (s: State): Move[] => can(s).filter((m) => m.kind !== 'carving' && (m.id !== 'copy' || hallTaps(s, HALL.enter)));

export interface Report { states: number; valley: number; stuck: string[]; best: Record<string, string[]>; first: Record<string, number>; lost: string[]; dimmed: string[]; misled: string[]; asked: number }

/**
 * Does what the trail says from every one of these states, by the game's own
 * walking, until there is nothing left to do. Each time it has to lead to
 * something that can be reached and done there and then, and never in a circle.
 */
export function follow(states: State[]): { misled: string[]; asked: number } {
  const misled = new Set<string>();
  const good = new Set<string>();
  for (let s of states) {
    const trip = new Set<string>();
    for (;;) {
      const id = `${sorted(s)}@${s.at}`;
      if (good.has(id)) break;
      if (trip.has(id)) { misled.add(`in a circle: ${id}`); break; }
      trip.add(id);
      const to = next(s);
      if (!to) { if (s.carvings.length < 8 || !s.flags.ladder || !s.flags.end) misled.add(`nowhere to go: ${id}`); break; }
      const near = closest(walkFrom(s), to);
      const m = step(s)!;
      if (near.off > 1.01) { misled.add(`${m.name} is out of reach: ${id}`); break; }
      // Led to the right side of a stone first, or straight to the thing itself.
      if (!same(to, m.what)) { s = { ...s, at: to }; continue; }
      const done = can(s).find((k) => k.name === m.name && (same(k.from, near.at) || m.kind !== 'cup'));
      if (!done) { misled.add(`${m.name} can't be done: ${id}`); break; }
      s = done.to;
    }
    for (const id of trip) good.add(id);
  }
  return { misled: [...misled], asked: good.size };
}

export function solve(): Report {
  const start = fresh();
  const id0 = sorted(start);
  const seen = new Map<string, { s: State; prev: string; by: string; n: number }>([[id0, { s: start, prev: '', by: '', n: 0 }]]);
  const back = new Map<string, string[]>();
  const queue = [id0];
  const beside: string[][] = PLACE_ORDER.flatMap((p) => PLACES[p].carvings).map(() => []);
  /** Where you can stand in each star's puddle with an empty lantern. */
  const under: string[][] = STARS.map(() => []);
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
    STARS.forEach((t, i) => { if (t.place === s.place && s.lantern === 0 && flood(s).has(key(t.at))) { first[`star in ${t.place}`] ??= n; under[i]!.push(id); } });
    const gift = s.flags.wheel ? 'wheel' : s.flags.root ? 'root' : 'neither';
    if (s.flags.seen) best[gift] ??= story(id);
    if (s.flags.end) { ends.push(id); best[`${gift}, to the top of the valley`] ??= story(id); }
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
  const dimmed = under.flatMap((these, n) => never(these).map((k) => `star in ${STARS[n]!.place}: ${k}`));
  const trail = follow([...seen.values()].map((v) => v.s));
  const valley = [...seen.values()].filter((v) => v.s.place === 'valley').length;
  return { ...trail, states: seen.size, valley, stuck: never(ends), best, first, lost, dimmed };
}

if (process.argv[1]?.endsWith('solve.ts')) {
  const r = solve();
  console.log(`${r.states} states, ${r.valley} of them in the valley, ${r.stuck.length} with no way on`);
  for (const s of r.stuck.slice(0, 8)) console.log('  stuck:', s);
  console.log(`${r.lost.length} from which a carving can no longer be reached`);
  for (const s of r.lost.slice(0, 8)) console.log('  lost:', s);
  console.log(`${r.dimmed.length} from which a star can no longer be reached`);
  for (const s of r.dimmed.slice(0, 8)) console.log('  dimmed:', s);
  console.log(`${r.misled.length} of ${r.asked} from which the trail leads to something that can't be done yet`);
  for (const s of r.misled.slice(0, 8)) console.log('  misled:', s);
  if (r.stuck.length || r.lost.length || r.dimmed.length || r.misled.length) process.exitCode = 1;
  for (const [k, v] of Object.entries(r.best)) console.log(`\nshortest with the ${k} (${v.length} moves):\n  ${v.join('\n  ')}`);
  console.log('\nfirst possible after this many moves:', r.first);
  const s: State = { ...fresh(), place: 'underroot' };
  for (const x of [5, 6, 7]) console.log(`taps to bring the copycat over, coming in at ${x}:`, hallTaps(s, [x, HALL.y0])?.map(String).join(' / '));
}
