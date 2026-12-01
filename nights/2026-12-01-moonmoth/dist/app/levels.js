// Five skies, one new rule each. All geometry in level space (see types.ts).
// The warm columns are the lift: a moth outside one sinks to the ground, so a
// sky asks the player to steer into the warm air and stay there, past the
// breeze, the bat or the narrow gaps. No column overlaps the start point, so
// the moth never rises on its own.
export const SKIES = [
    {
        name: 'First Light',
        hint: 'Drag into the warm air and ride it up.',
        thermals: [
            { x: 0.30, halfWidth: 0.14, y0: 0.03, y1: 0.52 },
            { x: 0.64, halfWidth: 0.14, y0: 0.44, y1: 0.97 },
        ],
        leaves: [
            { x: 0.5, y: 0.35, drift: 0.05, size: 0.9 },
            { x: 0.5, y: 0.68, drift: -0.05, size: 0.8 },
        ],
        breeze: 0.03,
        bat: null,
        branches: [],
    },
    {
        name: 'Warm Air',
        hint: 'Warm air rises in columns: move between them.',
        thermals: [
            { x: 0.28, halfWidth: 0.13, y0: 0.03, y1: 0.46 },
            { x: 0.66, halfWidth: 0.13, y0: 0.38, y1: 0.72 },
            { x: 0.36, halfWidth: 0.12, y0: 0.64, y1: 0.97 },
        ],
        leaves: [
            { x: 0.5, y: 0.30, drift: 0.05, size: 0.9 },
            { x: 0.5, y: 0.56, drift: -0.05, size: 1.0 },
            { x: 0.62, y: 0.82, drift: 0.05, size: 0.8 },
        ],
        breeze: 0.05,
        bat: null,
        branches: [],
    },
    {
        name: 'Night Wind',
        hint: 'The breeze drifts you: steer against it.',
        thermals: [
            { x: 0.30, halfWidth: 0.12, y0: 0.03, y1: 0.48 },
            { x: 0.64, halfWidth: 0.12, y0: 0.40, y1: 0.72 },
            { x: 0.34, halfWidth: 0.11, y0: 0.64, y1: 0.97 },
        ],
        leaves: [
            { x: 0.5, y: 0.24, drift: 0.06, size: 0.9 },
            { x: 0.5, y: 0.52, drift: 0.06, size: 1.0 },
            { x: 0.5, y: 0.80, drift: 0.06, size: 0.9 },
        ],
        breeze: 0.18,
        bat: null,
        branches: [],
    },
    {
        name: 'The Bat',
        hint: 'Keep still when the bat passes.',
        thermals: [
            { x: 0.30, halfWidth: 0.13, y0: 0.03, y1: 0.62 },
            { x: 0.66, halfWidth: 0.13, y0: 0.56, y1: 0.97 },
        ],
        leaves: [
            { x: 0.5, y: 0.30, drift: -0.05, size: 0.9 },
            { x: 0.5, y: 0.74, drift: 0.05, size: 1.0 },
        ],
        breeze: 0.05,
        bat: { y: 0.62, amplitude: 0.30, speed: 2.0 },
        branches: [],
    },
    {
        name: 'The Last Sky',
        hint: 'The last sky is narrow.',
        thermals: [
            { x: 0.34, halfWidth: 0.12, y0: 0.03, y1: 0.36 },
            { x: 0.62, halfWidth: 0.12, y0: 0.32, y1: 0.62 },
            { x: 0.44, halfWidth: 0.12, y0: 0.60, y1: 0.97 },
        ],
        leaves: [
            { x: 0.4, y: 0.24, drift: 0.05, size: 0.9 },
            { x: 0.6, y: 0.50, drift: -0.05, size: 1.0 },
            { x: 0.3, y: 0.66, drift: 0.05, size: 0.8 },
            { x: 0.55, y: 0.82, drift: -0.04, size: 1.0 },
        ],
        breeze: 0.10,
        bat: { y: 0.60, amplitude: 0.30, speed: 1.05 },
        branches: [
            { y: 0.36, gapStart: 0.30, gapEnd: 0.52 },
            { y: 0.74, gapStart: 0.34, gapEnd: 0.56 },
        ],
    },
];
export function skyAt(index) {
    return SKIES[Math.min(index, SKIES.length - 1)];
}
