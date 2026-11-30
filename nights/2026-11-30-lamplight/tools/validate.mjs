// Lamplight smoke check: every garden has a known-good solution that obeys
// every rule, no garden starts already lit, and an independent solver still
// finds a solution from scratch. Run from build.sh so a broken garden fails
// the build rather than the review.
import { LEVELS } from "../dist/app/levels.js";
import { isSolved, parseGrid, pathKeys } from "../dist/app/garden.js";
import { solve } from "../dist/app/solver.js";

const CHARS = /^[.#0-4]+$/;
let failures = 0;

function fail(message) {
  failures += 1;
  console.error(`FAIL  ${message}`);
}

function checkShape(level, label) {
  const widths = new Set(level.grid.map((row) => row.length));
  if (widths.size !== 1) fail(`${label}: rows are not all the same width`);
  if (!level.grid.every((row) => CHARS.test(row))) fail(`${label}: has a character outside . # 0-4`);
}

function checkStored(level, label, grid) {
  if (level.solution.length === 0) return fail(`${label}: has no stored solution`);
  if (!isSolved(grid, new Set(level.solution))) fail(`${label}: its stored solution breaks a rule`);
}

function checkFresh(level, label, grid) {
  if (isSolved(grid, new Set())) fail(`${label}: starts already lit`);
  const found = solve(grid);
  if (found.solution === null) fail(`${label}: the solver found no solution in ${found.nodes} nodes`);
  else console.log(`ok    ${label}: solvable in ${found.solution.length} lanterns (${found.nodes} nodes)`);
}

function checkLevel(level, index) {
  const label = `garden ${index + 1} ${level.name}`;
  checkShape(level, label);
  const grid = parseGrid(level.grid);
  if (pathKeys(grid).length < 3) fail(`${label}: has almost no paths`);
  if (level.hint.length === 0) fail(`${label}: has no hint`);
  checkStored(level, label, grid);
  checkFresh(level, label, grid);
}

if (LEVELS.length < 5) fail(`only ${LEVELS.length} gardens; the night wants at least five`);
LEVELS.forEach(checkLevel);

if (failures) {
  console.error(`\n${failures} garden(s) unusable`);
  process.exit(1);
}
console.log(`\nAll ${LEVELS.length} gardens are solvable and rule-clean.`);
