// Where there is something left to do, for the motes and moths that show the
// way without words. They only ever head for something that can be done now.

import { VALLEY_STEPS } from './places.ts';
import type { XY } from './places.ts';
import { closest, key, same, walkFrom } from './rules.ts';
import type { Flag, State } from './rules.ts';
import { flood, nameOf, plan } from './plan.ts';
import type { Move } from './plan.ts';

const STORY: Flag[] = ['shy', 'bait', 'orrel', 'weir', 'copy', 'barefoot', 'wheel', 'seen', 'end', 'ladder'];

/** What comes next, for every state that has been asked about or that lies on the way from one. */
const known = new Map<string, Move | null>();

/** The valley is long, so it is done a crossing at a time: in, over the brook, over the pond, up to the top. */
function valley(s: State): Move[] {
  if (s.place !== 'valley') return plan(s, (t) => t.place === 'valley');
  const over = (t: State, at: XY): boolean => !!t.flags.end || (t.place === 'valley' && flood(t).has(key(at)));
  const next = VALLEY_STEPS.find((at) => !over(s, at));
  return plan(s, (t) => (next ? over(t, next) : !!t.flags.end));
}

/** The next thing to do from here, on the shortest way to whatever comes next. */
export function step(s: State): Move | null {
  const flag = STORY.find((f) => !(f === 'wheel' ? s.flags.wheel || s.flags.root : s.flags[f]));
  if (!flag && s.carvings.length === 8) return null;
  const id = nameOf(s, flood(s));
  if (known.has(id)) return known.get(id)!;
  const way = flag === 'end' ? valley(s) : flag ? plan(s, (t) => !!t.flags[flag]) : plan(s, (t) => t.carvings.length > s.carvings.length, true);
  known.set(id, way[0] ?? null);
  for (let i = 1; i < way.length; i++) known.set(nameOf(way[i - 1]!.to, flood(way[i - 1]!.to)), way[i]!);
  return way[0] ?? null;
}

/** Where to head for: the thing itself, or the right side of it if walking up to it would take you to the wrong one. */
export function next(s: State, shy?: XY): XY | null {
  const m = step(s);
  if (!m) return null;
  if (m.id === 'shy') return shy ?? m.what;
  if (m.kind !== 'cup') return m.what;
  const stand = closest(walkFrom(s), m.what).at;
  if (same(stand, m.from)) return m.what;
  const after = (at: XY): string => { const t = { ...m.to, at }; return nameOf(t, flood(t)); };
  return after(stand) === after(m.from) ? m.what : m.from;
}

/** How far from a carving the glimmer can show, after this many seconds of looking. */
export const glimmer = (seconds: number): number => Math.max(3, 10 - seconds * 0.08);
