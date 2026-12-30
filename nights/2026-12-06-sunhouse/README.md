# Sunhouse

A garden deck-builder written up as a botanical field journal. Over three years
of Thaw, High summer and Gale you sow, tend and process crops in a small
sunhouse, fill orders for three village regulars, and race the village's
**Bloom** against the **Frost** creeping up the glass. Every Bloom you bank
pushes the Frost back; **Blight** in the beds is the third pressure, and it
makes each Gale bite harder.

You choose what each year holds, what your crops turn into, and which of four
glasshouses to play in. There are no timers and no scores. A first run explains four things, and
the rest of the page appears as it starts to matter. Every card, gauge, day,
regular, order and almanac page explains itself when you hold it, hover it or
focus it, and **?** has the rules on one page.

## Iterations

- **29 December, the first days.** Year 1 took a week to reach a choice that
  matters. Now two of the house's own crop stand in the planters on the first
  morning, one ripe and one two days off, so there is something to pick, an order
  to aim for, and a strain to choose on day 3. The Walled garden starts with
  sweet peas. A third blind tester cut the hedge a second time without seeing that
  it would end the run, and let two strains use up the flowers a wedding asked
  for. So the big choices now say what they cost: the hedge names its Blight, the
  goods lost from every harvest and the Frost at the next Gale, and the second cut
  puts that first; a strain says which good it ends; an occasion says which of its
  goods nothing you grow gives. The sheet before a Gale tries each thing it names
  on a copy of the run and plays the night: a move helps if you then own or have
  earned more than without it, and nothing else is worse. A test follows every
  suggestion on thousands of such evenings, and tries every move the sheet did
  not name. On a season's last day the orders say "last day", because what is
  unfilled goes with the season.
- **29 December, the Gale post.** The Gale was three days with nothing to decide.
  Now next year comes by post while the lanes are shut: a seed catalogue on its
  first day, next year's occasion on the second, the Thaw's first orders on the
  third. What you sow in a Gale is sown for something you can see, and the Thaw
  opens on a plan instead of a stack of choices. A run saved before this gets what
  it has not had yet. A run lost as the Gale arrives no longer asks for a choice
  first. A second blind tester won on a phone and on a desktop, and asked for two
  more things. The evening before a Gale now names everything the night will take
  (bare beds, what Blight withers, goods that spoil), End the day asks once if
  something can still be done, and pressing it with plays left says "Skip 2 plays?"
  first. On a phone both of a regular's orders stand under each other, where
  arrows used to hide one. The button that takes a packet, a strain or an
  occasion stays in view on the smallest phones, and picking one no longer
  scrolls the page back up.
- **29 December, after a blind play-test.** A tester who had only been sent the
  link won on a phone and lost a run on a desktop. Three changes. With every
  planter taken, a spare seed is dug in beside a growing crop, so the first
  summer no longer has days with nothing to play. The Frost texts say what
  tonight adds, count the stove, and before an evening that ends the run the
  page asks and names what could still be done. A choice that lasts (a
  packet, a strain, an occasion) is picked first and taken with a button, so a
  held finger or a stray tap takes nothing.
- **26 December, iteration 5.** Harder levels for each glasshouse: win one and
  the next opens. Every glasshouse climbs a ladder of its own, one new rule a
  step, and the rules ask for a different plan instead of taking something away.
  Every level won can be picked again, and its rules can be read before the run
  and during it. What has been won is kept in one place, so the level shown is
  the level played, for old saves too. The Frost gauge tries the basket out
  before it says anything about it, and never names a delivery that loses the
  run. On a phone two arrows turn a regular's orders. Level 1 plays
  exactly as before.
- **23 December, after QA.** Fixed: ending the last day short of the goal crashed
  the page and lost the run. The third Gale's arrival is now the end, as the texts
  say. The Frost forecast covers the whole Gale, crops that will rot say so the
  evening before, a hand is dealt before any choice, and a double click ends one
  day. A first run shows less at once. Two tabs share one run. Balm daisy
  gives 1 herb (was 2), and Millwheat 3 flour and 1 grain (was 4 flour): in each
  case one strain of the pair was clearly better. The Sea wall has a new tin.
