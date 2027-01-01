# Switchyard

A daylight shunting yard. Runaway wagons roll down the rails toward the sheds at
the foot of the yard, and you stop them with what a real yard has: drag shoes,
cranes, rail brakes and detonating caps.

There are two ways to play. **A shift** is four yards in a row, twelve waves in each: after
every yard you take two tickets, each one of three, which change how something works for the rest
of the shift, and the crews of the machines you use learn as they go. **Endless** is one yard that goes on until the sheds are lost, with nothing
carried over; its **Best** is the most waves you have cleared there. A yard opens in Endless once you
have defended it in a shift.

It is about choices. Every machine turns into one of two things, you tell it which
wagon to go for, and the waves come by themselves, one into the next; you may send one sooner, for
extra brass, if you can hold both.

## The language, and why

**TypeScript**, compiled by esbuild into one plain `dist/app.js`. This was a
revision of an earlier night on the same branch, so the language stayed put; it
earns its keep here because the whole yard is one typed state object. `GameState`
is checked at every seam — the headless simulator, the unit tests and the page all
drive the *same* `step()`, so a rule cannot quietly mean two different things in
two places. The bits that would be fiddly in a dynamic language are the bits this
game is made of: the machine kinds, the wagon kinds and their specs are
all keyed maps, so adding a wagon is a line of data, not a new branch.

## Build and run

```bash
npm install
npm run build      # esbuild -> dist/ (index.html, styles.css, app.js, fonts/)
python3 -m http.server 8000 -d dist
```

Or just open `dist/index.html` — `dist/` is committed and Pages serves it as is.
It loads a plain `<script>`, not a module, so the whole game runs straight from
`file://` with no server and no local build.

```bash
npm run typecheck  # tsc --noEmit
npm test           # node --test: rules, drawing sums, balance, no browser needed
npm run sim        # headless balance runs, 40 seeds for each way of playing
node tools/simulate.ts 40 points   # the same in another yard
npm run shifts     # whole shifts on every core: how often three players win
node tools/shifts.ts 60 grade 1    # a harder shift, 1 to 3; `grades` plays all four
node tools/shifts.ts 16 upgrades   # what each ticket is worth, held from the first yard
node tools/shifts.ts 60 career 0   # twelve shifts in a row from an empty lever frame, at that difficulty
node tools/shifts.ts 60 builds 32  # whole frames of that many tallies, each around one line, on all four difficulties
node tools/shifts.ts 60 levers 2,5 # each line of the lever frame, two levers deep and thrown to its end
node tools/shifts.ts 60 lever      # what each lever does by itself
node tools/shifts.ts 60 growth 0   # machines and upgrades after waves 3, 6, 9 and 12 of each yard
node tools/endless.ts 12           # how many waves each way of playing gets through in Endless
node tools/pace.ts 60              # seconds a yard takes, and how much of waves 1 to 4 is quiet
```

The sound was measured the same way the yard is drawn: twenty machines on the
plots, a wave sent while they stand, every frame timed.

```bash
npx esbuild tools/sound-frames.ts --bundle --format=iife --target=es2020 \
  --define:SOUND=true --outfile=tools/sound-frames.js
# open tools/sound-frames.html, press the button, read the console
```

The sound itself is checked on the built page, with real taps: off at load, one
gesture turns it on, nothing in a hidden tab, and the choice is remembered.

```bash
node tools/sound-check.mjs   # needs Playwright and a Chromium
node tools/send-check.mjs    # the Send button on phones, same needs
node tools/endless-check.mjs # yards open in Endless, old saves, past wave 12, same needs
node tools/tabs-check.mjs    # the game in two tabs: neither takes tokens, levers, open yards or a best from the other, same needs
node tools/pause-check.mjs   # the yard holds behind the Ledger and the Depot, same needs
node tools/shift-check.mjs   # a yard, a ticket, a reload, the lever frame and the harder shifts, same needs
node tools/taps-check.mjs    # a double tap that closes a page, Send as it settles, keyboard focus, and random taps that must never buy unasked, same needs
node tools/page-check.mjs    # double taps, a hidden tab, and pages that turn at the wrong moment, same needs
```

`?seed=<anything>` in the URL changes the order the wagons come in — the same
yard, a different roll of it. The simulator uses the same seeds.

## Everything you can touch

