// Where there is something left to do, for the motes and moths that show the
// way without words. Nothing here is told to the player outright.

import { HALL, PLACES, PLACE_ORDER } from './places.ts';
import type { PlaceId, XY } from './places.ts';
import { BAITED, WEIR, closest, isLit, key, walkFrom } from './rules.ts';
import type { State } from './rules.ts';

/** The way out of this place that leads to another one, by a road that is open if there is one. */
export function wayTo(s: State, to: PlaceId): XY {
  const ways = PLACES[s.place].ways;
  const straight = ways.find((v) => v.to === to)!;
  const w = walkFrom(s);
  if (w.cost.has(key(straight.at))) return straight.at;
  return (ways.find((v) => w.cost.has(key(v.at))) ?? straight).at;
}

/** Lights you have put down and could pick up: in this place, or on the way to it. */
function lightsBack(s: State): XY[] {
  for (const id of [s.place, ...PLACE_ORDER.filter((k) => k !== s.place)]) {
    const c = PLACES[id].cups.find((k) => isLit(s, k.id) && !k.gift && k.id !== 'Z');
    if (c) return [id === s.place ? c.at : wayTo(s, id)];
  }
  return [];
}

/** What the walk could go on with, as places to head for in the place you are in. */
export function next(s: State, shy: XY = [11, 28]): XY[] {
  const f = s.flags;
  const at = (id: PlaceId, xy: XY): XY => (s.place === id ? xy : wayTo(s, id));
  if (!f.shy) return [at('clearing', shy)];
  if (!f.bait) return [at('clearing', isLit(s, 'A') ? BAITED : [15, 24])];
  if (!f.orrel) return s.lantern ? [at('clearing', [11, 14])] : lightsBack(s);
  if (!f.weir) {
    if (s.place !== 'mill') return s.lantern ? [wayTo(s, 'mill')] : lightsBack(s);
    // The ford is dry with the light in, and the weir is dry with it out.
    if (closest(walkFrom(s), WEIR).off <= 1.01) return [WEIR];
    return s.lantern || isLit(s, 'C') ? [[11, 11]] : lightsBack(s);
  }
  if (!f.copy) {
    if (s.place === 'mill') {
      if (closest(walkFrom(s), [7, 30]).off < 0.1) return [[7, 30]];
      if (!s.lantern) return lightsBack(s);
      return closest(walkFrom(s), [17, 24]).off <= 1.01 ? [[17, 24]] : [[11, 11]];
    }
    if (s.place !== 'underroot') return s.lantern ? [wayTo(s, 'mill')] : lightsBack(s);
    if (closest(walkFrom(s), HALL.enter).off <= 1.01) return [HALL.rings.you];
    if (s.lantern) return [[18, 14]];
    return isLit(s, 'I') ? [[13, 14]] : lightsBack(s);
  }
  if (!f.barefoot) return [at('underroot', [7, 14])];
  if (!f.wheel && !f.root) return s.lantern ? [at('mill', [9, 8]), at('underroot', [5, 13])] : lightsBack(s);
  if (!f.seen) return s.lantern < 3 && lightsBack(s).length ? lightsBack(s) : [at('clearing', [9, 2])];
  if (!f.ladder) return [at('clearing', [18, 3])];
  return carving(s);
}

/** The closest carving still to be found here, or else the way to a place that has one. */
export function carving(s: State): XY[] {
  const left = PLACES[s.place].carvings.filter((c) => !s.carvings.includes(c.id));
  if (left.length) {
    const far = (a: XY): number => Math.hypot(a[0] - s.at[0], a[1] - s.at[1]);
    return [left.map((c) => c.at).sort((a, b) => far(a) - far(b))[0]!];
  }
  const id = PLACE_ORDER.find((k) => PLACES[k].carvings.some((c) => !s.carvings.includes(c.id)));
  return id ? [wayTo(s, id)] : [];
}

/** How far from a carving the glimmer can show, after this many seconds of looking. */
export const glimmer = (seconds: number): number => Math.max(3, 10 - seconds * 0.08);

