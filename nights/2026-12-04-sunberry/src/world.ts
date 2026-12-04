import type { CreatureKind, CreatureSpec, Dir, Point } from './types.js';

export const MAX_TILE = 112;
export const MIN_TILE = 16;
export const BOARD_PAD = 8;
export const HUD_TOP = 96;
export const HUD_BOTTOM = 168;

export const HEARTS = 5;
export const HEAL_EVERY = 3;

export const DIRS: Record<Dir, Point> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

export const DIR_LIST: Dir[] = ['up', 'down', 'left', 'right'];

export const OPPOSITE: Record<Dir, Dir> = {
  up: 'down',
  down: 'up',
  left: 'right',
  right: 'left',
};

export const CREATURES: Record<CreatureKind, CreatureSpec> = {
  beetle: {
    name: 'Beetle',
    ai: 'chase',
    hp: 2,
    damage: 1,
    sight: 6,
    friendly: false,
    blurb: 'Waddles after you once it spots you. Bump it twice to send it off.',
  },
  bee: {
    name: 'Bee',
    ai: 'patrol',
    hp: 1,
    damage: 1,
    sight: 0,
    friendly: false,
    blurb: 'Keeps to its line, up and down the hedge. Step around it or knock it off course.',
  },
  ladybird: {
    name: 'Ladybird',
    ai: 'wander',
    hp: 1,
    damage: 0,
    sight: 0,
    friendly: true,
    blurb: 'A harmless wanderer. Bump it and it flutters off, leaving a dew-drop behind.',
  },
  thorn: {
    name: 'Thorn',
    ai: 'still',
    hp: 999,
    damage: 1,
    sight: 0,
    friendly: false,
    blurb: 'Rooted and sharp. It never moves; walk into it and you lose a heart.',
  },
};
