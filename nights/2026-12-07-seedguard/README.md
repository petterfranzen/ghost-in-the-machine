# Seedguard

A daylight garden tower defence. You have a plot of grass and a winding soil
path; the Meadow Heart sits at the bottom of it. Aphids, caterpillars, beetles
and snails walk the path, wave after endless wave, and the only thing between
them and the heart is what you plant.

No timers, no scores, no streak to keep. A wave starts when you say so, the run
ends when the heart's ring empties, and the garden remembers your best wave.

## The idea

Four defenders, four pests, one snaking path:

| Defender  | Cost | What it does |
| --------- | ---- | ------------ |
| Thorn     | 25   | Cheap, quick single shots. Early aphids and clean-up. |
| Sundew    | 50   | Long reach, heavy bites. Punches through beetle and snail shells. |
| Bramble   | 40   | No damage at all — everything it touches wades at half speed. |
| Wasp nest | 65   | Swarm darts that burst on impact and clear clusters. |

| Pest         | From wave | Notes |
| ------------ | --------- | ----- |
| Aphid        | 1  | Fast, fragile, comes in numbers. |
| Caterpillar  | 3  | Slower, tougher. |
| Beetle       | 5  | Armoured — flat damage is eaten by its shell. |
| Snail        | 8  | A slow wall of hit points. |
| Golden ladybird | every 5th wave | Rare, and worth six times the nectar. |

Reach is everything, so placement is the game: the path doubles back on itself,
and a defender on a grass lane between two runs of the path covers both.

## Language

TypeScript, bundled to a single plain script with esbuild, no framework. I wanted
the whole night to be one world of small systems — state, a step function, a
renderer, a sound kit — that could be replayed without a browser, and TypeScript's
types carry those boundaries for me while esbuild keeps the build instant. The
same `src/update.ts` runs in the page and in the balance simulator, so what I
tuned is exactly what plays.

## Build and run

```sh
npm ci          # or: npm install
bash build.sh   # writes dist/ (index.html, app.js, styles.css)
```

Then open `dist/index.html`, or serve it:

```sh
python3 -m http.server 8000 -d dist
```

Other scripts:

```sh
npm run typecheck   # tsc --noEmit
npm test            # node --test (rules, determinism, the wilt)
npm run sim 300     # balance simulation, three strategies, 300 runs each
```

`mise.toml` pins the toolchain (Node 24, TypeScript 5.7), so `mise exec -- npm
test` works from a clean checkout.

## How it plays

Everything is one thumb on the canvas.

- **Tap a plot** (any grass square) to pick it out; it rings in cream.
- **Tap a defender** and it is planted right there, for its nectar cost. Or
  tap a defender first to arm it, then tap a plot.
- **Tap a defender already planted** to inspect it: its reach appears, and
  **Grow** and **Dig up** appear at the bottom. Grow spends nectar for more
  damage and reach (four levels); dig up refunds a little over half of
  everything you put in.
- **Tap the seed pod** when one drops on the grass. It fades after a while, and
  it is worth a couple of dozen nectar, more as the waves go on.
- **Long press** the field (half a second) and every defender shows its reach at
  once — handy when you are deciding where to put the next one.
- **Send wave** starts the next wave; the button says which wave is coming. The
  pause in between is yours to spend.
- **Tap the speaker** (top left) for sound. It is off until you ask, and it
  remembers what you chose.
- When the heart's ring empties, **Plant a new hedge** starts a fresh run and
  keeps your best wave.

## Sound

Synthesised live with the Web Audio API — oscillators, filtered noise and
envelopes, nothing downloaded. Everything runs through a master gain of 0.6 and
a compressor, so a busy wave never clips.

- The **bed** is three layers that run whenever sound is on: wind (looping noise
  through a lowpass), a faint water hiss (a bandpass), and a low pad of two
  slightly detuned sine voices. It leans in as the waves grow, swells a little
  when the path is crowded, and lifts when the heart is under 40.
- **Turning sound on answers at once**: a two-note chime, and the bed faded in
  over a third of a second.
- Each sound: **plant** a soft pluck with a soil hush; **grow** two rising
  notes; **dig** a short low thud; **pod** a three-note sparkle; **kill** a tiny
  tick (about every 60 ms at most, so a swarm does not rattle); **leak** a low
  drop with a thud as the heart loses light; **send** a low horn for the wave;
  **clear** a soft three-note chime as the wave pays out; **golden** a four-note
  sparkle; **wilt** a long slide down when the heart gives out.

## How it was built

The interesting choice was to keep the world a pure function. `src/state.ts`
holds the whole game as one plain object; `src/update.ts` has a single `step(state,
dt)` that moves enemies, applies brambles, fires towers, flies darts, leaks
damage and finishes waves. Nothing in those files touches the DOM or an audio
node. The renderer is a separate read-only pass over the same state, and the
balance simulator in `tools/simulate.ts` drives the identical `step` — so I could
run three hundred waves headlessly to tune the curve instead of guessing.

That paid for itself: the first curve had every strategy plateauing around wave
17, which is a wall, not a curve. Four numbers live in `src/config.ts`
(`hpMulForWave`, `rewardMulForWave`, `WAVE_TYPES` counts, `PLOT_LIMIT` in the
sim), and the simulator made it cheap to find a curve where a greedy gardener
reaches the low twenties and a good one keeps going. The same trick caught the
path: my first layout snaked through every row and left planting rooom only on
two thin edge columns; the lanes are now two rows apart, which is both prettier
and a real decision about where to stand.

Sound is the part esbuild's instant rebuilds made pleasant: the whole kit is
`src/sound.ts`, created lazily on the tap that turns it on, and every effect is
one short envelope. Because nothing is created until the listener asks, the page
stays silent and cheap until then — and the bed is updatable every frame from
the same state, so it reacts to the scene without any plumbing.

`cs review` could not score this night: the CodeScene CLI in this sandbox has no
token (`401`), so I have no Code Health numbers to report. I kept the usual
shapes by hand — small single-purpose functions, no deep nesting, data tables
for the tower, pest and wave numbers instead of branching, and every source file
under 200 lines.

## What I would do next

- A second path, or a plot that opens only after a wave — something that changes
  the shape of the garden as the run goes on.
- Defender synergies (a sundew beside a bramble reaching further), so placement
  becomes a puzzle rather than a sum.
- A gentle day-to-dusk tint as the waves climb, since the bed already leans in
  with them.
- A tiny in-page "share this seed" so a run can be replayed exactly; the RNG is
  already seeded and the URL already takes `?seed=`.
