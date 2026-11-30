import { adjacentLamps, cellAt, coordOf, keyOf, numbersMet, pathKeys, rays } from "./garden.js";
import type { Cell } from "./types.js";

const DIRS: ReadonlyArray<readonly [number, number]> = [[0, 1], [0, -1], [1, 0], [-1, 0]];

export interface SolveResult {
  solution: string[] | null;
  nodes: number;
}

function faces(grid: Cell[][], lamps: ReadonlySet<string>, row: number, col: number): boolean {
  return rays(grid, row, col).some(([r, c]) => keyOf(r, c) !== keyOf(row, col) && lamps.has(keyOf(r, c)));
}

function exceedsCarved(grid: Cell[][], lamps: ReadonlySet<string>, row: number, col: number): boolean {
  const find = ([dr, dc]: readonly [number, number]): boolean => {
    const cell = cellAt(grid, row + dr, col + dc);
    if (cell === null || cell.kind !== "stone" || cell.number === null) return false;
    return adjacentLamps(lamps, row + dr, col + dc) + 1 > cell.number;
  };
  return DIRS.some(find);
}

/**
 * Place lanterns until every path is lit. The first unlit cell must be reached
 * by a lantern somewhere in its own row/column segment, so that segment is the
 * candidate set; facing pairs and over-full carved stones prune the search.
 */
export function solve(grid: Cell[][], cap = 400000): SolveResult {
  const lamps = new Set<string>();
  let nodes = 0;

  const search = (): boolean => {
    nodes += 1;
    if (nodes > cap) return false;
    const unlit = pathKeys(grid).find((key) => {
      const [r, c] = coordOf(key);
      return !lamps.has(key) && !rays(grid, r, c).some(([lr, lc]) => lamps.has(keyOf(lr, lc)));
    });
    if (unlit === undefined) return numbersMet(grid, lamps);
    const [r, c] = coordOf(unlit);
    for (const [pr, pc] of rays(grid, r, c)) {
      const key = keyOf(pr, pc);
      if (lamps.has(key) || faces(grid, lamps, pr, pc) || exceedsCarved(grid, lamps, pr, pc)) continue;
      lamps.add(key);
      if (search()) return true;
      lamps.delete(key);
      if (nodes > cap) return false;
    }
    return false;
  };

  const found = search();
  return { solution: found ? [...lamps] : null, nodes };
}
