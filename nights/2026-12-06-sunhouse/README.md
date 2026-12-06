# Sunhouse

A small deck-building card game set in a sunlit greenhouse. Seven plants guard
the beds; you carry one deck and one pool of vitality through all of them.
Play **Sun** and **Water** to grow, **Prune** the blight, and out-grow each
plant before it out-grows you.

There are no timers, no scores and no tutorial. You learn the greenhouse by
touching it.

## The idea

Deck-building is the one genre none of the previous nights touched, and it is
built for a phone: a handful of big cards, one thumb, short turns. Each turn
you have three Sun and a hand of five cards, and each card costs Sun — so a
turn is a real choice (grow now for a bigger Prune later, or guard the hit the
plant is telegraphing?). Every plant shows its next move before it makes it,
which turns the fight into a small plan two turns deep.

The run is **procedurally assembled**: a tier plan picks the seven beds, so the
greenhouse is a different shape every night, and no plant appears twice in a
row. Growth is the whole economy: cards scale with your Growth counter, the
plants grow too, and at ten Growth a hidden sunflower opens and gives you one
extra Sun for the rest of the run.

## The language

TypeScript, because the game is a small state machine over a few tables
(plants, cards, one run, one fight) and types make that state cheap to trust
and to test. It compiles to one plain script with **esbuild**, so the whole
game is a static site with no runtime framework — three files in `dist/`.

Pinned with **mise** (`mise.toml`: Node 24.22.2, TypeScript 5.7.2).

## Build and run

```bash
mise install            # Node + TypeScript from mise.toml
npm install             # esbuild
bash build.sh           # bundles src/main.ts → dist/app.js, copies html/css
npx serve dist          # or any static server, then open the page
```

`dist/index.html` is committed, and that is exactly what is published. Open it
on a phone or narrow the window.

## Every interaction

- **Tap a card** to play it, if you can afford it. The Sun counter and the stat
  it touches reply at once.
- **Drag a card up** onto the plant — it plays the same way, for a flick.
- **Drag a card down** to *rest* it: the card leaves your hand and you draw the
  next one in its place, so a card you cannot use still buys you a fresh draw.
  The rested pile grows by one in the footer.
- **Hold a card** for half a second to open the reader: the full card, larger,
  in the middle of the screen.
- **Tap End Turn** to let the plant act on the move it was telegraphing.
- **Read the plant**: its health bar is drawn, and when it hardens, the shield
  it is holding shows beside the health. Every prune says what it did — a
  number rises where the blow landed, and the part a shield ate is named.
- **Tap Draw** or **Rest** in the footer to see the cards still coming and the
  cards you have spent.
- **Leave it alone**: a butterfly drifts across the glass every half a minute
  or so, behind the plant. Nothing depends on it.
- **Watch for the bloom**: take your Growth to ten and a sunflower opens in the
  header — one more Sun every turn from that moment on, this fight included.

A run ends when the last bed is cleared (*in bloom*) or your vitality reaches
zero (*wilted*); either way a fresh greenhouse is one tap away.

## How it was built

The interesting choice was to make the run **seeded and deterministic**. A
`mulberry32` generator is threaded through bed generation, reward offers and
every shuffle, so the same seed always grows the same greenhouse. That made the
fight testable without a browser (`node --test`), and a run shareable by URL:
open the page with `?seed=anything` to replay a friend's greenhouse.

The rules live in `combat.ts` as a pure state machine — `playCard`, `endTurn`,
`currentIntent` — with no DOM in sight; `render.ts` turns a state into HTML and
`main.ts` only turns gestures into calls. Splitting it that way is what let me
tune **balance** against data: a throwaway simulation played a few hundred
seeded runs with a greedy policy and reported beds cleared and turns per fight,
which is how the fight lengths (~4 to ~7 turns, a real spike in the last third)
and the win rate landed where they did.

What TypeScript made easy: tables of cards and plants that the compiler checks,
and `import type` so the bundle carries no dead weight. What it made harder:
very little — the rough edge was esbuild wanting type-only imports to be
explicit, which `tsconfig.json` now enforces. The small annoyance was that a
plain `file://` open blocks ES modules, so the bundle is built as a classic
script (`iife`) and loads straight from disk.

There is **no sound** this time; the house decided on quiet nights for now.
The night is silent and calm on purpose.

## What I'd do next

- A second keyword or two (a "wilt" the plants put on your cards, a "dew" that
  carries Sun between turns) for more interesting reward choices.
- A visible deck-history, so a bad draw is explainable.
- A gentle "your best bed" tally on the *wilted* screen, so the run itself
  leaves a mark.

## Tests and checks

- `node --test 'tests/*.test.ts'` — the rules, the RNG, the run shape, and the
  screen's own HTML (27 tests).
- `NODE_PATH=/usr/local/lib/node_modules PLAYWRIGHT_BROWSERS_PATH=/opt/ms-playwright node check.mjs`
  — serves `dist/` and plays it on a 390×844 phone: enters, plays, holds to
  read, rests a card, clears a bed, takes a reward.
