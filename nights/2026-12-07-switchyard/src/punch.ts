// How things move when a machine works: the stroke of the machine, the knock a wagon
// takes, and what its health bar shows of it. Sums only, worked out from seconds; no
// rule reads any of it, and with reduced motion none of it is used.

import type { Hit, Mark } from './types.ts';

const smooth = (t: number): number => (t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t));

/** How far a machine draws back before a stroke, and how far it drives forward. */
export const COCKED = -3;
export const DRIVE = 8;

/**
 * Where a machine's moving part is, in units along its aim. It drives forward the
 * moment it fires, comes back, and draws back again just before it is ready.
 * `period` is the seconds from one stroke to the next, `left` what remains of them.
 */
export function stroke(left: number, period: number): number {
  if (left <= 0) return COCKED;
  const k = Math.min(1, period / 0.6);
  const since = Math.max(0, period - left);
  if (since < 0.05 * k) return COCKED + (DRIVE - COCKED) * (since / (0.05 * k));
  const back = DRIVE * (1 - smooth((since - 0.05 * k) / (0.2 * k)));
  return back + COCKED * smooth(1 - left / (0.2 * k));
}

/** How long a wagon goes on showing a knock. */
export const KNOCK = 0.34;

/** A knock: out at once, back past the middle, still. 1 at its furthest. */
export function knock(age: number): number {
  if (age < 0 || age >= KNOCK) return 0;
  if (age < 0.04) return age / 0.04;
  const t = age - 0.04;
  return Math.exp(-13 * t) * Math.cos(20 * t) * (1 - smooth((age - KNOCK + 0.08) / 0.08));
}

/** A weight coming down on something, or a bang under it: one way and back. */
export const press = (age: number): number => (age < 0 || age > 0.24 ? 0 : age < 0.04 ? age / 0.04 : 1 - smooth((age - 0.04) / 0.2));

/** The one blow each wagon shows: the strongest still going, so that a crowd of
 *  machines never shakes a wagon to pieces. */
export function knocks(marks: Mark[]): Map<number, { mark: Mark; hit: Hit }> {
  const best = new Map<number, { mark: Mark; hit: Hit; much: number }>();
  for (const mark of marks) {
    if (mark.age >= KNOCK) continue;
    for (const hit of mark.hits) {
      const much = (hit.glance ? 0.1 : 0.3 + hit.power) * (1 - mark.age / KNOCK);
      const was = best.get(hit.id);
      if (!was || much > was.much) best.set(hit.id, { mark, hit, much });
    }
  }
  return best;
}

/** What the health bar still shows of strength just lost, a moment later: it holds,
 *  then runs down to what is left. All shares of the whole. */
export interface Lost { from: number; held: number }
export function bleed(was: Lost, share: number, dt: number): Lost {
  if (share >= was.from) return { from: share, held: 0.2 };
  if (was.held > 0) return { from: was.from, held: was.held - dt };
  return { from: Math.max(share, was.from - (0.25 + 3 * (was.from - share)) * dt), held: 0 };
}

/** The hardest blow on a mark, and whether all of them slid off. */
export const hardest = (m: Mark): { power: number; glance: boolean; cracked: boolean } => ({
  power: m.hits.reduce((most, h) => Math.max(most, h.power), 0),
  glance: m.hits.length > 0 && m.hits.every((h) => h.glance),
  cracked: m.hits.some((h) => h.cracked),
});