| What | What happens |
| --- | --- |
| **Tap a square beside the rails** | Picks it out. Then tap a machine card to build there. Where the cards are too small to say what a machine does, the first tap says it and shows its reach. Tap other squares to compare them for nothing; tap the same square or card again to build. |
| **Tap a machine card** | Arms it for one placing: every free square lights up, and the one under the mouse shows the machine and its reach. Tap the card again to put it down. |
| **Shift while placing** | Keeps the machine in hand to place another. **Escape** or a right click puts it away, and the hint says so. |
| **Tap a machine in the yard** | Shows its reach and the rails it covers, and opens its panel in place of the cards. |
| **Aims at** | What it hits first: first, last, heavy, weak, fast, crowd or vans. The next one you build remembers it. |
| **Level 2, 3, 4** | Improves it. At level 3 you pick one of two: the first tap explains, the second buys. |
| **Sell** | Refunds 60% of everything you put in. |
| **Long press the yard** | Shows every machine's reach at once, until you let go. |
| **Wave 4 in 5 s** | Waves come by themselves, and this button is the clock. It says **Wave 4 next** while the rails may still empty, and counts seconds only once they are certain. Once the last wagon of a wave is on the rails the next wave is 15 seconds away in a shift, or 3 to 5 seconds once the rails are empty (30, and 3 to 8, in Endless). A tap sends it at once, for a bonus that runs out just as the wave would have come. A shift's first yard waits for its first machine; the later ones start in 25 seconds, or at a tap. An open page, Pause and a hidden tab hold the clock. With the lever Whistle up, half the bonus is paid at once and half only if no wagon at all gets through before the wave is cleared. |
| **Pause** or **P** (Space too, when no button has focus) | Holds everything still and quiet. You can still look, build, upgrade and aim; the clock to the next wave stands still and none can be sent until you resume. Leaving the tab pauses it too, whenever wagons roll or the clock runs. The Guide and the Depot hold the yard while they are open; P in the Guide keeps it paused after you close it. |
| **2x** | Runs the same rules twice as fast. When only an engine is left and no machine can reach it, time runs quicker by itself until one can; any tap or key slows it again. |
| **Sound** | The yard's sounds, made in the browser: each machine, each thing that happens. Off until you turn it on, and then remembered. |
| **Arrow keys on the yard** | Move from square to square; Enter builds the machine in hand, Shift+Enter keeps it. |
| **Depot** | Start a shift or carry on with one, or play a yard in Endless, with a map and your best in each. A yard you have not defended yet says what opens it. Once a shift is won, choose here how hard the next one is. |
| **Levers** | In the Depot, after every yard, and at the end of a shift. Tap a picture to read it, then buy it with tokens, a step at a time. Between shifts you can get all its tokens back. A phone shows one line at a time: tap its name, or swipe. Arrow keys go from lever to lever. |
| **A ticket** | One tap picks it, the red button (or Enter, or a second tap) takes it. Arrow keys go from one to the next. **Swap tickets** gives three others, once after each yard. |
| **Guide** | What this shift has changed, every machine, what it becomes, every wagon, and the rare ones. |

The first visit also opens a short walkthrough pointing at each counter; it is
skippable, and it will not come back once skipped.

## Something to discover

- **Wagons cannot pass each other.** Quick ones bunch up behind slow ones, which is
  good for an explosion and bad for anything that hits one wagon at a time.
- **Armour** takes 8 off every hit. Drop something on it, derail it, or break the armour.
- **Oil** makes brakes slip on the tank and on the wagons around it. Sand still grips.
- **A workshop van** repairs its neighbours. Tell a crane to aim at vans.
- **A machine between two runs** of rail covers both, and a grab crane there can set
  a wagon down a long way back.
- **Five rare wagons** come late, and each needs another answer. See Machines and wagons.
- **A brass skate every fifth wave** is worth eight times the brass.

## A shift

Four of the six yards, Hairpin first and the rest dealt from the seed. In a yard you
start from an empty yard with more brass than the time before, and its twelve waves have a shape:

```mermaid
flowchart LR
  A[Waves 1 to 3<br>short and light] --> B[Wave 4<br>the first test]
  B --> C[Waves 5 to 7<br>they overlap]
  C --> D[Wave 8<br>something new]
  D --> E[Waves 9 to 11<br>all of it mixed]
  E --> F[Wave 12<br>the engine]
```

What is new at wave 8 differs from yard to yard: well wagons, oil tanks, workshop vans, and all sorts
at once in the last. The last wave brings an engine (two in the last yard). The page before the yard
says both, and what works
best on that engine for its brass: a Yard crane or a Drop ball, and once the engine is strong
enough, always in the last yard, a Derail or a Drop ball. The page before the yard also says which
machine each of those grows from. A test plays every machine against
every engine to keep that true. Between two yards the sheds are made whole again (on the day
shift; see below) and you choose:

- **Tickets.** Two, each one of three, from a pool of 43 in three classes. Third class is common,
  first class is rare and turns up more as the shift goes on. At most one of the three is for a machine you have not
  been building, and a ticket that goes with one you hold turns up more often and says
  so. Most change how a machine works: shoes that skip to a second wagon or leave the
  axles burning, cranes that hit two at once, brakes that add up, wagons that go off
  when an explosion wrecks them. Many have a price, printed in red.
- **Crews.** Every wagon wrecked teaches the crews of the machines that did the work, by
  their share of it; brakes learn from what they held back. Hands become fitters (you
  choose one of two habits), then foremen (the first machine of their kind in each yard is
  built at level 2), then masters (one of two again, and these change a rule). The stripes on a
  machine's card are its crew's rank.

The shift is written down in the browser as you play, every few seconds and when the page is hidden, so it
can be left on wave 7 and picked up on wave 7. The yard then waits, paused, until you press play
(`src/yardsave.ts`). If that part of the save is damaged, only the yard starts over. A shift that ends stays in
the count of shifts, wins and furthest. A save that is damaged or from another version is
dropped, never repaired by guessing, and your bests in Endless are kept apart from it.

The game can be open in two tabs. The one you played last has the shift. The other notices, goes back to the
Depot, says so, and carries on from there. Tokens, first wins, open yards and bests are read again before each
write and only ever grow; the lever frame is as you left it last (`catchUp` in `src/main.ts`, `noLess` in `src/save.ts`).

### Harder shifts

The shift above is the **day shift**. Winning a shift opens the next, harder one, and the Depot offers
the hardest one you have opened; any easier one can still be picked. Each keeps the rules of
the ones before it and adds one:

| Shift | The rule it adds | Beginner | Average | Strong |
| --- | --- | --- | --- | --- |
| **Day shift** | None. The sheds are whole again in every yard. | 27% | 54% | 91% |
| **Late shift** | Between two yards the sheds get back only a third of what they lost. | 8% | 35% | 86% |
| **Night shift** | It is dark. The first machine you build in a yard carries the lamp: more than two squares from it, machines work 20% slower. | 3% | 25% | 55% |
| **Frost shift** | A cleared wave pays only what your tickets add. Wrecks and sending early still pay. | 1% | 7% | 51% |

