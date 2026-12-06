# Sunhouse

A small deck-building card game set in a sunlit greenhouse. You walk a
branching path of beds down the greenhouse, carrying one deck and one pool of
Vitality: prune back the plants that have run wild, rest, trade seeds for new
cards, and clear the final bed.

There are no timers and no scores. A short, skippable walkthrough on the first
fight points at each stat, and every card, stat and intent explains itself when
you hold it, hover it or focus it.

## Iteration 1 (after Petter's verdict)

> "Game is a decent Slay the Spire clone, needs a bit more decision-making and
> an intro explanation of the stats and what cards do. Unknown where you are
> going and growth is too strong. Good enough to pick up and keep working on."

- **Intro and explanations.** A six-step first-run walkthrough (Sun, Vitality,
  Shield, Growth, the plant's next move, your cards), remembered in
  localStorage when the browser allows it (`src/intro.ts`; every storage call
  is wrapped, so a blocked storage just shows it again). Every card, stat and
  intent is a real button: hover or keyboard focus shows a tooltip, a hold (or
  a tap on a stat or the intent) opens a sheet with the keywords explained
  (`src/glossary.ts`).
- **Where am I going.** A seeded run map (`src/map.ts`): seven steps that
  alternate between two and three beds, then the final bed. Fight, tough fight
  (more seeds and a rare card on offer), rest bed (heal 30% or upgrade a card),
  seed shop (buy cards, or pay to take one out). Paths never cross. Every bed
  above a wider row forks, the middle bed above a narrower one forks, and a
  player can always pick a path with a fork at every step. The first two steps
  are all fights, so no shop comes before step 3 (you arrive with at least two
  fights' seeds, enough for a card), and no shop follows another. The same seed
  is always the same map.
- **More decisions.** Cards with trade-offs (cost against size, *Compost*
  one-use cards, cards that cost Vitality, cards whose effect depends on the
  plant's intent or your Shield, Harvest that cashes in all your Growth),
  upgrades at rest beds, removal at the shop, a pass on rewards, and one swap
  a turn instead of unlimited free redraws. Plants telegraph intents that ask
  for different answers: a heavy strike (shield now), growing (race it),
  hardening or healing (a safe turn to set up), bristling (your hits prick you,
  so grow and shield instead).
- **Growth no longer snowballs.** Growth halves (rounding down) when your turn
  ends, and the sunflower (+1 Sun a turn at 12 Growth at once) lasts one fight,
  not the run. Tuned with `tools/simulate.ts` (below).
- **Card titles fit.** Long names step down a size with the card's width
  (container query clamp) and break at a soft hyphen; `check.mjs` renders every
  card at phone and desktop size and fails if a title spills.

## The idea

Deck-building is the one genre none of the previous nights touched, and it is
built for a phone: a handful of big cards, one thumb, short turns. Each turn
you have three Sun and a hand of five cards, and each card costs Sun — so a
turn is a real choice (grow now for a bigger Prune later, or guard the hit the
plant is telegraphing?). Every plant shows its next move before it makes it,
which turns the fight into a small plan two turns deep.

The run is **procedurally assembled** from its seed: the map's shape, the kind
of each bed and the plant in each fight, so the greenhouse is a different shape
every night. Growth is the turn's economy: every hit adds your Growth, but it
halves when the turn ends, so you build it and spend it in the same turn.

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

- **Pick a bed** on the map (the glowing ones are reachable), read what it is in
  the panel, then **Go**.
- **Tap a card** to play it, if you can afford it. **Hold** it to read it.
- **Swipe a card down** to swap it for the next one, once a turn.
- **Tap a stat or the plant's next move** to read what it means; on a desktop,
  hover it; with a keyboard, focus it (Tab) for the tooltip, Enter for the sheet.
- **Tap End Turn** to let the plant act on the move it was telegraphing.
- **Draw** and **Spent** in the footer list the cards still coming and spent.
- **Deck** and **?** in the header list your deck and replay the walkthrough.
- After a fight: take one of three cards, or pass. At a rest bed: heal or tend
  (upgrade) a card. At a seed shop: buy, take a card out, or leave.

A run ends when the final bed is cleared (*in bloom*) or your Vitality reaches
zero (*wilted*); either way a fresh greenhouse is one tap away.

## How it was built

The interesting choice was to make the run **seeded and deterministic**. A
`mulberry32` generator is threaded through bed generation, reward offers and
every shuffle, so the same seed always grows the same greenhouse. That made the
fight testable without a browser (`node --test`), and a run shareable by URL:
open the page with `?seed=anything` to replay a friend's greenhouse.

The rules live in `combat.ts` and `run.ts` as pure state machines —
`playCard`, `endTurn`, `currentIntent`, `enterNode`, `buyCard`, `upgradeCard` —
with no DOM in sight; `render.ts` turns a state into HTML and
`main.ts` only turns gestures into calls. Splitting it that way is what let me
tune **balance** against data. `tools/simulate.ts` plays whole runs over the
real rules (map, beds, shop, fights) with four strategies, 2000 seeded runs
each (`npm run sim`):

| Strategy | Win rate |
|---|---|
| balanced (reads the intent: shields a strike that hurts, grows on safe turns) | 69% |
| growth-only (grows first, never shields) | 20% |
| attack-only (prunes everything) | 6% |
| block-only (shields first) | 0.4% |

It also reports the seeds each strategy holds at its first shop: every first
shop had something affordable.

With the old rule (Growth never fades) growth-only won 48% and balanced 85%.

What TypeScript made easy: tables of cards and plants that the compiler checks,
and `import type` so the bundle carries no dead weight. What it made harder:
very little — the rough edge was esbuild wanting type-only imports to be
explicit, which `tsconfig.json` now enforces. The small annoyance was that a
plain `file://` open blocks ES modules, so the bundle is built as a classic
script (`iife`) and loads straight from disk.

There is **no sound** this time; the house decided on quiet nights for now.
The night is silent and calm on purpose.

## What I'd do next

- More plants per tier, and a second final bed per run shape.
- A run summary on the end screen (cards taken, beds visited).
- A peek at the plant's move after next, as a reward for upgrading.

## Tests and checks

- `node --test 'tests/*.test.ts'` — the fight rules, the Growth rule, cards
  and upgrades, map determinism and connectivity, the shop economy, the
  map's forks and shop placement, the walkthrough's storage fallback, the screen's HTML, and the simulator's
  balance targets on a small sample (50 tests).
- `npm run sim` — the full balance table, 2000 runs per strategy.
- `NODE_PATH=/usr/local/lib/node_modules PLAYWRIGHT_BROWSERS_PATH=/opt/ms-playwright node check.mjs`
  — serves `dist/` and plays it by touch at 390×844 and with a mouse at
  1280×800: the map, the walkthrough (remembered, and fine with storage
  blocked), explanations by tap, hold, hover and focus, the swap, a won fight
  and its reward, and every card title fitting its card.
