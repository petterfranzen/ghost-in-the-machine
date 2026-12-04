import { buildFloor } from './floor.js';
import { HEARTS, HEAL_EVERY } from './world.js';
import { mulberry32 } from './rng.js';
export const berriesOn = (floor) => floor.items.filter((i) => i.kind === 'berry').length;
export function newRun(seed) {
    const floor = buildFloor(seed, 1);
    return {
        seed,
        depth: 1,
        hearts: HEARTS,
        maxHearts: HEARTS,
        player: { ...floor.entry },
        floor,
        turn: 0,
        collected: 0,
        goal: berriesOn(floor),
        gateOpen: false,
        over: false,
        endedDepth: 0,
        message: 'Gather every sun-berry, then step through the gap in the hedge.',
        peek: false,
        facing: 'down',
        rng: mulberry32((seed * 2654435761) >>> 0),
    };
}
export function descend(game) {
    game.depth += 1;
    game.floor = buildFloor(game.seed, game.depth);
    game.player = { ...game.floor.entry };
    game.collected = 0;
    game.goal = berriesOn(game.floor);
    game.gateOpen = false;
    game.message = 'Deeper in. The hedge grows thicker.';
    if (game.depth % HEAL_EVERY === 0)
        game.hearts = Math.min(game.maxHearts, game.hearts + 1);
}
export function damage(game, n) {
    if (n <= 0 || game.over)
        return;
    game.hearts -= n;
    if (game.hearts <= 0) {
        game.hearts = 0;
        game.over = true;
        game.endedDepth = game.depth;
        game.message = 'The hedge closed over you.';
    }
}
// Take whatever sits under the player. Returns a word for the sound of it.
export function pickUp(game) {
    const { floor, player } = game;
    const here = floor.items.find((i) => i.x === player.x && i.y === player.y);
    if (!here)
        return null;
    floor.items = floor.items.filter((i) => i.id !== here.id);
    return apply(game, here.kind);
}
function apply(game, kind) {
    if (kind === 'berry') {
        game.collected += 1;
        game.message = game.collected >= game.goal
            ? 'Every sun-berry gathered — the gap in the hedge is open.'
            : `Sun-berry ${game.collected} of ${game.goal}.`;
    }
    else if (kind === 'dew') {
        game.hearts = Math.min(game.maxHearts, game.hearts + 1);
        game.message = 'A dew-drop: a little heart back.';
    }
    else {
        game.floor.creatures = game.floor.creatures.filter((c) => c.hp > 500 || c.kind === 'ladybird');
        game.message = 'A sunstone bursts — the beetles and bees scurry away.';
    }
    return kind;
}