- **22 December, iteration 4.** The run is now something you steer: crops change
  into one of two strains, each year opens with a choice of two occasions, a
  delivery costs a play, and three harder glasshouses open as you win. Why: the
  owner's verdict asked for more decisions, a clear direction and weaker
  growth, and the simulator agreed (below).
- 21 December: the sunprint art direction. Rules unchanged.
- 6 December, iterations 1 to 3: walkthrough and explanations, then the move
  from a card duel to a race of Bloom against Frost, then the run summary.

## Iteration 5: a harder setting

The playtest verdict said skilled play nearly always won, and the owner wanted a
real challenge. Every glasshouse now climbs a ladder of its own. Each level adds
exactly one rule to the level below it. A ladder never repeats the glasshouse's
own rule (the sea wall already has salt air, if only once a year).

| Glasshouse | Level 2 | Level 3 | Level 4 | Level 5 | Level 6 |
|---|---|---|---|---|---|
| Walled garden | Fair shares | The long walk | Salt in the air | Bare beds | Loose panes |
| Sea wall | Fair shares | The long walk | Loose panes | – | – |
| North slope | Fair shares | The long walk | Salt in the air | Bare beds | – |
| Old ruin | The long walk | Fair shares | Salt in the air | Bare beds | – |

| Rule | What it says | What it asks for |
|---|---|---|
| Fair shares | Deliver to the same regular twice in a row and the second order earns 5 less Bloom. | Grow for more than one regular, and mind the sequence. |
| The long walk | Every delivery is its own walk to the village. | Fewer, bigger orders; a full basket no longer goes for one play. |
| Bare beds | Every planter standing empty when a Gale comes adds 3 Frost. | Sow for the Gale, not only for the harvest. |
| Salt in the air | Fresh goods spoil when the Thaw ends and halfway through High summer too, not only when a Gale comes. | Dry, mill and press as you go, or have an order ready for the harvest. |
| Loose panes | When a Gale comes, every Blight adds 6 Frost, not 3. | Fewer deliveries late in summer, or compost first. |

An earlier version had "No fuel" (the stove never lights) and "One order at a
time". Both took a tool away without giving a decision back, and between them
they made the top levels of two houses unwinnable, so they are gone. The stove
works at every level.

**What the levels do.** `node tools/levels.ts 48 1500`: the look-ahead
player, who simulates a week ahead and sees only what a player sees, over 48
runs a row; and the plain player, who follows sensible habits and never plans
for the rules, over 1500.

| Glasshouse | Level | New rule | Look-ahead | Plain |
|---|---|---|---|---|
| Walled garden | 1 | none | 100% | 52% |
| Walled garden | 2 | Fair shares | 98% | 36% |
| Walled garden | 3 | The long walk | 96% | 29% |
| Walled garden | 4 | Salt in the air | 88% | 21% |
| Walled garden | 5 | Bare beds | 85% | 8% |
| Walled garden | 6 | Loose panes | 54% | 1% |
| Sea wall | 1 | none | 96% | 39% |
| Sea wall | 2 | Fair shares | 96% | 24% |
| Sea wall | 3 | The long walk | 94% | 18% |
| Sea wall | 4 | Loose panes | 50% | 2% |
| North slope | 1 | none | 96% | 25% |
| North slope | 2 | Fair shares | 85% | 9% |
| North slope | 3 | The long walk | 88% | 6% |
| North slope | 4 | Salt in the air | 81% | 6% |
| North slope | 5 | Bare beds | 58% | 1% |
| Old ruin | 1 | none | 98% | 14% |
| Old ruin | 2 | The long walk | 85% | 11% |
| Old ruin | 3 | Fair shares | 81% | 8% |
| Old ruin | 4 | Salt in the air | 75% | 6% |
| Old ruin | 5 | Bare beds | 58% | 3% |

**One target does fit all four glasshouses.** The aim was that the look-ahead
player wins the top level 35 to 60% of the time, and it holds in each: 54, 50, 58
and 58%. With 48 runs a row that column is good to about fourteen points either
way, so the North slope's levels 2 and 3 are the same number; the plain player's
column, with 1500 runs behind it, falls or stands still at every step.

