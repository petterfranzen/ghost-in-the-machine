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

- **24 December, iteration 5.** A harder setting for each glasshouse: win one and
  the next step opens, and every glasshouse climbs a ladder of its own — three or
  four steps, one new rule each, none of them the house's own rule. Nothing is
  scaled, so what changes is the decisions, not the numbers. Every level won is
  there to pick, the pick says the best level won ("Level 3 · best 2"), and the
  rules page and the three-year plan say what the level in force changes. The
  Frost forecast now counts what the basket would really give ("31 if you
  deliver") instead of assuming no deliveries at all. On a phone a regular's
  orders are walked with an arrow either side. Old saves keep working: a run or a
  win from before is a level 1 one.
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
real challenge. Every glasshouse now climbs a ladder of its own: three or four
steps, each adding exactly one rule. A ladder never repeats the glasshouse's own
rule, and never takes away the one thing that house cannot do without — the sea
wall is not offered salt again, and the north slope keeps its stove.

| Glasshouse | Level 2 | Level 3 | Level 4 | Level 5 |
|---|---|---|---|---|
| Walled garden | The long walk | Salt in the air | One order at a time | No fuel |
| Sea wall | One order at a time | The long walk | No fuel | — |
| North slope | One order at a time | Salt in the air | The long walk | — |
| Old ruin | The long walk | One order at a time | Salt in the air | — |

The four rules, in full:

| Setting | The rule |
|---|---|
| The long walk | Every delivery is its own walk to the village. |
| Salt in the air | Fresh goods spoil at every turn of the season, not only in a Gale. |
| One order at a time | The basket takes one order: walk it to the village before filling another. |
| No fuel | The stove will not light. Frost is held off by Bloom alone. |

Nothing is scaled: Frost is no harder to hold, the goods are no dearer and the
crops are no slower. What changes is what a player has to decide — whether to
keep fresh herbs for the apothecary or dry them, whether a day can spare a
stoke, whether to fill two orders and walk twice or carry them one at a time.
Win a level and the next step opens; the glasshouses page says where each house
stands ("Level 3 · best 2") and offers every level already won, so a harder
setting is never a trap, and a save or a win from before the ladders existed
counts as a level 1 one. The level a glasshouse will open at is the one after
the best won, so a win always shows the new rule before it is played again.

The level in force is readable during the run as well: the rules page opens with
it, and the three-year plan says what it turned on.

**What the levels do**, from `tools/simulate.ts` (seeds from 1000; the skilled
player looks a week ahead and sees only what a player sees).

| The plain player, every level | Level 1 | Level 2 | Level 3 | Level 4 | Level 5 |
|---|---|---|---|---|---|
| Walled garden | 56.7% | 46.7% | 36.7% | 16.7% | 1.7% |
| Sea wall | 36.7% | 15.0% | 13.3% | 0.0% | — |
| North slope | 21.7% | 10.0% | 8.3% | 13.3% | — |
| Old ruin | 18.3% | 11.7% | 0.0% | 0.0% | — |

Sixty runs a row, seeds from 1000. Level 1 is measured against the same runs on
the main branch, so the ordinary game is unchanged to the run: 56.7%, 36.7%,
21.7% and 18.3% both sides. The careless player (never watching the Frost) wins
none of them at any level.

The steps do not all bite equally — the long walk costs a plain player a few
points, one order at a time costs a lot, and no fuel is the one that ends runs.
They climb in that order for a reason: each one is met only after a win at the
level below, and the walled garden, which has the room for it, carries all four.
A look-ahead player's own numbers are in the pull request; the sample is small
because each of its runs simulates a week of days ahead at every move.

### Two clearer texts, and a phone

The Frost forecast used to read "Would end the run: 34" — the sum of every night
to the Gale, assuming no more deliveries at all. That frightens a player
carrying a full basket for no reason, so it now counts the basket: the Frost a
delivery takes off (never below 0) and the Blight each delivery adds, which
lifts the Gale's jump. Where the basket is worth carrying the number falls and
the note says so ("31 if you deliver"); where it cannot help, the note says that
instead ("32 without delivering"); with an empty basket it is still "32 without
more deliveries". The bar turns red only when even the best line loses the run.

On a phone a regular's orders are stacked, and more than one looked like one. Now
they are walked one at a time, with an arrow either side and a count between
them ("1 of 2"), so it is plain how many there are and how to reach them.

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
2. **The year's occasion.** Two are offered each year. Each wants certain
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
  crops left uncovered.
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
it holds at 390x844 and 1280x800 without scrolling.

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
  filled order waits in its place there, so nothing is pushed off the screen.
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
  Prune plays at once. Compost asks for a card from your hand to remove.
  **Hold** a card to read it.
- **Tap a ripe planter** to harvest it into the larder. What just happened is
  told in the line above your hand, so it never covers the page.
- On a phone, the three gauges stay in sight in a row under the header.
- **Tap an order** to fill it from the larder, then **tap a basket order** to
  deliver it. The dot on Deliver is the play it takes.
- **Tap the year's occasion** to set aside what you have of what it wants. With
  nothing to give, it opens the plan. So does the date.
- **A win opens the next step** of that glasshouse's ladder. The glasshouses page
  says where each one stands ("Level 3 · best 2") and shows a chip for every
  level won, so any of them can be played again; a harder run says so by the
  date ("Year 1 of 3, Walled garden, level 3"); the page at the end of a won run
  says what the next step would add. The rules page and the three-year plan read
  out the level in force. Level 1 is the house as it has always been: no rule of
  its own.
- **Walk a regular's orders** on a phone with the arrows either side of them
  ("1 of 2"). On a desktop they are all in the column at once.
- **Light the stove** for one play, once a day.
- **Cut back the hedge** from its bed. A sheet asks you to confirm.
- **Tap a gauge, a day, a regular or a page** to read what it means. On a
  desktop, hover it. With a keyboard, Tab to it for the tooltip, then press
  Enter for the sheet.
- **End the day** to grow everything by the day's weather.
- **Tin** and **?** in the header list your cards and the rules, from where you
  can replay the walkthrough. Escape closes any sheet.
- **At the end**, the run's record is on the page: the orders each regular
  took, Bloom by year against the Frost, the occasions kept and the strains
  grown. Try again, or go back to the glasshouses.

## How it was built

The rules are pure functions over one run state (`src/garden.ts`, with
`calendar.ts`, `orders.ts` and `cards.ts` for the tables). `render.ts` turns
the state into HTML, `art.ts`, `plants.ts` and `house.ts` draw the SVGs, and `main.ts` turns gestures
into calls. `levels.ts` holds the harder settings as one small table, and
a ladder per glasshouse over it — one rule each, read through `settingOn(run,
id)` — so level 1 is a house with nothing on, every level above adds exactly one
thing, and no ladder repeats a house's own rule. That split let
`tools/simulate.ts` play whole runs over the real rules, at any level
(`npm run sim`, or `node tools/simulate.ts 150 24 walled 4` for one house at one
level):

| Glasshouse | Player | Win rate | Median days | Est. minutes |
|---|---|---|---|---|
| Walled garden | careless | 0.0% | 16 | 8.6 |
| Walled garden | sensible | 50.9% | 37 | 19.7 |
| Walled garden | skilled | 24 of 24 | 35 | 18.6 |
| Sea wall | sensible | 38.1% | 27 | 15.1 |
| Sea wall | skilled | 24 of 24 | 34 | 18.4 |
| North slope | sensible | 20.6% | 26 | 15.9 |
| North slope | skilled | 23 of 24 | 34 | 19.2 |
| Old ruin | sensible | 18.2% | 26 | 14.3 |
| Old ruin | skilled | 21 of 24 | 36 | 18.8 |
| Walled garden | never-clear (keeps the hedge) | 23.1% | 39 | 18.9 |
| Walled garden | deliver-now | 18.6% | 26 | 13.8 |
| Walled garden | skip-occasions | 10.4% | 39 | 19.5 |
| Walled garden | seeds-only | 8.7% | 39 | 18.4 |
| Walled garden | never-deliver, always-clear | 0.0% | 26 | 13.4 to 14.0 |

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

There is **no sound**. The house decided on quiet nights for now.

## Tests and checks

- `node --test tests/*.test.ts` runs 81 tests: the rules (calendar, crops,
  orders, the Gale, the hedge, strains, occasions, year rules, the walk, the
  stove, the glasshouses), saves (carried on exactly, old and damaged ones
  ignored), whole runs to every ending with each day drawn, the words, the page's
  HTML, the harder settings (each rule on its own, that level 1 holds none of
  them, the ladders per glasshouse, that a win opens one step and no further,
  that a level past the ladder is trimmed rather than lost, and that the forecast
  counts the basket), and the balance promises on a
  small sample. The skilled player makes it take a minute or two.
- `npm run sim` prints the full balance table (about half an hour, nearly all of it
  the skilled player).
- `NODE_PATH=/opt/node-tools/node_modules PW_CHROMIUM_PATH=/opt/pw-browsers/chromium node check.mjs`
  serves `dist/` and plays it by touch at 390×844 and with a mouse and
  keyboard at 1280×800. It covers the walkthrough (remembered, and fine with
  storage blocked), the glasshouses, the occasion, a changing crop, the draft, a
  reload that carries the run on, explanations by tap, hold,
  hover and focus, sowing by touch and keyboard, an order filled and delivered,
  a Gale, a run to its end, and a new run started by touch. It fails on any
  text that spills, any control that cannot be reached, a walkthrough box that
  covers its target, the bars out of view after the walkthrough, and any card
  or packet name that wraps inside a word (in hands of 5 and 6 at both sizes).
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
