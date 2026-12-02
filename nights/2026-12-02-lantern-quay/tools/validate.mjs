// Lantern Quay smoke check: every quay parses, none starts already open, and an
// independent breadth-first solver still finds a way out from scratch. Run from
// build.sh so a broken quay fails the build rather than the review.
import { LEVELS } from "../dist/app/levels.js";
import { isSolved, parse, slidesFrom } from "../dist/app/board.js";
import { solve } from "../dist/app/solver.js";

const CHARS = /^[.#A-Za-z]+$/;
let failures = 0;

function fail(message) {
  failures += 1;
  console.error(`FAIL  ${message}`);
}

function checkShape(level, label) {
  const widths = new Set(level.grid.map((row) => row.length));
  if (widths.size !== 1) fail(`${label}: rows are not all the same width`);
  if (!level.grid.every((row) => CHARS.test(row))) fail(`${label}: has a character outside . # and letters`);
  if (level.exit < 0 || level.exit >= level.grid.length) fail(`${label}: exit row ${level.exit} is off the board`);
}

function checkStart(parsed, label) {
  if (isSolved(parsed, parsed.boats)) fail(`${label}: starts already open`);
  if (parsed.boats.length < 2) fail(`${label}: needs at least one boat to move beside the lantern-boat`);
  const movable = parsed.boats.some((b) => slidesFrom(parsed, parsed.boats, b.id).length > 0);
  if (!movable) fail(`${label}: nothing can move`);
}

function checkSolvable(parsed, label) {
  const found = solve(parsed, parsed.boats);
  if (found.moves === null) fail(`${label}: the solver found no way out in ${found.nodes} boards`);
  else if (found.moves < 2) fail(`${label}: solves in ${found.moves} slide(s), too thin to teach`);
  else console.log(`ok    ${label}: cleared in ${found.moves} slides (${found.nodes} boards searched)`);
}

function checkLevel(level, index) {
  const label = `quay ${index + 1} ${level.name}`;
  checkShape(level, label);
  if (level.rule.length === 0) fail(`${label}: has no rule`);
  if (level.hint.length === 0) fail(`${label}: has no hint`);
  const parsed = parse(level);
  checkStart(parsed, label);
  checkSolvable(parsed, label);
}

if (LEVELS.length < 5) fail(`only ${LEVELS.length} quays; the night wants at least five`);
LEVELS.forEach(checkLevel);

if (failures) {
  console.error(`\n${failures} quay(s) unusable`);
  process.exit(1);
}
console.log(`\nAll ${LEVELS.length} quays parse, start closed and can be cleared.`);
