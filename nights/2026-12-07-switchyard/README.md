# Switchyard

A daylight shunting yard. Wagons are pushed over the incline at the top and roll
down the rails, gathering speed, toward the sheds at the foot of the yard. You
build track brakes on the ballast beside the line — wheel chocks, a magnet crane,
sand drags, fog signals — and you stop them, wagon by wagon, wave by wave. There
is no clock and nothing to click in a hurry: the run starts when you send a wave,
and it ends the moment the sheds take more than they can hold.

Every wagon is a small puzzle of weight and armour, and the rails double back on
themselves, so where you build matters more than how much you build. Nothing is
scored except the one thing you want to know: **Best**, the most waves you have
ever cleared.

## The language, and why

**TypeScript**, compiled by esbuild into one plain `dist/app.js`. This was a
revision of an earlier night on the same branch, so the language stayed put; it
earns its keep here because the whole yard is one typed state object. `GameState`
is checked at every seam — the headless simulator, the unit tests and the page all
drive the *same* `step()`, so a rule cannot quietly mean two different things in
two places. The bits that would be fiddly in a dynamic language are the bits this
game is made of: the four machine kinds, the four wagon kinds and their specs are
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
npm test           # node --test: the rules and the drawing sums, no browser needed
npm run sim 300    # headless balance runs
```

`?seed=<anything>` in the URL changes the order the wagons come in — the same
yard, a different roll of it. The simulator uses the same seeds.

## Everything you can touch

| What | What happens |
| --- | --- |
| **Tap a ballast square** | Picks it out; the square rings in brass. |
| **Tap a machine card** | Builds on the picked square (or arms the card, so the next squares you tap get that machine). |
| **Tap a machine in the yard** | Inspects it: its reach appears, its upgrade price, and what it is for. |
| **Upgrade** | Spends brass for more damage and reach — four marks. |
| **Scrap** | Refunds a little over half of everything you put in. |
| **Long press the yard** | Shows every machine's reach at once, until you let go. |
| **Send wave** | Pushes the next wave over the incline. The gap between waves is yours. While a wave runs, the same button counts down the wagons left. |
| **2x** | Runs the yard at double pace: the same rules, stepped twice a frame. It remembers, so a whole run can be hurried along. |
| **Ledger** | The card for every machine and every wagon, on screen, always. |

Switchyard is silent — there is no sound, no `<audio>` and no sound button
anywhere in it, so nothing on the page wants a volume slider.

Between waves, the message line leads with what is next: a picture of every wagon
kind due, and how many of each, worked out from the wave's shape rather than by
dealing the wave itself (so the promise cannot disturb the run).

The first visit also opens a short walkthrough pointing at each counter; it is
skippable, and it will not come back once skipped.

## Something to discover

- **Armour.** A plate wagon eats 3 points of every hit and a bogie van 6, so
  chocks and fog signals barely scratch them — a magnet crane's heavy arcs are
  what gets through. The Ledger says so, and the game introduces each wagon the
  first time it rolls on.
- **Reach.** The rails run out and back down the yard, so a machine built on the
  ballast between two runs covers both. The best yards are built in the middle.
- **Sand drags do no damage at all.** They halve the speed of everything crossing
  them, which doubles the reach of every other machine. They are the multiplier,
  not the damage.
- **A brass special every fifth wave**: a gold-coloured wagon worth six times the
  brass, and faster than anything else on the rails.
- **The sheds' lamp** goes amber-to-red as the sheds fill up, so you can read the
  danger without reading the number. It sits on the shed's navy post and is the one
  piece of the board repainted every frame, so it turns the instant a wagon lands a
  bite — the ground, the plots, the track and the shed itself are painted once.

## Machines and wagons

| Machine | Cost | Does |
| --- | --- | --- |
| Wheel chock | 25 | Quick throws at the nearest wheel; cheap, and it pays for itself early. |
| Magnet crane | 50 | Long reach, heavy arcs; the answer to armour. |
| Sand drag | 40 | No damage: sands the rails so everything crossing crawls at half speed. |
| Fog signal | 65 | Detonating cap that bursts across a cluster, but only fires slowly. |

| Wagon | Comes from | Does |
| --- | --- | --- |
| Skate | wave 1 | Fast, flimsy, and there are a lot of them. |
| Box wagon | wave 3 | Solid and unhurried; nothing special but the weight. |
| Plate wagon | wave 5 | Armour 3; light hits are eaten by the plate. |
| Bogie van | wave 8 | A slow wall of rivets, armour 6. |
| Brass special | every 5th | Six times the brass, and quick. |

## How it was built

The yard is a pure function. `src/state.ts` holds the whole game in one plain
object and the moves that change it; `src/update.ts` is a single `step(state, dt)`
that releases wagons from the wave's timetable, moves them, applies the sand
drags, fires the machines, flies the shots, takes the leaks and pays out a cleared
wave. Nothing in there touches the DOM or a canvas. `src/render.ts` and
`src/sprites.ts` are a read-only pass over that same state, and
`tools/simulate.ts` drives the identical `step()` headlessly — which is how the
curve got tuned, and how I knew a first layout left almost nowhere to build.
On the ladder it clears 38 waves with a balanced mix of machines, 30 building
magnets first, and 8 with chocks alone — so the way you spend matters far more
than the seed does.

Two smaller choices worth naming. The rails are a list of corner cells in
`src/config.ts`; `src/field.ts` walks that list into a route, mills the route into
a distance-in-pixels lookup (`pointAt(dist)`), floods the grid for rail cells and
hands back the ballast squares. So a wagon's whole existence is one number — how
far along the rails it has come — and the renderer, the shots, the sand drags and
the simulator all agree about where that is. And when the sheds fill up, the run
resets *in place* (`Object.assign` onto the same object, `src/state.ts`), so every
holder of the state — the frame loop, the HUD, the pointer handlers — keeps
working without a single re-registration: no game-over screen and no button: the sheds
refill, Best keeps the high-water mark, and the next run waits for you to send it.

## Iterations

**22 Dec 2026 — S5 and S6: hits that land, and a pace of your own.** With the sound
off, a wave used to be a report you had to read after the fact: a wagon's health
bar had dropped, or it was gone. Now every hit lands visibly. A machine kicks back
along its aim when it fires; a wagon flashes where it was struck; a fog signal's
cap bursts out to the radius it really splashed at; a wreck throws its own two
colours across the ballast and puffs dust; a sand drag leaves grit on the rails it
covers, and wagons crawling through it scatter more; a wagon that leaks rather than
wrecks shakes the whole board, flashes the shed cream and turns the **Sheds** number
red. All of it is read off the state from outside, so `update.ts` — the rules — is
untouched, and the effects cannot change a run.

S6 is the pace. The message line now shows the next wave before you send it, and a
44 px **2x** switch beside Ledger runs the yard at double speed by stepping the
same rules twice a frame — the same `dt`, never a longer one — so 2x is the same
run, hurried, and not a re-tuned one.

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

**Effects that watch, and never touch.** `src/fx.ts` holds S5, and it is written as
a spectator. Each frame it compares object identity with the last frame — a shot
that is new means the machine under its start point fired, a shot that has gone
landed at its target, a wagon whose `hp` fell was hit, a wagon that has left the
rails was wrecked if its `hp` was gone and leaked if it was not — and turns those
into particles, rings and flashes. It never writes to the state, which is why
`step()` can be trusted not to care whether it is running: a unit test plays sixty
seconds of `seed=a` with and without it and compares the two runs field by field.
The particles live in one fixed pool of 160, oldest reused, so a busy frame
allocates nothing. Every effect marks the patches it draws on *and* the ones it has
just left, because the board repaints only what changed — the one thing the
incremental board from S3 asks of anything drawn on top of it.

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
- A **wreck pile**: seven rectangles of a wagon's own colours are thrown out and
  then swept away. Let them lie where they fall for the rest of the wave, and a
  long wave slowly fills its own corner of the yard.