**What it does not do** is give the plain player a chance at the top: that player
wins 1 to 3% there. The top levels want planning for their rules, and the levels
below are there to learn it on. Most of the climb is in the last two steps.

**Spare seeds and the Gale post (29 December)** leave the odds of level 1 where
they were. The rule-of-thumb player, 1500 runs from seed 1000 and 1500 from seed
5000, with the same rules of thumb in all three columns:

| Glasshouse | Before | With spare seeds | And the Gale post |
|---|---|---|---|
| Walled garden | 49 and 45% | 50 and 50% | 50 and 49% |
| Sea wall | 36 and 35% | 37 and 37% | 36 and 38% |
| North slope | 19 and 16% | 21 and 21% | 21 and 18% |
| Old ruin | 16 and 15% | 18 and 17% | 15 and 15% |

A row of 1500 is good to about two and a half points. To repeat the last column:

    ROWS=walled1,sea1,north1,ruin1 node tools/levels.ts 0 1500 all 1000
    ROWS=walled1,sea1,north1,ruin1 node tools/levels.ts 0 1500 all 5000

An earlier note here said the Gale post cost 6 to 8 points outside the Walled
garden. That was wrong. The simulated player rated digging a seed in as highly as
Water and let Compost and Press wait for it, which lost 4 to 10 points at the Sea
wall, the North slope and the Old ruin as soon as spare seeds came in. A seed is
now dug in when nothing better is wanted. That is worth knowing at the table too:
it is a use for a spare play, not a plan.

The look-ahead player uses the same rules of thumb to imagine the days ahead, so
it plays better too. The top levels, 48 runs from seed 1000 and 48 from seed 5000
(`ROWS=walled6,sea4,north5,ruin5 node tools/levels.ts 48 300 all 1000`), and
another 144 from seed 2000 for the two highest:

| Top level | Look-ahead | All runs | Plain |
|---|---|---|---|
| Walled garden 6 | 52 and 46% | 49% of 96 | 0 and 1% |
| Sea wall 4 | 42 and 52% | 47% of 96 | 2 and 2% |
| North slope 5 | 58, 65 and 58% | 60% of 240 | 1 and 1% |
| Old ruin 5 | 67, 65 and 62% | 63% of 240 | 3 and 1% |

The target is 35 to 60%. The Old ruin's top level is a few points above it for a
player this good, and the plain player still hardly ever wins there, so it has
been left alone. Both tables here were measured before the first days changed; the table
of every level above has them in it, and there the Old ruin's top level won 58%.

**The first days (29 December)** make year 1 a little kinder: the plain player
wins level 1 in 52, 39, 25 and 14% (Walled garden, Sea wall, North slope, Old
ruin; it was 50, 36, 21 and 15%). A first strain now comes on day 3 in the middle
run, where it came on day 5 to 7.

### One account of what is won

The best level won in each glasshouse is the only record (`loadBest` in
`src/save.ts`): whether a glasshouse is won, what the next one needs, the level
shown and the level the button starts are all read from it. A win from before
the levels existed counts as level 1. A saved run without a level is a level 1
run.

### What the Frost gauge says

It used to add the whole basket up and could recommend a delivery that lost the
run. Now `src/forecast.ts` carries the orders to the village on paper: every
choice and sequence of them, on each day left before the Gale, with the plays,
walks, Blight and rules the run would meet. It names a delivery only where the
run is still alive afterwards even if every sky past the almanac is bad.

| Under the gauge | It means |
|---|---|
| 25 after the Gale | Safe as things are. |
| 33, or 21 with the stove | Lost as things are, and nothing in the basket helps. The stove lit every day, the Gale’s days too, is enough on its own. |
| 33 unless you do more | Neither the basket nor the stove is enough alone. Tap the gauge: it says how many days are left and what helps. |
| +2 tonight ends the run | Frost reaches 30 this evening. The line above the hand says so too, and End the day asks first, naming what one move could still do. |
| 33, or 24 if you deliver | Deliver the whole basket today, in any sequence. |
| 34, or 29: see how | Only some of the orders, or one sequence, or another day. Tap the gauge: it names them. |
| 24, but 33 if you deliver | Safe as things are, and the basket would end that. |
| 27, but 30 after one order | The whole basket is safe, and one order on its own would end the run. Tap the gauge: it names it. |
| Deliver the basket to win | It is worth the last of the Bloom. |