The figures are shifts won by the simulator's three players, 200 each and with no levers,
`node tools/shifts.ts 200 grades`. A won shift takes them 22 to 26 minutes. A shift keeps its difficulty when you leave it and come back. A save
from before there were harder ones is a day shift, and if it has a win in it the late shift is open.

## Levers

What lasts from one shift to the next, and the one thing you choose for yourself: a tree of 32
levers in six lines. Every yard pays **tokens**, and tokens buy levers. (The code still calls them tallies, and a
step a notch.)

A lever is a picture first: the machine, the rail and what changes. Its name and price stand on
it, and the words for the one you touch stand large below. Most levers are bought in three
**steps**. The first gives half or more of what the whole lever does, so that you feel it. A
step costs 1 to 3 tokens, so a yard nearly always ends with something you can buy or with
something one token away. The first step already opens the lever
after it. The page after a yard shows up to three of them. The rail between the levers is laid as you buy them.

| How a lever looks | What it means |
| --- | --- |
| Cream, a tick | Bought, all of it |
| Cream, squares partly filled | Some steps bought, more to have |
| Brass edge, the price in brass | You can buy it now |
| Dashed edge, the price in white on dark | Open, but you are short of tokens |
| Dim, dashed edge, a padlock | Something before it must be bought first |

```mermaid
flowchart LR
  A[Play a yard] --> B{Defended?}
  B -- yes --> C[2 tokens]
  B -- no --> D{6 waves cleared?}
  D -- yes --> I[1 token]
  I --> F
  D -- no --> E[nothing]
  C --> F[Buy a lever, or save up]
  F --> G[It works from the next yard, and in every shift after]
  G --> A
  G -. between shifts .-> H[Refund any, for free]
  H -.-> F
```

The first shift won at each difficulty pays 2 more. Yards pay 24 in all, and the four difficulties 8, so a
career has 32 tokens at most, and all the levers together cost 180: you choose a line and go
deep, or two and stay shallow, and you can always move. That limit is one place in the code,
`FRAME` in `src/levers.ts`. You can buy the last lever of one line only. Endless knows
nothing of levers.

| Line | How it asks to be played | The lever at its end, and its price |
| --- | --- | --- |
| **Yard office** | Small helps for any way of playing. Start anywhere. | none |
| **Express** | Send waves early, and be paid and hurried along for it. | **Non-stop**: a longer, harder rush, but everything is slower outside it. |
| **Skeleton crew** | Few machines, far apart, every one of them strong. | **Five and no more**: more damage, but fewer machines allowed with every step, down to five. |
| **Big gang** | Many cheap machines, packed close together. | **All hands**: machines cost less, but every level costs more. |
| **Signals** | Hold the wagons up, and forgive what gets through. | **Slow orders**: every wagon is slower, but machines do less damage. |
| **Couplings** | Put different machines side by side, and they help each other. | none; **Full set** is its last lever |

Couplings draws itself on the board: a pale link where two different machines help each other, a
brass one where a lever makes that pair stronger, also on a square you are about to build on.
With **Old hands** a machine that has wrecked 10 wagons in a yard wears a stripe.

A lever shows when it works. The first time in a yard, its name goes up in brass where it helped,
one name at a time. A machine that is hurried along wears two brass chevrons, and a hit made
harder by a brake next door leaves a brass star. The page after the yard says what one lever did
there, such as "Coupled up 254 damage", and up to two more behind a tap. The lever you threw
last is always the first of them, also when it did nothing, and then the page says why: "Sanded
shoes did nothing: no drag shoe stood beside a brake". On a small screen the levers for sale are
a row of names and prices there, so that they are seen together with the tickets.
`src/gave.ts` does the counting. A lever is credited only with what would be missing without it,
so what a ticket or a crew adds is never counted as the lever's, and when two levers strengthen
one blow, each gets its share of the extra.

### How strong it is

The simulator's three players, eight shifts in a row at one difficulty, starting with an empty frame.
Shifts won, 40 careers a row, `node tools/shifts.ts 40 career 0 8` to `3 8`:

| Shift, player | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Day, beginner | 40% | 55% | 60% | 80% | 83% | 78% | 75% | 88% |
| Late, beginner | 25% | 45% | 53% | 80% | 80% | 73% | 70% | 85% |
| Night, beginner | 3% | 23% | 30% | 50% | 53% | 57% | 43% | 50% |
| Frost, beginner | 0% | 3% | 5% | 10% | 15% | 25% | 23% | 35% |
| Day, average | 85% | 78% | 88% | 88% | 85% | 85% | 90% | 78% |
| Late, average | 63% | 75% | 85% | 80% | 80% | 85% | 90% | 78% |
| Night, average | 40% | 68% | 75% | 65% | 80% | 83% | 88% | 57% |
| Frost, average | 18% | 45% | 65% | 55% | 70% | 73% | 85% | 68% |
| Day, strong | 93% | 100% | 88% | 95% | 100% | 100% | 98% | 90% |
| Late, strong | 88% | 100% | 88% | 95% | 100% | 100% | 98% | 90% |
| Night, strong | 83% | 93% | 90% | 95% | 90% | 100% | 95% | 98% |
| Frost, strong | 73% | 80% | 83% | 93% | 88% | 88% | 93% | 90% |

With 40 a row, up to 16 points either way is chance.

A full frame around each line, on the Day · Late · Night · Frost shift, 40 shifts each,
`node tools/shifts.ts 40 builds 32` (again, up to 16 points either way is chance):

