export function mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}
export const int = (rng, n) => Math.floor(rng() * n);
export function shuffle(rng, arr) {
    for (let i = arr.length - 1; i > 0; i -= 1) {
        const j = int(rng, i + 1);
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
}
export const pick = (rng, arr) => arr[int(rng, arr.length)];