A phone has no room for the line, so there the gauge says it when tapped. A test
plays more than a thousand positions on from the named deliveries and nothing
else, and none may lose. The same test lights the stove every day where the gauge
says that is enough, and checks what tonight adds against the night itself.

Every order a regular holds is in view, on a phone too.

## Iteration 4: a run you steer

**What was wrong.** 1000 runs of the old rules, plus a player that tries every
move and looks ahead:

- Skill bought nothing. Looking ahead won 67%, a simple rule of thumb 68%.
- Playing cards at random with sensible drafts won 18%, so most of a day's
  choices hardly mattered. 27% of days ended with plays left over.
- Delivering was free, so the only question was when, and the answer was
  always "when Frost is high".
- 87% of the losses came in year 3. Nothing before it said you were behind.
- Every run had the same goal in the same place.

**What changed.**

1. **Strains.** Pick a crop twice and it becomes one of two, for good: Wheat
   turns to Millwheat (flour, no milling) or Longstraw (more grain, and straw
   that mulches the next crop). Sixteen strains, each with its own print.
2. **The year's occasion.** Two are offered each year (since 29 December in the
   Gale before it). Each wants certain
   goods, gives the year one rule (muddy lanes, tired soil, a sharper Gale) and
   earns Bloom and an almanac page. Missing it costs what you set aside.
3. **Plays are worth fighting over.** The first delivery of a day takes a play,
   and the basket holds three. A spare play can light the stove (Frost −2).
4. **Where you are going.** Bloom has a mark for each Gale. In High summer the
   Frost gauge shows where the Gale will leave it, in red when that ends the
   run. The date opens a plan of all three years.
5. **Four glasshouses.** Walled garden, Sea wall, North slope and Old ruin, each
   with its own tin and one rule. The last two open after one and two wins.
6. **Less at once.** A first run starts with two gauges, the planters, one order a
   regular and the hand (`src/intro.ts`). The occasion comes on day 3; Blight, the
   stove, the hedge and the second orders show when they start to matter, most
   with one short note.

Bloom's goal is 120 (was 96). The Gale adds 9 Frost in year 1 and 15 in year 2.
The third ends the run as it arrives, because nothing earns Bloom in a Gale.

**Saves.** The run in hand and the glasshouses won are kept in the browser
(`src/save.ts`). A save that is old, damaged or refused is ignored and the game
starts afresh. The slot is written after the page is drawn, so a fault in
drawing cannot cost the run. A tab that finds another tab has moved the run on
takes that up instead of saving over it.

## Iteration 2 (after Petter's second look)

> "cannot copy slay the spire either, it needs distinct look and gameplay"
>
> "Reminds me of plants vs zombies. Research 'against the storm' for
> mechanics. But keep the garden theme and the deckbuilding elements."

Iteration 1 was a card duel: an enemy with intents, energy, block and a node
map. Renaming that duel would still read as a copy, so iteration 2 changes the
core loop and the look, and keeps only the deck-building and the garden:

- **A race, not a duel.** Nothing attacks you, and there are no lanes and no
  edge attackers. Frost rises 2 a day, and every Gale adds a jump of 3 plus 3
  for each point of Blight. Delivering an order adds Bloom and pushes the Frost
  back by the same amount, capped at what is there. Reach 96 Bloom before the
  Frost reaches 30 or the third Gale ends.
- **A calendar you can read ahead.** Three years of Thaw (5 days), High summer
  (6) and Gale (3). The almanac strip shows today and the next three days of
  weather (fair, sun, rain, cold night, drought). It is drawn from the seed, so
  you can plan a sowing around a drought.
- **Planters and the hedge.** Four planters. While the hedge stands uncut, its
  wildlife adds 1 of each good to every harvest. Once a year you can cut it
  back instead, for a fifth and sixth bed that grow faster and yield more. The
  first cut drives the wildlife off, and each cut raises the floor that Blight
  can never drop below. Clearing wins more often, but leaving it is a real
  plan (44% against 68% in the simulator).
