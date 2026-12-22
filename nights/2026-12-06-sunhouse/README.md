# Sunhouse

A garden deck-builder written up as a botanical field journal. Over three years
of Thaw, High summer and Gale you sow, tend and process crops in a small
sunhouse, fill orders for three village regulars, and race the village's
**Bloom** against the **Frost** creeping up the glass. Every Bloom you bank
pushes the Frost back; **Blight** in the beds is the third pressure, and it
makes each Gale bite harder.

There are no timers and no scores. A short, skippable walkthrough on the first
day points at each ribbon, the almanac, the planters, the regulars and the
hand, and every card, ribbon, day, regular, order and almanac page explains
itself when you hold it, hover it or focus it.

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
  deliver it.
- **Cut back the hedge** from its bed. A sheet asks you to confirm.
- **Tap a gauge, a day, a regular or a page** to read what it means. On a
  desktop, hover it. With a keyboard, Tab to it for the tooltip, then press
  Enter for the sheet.
- **End the day** to grow everything by the day's weather.
- **Deck** (the tin) and **?** in the header list your cards and replay the
  walkthrough. Escape closes any sheet.
- **At the end**, the run's record is on the page: the orders each regular
  took, and Bloom by year against the Frost. **New season** starts again.

## How it was built

The rules are pure functions over one run state (`src/garden.ts`, with
`calendar.ts`, `orders.ts` and `cards.ts` for the tables). `render.ts` turns
the state into HTML, `art.ts`, `plants.ts` and `house.ts` draw the SVGs, and `main.ts` turns gestures
into calls. That split let `tools/simulate.ts` play whole runs over the real
rules with six strategies, 2000 seeded runs each (`npm run sim`):

| Strategy | Win rate | Median days | Est. minutes |
|---|---|---|---|
| thoughtful (plans with the forecast, holds for Frost, clears once) | 67.8% | 34 | 16.8 |
| never-deliver | 0.0% | 13 | 6.3 |
| deliver-now (never holds) | 18.9% | 17 | 8.4 |
| never-clear (keeps the hedge and its wildlife) | 44.0% | 34 | 15.4 |
| always-clear (cuts it every year) | 0.7% | 26 | 13.4 |
| seeds-only (never plays a practice or processing card) | 0.7% | 26 | 11.0 |

Estimated minutes count 10 s a day, 6 s a card play, 3 s for each harvest, fill
or delivery and 20 s for each draft or page. Median days are for the whole run,
won or lost. A run ends at day 42 if the Frost has not won first.

Balance notes: Blight first slowed growth, which became a death spiral, so it
now cuts harvest yields once it passes 2. The hedge was not worth cutting until
hedge ground grew and yielded more. Blight eases each Thaw and High summer,
not once a year. After QA, leaving the hedge got its own reward (the wildlife
bonus), which took never-clear from 16.5% to 44% and left the thoughtful
player where it was.

There is **no sound**. The house decided on quiet nights for now.

## Tests and checks

- `node --test tests/*.test.ts` runs 43 tests. They cover the calendar and
  seeded weather, sowing, growth, harvest and the Blight penalty, orders filled,
  held and delivered, Frost relief, the Gale, the hedge and its Blight floor,
  drafts and pages, wins and losses, the explanations, the walkthrough's
  storage fallback, the screen's HTML, and the balance targets on a small
  sample.
- `npm run sim` prints the full balance table, 2000 runs per strategy.
- `NODE_PATH=/opt/node-tools/node_modules PW_CHROMIUM_PATH=/opt/pw-browsers/chromium node check.mjs`
  serves `dist/` and plays it by touch at 390×844 and with a mouse and
  keyboard at 1280×800. It covers the walkthrough (remembered, and fine with
  storage blocked), the almanac page and the draft, explanations by tap, hold,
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
  too and the page does not scroll.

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