| 32 tokens of levers | Beginner | Average | Strong |
| --- | --- | --- | --- |
| Nothing | 35% · 20% · 5% · 3% | 53% · 40% · 18% · 10% | 90% · 83% · 68% · 45% |
| Express | 70% · 70% · 53% · 38% | 93% · 93% · 88% · 88% | 98% · 98% · 95% · 98% |
| Express, no end | 78% · 75% · 53% · 50% | 100% · 100% · 90% · 88% | 100% · 100% · 98% · 98% |
| Skeleton crew | 98% · 90% · 75% · 68% | 98% · 98% · 90% · 85% | 100% · 100% · 100% · 100% |
| Skeleton crew, no end | 93% · 90% · 57% · 35% | 98% · 98% · 88% · 80% | 100% · 100% · 100% · 100% |
| Big gang | 63% · 35% · 25% · 13% | 73% · 63% · 65% · 45% | 88% · 80% · 68% · 60% |
| Big gang, no end | 80% · 70% · 55% · 38% | 95% · 88% · 65% · 57% | 98% · 98% · 95% · 93% |
| Signals | 75% · 73% · 50% · 30% | 93% · 93% · 70% · 63% | 98% · 98% · 98% · 95% |
| Signals, no end | 83% · 78% · 57% · 40% | 98% · 98% · 95% · 85% | 100% · 100% · 98% · 98% |
| Couplings | 80% · 65% · 40% · 10% | 93% · 90% · 88% · 83% | 98% · 95% · 98% · 90% |
| Couplings, no end | 80% · 65% · 40% · 10% | 93% · 90% · 88% · 83% | 98% · 95% · 98% · 90% |

The lines are not equal. A beginner does best with few machines: **Skeleton crew** makes them improve
what they have. The big gang is the weakest line for an average player, most of all at night and in frost.
The simulator does not move its levers between difficulties; you can. The first two or three shifts of a
career are the hard ones, and after them the average player should look to the harder shifts.

### How many upgrades

A yard has twelve waves so that there is time to upgrade what you built. Machines · upgrades bought ·
machines at level 3 or higher, on the day shift without levers, `node tools/shifts.ts 60 growth`:

| Player, yard | After wave 6 | After wave 9 | After wave 12 |
| --- | --- | --- | --- |
| Beginner, yard 1 | 9 · 1 · 0 | 10 · 10 · 0 | 11 · 17 · 6 |
| Beginner, yard 2 | 9 · 5 · 0 | 10 · 12 · 3 | 11 · 20 · 10 |
| Beginner, yard 3 | 9 · 9 · 1 | 10 · 15 · 5 | 10 · 22 · 10 |
| Beginner, yard 4 | 10 · 13 · 4 | 10 · 19 · 8 | 11 · 24 · 11 |
| Average, yard 1 | 7 · 6 · 0 | 8 · 10 · 2 | 9 · 18 · 9 |
| Average, yard 2 | 7 · 8 · 1 | 8 · 13 · 5 | 9 · 19 · 9 |
| Average, yard 3 | 7 · 10 · 3 | 8 · 15 · 7 | 8 · 19 · 8 |
| Average, yard 4 | 7 · 13 · 6 | 8 · 17 · 8 | 9 · 22 · 9 |

With five waves, a yard ended with 5 upgrades for an average player in yard 1, and no machine at level 3.

A save from before there were tokens keeps every lever it had, all its steps, and gets one token for each yard
it held (24 at most), or what its levers cost if that is more. `tests/old-saves.json` holds 144
saves written by the game as it was, after 1 to 36 yards, with and without a shift under way, and
a test takes each of them through a buy, a refund and a reload.

The design this was built from, and where it was left, is in [docs/tree.md](docs/tree.md).

## The yards

| Yard | What to plan around |
| --- | --- |
| **Hairpin** | The track folds back beside itself. A machine between two stretches reaches both. |
| **Flyover** | The track crosses over itself, so the squares at the bridge see every wagon twice. |
| **The hill** | Nothing can touch a wagon inside the hill. Be ready on both sides. |
| **The points** | Two ways round, and the track switches after every group of wagons. |
| **Two ways in** | Wagons come from opposite corners to sheds in the middle. |
| **Four roads** | Four long roads side by side, so a wagon stays in reach for a long while. |

Every yard is drawn by hand on the same squares and keeps the first one's symmetry:
a mirror, a half turn, or a repeat. Each has one number that sets how strong its
wagons are, found with the simulator, so a first run ends at about the same wave in
all of them.

## Machines and wagons

| Machine | Cost | What it does | At level 3 |
| --- | --- | --- | --- |
| Drag shoe | 25 | Throws an iron shoe under a wheel. Quick, weak against armour. | **Shoe rack**: two, then three wagons at once. **Derail**: takes a share of a wagon's full strength. |
| Yard crane | 60 | Drops an iron weight on the roof. Slow, goes through armour. | **Drop ball**: one huge hit that breaks armour. **Grab crane**: lifts a wagon and sets it down further back. |
| Rail brake | 45 | Squeezes the wheels on the rails beside it, to slow them. | **Sand drag**: a long run, works on oil. **Clasp brake**: stops one wagon completely. |
| Rail caps | 55 | Small explosives on the rail, good against groups. | **Blasting box**: wide and slow. **Cap layer**: caps wait on the rail, between waves too. |

Each extra machine of the same kind costs 20% more than the one before, a crane 35%. The two
shoes suit different work: the rack for light crowds and for early waves, the derail for
armour, vans, engines and late waves.

| Wagon | What it does |
| --- | --- |
| Skate | Fast and light. Hides behind whatever is slower. |
| Box wagon | Strong and slow. |
| Plate wagon | Armoured: takes 8 off every hit. |
| Well wagon | Carries two skates, which roll off when it is wrecked. |
| Oil tank | Brakes slip on it and its neighbours. |
| Workshop van | Repairs its neighbours as they roll. |
| Runaway engine | The last wave of a yard; in Endless wave 7 and every fifth after. Cannot be lifted or held, and takes 18 of the 100 sheds. |

