export function mulberry32(seed) {
    let a = seed >>> 0;
    return function next() {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}
export function between(rng, lo, hi) {
    return lo + (hi - lo) * rng();
}
export function pick(rng, items) {
    return items[Math.min(items.length - 1, Math.floor(rng() * items.length))];
}
export function shuffle(rng, items) {
    for (let i = items.length - 1; i > 0; i -= 1) {
        const j = Math.floor(rng() * (i + 1));
        const tmp = items[i];
        items[i] = items[j];
        items[j] = tmp;
    }
    return items;
}
export function clampN(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
}