- **A hand of three kinds of card.** Seed cards for eight crops, each with its
  own growing time, good and quirk: hardy, cleansing, or two goods at once.
  Practice cards: water, mulch, cloche, feed, prune, compost. Processing cards:
  mill, dry, press. You get two plays a day. Harvesting a ripe planter, filling
  an order and delivering are free.
- **Regulars, held orders.** Mrs Pell the baker, Mr Aske the apothecary and
  Wren the florist each offer a raw order and a processed one. Fill one from
  the larder and it waits in the basket. Deliver it now, or hold it for when
  the Frost presses. Every delivery adds a point of Blight, so timing matters.
  A Gale shuts the village, clears the offers, spoils raw goods and rots ripe
  crops left uncovered. (Since 29 December the next orders are posted on its last
  day, to be filled from the Thaw.)
- **Seed drafts and almanac pages.** Every season starts with a seed draft
  (two seeds and a tool, or pass). Every year starts with an almanac page, a
  rule for the rest of the run: longer light, many hands, the millwheel,
  patience, a cold frame, hardy stock, bees, a cellar, a rain barrel, an early
  thaw.
- **The field-journal look** (replaced on 21 Dec, see *The sunprints*). Ruled cream paper, ink line drawings of every
  crop at five growth stages, watercolour washes, ribbon gauges, and cards
  drawn as seed envelopes (seeds), garden tags (practices) and jar labels
  (processing). There is no dark board and nothing glows.

None of Against the Storm's names or structures were borrowed. From it come
the ideas of a slow pressure you push back by delivering goods, seasonal
storms that punish what you left exposed, and a yearly rule choice.

## Iteration 3 (the run summary)

> Petter, 6 Dec (the previous verdict, kept): "Game is a decent Slay the Spire
> clone, needs a bit more decision-making and an intro explanation of the stats
> and what cards do. Unknown where you are going and growth is too strong.
> Good enough to pick up and keep working on." Then: "cannot copy slay the
> spire either, it needs distinct look and gameplay" and "Reminds me of plants
> vs zombies. Research 'against the storm' for mechanics. But keep the garden
> theme and the deckbuilding elements."

Backlog item 2. The end of a run used to be a score and a button. Now the end
page is the journal's own record of the run, and nothing has to be dismissed
before you read it or start again:

- **Orders delivered, per regular.** Each of Mrs Pell, Mr Aske and Wren gets a
  ruled line: how many orders they took, and which produce those orders were
  for (e.g. "29 grain · 3 flour"). A regular who took nothing reads "no orders"
  rather than being left out.
- **Bloom by year.** Three columns, one a year, drawn as pressed columns: the
  bar is the Bloom banked that year (full height is the whole ribbon, 96) with
  a pressed flower at its top, and a broken Frost line crosses it at the height
  the Frost stood as that year turned (full height is 30). The two axes share
  the column, so you can read Bloom banked against Frost survived.
- **One button.** "New season" is the only control, and the only thing to
  press: the game remembers nothing about the last run and restarts at once
  (the old "Plant a new sunhouse" button, renamed to the season wording).

Everything stays inside the run's own state: `Stats` in `src/garden.ts` now
carries `deliveredTo` (a count and a goods tally per regular) and
`bloomByYear`/`frostByYear`, filled as you deliver and as each day turns, so
the summary is drawn from what actually happened and not from a re-run. The
layout is a two-column grid of ruler lines and a small flex row of columns, so
it holds at 390x844 and 1280x800 without scrolling. The end page is a column of
its own: the plate, the tally and the bars scroll inside it when the run's
record is long, and the two buttons under them hold still at the foot of the
panel, so a button is never below the fold. On a phone the panel fills the
screen, so it never slices the Bloom, Frost and Blight row behind it, and a loss
fits 390x844 whole: a shorter plate and smaller gaps, never smaller text.

## The sunprints (21 December)

> Petter: the game looks "very amateurish".

Early botanical albums were cyanotypes: plants laid on blue paper in the sun.
The rules, the balance and every word on the cards are unchanged; the page is
now drawn that way.

- **One glasshouse.** The planters are a single plate (`src/house.ts`). Its sky
  is today's weather. Growing crops are pale prints and take colour only when
  ripe (`src/plants.ts`). The crystal ferns on the panes are the Frost gauge:
  they reach as far down as the Frost is high.