**Rare wagons** come from wave 10 in Endless, and at wave 10 of a shift's third yard and waves 9 and 10 of its
fourth. In Endless every second wave has them for sure, and the waves between more often the further you get: one kind
at first, up to three later. The first of each kind is announced in one line, and the Guide says what works.

| Rare wagon | What it does | What works |
| --- | --- | --- |
| Mail van | Very fast, and brakes do not slow it. Pays well. | Quick machines that aim at Vans, all along the track |
| Straw wagon | Takes at least 12 hits, however hard they are. | Drag shoes, not cranes |
| Powder van | Explodes when wrecked and takes the wagons around it along. 18 damage at the sheds. | Wreck it in a crowd |
| Snow plough | Wagons close behind it take half damage. | Strong machines that aim at First |
| Ghost wagon | Takes a quarter of the damage unless a brake slows it. | Machines around a brake |

In Endless the first three waves are always the same kind. After that the seed gives each wave
a theme, and the page shows it before it comes. From wave 8 a wave brings a second
kind of trouble as well, and from wave 12 its bunches come in pairs (from wave 5 where
there are two ways down), so one good answer stops being enough.

From wave 26 in Endless the wagons get heavier: brakes, clasps, derails and powder do three quarters
of what they did the wave before (`HEAVY_STEP` in `src/config.ts`). They work by share, not by
strength, so without this a full yard could hold for hours however strong the wagons grew. The game says so
once, in wave 25. A yard with the best machine on every square, and no price on any, now falls
after 9 to 33 minutes, between waves 27 and 49 (six yards, simulated).

## How it was built

The yard is a pure function. `src/state.ts` holds the whole game in one plain object
and the moves that change it; `src/update.ts` is a single `step(state, dt)`. Nothing
in there touches the page. Whatever happens leaves a *mark* in the state (a bang, a
wreck, a derail) and `src/fx.ts` draws it from its age alone. The mark also says which
machine did it and how hard each wagon was struck; `src/punch.ts` turns that into the
machine's stroke and the wagon's knock. No rule reads it. A yard is only data:
corner cells for each way down, and hills, in `src/yards.ts`.

`tools/simulate.ts` plays the same `step()` with some twenty ways of playing:
careless, sensible, skilled, one kind of machine only, each specialisation alone, good and
bad aims, sending early and never doing it. They play against the clock like you: a machine,
an improvement or an aim takes them a few seconds, and the wagons roll meanwhile.
`tools/search.ts` looks for the strongest one. `tests/balance.test.ts` keeps the promises: a
first run ends around waves 9 to 13 in every yard, carelessness costs sheds from about wave 5,
no single machine will do, what machines aim at matters in every yard, and a skilled player
still runs out of yard.

Every sound is made rather than loaded. `src/sound/kit.ts` keeps a recipe for
each one — a couple of oscillators or a burst of noise through a band, a note to
fall from and to, how long it rings — and `src/sound/engine.ts` plays a recipe
into one master bus. A machine's sound is pitched by what it is: a drop shoe is
a dull thud, a grab crane a slow groan that ends in a clank, caps a pair of sharp
reports; a wagon carries the wagon's own pitch, so the four kinds are told apart
by ear. `Watch`, in `src/sound/cues.ts`, reads the yard between two frames — the
shots, the marks, the machines — and says what was worth hearing. That is the
same thing the drawing does, and the only thing the sound knows about the game:
nothing in `state.ts` or `update.ts` has heard of it.

Twenty machines at double speed would be a wall of noise, so `src/sound/mixer.ts`
stands between the yard and the graph. Six sounds ring at once at most, eight when the extra ones matter; the same
sound is thinned to one in 45 ms; a *minor* sound — a buffer clank — gives up
once three are already ringing, while the ones that matter, a wagon in the sheds
above all, get through a full yard. Everything it lets past is nudged a few
percent in pitch, length and gain, so twenty drop shoes sound like twenty and
not like one. Underneath is a limiter and a short tail on the master bus, so a
wave of them cannot clip. It costs 0.2 ms of a frame at that size — measured
below, over a late wave, with the sound off and on.

What a shift changes is one plain object, `Rules` in `src/rules.ts`: a ticket or a crew
habit is a name, a line of words and a small edit to it, and the yard reads that object
without knowing who edited it. More damage is added up, never multiplied, and a wagon can be
shoved or stopped only so often, so no pile of tickets runs away. The harder shifts are edits of the same kind, in `src/grades.ts`. `src/shift.ts` is the shift itself, plain data that everything random
in comes from its seed, `src/save.ts` reads and checks what the browser kept, and `src/screens.ts` only shows
them. The small scenes on the tickets are played by the same drawings as the board.

## Iterations

**21 Dec 2026 — S1: the board turns to landscape, and the track becomes one
ribbon.** On a wide screen the yard is now drawn on its side — entry at the left,
sheds at the right — with a fixed right-hand column of machine cards, the inspect
panel and the two controls, so the board fills the desktop instead of standing as
a narrow strip: 952 by 622 px and 82 px squares at 1280x800, about 3.3 times the
old area. Under 900 px wide nothing about the picture is turned: the same
portrait yard, now 374 by 573 px at 390x844 with the cards four across.

The rule coordinates never move. `src/view.ts` is new and holds the whole trick:
`place(point, wide)` swaps x and y for drawing and `toLogical` swaps them back for
taps, so `field.ts`, the route, the grid and every tuned number stay exactly as
they were, and the canvas is never rotated or mirrored — which would have thrown
the one hard light down and to the right into the wrong corner. `railPoint` walks
the same route with each corner rounded by a half-tile quadratic, and wagons use it
too, so a wagon and the rails it rides on can never disagree about where a bend is.

