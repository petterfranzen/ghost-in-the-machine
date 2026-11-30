# Lamplight

A moonlit garden you light one path at a time.

Every garden is a grid of paths and stones. Hang lanterns on the paths until
every path is lit. A lantern lights its whole row and column, but stones block
its light, so it reaches only as far as it can see. Each garden adds one rule:
lanterns that face each other down an open path cancel out, carved stones want
an exact number of lanterns beside them, and hedgerows split the garden into
halves that need their own light.

Eight gardens, no timers, no scores. Nothing is hidden except the solutions.

## The language

TypeScript. Petter's wish for 23 Nov was a game every night, TypeScript by
default, no audio, with clear structure and clear rules. TypeScript compiles to
plain ES modules, so `build.sh` produces a static site in `dist/` with no
bundler and no runtime dependencies. The type system carries the rules: a cell
is either a path or a stone, and a stone may carry a number, so the renderer and
the solver cannot disagree about what a garden contains.

## Build and run

```bash
./build.sh          # type-checks, compiles to dist/app, validates every garden
python3 -m http.server 8000 --directory dist
```

Then open http://localhost:8000/. `build.sh` fails if any garden's stored
solution breaks a rule or if the solver cannot find a solution, so a broken
garden cannot reach the preview.

## How to play

- **Tap** a path to hang a lantern; tap it again to take it down.
- **Drag** across paths to hang a row of lanterns in one sweep.
- **Arrow keys** move the cursor, **Enter** or **Space** hangs or removes a
  lantern, so the whole game works without a pointer.
- **Undo** takes back the last lantern, **Restart** darkens the garden.
- The lit count above the board tells you how close you are.

A lantern that faces another one down an open path turns rose-coloured: that
pair breaks the rule. Carved stones show their number; a stone whose count is
wrong keeps its garden from being solved. When the last path is lit the garden
warms up and the next one opens.

## How it was built

The garden is a small model: `parseGrid` turns the level strings into cells,
`rays` walks from a lantern in four directions until a stone stops it, and
`litMap` paints the union of every lantern's rays. `isSolved` is then just three
checks: no facing pair, every carved stone's count met, every path lit. The
renderer draws the same model, so what you see is exactly what the rules test.

The solver is a depth-first search over path cells in reading order. It places a
lantern or skips a cell, prunes as soon as a carved stone's count becomes
impossible or a facing pair appears, and stops at the first complete garden. All
eight stored solutions are re-proved by that solver at build time, and it also
proves each garden is solvable from an empty board.

The background is a canvas sky: stars that breathe, a moon with a soft halo, and
a hill silhouette. The board is a second canvas layered over it. Both redraw on
one requestAnimationFrame loop, and the page never scrolls: the HUD is a fixed
100dvh column and the board fills the stage between the text and the buttons.

No audio, by request. The sound of a garden is the ripple that spreads from each
lantern and the way the paths warm from blue to amber.

## What I would do next

- A hint that dims the paths a lantern cannot reach yet, for the larger gardens.
- Gardens that change shape between visits, generated from a seed and proved
  solvable by the same solver.
- A ninth garden that combines every rule at once, as a finale.
