// Small deterministic helpers: a seeded PRNG and 2-D value noise.
// Everything in a course must be reproducible from its seed, so a player can
// share a course number and a simulator can fly the very same hills.

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const smooth = (t: number): number => t * t * (3 - 2 * t);

function hash2i(ix: number, iz: number, seed: number): number {
  let h = Math.imul(ix, 374761393) ^ Math.imul(iz, 668265263) ^ Math.imul(seed, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// Value noise on the integer lattice, smooth-stepped between corners.
export function noise2(x: number, z: number, seed: number): number {
  const x0 = Math.floor(x);
  const z0 = Math.floor(z);
  const fx = smooth(x - x0);
  const fz = smooth(z - z0);
  const a = hash2i(x0, z0, seed);
  const b = hash2i(x0 + 1, z0, seed);
  const c = hash2i(x0, z0 + 1, seed);
  const d = hash2i(x0 + 1, z0 + 1, seed);
  return (a * (1 - fx) + b * fx) * (1 - fz) + (c * (1 - fx) + d * fx) * fz;
}

export function fbm(x: number, z: number, seed: number, octaves = 4): number {
  let value = 0;
  let amp = 1;
  let freq = 1;
  let total = 0;
  for (let i = 0; i < octaves; i += 1) {
    value += amp * noise2(x * freq, z * freq, seed + i * 101);
    total += amp;
    amp *= 0.5;
    freq *= 2;
  }
  return value / total;
}
