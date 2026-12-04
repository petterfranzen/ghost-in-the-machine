import type { Creature, Dir, Floor, Game } from './types.js';
import { CREATURES, DIRS, DIR_LIST, OPPOSITE } from './world.js';
import { FLOOR, index } from './maze.js';
import { shuffle } from './rng.js';
import { damage } from './state.js';

const at = (floor: Floor, x: number, y: number): number => floor.tiles[index(floor.w, x, y)];

export const walkable = (floor: Floor, x: number, y: number): boolean =>
  x >= 0 && y >= 0 && x < floor.w && y < floor.h && at(floor, x, y) === FLOOR;

const occupied = (floor: Floor, me: Creature, x: number, y: number): boolean =>
  floor.creatures.some((o) => o !== me && o.x === x && o.y === y);

const blocked = (floor: Floor, me: Creature, x: number, y: number): boolean =>
  !walkable(floor, x, y) || occupied(floor, me, x, y);

// Move one creature one step, or bite the player if that step is onto them.
export function step(game: Game, c: Creature, dir: Dir): boolean {
  const nx = c.x + DIRS[dir].x;
  const ny = c.y + DIRS[dir].y;
  if (blocked(game.floor, c, nx, ny)) return false;
  if (nx === game.player.x && ny === game.player.y) {
    damage(game, CREATURES[c.kind].damage);
    return true;
  }
  c.x = nx;
  c.y = ny;
  c.dir = dir;
  return true;
}

const distTo = (c: Creature, game: Game): number =>
  Math.abs(c.x - game.player.x) + Math.abs(c.y - game.player.y);

function chase(game: Game, c: Creature): void {
  if (distTo(c, game) > CREATURES[c.kind].sight) return;
  const dirs = [...DIR_LIST].sort((a, b) => after(game, c, a) - after(game, c, b));
  for (const dir of dirs) if (step(game, c, dir)) return;
}

const after = (game: Game, c: Creature, dir: Dir): number =>
  Math.abs(c.x + DIRS[dir].x - game.player.x) + Math.abs(c.y + DIRS[dir].y - game.player.y);

function patrol(game: Game, c: Creature): void {
  if (step(game, c, c.dir)) return;
  c.dir = OPPOSITE[c.dir];
  step(game, c, c.dir);
}

function wander(game: Game, c: Creature): void {
  for (const dir of shuffle(game.rng, DIR_LIST.slice())) if (step(game, c, dir)) return;
}

const BEHAVIOUR: Record<string, (game: Game, c: Creature) => void> = {
  chase,
  patrol,
  wander,
};

export function creatureTurn(game: Game): void {
  for (const c of [...game.floor.creatures]) {
    if (game.over) return;
    BEHAVIOUR[CREATURES[c.kind].ai]?.(game, c);
  }
}
