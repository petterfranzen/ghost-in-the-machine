// Tintpool smoke check: every pond is solvable by counting measures of its own
// jars, and no pond starts already matched. A pond's lantern colour is a fixed
// pour of that pond's jars, so an integer search over 0..MAX measures per jar
// must find a solution, and it must never need a jar the pond does not offer.
import { LEVELS, JARS } from "../dist/app/levels.js";
import { waterFor } from "../dist/app/pond.js";
import { matches } from "../dist/app/colour.js";

const MAX = 3;
let failures = 0;

function fail(message) {
  failures += 1;
  console.error(`FAIL  ${message}`);
}

function inRange(colour) {
  return [colour.r, colour.g, colour.b].every((c) => c >= 0 && c <= 1);
}

function historyFor(jars, code) {
  const history = [];
  let rest = code;
  for (const jarId of jars) {
    const count = rest % (MAX + 1);
    rest = Math.floor(rest / (MAX + 1));
    for (let k = 0; k < count; k += 1) history.push({ jar: jarId, measures: 1 });
  }
  return history;
}

function search(level) {
  const total = (MAX + 1) ** level.jars.length;
  let best = null;
  for (let code = 0; code < total; code += 1) {
    const history = historyFor(level.jars, code);
    if (best !== null && history.length >= best.length) continue;
    if (matches(waterFor(history), level.target)) best = history;
  }
  return best;
}

if (LEVELS.length < 5) fail(`only ${LEVELS.length} ponds; the night wants at least five`);

LEVELS.forEach((level, index) => {
  const label = `pond ${index + 1} ${level.name}`;
  const unknown = level.jars.filter((id) => !(id in JARS));
  if (unknown.length) fail(`${label}: unknown jars ${unknown.join(", ")}`);
  if (level.jars.length < 1) fail(`${label}: offers no jars`);
  if (!inRange(level.target)) fail(`${label}: lantern colour is out of range`);
  if (waterFor([]).r + waterFor([]).g + waterFor([]).b > 0) fail(`${label}: the empty pond is not dark`);
  if (matches(waterFor([]), level.target)) fail(`${label}: starts already matched`);
  const solution = search(level);
  if (solution === null) fail(`${label}: no pour of its own jars reaches the lantern`);
  else console.log(`ok    ${label}: solvable in ${solution.length} pours`);
});

if (failures) {
  console.error(`\n${failures} pond(s) unusable`);
  process.exit(1);
}
console.log(`\nAll ${LEVELS.length} ponds are solvable.`);