The track is one continuous ribbon now: a soft cast shadow, ballast, a lighter
inner band, sleepers stepped along the route and two cream rails offset either side,
each with its own dark offset shade. The ground, the plots, the track and the shed
are the same in every frame, so they are painted once into an off-screen canvas at
device resolution and stamped down with a single `drawImage`; only the machine
sprites, the wagons, the shots and the shed's lamp are drawn fresh. The lamp moved
out of the static shed painter for exactly that reason.

The palette, the type, the cards' small pictures and the wagon and machine sprites
are still the old ones — this iteration is the board and the page grid, and the
next pass is the poster look. Opening the file also got easier: the script tag is a
plain `<script>` now instead of a module, so `dist/index.html` plays from `file://`
with no server. The night's previous verdict was still "pending review".

**22 Dec 2026 — S2: the wagons and the machines are seen from above.** The old
side-on sprites were the last thing on the board still drawn as if the light and
the camera were at eye level; they are gone. A wagon is now a flat body on a cast
shadow, four of them with four colours and four different roofs — a skate with
timber slats, a box with planked sides and a cream stringer, a plate with rivets
and a red stripe, a bogie with three wheels and brass end plates — lit on
whichever long side faces the upper-left light as the wagon turns, so the lit half
and the shadow never disagree. Wagons draw in ascending distance order, so the
one further up the line lies over the one behind it.

A machine is a slate base with brass bars for its mk under it, and one saturated
shape on top: the chock's ring and wedge, the magnet's blue drum and its cream
beam, the sand drag's four orange faces around a sand pan, the fog signal's red
lamp. Each keeps its last aim and swings towards the wagon it is firing at at up
to 8 radians a second by the shorter way, holding still when nothing is in reach;
the aim is `atan2` between the two points *as drawn*, so on the turned board a
machine points the way it looks rather than at a phantom quarter-turn off, which
is what the side-on sprites' `- PI / 2` had been hiding. Shots are the poster's
small marks: a chock tumbling at 12 radians a second, a straight magnet beam from
the jib tip to the wagon, a red fog dot with a cream ring. Pops are one size now,
18px bold with a 4px navy edge under it. Everything shadows down and to the right
by its own height: 4 for a skate, 11 for a bogie, 12 for a shed.

Two layout fixes come with it. On the phone the picked machine's inspect panel
used to make the page grid grow a second column — the board slid into it and the
message line collapsed to 8px, with Send wave down to 71. Every item of the
narrow grid now claims column 1, and a test reads the stylesheet to make sure it
stays that way. The hint's "choose a machine below" was also wrong on a wide
screen, where the cards are to the right.

**22 Dec 2026 — S3: the poster's margin, and a board that keeps up.** The page
around the yard is now set in Barlow Condensed on navy: the title and four numbers
on one ruled line, cards that carry the machine's own drawing, its price and what
it is for, and one signal-red **Send wave**. While a wave runs that button counts
the wagons left and its blue drains away. The Ledger is a sheet from the right (the
whole screen on a phone) with every machine and wagon drawn beside its entry. A
phone held sideways gets the turned board too. Two weights of the font are in
`fonts/`, taken from `@fontsource/barlow-condensed` 5.3.1 with its OFL-1.1 licence.

S1 and S2 had made the board slower than the old one, mostly from stamping the
whole still picture every frame. Now a frame puts back only the patches the last
frame drew on (`src/stamps.ts`), the machines' bases are part of the still picture,
and each wagon and each turning part is painted once at the screen's own pixel size
and stamped after that. Between waves nothing is painted until something changes.

The magnet's beam now runs from the crane's magnet to the wagon as drawn, and the
crane follows that wagon while the beam is live; it used to start from the shot's
own place in the air. Where wagons bunch up in the sand they still overlap, because
the rules let them, but the short ones now lie on top of the long ones, each has a
dark edge, and their health bars stack instead of hiding one another.

**22 Dec 2026 — the rework.** Playtesting said three things: a crane is not a laser,
upgrades should matter, and there was no real challenge. The machines are now real
yard equipment that visibly throws, drops, squeezes or lifts, and each becomes one of
two things. Wagons queue and arrive in mixed bunches, some of them awkward company.
Machines can be told what to go for, the next wave can be sent early, the board shows
what a machine will cover before you pay, and a run ends with a page that says how it
went. The rules are new, so **Best** starts again; the old one is kept in the Ledger.
The page now works out the board's size from the window, so the controls stay against
it at any shape. The shake, the flash on Sheds and the 2x switch come from
Tachikoma's S5 and S6 pass.

**22 Dec 2026 — more yards.** The one yard became five, each with its own best; the
best from the first yard carries on as Hairpin's. Rails can now pass under a bridge or
through a hill, and two ways down can share a stretch, where wagons take turns. Waves
4 to 8 are stronger, so a careless yard loses a wagon or two early instead of
collapsing at once, and a runaway engine takes 18 of the 100 sheds, not a third.

**22 Dec 2026 — harder for people who know what they are doing.** A sensible player
used to reach wave 19 nearly unhurt. Wagons now pay the same all night, late waves mix
two kinds of trouble and send bunches in pairs, and cranes cost more each. The drag
shoe's two futures are closer in strength. A grab crane sets a wagon down only where
there is room, and the others keep that place free. The next wave is shown on every
screen size. Everything that turns is now painted once for each of 64 angles and
copied, and the parts of a wagon under a bridge or a hill are covered afterwards instead
of clipped, which makes the yard about half as fast again on a slow machine.

