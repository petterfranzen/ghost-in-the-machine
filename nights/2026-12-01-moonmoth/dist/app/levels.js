// Five skies, one new rule each. All geometry in level space (see types.ts).
export const SKIES = [
    {
        name: 'First Light',
        hint: 'Drag to drift, tap to flutter.',
        thermals: [{ x: 0.5, halfWidth: 0.20, y0: 0.02, y1: 0.62 }],
        leaves: [],
        breeze: 0,
        bat: null,
        branches: [],
    },
    {
        name: 'Warm Air',
        hint: 'Rest in the glow to rise.',
        thermals: [
            { x: 0.28, halfWidth: 0.16, y0: 0.05, y1: 0.52 },
            { x: 0.72, halfWidth: 0.16, y0: 0.42, y1: 0.92 },
        ],
        leaves: [
            { x: 0.6, y: 0.3, drift: 0.05, size: 1.0 },
            { x: 0.4, y: 0.55, drift: -0.04, size: 0.8 },
            { x: 0.62, y: 0.72, drift: 0.05, size: 0.9 },
        ],
        breeze: 0,
        bat: null,
        branches: [],
    },
    {
        name: 'Night Wind',
        hint: 'The breeze is drifting you.',
        thermals: [
            { x: 0.35, halfWidth: 0.15, y0: 0.05, y1: 0.62 },
            { x: 0.66, halfWidth: 0.15, y0: 0.38, y1: 0.92 },
        ],
        leaves: [
            { x: 0.5, y: 0.22, drift: 0.05, size: 0.9 },
            { x: 0.3, y: 0.44, drift: 0.05, size: 1.0 },
            { x: 0.7, y: 0.58, drift: 0.05, size: 0.8 },
            { x: 0.5, y: 0.78, drift: 0.05, size: 1.0 },
        ],
        breeze: 0.09,
        bat: null,
        branches: [],
    },
    {
        name: 'The Bat',
        hint: 'Keep still when the bat passes.',
        thermals: [
            { x: 0.30, halfWidth: 0.16, y0: 0.05, y1: 0.55 },
            { x: 0.70, halfWidth: 0.16, y0: 0.40, y1: 0.92 },
        ],
        leaves: [
            { x: 0.55, y: 0.28, drift: -0.04, size: 0.9 },
            { x: 0.5, y: 0.66, drift: 0.05, size: 1.0 },
        ],
        breeze: 0,
        bat: { y: 0.5, amplitude: 0.34, speed: 0.9 },
        branches: [],
    },
    {
        name: 'The Last Sky',
        hint: 'The last sky is narrow.',
        thermals: [
            { x: 0.5, halfWidth: 0.14, y0: 0.02, y1: 0.34 },
            { x: 0.62, halfWidth: 0.13, y0: 0.30, y1: 0.60 },
            { x: 0.72, halfWidth: 0.12, y0: 0.60, y1: 0.92 },
        ],
        leaves: [
            { x: 0.4, y: 0.24, drift: 0.05, size: 0.9 },
            { x: 0.6, y: 0.5, drift: -0.05, size: 1.0 },
            { x: 0.3, y: 0.62, drift: 0.05, size: 0.8 },
            { x: 0.55, y: 0.8, drift: -0.04, size: 1.0 },
        ],
        breeze: 0.06,
        bat: { y: 0.62, amplitude: 0.30, speed: 1.05 },
        branches: [
            { y: 0.34, gapStart: 0.38, gapEnd: 0.62 },
            { y: 0.72, gapStart: 0.20, gapEnd: 0.46 },
        ],
    },
];
export function skyAt(index) {
    return SKIES[Math.min(index, SKIES.length - 1)];
}
