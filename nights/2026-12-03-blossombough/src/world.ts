// Fixed logical world; the canvas scales to fit it, so a seeded bough is
// identical on a phone and a desktop.
export const WORLD = { w: 400, h: 720 } as const;

export const GRAVITY = 1180;
export const MOTE_R = 5.5;
export const LAUNCH_SPEED = 545;
export const LAUNCHER = { x: 200, y: 120 } as const;
export const BLOSSOM_R = 13;
export const LEAF_R = 8.5;
export const MAX_ANGLE = 1.28 as const;
export const WIND_MAX = 92;
export const WIND_PERIOD = 12;

export const PETAL_OPEN_GAIN = 7;
export const GOLDEN_WAKE_GAIN = 15;
export const WHITE_REVEAL_GAIN = 10;
export const METER_FULL = 100;
export const START_POLLEN = 8;
export const GUST_BOUNCES = 5;
export const MOTE_REST_SPEED = 26;
export const MOTE_MAX_AGE = 8.5;
export const SUBSTEP = 1 / 180;