**23 Dec 2026 — the yard is heard.** It was silent; now every machine has its own
short sound and so does everything that happens — buffers clanking, a wagon
stopped, a wagon into the sheds, a wave sent, a wave called early, a machine
turned into one of its two kinds, a won wave, a new best and a lost run. All of
it is made in the browser out of oscillators and a filtered burst of noise: no
audio files, nothing copied, nothing to download. Sound is **off** until you turn
it on with the **Sound** button in the footer — 44 px, reachable with the
keyboard, remembered between visits — and nothing plays in a hidden tab or while
the run is paused. A full yard at double speed stays pleasant because a mixer
caps the voices, thins repeats and lets the shed hit through. The rules, the
balance and the saves are untouched and the tests are green; in a late wave with
twenty machines a frame costs 0.2 ms more with the sound on than with it off.
The night's previous verdict was still "pending review".

**23 Dec 2026 — the shift.** Playtesting said: very fun now, a bit too hard, and towers
should grow between levels. So yards can be played in a row, with tickets between them and
crews that learn. Two well-loved kinds of game showed what makes that work: gem-guarding tower
defences where levels feed a tree you can always take back, and horde games where you pick one of three. From them
come the principles only: a choice should change how you play, a favourite should
grow, and nothing should be a trap. There is a sixth yard, and every yard by itself starts with 130 brass instead of 120.

**26 Dec 2026 — the yard waits for you to read.** Opening the Ledger or the Depot holds
the yard, and closing it lets it roll on. P works in the Ledger too, and settles whether it
stays paused afterwards. The hint no longer talks about a card you have put away.

**26 Dec 2026 — the lever frame.** The tickets and crews last one shift; this is what
lasts longer. The rule for every lever: it changes what you do or it goes. A line that let
two waves overlap for free was thrown out, because it made every simulated player worse.

**29 Dec 2026 — harder turns.** A first-time player won the first shift without being in danger,
and then found nothing harder to do. Now a win opens the next of three harder turns, and from the first
of them what the sheds lose follows you down the line. The first try gave back half; the simulator's strong
player hardly noticed, so it is a third. A phone now says what a machine does before it costs
anything, and shows what a new wagon does even over an open panel. An engine rolling on alone
no longer takes half a minute to watch: in one yard played both ways, 9 seconds instead of 26
and the same sheds left. The steps are the same, only quicker, so the day turn's figures did not move.

**29 Dec 2026 — the lamp.** A second blind tester found that the night turn was the same game,
a little faster. So the speed went, and the night got a lamp: your first machine carries it,
machines near it work as by day, and those further off are slower. Where to build first is now a
question in every yard, and you see the light before you place it. Whistle up, the lever for
sending early, paid whatever happened next; now half of what it pays is a bet on a clean wave.
And a lost yard says which wagons broke through, how much of the sheds each kind took, and
what stops the worst of them. A third blind tester spent everything early and had nothing left
for the last wave, so a yard now says at its start which engines that wave brings. A fourth took
a first wording, "save up", at its word and lost with a full purse; it now names the machines to
build instead, those that are best against that very engine. The first four waves are still too
quiet; that is next.

**30 Dec 2026 — a tree of levers.** The owner asked for something that grows between rounds, also
after a loss. The frame was that already, but slow and hidden in the Depot. Now every yard
pays, the page after it shows what the pay can buy, and there are twelve levers more, with a sixth line
about machines that help each other. The simulator set the economy: with the
design's first prices the day turn was soon a formality for the average player, so there are fewer
tallies, and the deeper levers cost more.

Someone who had never seen it then played it blind. They wanted one more go, but found the levers
too many at once and their words like homework. So the first yard now offers three plain levers,
also on a phone; a tap in the frame only reads, and the button throws; no ticket looks chosen
before you choose; and the bonus for sending early stands on the button all the time it can be had.

That first version still had two faults. A lever cost one tally and then five, so after most yards
there was nothing to buy; and the frame was a page of text boxes. So the prices became 1 to 3 and
the levers got notches, and every lever got a plate drawn from the game's own art.

The next blind tester looked forward to a lever, saved seven tallies for it, and then felt nothing.
Most of what the levers did was too small to notice, and nothing in the yard said it had
happened. So the first notches grew, and the levers now sign their work: names, chevrons and stars in the yard,
and a line on the page after it. The tester's thumb also hit a ticket as the page came up under it, so
the first half second of that page takes no taps.

A third tester did not much look forward to the page after yards 2 to 4, then took a ticket on purpose for the first
time before yard 5, and saved three tallies for **Five and no more** in the next shift. The simulator,
run again, showed that lever to be nearly free: its limit of 8 or 7 machines seldom hurt, and it took
a beginner's day turn with a full frame from 59 wins in a hundred to 94. It no longer adds reach, and the plate that
says 5 now also says how it gets there. The middle yards still have too little at stake.

A review then found what matters most in a game that grows: a first throw could lose what an old
save had thrown, if a shift was under way. It also bought levers it never heard of again, and
could not see the third ticket on a phone. So the frame is never written from the shift any more, the page
after a yard always tells of the newest lever, and on a phone all three tickets and the levers for
sale are in sight together. Five of the old levers got back the strength they had.

**30 Dec 2026 — the day rolls on.** The owner played it and said: "it shouldn't pause between
waves". So the game no longer stops for a tap. The Send button became the clock: which wave is
next, in how many seconds, and what sending it now pays, which reaches nothing just as the wave
comes by itself. Once the rails are empty the wait is cut to a few seconds, shortest after the
first waves, where every tester had named dead time. Only a shift's very first wave waits, for a
machine to meet it. An automatic send never counts as sending early, so the Express levers still ask
for a tap. The simulated players used to think for free between waves, so they were given a
hand that needs time. That showed a cost: a newcomer who never taps early now earns nothing for it,
and fell two waves short in the single yards. Those pay 5 more brass a wave, which puts it back.