- **A page laid out around it.** On a desktop the gauges sit in the header, End
  the day closes the almanac row, the hand is under the plate and the village
  has its own column. On a phone the gauges and the hand hold still and the
  page scrolls between them. `plateSize` in `src/render.ts` gives the plate what
  the window has left, so the hand never covers a planter.
- **Cards as prints.** Blue plates for seeds, green for garden work, madder red
  for processing. The nine tools, the goods and the weather are redrawn as
  solid shapes (`src/art.ts`).

- **The village.** Mrs Pell, Mr Aske and Wren are cut-paper profiles. An order
  prints what you have of what it needs ("3 of 5"). On a desktop filled orders
  wait in the basket under the larder; on a phone each regular is a column and a
  filled order waits in its place there. With more than two tickets in a column,
  or in a Gale, the filled ones move up beside the portrait ("Deliver, +6, 1 of
  2"), so nothing is pushed off the screen.
- **Dialogs that say everything.** Drafts and almanac pages print their whole
  text (a cost gets its own line, starting "But"), so no tooltip opens over a
  choice. The tin is a sheet of prints, and the end page opens with the
  glasshouse as the run left it.
- **Letting a day pass.** `src/motion.ts` compares the page before and after a
  move and plays the difference: the next day comes down the glass, crops grow
  to their new height, a harvest flies to the larder. The new page is live
  before the first frame, the next move ends whatever still runs, and nothing
  moves when the system asks for reduced motion.

**Fonts**, both under the SIL Open Font License 1.1 and served from `fonts/`
with their licences beside them: Fraunces (variable, from
`@fontsource-variable/fraunces` 5.3.2) and Alegreya Sans 400 and 700 (from
`@fontsource/alegreya-sans` 5.3.1), Latin subsets, 84 KB in all.

## The idea

A deck-builder is built for a phone: a handful of big cards, one thumb, short
days. The decision each day is how to spend two plays and a ripe harvest
against a forecast you can read: sow now or tend what is growing, process
for a better order or deliver raw before the Gale, hold Bloom for when the
Frost presses or bank it before Blight builds up. The run is seeded: the same
`?seed=anything` always brings the same sky, offers and shuffles.

## Build and run

```bash
mise install            # Node + TypeScript from mise.toml
bash build.sh           # npm ci, bundles src/main.ts into dist/app.js, copies html/css
npx serve dist          # or any static server, then open the page
```

`dist/` is committed, and that is exactly what is published. `build.sh`
reproduces it byte for byte.

## Every interaction

- **Tap a card** to pick it, then tap a glowing planter (seeds and practices).
  Prune plays at once. With every planter taken, a seed is dug in beside a
  growing crop instead: it grows 1, once a crop. Compost asks for a card from your hand to remove.
  **Hold** a card to read it. A hand of six or seven (a `Long light` year, or a
  `Scented pea` that drew two into a hand of four) takes two rows on a narrow
  phone: four and three, or three and three. Every card keeps its print, its
  whole name and a tap target of its own.
- **Tap an option, then Take it**, in every choice that lasts. Until then another tap
  changes your mind.
- **Tap a ripe planter** to harvest it into the larder. What just happened is
  told in the line above your hand, so it never covers the page.
- On a phone, the three gauges stay in sight in a row under the header.
- **Tap an order** to fill it from the larder, then **tap a basket order** to
  deliver it. The dot on Deliver is the play it takes.
- **Tap the year's occasion** to set aside what you have of what it wants. With
  nothing to give, it opens the plan. So does the date.
- **A win opens the next step** of that glasshouse's ladder. The glasshouses page
  says where each one stands ("Level 3 · best 2") and shows a chip for every
  level won, so any of them can be played again. Under the chips stands the
  picked level's newest rule, and a button that reads out all of them. A harder run says so by the
  date ("Year 1 of 3, Walled garden, level 3"); the page at the end of a won run
  says what the next step would add. The rules page and the three-year plan read
  out the level in force. Level 1 is the house as it has always been: no rule of
  its own.
- **Light the stove** for one play, once a day.
- **Cut back the hedge** from its bed. A sheet says what it costs, in numbers, and asks you to confirm.
- **Tap a gauge, a day, a regular or a page** to read what it means. On a
  desktop, hover it. With a keyboard, Tab to it for the tooltip, then press
  Enter for the sheet.
- **End the day** to grow everything by the day's weather. If the run would end
  tonight and something can still be done, it asks first. It asks before a Gale
  too, naming what the night takes and what still helps. With plays left it first
  says "Skip 2 plays?"; a second press ends the day.
- For a moment after an order is filled, its Deliver button does not answer: it lands
  under the finger that filled it.
- **Tin** and **?** in the header list your cards and the rules, from where you
  can replay the walkthrough. Escape closes any sheet.
- **At the end**, the run's record is on the page: the orders each regular
  took, Bloom by year against the Frost, the occasions kept and the strains
  grown. Try again, or go back to the glasshouses.

## How it was built

The rules are pure functions over one run state (`src/garden.ts`, with
`calendar.ts`, `orders.ts` and `cards.ts` for the tables). `render.ts` turns
the state into HTML, `art.ts`, `plants.ts` and `house.ts` draw the SVGs, and `main.ts` turns gestures
into calls. `levels.ts` holds the rules as one small table, and
a ladder per glasshouse over it — one rule each, read through `settingOn(run,
id)` — so level 1 is a house with nothing on, every level above adds exactly one
thing, and no ladder repeats a house's own rule. That split let
`tools/simulate.ts` play whole runs over the real rules, at any level
(`npm run sim`, or `node tools/simulate.ts 150 24 walled 4` for one house at one
level; `node tools/levels.ts [skilled] [sensible] [house|all] [first seed]` for the
table of levels above; the wins below are from before 29 December). `forecast.ts` is what the Frost gauge says:

| Glasshouse | Player | Win rate | Median days | Est. minutes |
|---|---|---|---|---|
| Walled garden | careless | 0.0% | 16 | 8.9 |
| Walled garden | sensible | 47.4% | 34 | 19.0 |
| Walled garden | skilled | 23 of 24 | 34 | 19.3 |
| Sea wall | sensible | 28.0% | 26 | 15.3 |
| Sea wall | skilled | 24 of 24 | 34 | 18.9 |
| North slope | sensible | 12.9% | 26 | 16.7 |
| North slope | skilled | 21 of 24 | 32 | 19.4 |
| Old ruin | sensible | 9.3% | 26 | 14.7 |
| Old ruin | skilled | 22 of 24 | 36 | 19.4 |
| Walled garden | never-clear (keeps the hedge) | 41.0% | 38 | 19.7 |
| Walled garden | deliver-now | 17.1% | 26 | 14.0 |
| Walled garden | skip-occasions | 12.9% | 28 | 15.8 |
| Walled garden | seeds-only | 15.1% | 26 | 14.6 |
| Walled garden | never-deliver | 0.0% | 22 | 12.3 |
| Walled garden | always-clear | 0.0% | 26 | 14.3 |

1000 runs a row, 24 for the skilled player.

*Careless* takes the first thing offered. *Sensible* follows a good rule of thumb
for everything and stands for a thoughtful person: about half its runs should win
in the first glasshouse. (Before 23 December it always took Kind daisy, a poor
habit that made 36% look harder than it was.) *Skilled* tries each move on imagined futures, seeing only what a
player sees; it is more patient than a person, so read its rate as the ceiling.
The other rows are the sensible player with one bad habit.

Estimated minutes count 10 s a day, 6 s a card play, 3 s for each quick tap and
20 s for each choice. Median days are for the whole run, won or lost; a lost run
is shorter.

The hand is the one part of the page that holds a number of things nobody chose
in advance, and five in a row is the rule of the house. At 320px a row of seven
gives each card 38px, inside the 44px a finger needs, and its name breaks inside
a word. So on a narrow phone held upright — `max-width: 599px and min-height:
480px`, one query, written the same way in `main.ts` and the stylesheet —
`handRows` splits a hand of six or seven into two rows, four and three or three
and three, and `rowHtml` lays the cards out in them. Each card keeps a 20px
print of its plant, its name at 14px or more and a tap target of its own. The
hand ends up 4px taller than the old single row at 320x568, so the board and the
day's end stay where they were. Cards are containers (`container-type:
inline-size`), so a name is sized from the width of its own card, not the
window's. A name breaks only at a soft hyphen (`Chamo-mile`), and `check.mjs`
asks the game's own `handRows` which rows a hand gets, so the widths it tests are
the widths a player meets.

There is **no sound**. The house decided on quiet nights for now.

## Tests and checks

- `node --test tests/*.test.ts` runs 92 tests: the rules (calendar, crops,
  orders, the Gale, the hedge, strains, occasions, year rules, the walk, the
  stove, the glasshouses), saves (carried on exactly, old and damaged ones
  ignored), whole runs to every ending with each day drawn, the words, the page's
  HTML, the harder levels (each rule on its own, that level 1 holds none of
  them, the ladders, that the level shown is the level played for every record,
  that the page never repeats what a level has changed, and that the Frost gauge
  never names a losing delivery), and the balance promises on a small sample. The skilled player makes it take a minute or two.
- `node tools/start-check.mjs` (after `./build.sh`) opens the glasshouses page at
  every level of every glasshouse, with and without a run to carry on, on seven
  phone sizes from 320x568 up (one on its side) and at 1280x800: all of it fits,
  nothing lies behind the buttons, every rule can be read, and Tab stays in the
  open rules.
- `node tools/orders-check.mjs` looks at a regular with two orders at 320 to
  430 px wide: both in view, their buttons big enough, the words inside the ticket.
- `node tools/choice-check.mjs` opens a seed draft, an occasion and a changing crop
  on six screens from 320x568 up: the button that takes one is always in view, no
  option hides behind it, and picking leaves the page where it was.
- `npm run sim` prints the full balance table (about half an hour, nearly all of it
  the skilled player).
- `NODE_PATH=/opt/node-tools/node_modules PW_CHROMIUM_PATH=/opt/pw-browsers/chromium node check.mjs`
  serves `dist/` and plays it by touch at 390×844 and with a mouse and
  keyboard at 1280×800. It covers the walkthrough (remembered, and fine with
  storage blocked), the glasshouses, the occasion, a changing crop, the draft, a
  reload that carries the run on, explanations by tap, hold,
  hover and focus, sowing by touch and keyboard, an order filled and delivered,
  a Gale, a run to its end, and a new run started by touch. It measures the end
  page at 390x844 and 320x568, for a loss and a win: both buttons on the screen,
  the record above them free to scroll, the panel never slicing the Bloom, Frost
  and Blight row, and no scrolling at all on a loss at 390x844. It fails on any
  text that spills, any control that cannot be reached, a walkthrough box that
  covers its target, the bars out of view after the walkthrough, and any card
  or packet name that wraps inside a word, at the widths a hand really gives a
  card: the single row of five, four or three a phone lays a hand out in. It then
  draws a whole hand of five, six and seven with the game's own renderer, the
  longest-named cards to a crop, and checks that it fits, that nothing scrolls
  sideways, and that on a phone six or seven take two rows with a card of 44px
  and a name of 14px apiece.
  Long names may break only at a soft hyphen between syllables (Chamo-mile).
  On fourteen turns at 390x844 and twelve days at 1280x800 it also checks, before
  anything scrolls, that every planter label, card and larder cell is on the
  screen with nothing over it, that no type is under 12px and that nothing to
  tap on the phone is under 44px; on the desktop, that the orders are in view
  too and the page does not scroll. Shorter passes cover 360x740, 390x664,
  844x390, 1280x720 and 1440x900.

## Iteration 1 (kept for the record)

> "Game is a decent Slay the Spire clone, needs a bit more decision-making and
> an intro explanation of the stats and what cards do. Unknown where you are
> going and growth is too strong. Good enough to pick up and keep working on."

Iteration 1 added the walkthrough and explanations, a seeded run map, and
trade-off cards. It also tuned Growth with a simulator. Iteration 2 keeps the
walkthrough, the explanations, the seeded rng and the tooling, and replaces the
rest.

## What I'd do next

- A fourth regular who arrives in year 2 with mixed orders.
- A pressed-flower margin that fills in as you deliver, as a record of the run.
