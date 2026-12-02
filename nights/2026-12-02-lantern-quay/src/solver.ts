import { isSolved, slidesFrom, stateKey, withMove } from "./board.js";
import type { Boat, Parsed } from "./types.js";

/** The fewest slides from a board, or `null` when the quay cannot be cleared. */
export interface Solution {
  readonly moves: number | null;
  readonly nodes: number;
}

interface Expansion {
  readonly parsed: Parsed;
  readonly seen: Set<string>;
  next: Boat[][];
}

const NODE_LIMIT = 60000;

/** Breadth-first search over boards: one layer is one slide, so depth = fewest slides. */
export function solve(parsed: Parsed, start: readonly Boat[]): Solution {
  if (isSolved(parsed, start)) return { moves: 0, nodes: 0 };
  const ctx: Expansion = { parsed, seen: new Set([stateKey(start)]), next: [] };
  let frontier: Boat[][] = [[...start]];
  for (let depth = 1; depth <= NODE_LIMIT && frontier.length > 0; depth += 1) {
    if (grow(ctx, frontier)) return { moves: depth, nodes: ctx.seen.size };
    frontier = ctx.next;
    ctx.next = [];
  }
  return { moves: null, nodes: ctx.seen.size };
}

function grow(ctx: Expansion, frontier: readonly Boat[][]): boolean {
  return frontier.some((board) => board.some((boat) => expandBoat(ctx, board, boat)));
}

function expandBoat(ctx: Expansion, board: readonly Boat[], boat: Boat): boolean {
  for (const slide of slidesFrom(ctx.parsed, board, boat.id)) {
    const moved = withMove(board, boat.id, slide.x, slide.y);
    if (isSolved(ctx.parsed, moved)) return true;
    const key = stateKey(moved);
    if (ctx.seen.has(key)) continue;
    ctx.seen.add(key);
    ctx.next.push(moved);
  }
  return false;
}
