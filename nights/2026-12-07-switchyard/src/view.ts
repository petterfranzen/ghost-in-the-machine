// Where the board is drawn. The rules stay in one frame of reference — portrait
// yard pixels, 420 wide by 660 tall — and only drawing and tapping turn the
// board. `place` transposes a point (never rotates or mirrors the canvas, so the
// one hard shadow keeps falling down and to the right).

import type { Vec } from './types.ts';

/** One square of the yard, in rule pixels. */
export const TILE = 60;
/** A margin on every side of the logical canvas, so cranes and the shed do not clip. */
export const BLEED = 16;

/** Portrait rule coordinates for the screen. Landscape is a transpose. */
export const place = (v: Vec, wide: boolean): Vec => (wide ? { x: v.y, y: v.x } : v);

/**
 * When the board lies on its side: on a wide window that is not taller than it
 * is wide, and on a phone held sideways. styles.css turns the page on the same words.
 */
export const WIDE = '(min-width: 900px) and (min-aspect-ratio: 6/5), (min-aspect-ratio: 3/2) and (max-height: 560px)';

export const isWide = (): boolean => window.matchMedia(WIDE).matches;

interface Bend {
  s: Vec;
  e: Vec;
}

/** Rounds one corner of the route, `t` running 0..1 along the quadratic. */
function corner(route: Vec[], k: number, r: number, t: number): Vec {
  const o = route[k - 1];
  const q = route[k];
  const n = route[k + 1];
  const l0 = Math.hypot(q.x - o.x, q.y - o.y);
  const l1 = Math.hypot(n.x - q.x, n.y - q.y);
  const bend: Bend = {
    s: { x: q.x - ((q.x - o.x) / l0) * r, y: q.y - ((q.y - o.y) / l0) * r },
    e: { x: q.x + ((n.x - q.x) / l1) * r, y: q.y + ((n.y - q.y) / l1) * r },
  };
  const m = 1 - t;
  return {
    x: m * m * bend.s.x + 2 * m * t * q.x + t * t * bend.e.x,
    y: m * m * bend.s.y + 2 * m * t * q.y + t * t * bend.e.y,
  };
}

/**
 * The point `dist` tiles along the route, with every corner rounded by a
 * half-tile quadratic. The track and the wagons both call this, so a wagon
 * always sits square on the rails it is drawn over.
 */
export function railPoint(route: Vec[], dist: number, r = 0.5): Vec {
  const radius = r * TILE;
  let left = dist * TILE;
  for (let i = 1; i < route.length; i += 1) {
    const a = route[i - 1];
    const b = route[i];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    if (left <= len || i === route.length - 1) {
      if (i > 1 && left < radius) return corner(route, i - 1, radius, 0.5 + left / (2 * radius));
      if (i < route.length - 1 && left > len - radius) return corner(route, i, radius, (left - (len - radius)) / (2 * radius));
      const d = Math.min(left, len);
      return { x: a.x + ((b.x - a.x) / len) * d, y: a.y + ((b.y - a.y) / len) * d };
    }
    left -= len;
  }
  return { ...route[route.length - 1] };
}