A review then found that the clock promised what it could not keep: it said 34 seconds and fell to 4 when
the rails emptied. Now it counts only when it is sure. **Late fare** and **Overtime** add their
seconds after empty rails too, where they used to give one or two. And what the yard has to tell no
longer wipes the card or machine you are reading. It waits until you put that away, a loss first.

**30 Dec 2026 — plain English.** The owner stopped at the word "dearer". Every text a player reads was
gone through: names keep their flavour, but the sentence that explains uses everyday words, says the
effect first and takes two short sentences at most. The lever frame is now just Levers, tallies are tokens,
marks are levels and the Ledger is the Guide. `tests/words.test.ts` holds a short list of words that
may not come back.

**30 Dec 2026 — twelve waves.** The owner asked for more waves in each yard: "Try 12." Twelve of the same would
only have been longer, so a yard now has a shape (see A shift), its waves are closer together, and
the rails are rarely empty after wave 4. A yard takes about twice as long as before, so a shift
is four yards, not six, and gives two tickets after each so that you still build up as much. It
is still longer than it was, so the yard you are in is saved too. Measured by the simulator's
three players on the day turn, 100 shifts each:

| | Five waves, six yards | Twelve waves, four yards |
| --- | --- | --- |
| Minutes for a won shift at 1x (beginner, average, strong) | 22, 20, 16 | 26, 25, 23 |
| Minutes for one yard at 1x | 3.3, 3.1, 2.8 | 6.5, 6.3, 6.1 |
| Waves 1 to 4: part of the time with empty rails | 46, 26, 14% | 37, 27, 18% |
| Waves 5 to 8 | | 7, 3, 0% |
| Waves 9 to 12 | | 2, 0, 0% |

The same round took in a review's notes. News that waited while a card was open could come out after
something newer, and be untrue; now the newer drops it. On a short phone the message has two lines, so
the yard's idea is no longer cut. And some words got simpler: you defend a yard, sell a machine, and
the harder turns are the Late, Night and Frost shift (the lever of that name is now Night repairs).

At 2x the minutes halve. A yard pays two tokens, or one if you lose it after six waves, so
the levers come at about the same pace. A shift saved before this carries on: the yards past the fourth are left out,
but every yard it had already defended is paid for.

**30 Dec 2026 — time to upgrade, Endless and rare wagons.** The owner chose twelve waves, because "5 is not enough
time to upgrade towers", and asked for an endless mode "with some more rare trains at later levels". So brass
and strength were set again with that in mind: see How many upgrades. The mode was half there: one yard by
itself already counted waves. It is now Endless, starts softer, and opens yard by yard; a save
from before keeps all six open. The rares had to change what you do, not just last longer, so each breaks one habit:
leaning on brakes, on heavy hits, on one spot. The first try put them in every late yard of a shift, and the average player's
day fell from 70 to 53 wins in a hundred; ordinary wagons there are a little weaker now to make room for them.

**1 Jan 2027 — machines you can feel.** Playtesting said that the machines did not seem
to do much. Each now shows its work as it happens, and the numbers behind them are the
same as before. The thrower draws back and drives forward, a weight rests a moment where
it fell, brake beams close and bite, a clasp shuts its jaws. The wagon answers in the same
instant: a shoe shoves it, a weight presses it down, a cap throws it up, a derailer tips
it. How far it goes follows how much strength it lost, a hard blow also makes it flash,
and a shot that armour turns away only glances off. The health bar shows the piece just
lost in white before it runs down. Only the strongest blow on a wagon shows, and marks get smaller when many
machines work at once. With reduced motion nothing shakes or flies: each kind of machine
leaves a still shape instead, larger for a harder blow.

**1 Jan 2027 — weight.** The stronger machines were liked, but they still appeared from nowhere. Now a machine goes
up in half a second: its slate lands, its fittings drop on, the working part goes in the way it will later
work, and the bolts go down with a puff of dust. A level strikes one more brass bar, a new kind takes the old parts off first, and a
sold machine lifts away. The drawing is late, never the machine: it works from the same step as before
(`src/motion.ts` keeps the time, `src/works.ts` draws it), so no number in the balance moved. Everything else that used to jump, on the board and
on the page, now moves by the same few times and one curve: 0.12 s to go, 0.18 s to come or change, 0.24 s for a number to
run. Nothing waits for it. What fades out can no longer be pressed, and a tap goes through to what lies behind.
With reduced motion it all changes at once.

**1 Jan 2027 — three small faults.** The machine cards can be tapped the moment a panel over them closes; they used to
miss a tap in the first tenth of a second. Closing a panel no longer leaves a faint line on the rails. And a yard left
in its very last second now ends as it would have, where it used to start again from wave 1.

## What I would do next

- **Levers with fewer steps that change a rule**, in place of three small ones. It waits until twelve waves have been played for a while.
- Something to *do* against the last **engine** once it has rolled past every machine. Now it is
  only quicker to watch.
- A **scrap yard**: some runs, a wagon you stop stays on the ballast as an
  obstacle, so the yard slowly fills with the things you beat.
- A second reason to build a **sand drag** beyond slowing things: a sanded wagon
  could take more damage from chocks, which would make the two work together
  rather than simply stack.
- **Signals you set yourself**: a lever machine that holds a wagon at a signal
  until you say go, turning the wave into something you conduct rather than
  merely survive.
- A quiet **trailing wagon** that drops brass as it goes, so the middle of a wave
  has its own small decision in it.
