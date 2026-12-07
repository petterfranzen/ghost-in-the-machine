// A tiny seeded generator, so every run with the same seed plays the same and
// the balance simulator can replay runs deterministically.

export type Rng = () => number;

/** A string to a 32-bit seed, then mulberry32. */
export function makeRng(seed: string): Rng {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let a = h >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pick one item from a list. */
export const pick = <T>(rng: Rng, items: T[]): T => items[Math.floor(rng() * items.length) % items.length];
