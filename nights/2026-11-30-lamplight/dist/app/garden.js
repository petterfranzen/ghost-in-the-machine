const DIRS = [
    [0, 1], [0, -1], [1, 0], [-1, 0],
];
export function keyOf(row, col) {
    return `${row},${col}`;
}
export function coordOf(key) {
    const parts = key.split(",");
    return [Number(parts[0]), Number(parts[1])];
}
function parseCell(ch) {
    if (ch >= "0" && ch <= "4")
        return { kind: "stone", number: ch.charCodeAt(0) - 48 };
    if (ch === "#")
        return { kind: "stone", number: null };
    return { kind: "path", number: null };
}
export function parseGrid(rows) {
    return rows.map((row) => Array.from(row, parseCell));
}
export function cellAt(grid, row, col) {
    if (row < 0 || col < 0)
        return null;
    const line = grid[row];
    if (line === undefined)
        return null;
    return line[col] ?? null;
}
export function pathKeys(grid) {
    const keys = [];
    grid.forEach((line, r) => line.forEach((cell, c) => {
        if (cell.kind === "path")
            keys.push(keyOf(r, c));
    }));
    return keys;
}
/** Every cell one lantern reaches: itself plus its row and column until a stone. */
export function rays(grid, row, col) {
    const cells = [[row, col]];
    for (const [dr, dc] of DIRS) {
        let r = row + dr;
        let c = col + dc;
        while (cellAt(grid, r, c)?.kind === "path") {
            cells.push([r, c]);
            r += dr;
            c += dc;
        }
    }
    return cells;
}
export function litMap(grid, lamps) {
    const lit = grid.map((line) => line.map(() => false));
    for (const key of lamps) {
        const [r, c] = coordOf(key);
        for (const [rr, cc] of rays(grid, r, c))
            lit[rr][cc] = true;
    }
    return lit;
}
/** Lanterns that can see another lantern along an open path. */
export function facingLamps(grid, lamps) {
    const bad = new Set();
    for (const key of lamps) {
        const [r, c] = coordOf(key);
        for (const [rr, cc] of rays(grid, r, c)) {
            const other = keyOf(rr, cc);
            if (other !== key && lamps.has(other))
                bad.add(key);
        }
    }
    return bad;
}
export function adjacentLamps(lamps, row, col) {
    let count = 0;
    for (const [dr, dc] of DIRS) {
        if (lamps.has(keyOf(row + dr, col + dc)))
            count += 1;
    }
    return count;
}
function carvedOk(grid, lamps, row, col) {
    const cell = cellAt(grid, row, col);
    if (cell === null || cell.kind !== "stone" || cell.number === null)
        return true;
    return adjacentLamps(lamps, row, col) === cell.number;
}
export function numbersMet(grid, lamps) {
    return grid.every((line, r) => line.every((_, c) => carvedOk(grid, lamps, r, c)));
}
export function isSolved(grid, lamps) {
    if (facingLamps(grid, lamps).size > 0)
        return false;
    if (!numbersMet(grid, lamps))
        return false;
    const lit = litMap(grid, lamps);
    return pathKeys(grid).every((key) => {
        const [r, c] = coordOf(key);
        return lit[r][c];
    });
}
export function litCount(grid, lamps) {
    const lit = litMap(grid, lamps);
    return pathKeys(grid).filter((key) => {
        const [r, c] = coordOf(key);
        return lit[r][c];
    }).length;
}
export function pathCount(level) {
    return pathKeys(parseGrid(level.grid)).length;
}
