import type { Creature, Dir, Game } from './types.js';
import { CREATURES, DIRS } from './world.js';
import { damage, pickUp } from './state.js';
import { creatureTurn, walkable } from './ai.js';

export type Outcome = 'wall' | 'moved' | 'attack' | 'thorn' | 'flutter' | 'gate';

export const creatureAt = (game: Game, x: number, y: number): Creature | undefined =>
  game.floor.creatures.find((c) => c.x === x && c.y === y);

export function tryMove(game: Game, dir: Dir): Outcome {
  if (game.over) return 'wall';
  game.facing = dir;
  const nx = game.player.x + DIRS[dir].x;
  const ny = game.player.y + DIRS[dir].y;
  if (!walkable(game.floor, nx, ny)) return 'wall';
  const foe = creatureAt(game, nx, ny);
  return foe ? engage(game, foe) : walk(game, nx, ny);
}

function engage(game: Game, c: Creature): Outcome {
  const spec = CREATURES[c.kind];
  if (spec.ai === 'still') {
    damage(game, spec.damage);
    return 'thorn';
  }
  if (spec.friendly) return flutter(game, c);
  c.hp -= 1;
  const name = spec.name.toLowerCase();
  if (c.hp <= 0) {
    game.floor.creatures = game.floor.creatures.filter((o) => o.id !== c.id);
    game.message = `You send the ${name} off through the hedge.`;
  } else {
    game.message = `You bump the ${name}. It turns, stung.`;
  }
  return 'attack';
}

function flutter(game: Game, c: Creature): Outcome {
  game.floor.creatures = game.floor.creatures.filter((o) => o.id !== c.id);
  const free = !game.floor.items.some((i) => i.x === c.x && i.y === c.y);
  if (free) game.floor.items.push({ id: 900 + c.id, kind: 'dew', x: c.x, y: c.y });
  game.message = 'The ladybird flutters off, leaving a dew-drop.';
  return 'flutter';
}

function walk(game: Game, nx: number, ny: number): Outcome {
  game.player.x = nx;
  game.player.y = ny;
  const gate = game.floor.gate;
  if (nx === gate.x && ny === gate.y) return gateOutcome(game);
  if (!pickUp(game)) game.message = '';
  return 'moved';
}

function gateOutcome(game: Game): Outcome {
  if (game.gateOpen) return 'gate';
  game.message = 'The gap in the hedge is shut. Gather every sun-berry first.';
  return 'moved';
}

// Finish a turn: the hedge folk move, then the gate may open.
export function finishTurn(game: Game): void {
  game.turn += 1;
  creatureTurn(game);
  if (!game.over && !game.gateOpen && game.collected >= game.goal) {
    game.gateOpen = true;
    game.message = 'The last sun-berry wakes the hedge — a gap opens. Step through.';
  }
}
