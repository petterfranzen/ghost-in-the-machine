export const BLACK = { r: 0, g: 0, b: 0 };
export const MEASURE = 0.3; // one tap's pour, in each channel
export const DEEP = 3; // a held jar pours this many measures
export const TOLERANCE = 0.06; // how close counts as a match
export const SPREAD = 0.6; // a distance that reads as "nothing like it"
function clamp01(value) {
    if (value < 0)
        return 0;
    if (value > 1)
        return 1;
    return value;
}
export function pour(water, colour, measures = 1) {
    const amount = MEASURE * measures;
    return {
        r: clamp01(water.r + colour.r * amount),
        g: clamp01(water.g + colour.g * amount),
        b: clamp01(water.b + colour.b * amount),
    };
}
export function blend(parts) {
    return parts.reduce((water, part) => pour(water, part.colour, part.measures), BLACK);
}
export function distance(a, b) {
    const dr = a.r - b.r;
    const dg = a.g - b.g;
    const db = a.b - b.b;
    return Math.sqrt(dr * dr + dg * dg + db * db);
}
export function closeness(water, target) {
    return clamp01(1 - distance(water, target) / SPREAD);
}
export function matches(water, target) {
    return distance(water, target) <= TOLERANCE;
}
export function toCss(colour, alpha = 1) {
    const r = Math.round(clamp01(colour.r) * 255);
    const g = Math.round(clamp01(colour.g) * 255);
    const b = Math.round(clamp01(colour.b) * 255);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
export function lift(colour, floor) {
    return {
        r: clamp01(floor + colour.r * (1 - floor)),
        g: clamp01(floor + colour.g * (1 - floor)),
        b: clamp01(floor + colour.b * (1 - floor)),
    };
}
