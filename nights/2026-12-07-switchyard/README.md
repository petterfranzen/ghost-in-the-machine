# Switchyard

A daylight shunting yard. Runaway wagons roll down the rails toward the sheds at
the foot of the yard, and you stop them with what a real yard has: drag shoes,
cranes, rail brakes and detonating caps. A run starts when you send a wave and ends
when the sheds are full. **Best** is the most waves you have cleared in that yard.

It is about choices. Every machine turns into one of two things, you tell it which
wagon to go for, and you may send the next wave before the last one is done, for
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
node tools/pause-check.mjs   # the yard holds behind the Ledger and Yards, same needs
```

`?seed=<anything>` in the URL changes the order the wagons come in — the same
yard, a different roll of it. The simulator uses the same seeds.

## Everything you can touch

| What | What happens |
| --- | --- |
| **Tap a ballast square** | Picks it out. Then tap a machine card to build there. |
| **Tap a machine card** | Arms it for one placing: every free square lights up, and the one under the mouse shows the machine and its reach. Tap the card again to put it down. |
| **Shift while placing** | Keeps the machine in hand to place another. **Escape** or a right click puts it away, and the hint says so. |
| **Tap a machine in the yard** | Shows its reach and the rails it covers, and opens its panel in place of the cards. |
| **Goes for** | What it strikes first: first, last, heavy, weak, fast, crowd or vans. The next one you build remembers it. |
| **Mark 2, 3, 4** | Improves it. At mark 3 you pick one of two: the first tap explains, the second buys. |
| **Scrap** | Refunds 60% of everything you put in. |
| **Long press the yard** | Shows every machine's reach at once, until you let go. |
| **Send wave** | Sends the wave shown above it. Once the last wagon is on the rails you can send the next, for a bonus that runs out in 30 seconds. |
| **Pause** or **P** (Space too, when no button has focus) | Holds everything still and quiet. You can still look, build, upgrade and aim; no wave can be sent until you resume. Leaving the tab during a wave pauses it. The Ledger and Yards hold the yard while they are open; P there keeps it paused after you close them. |
| **2x** | Runs the same rules twice as fast. |
| **Sound** | The yard's sounds, made in the browser: each machine, each thing that happens. Off until you turn it on, and then remembered. |
| **Arrow keys on the yard** | Move from square to square; Enter builds the machine in hand, Shift+Enter keeps it. |
| **Yards** | Five yards to choose from, with a map and your best in each. All are open from the start. |
| **Ledger** | Every machine, what it becomes, and every wagon. |

The first visit also opens a short walkthrough pointing at each counter; it is
skippable, and it will not come back once skipped.

## Something to discover

- **Wagons cannot pass each other.** Quick ones bunch up behind slow ones, which is
  good for a bang and bad for anything that strikes one wagon at a time.
- **Plate** takes 8 off every blow. Drop something on it, derail it, or crack it.
- **Oil** makes brakes slip on the tank and on the wagons around it. Sand still grips.
- **A workshop van** mends its neighbours. Tell a crane to go for vans.
- **A machine between two runs** of rail covers both, and a grab crane there can set
  a wagon down a long way back.
- **A brass skate every fifth wave** is worth six times the brass.

## The yards

| Yard | What to plan around |
| --- | --- |
| **Hairpin** | One line folded back on itself. A machine between two runs covers both. |
| **Flyover** | The line crosses over itself, so the squares at the bridge see every wagon twice. |
| **The hill** | Nothing can touch a wagon inside the hill. Be ready on both sides. |
| **The points** | Two ways round, and the points change after every bunch. |
| **Two inclines** | Wagons come from opposite corners to sheds in the middle. |

Every yard is drawn by hand on the same squares and keeps the first one's symmetry:
a mirror, a half turn, or a repeat. Each has one number that sets how strong its
wagons are, found with the simulator, so a first run ends at about the same wave in
all of them.

## Machines and wagons

| Machine | Cost | What it does | At mark 3 |
| --- | --- | --- | --- |
| Drag shoe | 25 | Slings an iron shoe under a wheel. Quick, weak against plate. | **Shoe rack**: two, then three wagons a throw. **Derail**: takes a share of a wagon's full strength. |
| Yard crane | 60 | Drops an iron weight on the roof. Slow, goes through plate. | **Drop ball**: one huge blow that cracks plate. **Grab crane**: lifts a wagon and sets it down further back. |
| Rail brake | 45 | Squeezes the wheels on the rails beside it. No damage. | **Sand drag**: a long run, works on oil. **Clasp brake**: clamps one wagon to a stand. |
| Rail caps | 55 | A cap on the rail that bangs under a crowd. | **Blasting box**: wide and slow. **Cap layer**: caps wait on the rail, between waves too. |

Each machine of a kind makes the next one of that kind 20% dearer, a crane 35%. The two
shoes suit different work: the rack for light crowds and for early waves, the derail for
plate, vans, engines and late waves.

| Wagon | What it does |
| --- | --- |
| Skate | Fast and light. Hides behind whatever is slower. |
| Box wagon | Solid and unhurried. |
| Plate wagon | Takes 8 off every blow. |
| Well wagon | Carries two skates, which roll off when it is wrecked. |
| Oil tank | Brakes slip on it and its neighbours. |
| Workshop van | Mends its neighbours as they roll. |
| Runaway engine | Wave 7 and every fifth after. Cannot be lifted or held, and takes 18 of the 100 sheds. |

The first three waves are always the same kind. After that the seed gives each wave
a theme, and the page shows it before you send it. From wave 8 a wave brings a second
kind of trouble as well, and from wave 12 its bunches come in pairs (from wave 5 where
there are two ways down), so one good answer stops being enough.

## How it was built

The yard is a pure function. `src/state.ts` holds the whole game in one plain object
and the moves that change it; `src/update.ts` is a single `step(state, dt)`. Nothing
in there touches the page. Whatever happens leaves a *mark* in the state (a bang, a
wreck, a derail) and `src/fx.ts` draws it from its age alone. A yard is only data:
corner cells for each way down, and hills, in `src/yards.ts`.

`tools/simulate.ts` plays the same `step()` with some twenty ways of playing:
careless, sensible, skilled, one kind of machine only, each specialisation alone, good and
bad aims, always and never calling early. `tools/search.ts` looks for the strongest
one. `tests/balance.test.ts` keeps the promises: a first run ends around waves 10 to
15 in every yard, carelessness costs sheds from about wave 5, no single machine will
do, what machines aim at matters in every yard, and a skilled player still runs out of
yard.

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

**26 Dec 2026 — the yard waits for you to read.** Opening the Ledger or Yards holds
the yard, and closing it lets it roll on. P works there too, and settles whether it
stays paused afterwards. The hint no longer talks about a card you have put away.

## What I would do next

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
