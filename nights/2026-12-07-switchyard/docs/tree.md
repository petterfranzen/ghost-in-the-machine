# Switchyard: the lever frame grows into a tree

This is the design the tree was built from, kept as it was written. What stands in the game now
differs from it in the ways listed here; the README has the numbers as measured.

## What was built, and what changed on the way

**Built:** 32 of the 37 levers. All 20 old ones, the whole of Yard office and Couplings, Head of
steam, Old hands and Across the road. **Not built:** the five that ask for a tap during a wave
(Double header, Jacks and rollers, Lend a hand, Signalman, Catch points).

**The economy is tighter.** With 48 tallies and the prices below, the simulator's day turn was
soon a formality. The rule was to lower the income before weakening the levers, so:

| | Design | Built |
| --- | --- | --- |
| A yard held | 1, and 1 more if clean | 1 |
| Yards pay, in all | 40 | 24 |
| First wins, in all | 8 | 8 |
| First lever of a line | 1 | 1 |
| Float, Shed timbers | 1 a notch | 1, 2, 3 |
| Second look | 2 | 3 |
| Middle of a line | 2 | 5, as notches of 1, 2 and 2 |
| Side roads | 3 | 8, as notches of 2, 3 and 3 |
| The end of a line | 4 | 12, as four notches of 3 |

**Levers have notches.** At 5 tallies a lever and 1 tally a yard, a talent came every third to fifth
yard. Each notch is now a step of its own with its share of the effect, and the first
notch already opens the lever after it. What a whole lever costs did not move.

**First notches are bigger.** A tester could not feel a third of a lever, so the first notch now
gives half or more, and most whole levers do somewhat more than the design says. In the yard a lever's name
goes up when it first helps, and the page after the yard says what they did, the newest lever
first, also when it did nothing. Five and no more lost its extra reach: with it, the lever was
worth more than any other.

**The frame shows pictures, not sentences.** Section 6 put every sentence on the page. A blind
player called that homework. Now a lever is a plate with a picture, a name and a price, and only
the one you touch is explained, large, in the sheet below.

**Some levers changed strength**, mostly up, since each now costs more. No old lever is weaker
than it was with all its notches, apart from Five and no more and Sandbags, which has a
new effect: every wagon that gets through costs the sheds 1 less. With the old one, the first wagon
of each wave stopped, a beginner with a full frame of Signals won 75 late turns in a hundred, not
52. The strengths in the tables below
are the design's; `src/levers.ts` has the ones in force.

**A coupling helps one machine.** A brake helps one drag shoe and one crane, and so do rail caps,
as the design has it; the words now say so. *Long sprags* is called **Long arms**, since a ticket
and a machine already have beams.

**Old saves.** Every thrown lever stays. A save without tallies gets one for each yard it held, up
to 24, and never less than its levers cost at the new prices (39 for the dearest frame possible
before).

**Found harder than hoped.** The targets in section 5 are not all met: on the night turn the
lines are further apart than 15 points, and the average player is somewhat above the targets on
the harder turns. The README tables show by how much.

**One limit, one place.** Whether the whole frame may ever be full is `FRAME` in `src/levers.ts`.

---

# The design

A design, nothing built. Based on the code at `nights/2026-12-07-switchyard` (levers, crews,
tickets, grades, rules, config, `tools/shifts.ts`) and one yard played on the live page at 390x844.

**The idea in short.** Don't add a fourth system. The lever frame is already a small tree that
lasts; it is only slow (8 levers over 36 yards), small (20) and hidden in the Depot. Grow it to
37 levers in six lines, pay for it with **tallies** earned at every yard (lost ones too), and put
it on the page between yards and at the end of a shift. Tickets and crews stay exactly as they are.

**What was seen in play.** Yard 1 on a phone: waves took 11, 12, 19, 24 and 34 seconds, with 21 to
33 brass in hand during the first two, so there is nothing to buy and nothing to tap. The frame
opened with "Hold 1 more yard in shifts for your first" and no hint of when the second comes.

**What is borrowed, and how sure I am.** From the horde game (from the guides quoted in the task, not
played): a fixed payment after every battle, also a lost one; one big tree visible from the start;
placement talents. Not borrowed: unlocking the buildings themselves (four machines are the whole
game, and nobody may lose one) and a prestige mode. From the gem-guarding tower defence, from memory:
three trees, skill points for each level gained, experience also after a lost stage, points that can
be taken back, towers that gain experience in battle and branch. I am fairly sure of that outline
(about 85%), not of details such as the number of skills or what a reset costs. Only principles are
used; no names, texts or art.

---

## 1. What the player should feel

After the **first yard**: "I held it, I got two tallies, and I have already thrown my first lever; I
can see the whole frame and I know which line I want." After the **first lost shift**: "That was not
wasted: the yard I lost in paid too, I have five levers now, and the next shift starts from a
stronger place that I chose." After the **fifth shift**: "This is my way of running a yard: my
machines stand where they do because of my levers, I have tried another line and moved back for
nothing, and the frame is nearly as full as it gets, so what is left is the harder turns."

## 2. The economy

One thing is earned: **tallies**. They are never spent on anything but levers, never bought, never
lost, and there is no clock on them.

| When | Tallies |
| --- | --- |
| A yard held in a shift | 1 |
| ...with 90 or more of the sheds left (the existing "clean") | 1 more |
| The yard a shift is lost in, if its third wave was cleared | 1 |
| The first shift ever won on each turn (day, late, night, frost) | 2, once each |

- **Every five waves something grows.** Tallies are paid on the page that already follows a yard,
  above the tickets, and can be spent there. A lever thrown between two yards works from the next
  yard on. So a shift has three rhythms: a ticket each yard (dealt), a crew rank now and then (by
  use), a lever each yard or two (bought).
- **Costs.** 1 for the first lever of a line and for each notch of the three small ones, 2 for the
  middle of a line, 3 for the side roads, 4 for the end of a line.
- **The first five.** Yard 1 is nearly always held clean: 2 tallies, so the first lever (or two) is
  thrown after five waves. Five levers at cost 1 are there by the third or fourth yard, inside the
  first shift whether it is won or lost. Today the fifth lever takes 15 yards.
- **A shift pays** 6 to 12 on the day turn; a beginner's lost shift 3 to 6.
- **How it ends.** Yards pay until 40 tallies have been earned; the four first wins add 8. With 48
  and all 37 levers worth 88 (76 with only one end of a line allowed), about two thirds can be held at once.
  An average player reaches 40 around the fifth or sixth shift, a beginner around the eighth. Then
  the page says "The frame is full" once, and stops counting. No prestige, no second currency: the
  harder turns are the endgame, and the last 8 tallies are the only reward that needs them.
- **Free to move: yes, in the Depot between shifts, for nothing**, as now. Within a shift levers can
  only be added. Why: free moves make every lever a try and never a trap (the game's own rule, and
  the save already promises it); a phone player will mis-tap; and with a frame that is never full,
  moving is where the choice lives. Locking within a shift stops yard-by-yard re-fitting, which
  would be a chore and would make every yard the same optimum.

## 3. The tree

Six lines. A line is a short track diagram: it opens with one lever, forks, closes; from the close
run two side roads and the end. The end has a price, and **only one end can be thrown** (as now).

**The three layers, one line each** (this sentence goes on the frame's first page):
- A **ticket** is dealt, lasts one shift, and changes what one machine *does*.
- A **crew** learns by use, lasts one shift, and makes one kind of machine *better*.
- A **lever** is bought, is kept, and changes how you *run the yard*: where machines stand, what
  stands beside what, when you send, and what you can do with your own hand.

Rule for every new lever: it never improves one kind of machine by itself (that is the tickets' and
crews' ground). It speaks of squares, neighbours, pairs, time, the sheds or the pay.

Marks: **old** = an existing lever, same key, same effect. **P** = changes how you play.
**Q** = something to do in the quiet early waves. "Rate" bonuses never apply to squeezing brakes, as now.

### Yard office (no order, small notches)

| Lever | Effect | Cost | Needs | |
| --- | --- | --- | --- | --- |
| Float | Every yard of a shift starts with 10 more brass for each notch. | 1 a notch, 3 notches | none | |
| Shed timbers | The sheds hold 4 more for each notch. | 1 a notch, 3 notches | none | |
| Second look | Tickets can be dealt again twice for each yard, not once. | 2 | none | P |

### Express: send early

| Lever | Effect | Cost | Needs | |
| --- | --- | --- | --- | --- |
| Whistle up (old) | Sending a wave early pays twice as much. | 1 | none | P Q |
| Full steam (old) | After a wave sent early, every machine works 20% faster for 12 seconds. | 2 | Whistle up | P |
| Swept platforms (old) | Every wave sent early gives the sheds 8 back. | 2 | Whistle up | P |
| Late fare (old) | The clock to each wave, and the brass for sending it early, runs 45 seconds, not 30. | 2 | Full steam or Swept platforms | P |
| Head of steam | Each wave in a row sent early makes every machine 4% faster for the rest of the yard, 12% at most; a wave not sent early clears it. | 3 | Late fare | P Q |
| Double header | Once a yard, send the next two waves together; the second pays its early brass three times over. | 3 | Late fare | P Q |
| Non-stop (old, end) | An early wave hurries the machines by 25% more, for 24 seconds. *But at all other times machines work 5% slower.* | 4 | Late fare | P |

### Skeleton crew: few machines, far apart

| Lever | Effect | Cost | Needs | |
| --- | --- | --- | --- | --- |
| Good tools (old) | Mark 2 costs 25% less. | 1 | none | |
| A corner each (old) | A machine with no other next to it works 15% faster. | 2 | Good tools | P |
| Old iron (old) | Mark 4 costs 30% less. | 2 | Good tools | |
| Masterwork (old) | Machines at mark 4 hit 12% harder. | 2 | A corner each or Old iron | |
| Old hands | A machine that has wrecked 10 wagons in this yard hits 10% harder until the yard ends, and wears a stripe. | 3 | Masterwork | P |
| Jacks and rollers | Once a wave, one machine may be moved to a free square for nothing, also while wagons roll. | 3 | Masterwork | P Q |
| Five and no more (old, end) | Every machine hits 12% harder and reaches 0.2 squares further. *But no more than 5 machines may stand.* | 4 | Masterwork | P |

### Big gang: many machines, close together

| Lever | Effect | Cost | Needs | |
| --- | --- | --- | --- | --- |
| Spare parts (old) | The first machine of each kind in a yard costs a quarter less. | 1 | none | |
| Shoulder to shoulder (old) | Every machine works 3% faster for each machine next to it, five at most. | 2 | Spare parts | P |
| Day labour (old) | More machines of one kind get dearer only half as fast. | 2 | Spare parts | P |
| Rough and ready (old) | Machines at marks 1 to 3 hit 6% harder. | 2 | Shoulder to shoulder or Day labour | |
| Across the road | A machine with another straight across the rails from it, one rail square between, hits 8% harder. | 3 | Rough and ready | P |
| Lend a hand | Tap a machine and "Lend a hand": it and every machine next to it work 20% faster for 6 seconds; ready again after 20. | 3 | Rough and ready | P Q |
| All hands (old, end) | Machines cost 10% less to build. *But every mark costs 30% more.* | 4 | Rough and ready | P |

### Signals: hold them up, forgive what gets through

| Lever | Effect | Cost | Needs | |
| --- | --- | --- | --- | --- |
| Sandbags (old) | The first wagon to reach the sheds each wave is stopped there and costs nothing. Not engines. | 1 | none | P |
| Long sprags (old) | Brakes reach 0.3 squares further. | 2 | Sandbags | |
| Night shift (old) | The sheds get 3 back after every cleared wave. | 2 | Sandbags | |
| Red light (old) | Once a wave, when a wagon comes close to the sheds, every wagon stands still for 4 seconds. | 2 | Long sprags or Night shift | P |
| Signalman | The red light falls when you tap the signal, not by itself, and lasts 5 seconds. If you never tap, it falls by itself as before. | 3 | Red light | P Q |
| Catch points | Once a yard, tap the points: the wagon nearest the sheds is turned 4 squares back up the line, an engine 2. | 3 | Red light | P |
| Slow orders (old, end) | All wagons roll 8% slower. *But machines hit 8% softer.* | 4 | Red light | P |

### Couplings: two different machines side by side (new)

A pair is two machines on squares that touch. Each machine counts in one pair of each kind. When a
square is picked, the squares that would make a pair with a neighbour show a small link.

| Lever | Effect | Cost | Needs | |
| --- | --- | --- | --- | --- |
| Coupled up | A machine with a different kind next to it works 6% faster. | 1 | none | P |
| Sanded shoes | A wagon in a brake takes 25% more from a drag shoe standing next to that brake. | 2 | Coupled up | P |
| Hold it there | A crane next to a brake works 25% faster while a wagon is in that brake. | 2 | Coupled up | P |
| Weight on the cap | A crane next to rail caps hits 30% harder on a wagon a bang has touched in the last 2 seconds. | 2 | Coupled up | P |
| Capped shoes | A drag shoe next to rail caps: every third shoe carries a cap and bangs for half a cap's strength. | 2 | Coupled up | P |
| Full set | Four different machines on a block of two by two squares each reach 0.3 squares further. | 3 | any two pairs | P |

**Count.** 37 levers: 20 old, 17 new. 28 change how you play (placement, pairs, timing or a new rule),
and 6 of those give the hands something to do in the early waves. Worth 88 tallies in all.

**What becomes of the three layers.**
- **Levers:** all 20 become part of the tree with their keys, words and effects untouched. What
  goes is only the schedule (1, 3, 6, 10... yards) and the limit of eight. *Long sprags* is the one
  old lever that names a single machine; it stays, because nobody loses anything, and no new one does.
- **Crew habits:** all 16 stay, none moves. *Old hands* is the nearest neighbour (a machine that
  earns something by working), but it is about one machine on one square in one yard, not a kind.
- **Tickets:** all 43 stay, none moves. Five overlap a lever in spirit (Side by side, Overtime,
  Shed fitters, New buffer stops, Small crew) and already add up with it today; keep that. The
  `bars` rule stays and gains its mirror: a lever cannot be thrown mid-shift while a ticket it bars is held.
- Two of the README's own "next" ideas land here: the sanded wagon that feels shoes more (Sanded
  shoes) and signals set by hand (Signalman); Catch points is the answer to the engine that has passed everything.

## 4. Existing saves

- `switchyard.career` keeps every field. A save without `tallies` gets
  `max(cost of the levers it has thrown, min(40, round(1.5 x yards held))) + 2 for each turn already won`.
  Checked against the old schedule: one lever (1 yard) gives 2 tallies for a cost of 1; eight levers
  (36 yards) give 40 for a cost of at most 16. Everyone has more to spend than before, at once.
- Every thrown lever stays thrown: same key, same effect, and none has gained a new requirement
  (the ends still need only the close of their line, which is why the side roads branch off beside them).
- A shift in progress keeps the levers it began with, carries on, and can add to them at its next yard.
- Bests in the single yards, wins, opened turns: untouched. A single yard still knows nothing of levers.
- The save version stays 1; `tallies` and notch counts are read as "absent means work it out",
  the way `opened` is today. A damaged value falls back to the formula, never to zero.

## 5. Balance

**With the harder turns.** The tree is what lets an average player climb them: today that player
wins 59% by day and 8% in frost with no levers, and one whole line already lifts a beginner from
11% to 48-78% by day. So the day turn becomes the place where the frame is filled, and late, night
and frost the place where it is needed. Watch three couplings: *late* takes away mending, which
makes Swept platforms, Night shift and Shed timbers worth more there; *night* (6% faster) is nearly
cancelled by Slow orders (8% slower); *frost* shuts the wave pay but not early pay, so Express and
Float are worth most there. None is wrong, but each must show in the table.

**What `tools/shifts.ts` must show before it ships** (200 shifts a row; seven points is chance):
1. `none`: with no tallies every figure in today's README tables is unchanged, and the single-yard
   tests do not move (`PLAIN` is not touched).
2. `lever`: each lever by itself, each player, day turn: a lever of cost 1 is worth no more than +8 points,
   of cost 2 or 3 no more than +12, and none is below -7 unless it has a printed price.
3. `career` (new): twelve shifts in a row per player, earning and spending as they go (beginner:
   any lever it can afford; average: one line, then couplings; strong: the best found by `search`).
   Targets: beginner's first day win at shift 3 to 5 (median); at 48 tallies the beginner is not
   over 85% by day; the average player about 65% late, 50% night, 30% frost; the strong player not
   over 85% in frost.
4. `builds`: five named frames of 48 for each player and turn; best minus worst not over 15 points
   for the average and strong player. If one line wins every turn, it is cut, not the others raised.
5. Spending between yards against the same levers held from the start: mid-shift buying must not
   beat starting with them.
6. For the five hand levers (Double header, Jacks and rollers, Lend a hand, Signalman, Catch
   points): a player who uses them sensibly gains at least 5 points, and one who buys them and
   never taps loses nothing. Each needs a simulated habit before it may ship.
If the strong player passes 85% in frost with a full frame, add a fifth turn; do not weaken the tree.

**The biggest risk.** That winning moves from playing the yard well to having bought enough. The owner
called the game "very fun now, slightly on the more difficult side"; a frame that fills in five
shifts could make the day turn a formality and take that tension away. The guards are in the
design: the frame is never full, most levers ask for a way of playing instead of handing out
strength, strength is added and never multiplied (the existing rule), and the turns stand ready.
But only the `career` table can say whether shift five is still a game. Second risk: words. The
README already notes that a first-time player could not read some levers; 37 need plainer text than 20 did.

## 6. The screen

**Where.** Three doors, one page: the Depot button (as now), a line on the between-yards page
("2 tallies. Throw a lever"), and the end-of-shift page. It is never forced: the tickets page works
as before if the line is ignored, and a small brass dot on the Depot button says tallies are unspent.

**Phone, 390x844.** The four mini-diagrams of today cannot hold seven levers a line at a readable
size. So: one line a page. A row of six chips across the top (each 44 px high, with its count); below it
the line as a vertical track, every lever a full-width row at least 56 px high that shows its name
and its whole sentence without a tap; a fork is two half-width rows. The words and the button sit in a
sheet at the bottom, inside the thumb's reach, as now. Swiping sideways changes line; the chips do too.

```
+--------------------------------------+
| THE LEVER FRAME        5 tallies  [X]|
| A lever is kept. It changes how you  |
| run the yard.                        |
|[Office][Express 3][Skeleton][Gang]>> |
|--------------------------------------|
|  ||  EXPRESS  Send waves early.      |
|  ||                                  |
| (#)= Whistle up                  ON  |
|  ||  Early pays twice as much.       |
|  |\_______________                   |
| (#)= Full steam  ON | ( )= Swept   2 |
|  ||  20% faster...  |  Sheds get 8.. |
|  |/---------------                   |
| ( )= Late fare                    2  |
|  ||  A slower clock, paid longer.    |
|  |+-( )= Head of steam            3  |
|  |+-( )= Double header            3  |
| ( )= NON-STOP  the end            4  |
|      but: 5% slower otherwise        |
|--------------------------------------|
| Late fare                            |
| The clock to each wave, and the brass|
| for sending early, runs 45 s, not 30.|
| [ Put back ]  [ THROW IT - 2 tallies]|
+--------------------------------------+
```

**Desktop, 1280.** All six lines side by side as six vertical tracks of about 200 px, the whole frame
in one view with no scrolling; the words and the button in a fixed column on the right, where the
machine cards are in the yard. Arrow keys walk the track, Enter throws.

**Before it is unlocked.** Everything is there from the first visit, in full words, nothing hidden
or greyed to a silhouette. A lever that cannot be thrown yet shows a dim handle and says why in one
plain line in the sheet: "Throw Whistle up first", "Costs 3, you have 1", "Only one line can be
thrown to its end". Before the first yard the header says "Hold a yard to earn your first tallies."
The price of an end lever is printed in red on its row, not only in the sheet.

**The moment of spending.** First tap reads, the button (or a second tap) throws, as everywhere else
in the game. The handle swings across in about 150 ms, the track from it to the next lever turns
from grey to cream, the count in the header drops, and one new sound from the kit is heard: an iron
lever going home (off unless sound is on). Then it is still. No shower of anything, no "level up"
banner; with reduced motion the handle simply changes. On the between-yards page the tally itself
arrives the same way: "+1 held, +1 clean" set in the line above the tickets, nothing animated.

**In the yard.** Lend a hand and Jacks and rollers are buttons in the machine's own panel, so the
bar keeps its six buttons. Signalman and Catch points are drawn *on the board*: a signal post and a
points lever beside the sheds, each a 44 px target, lit when ready. Rails are not buildable, so no
tap there can be mistaken for building; `taps-check` must prove it.

## 7. The first version, and after

**V1, about a day: the economy and the frame, no hand levers.**
- Tallies in the career, earned in `closeLeg` and on a loss, with the migration of section 4.
- 28 levers: the 20 old ones with costs, the three Yard office ones, and five that are plain
  edits of `Rules` or of the neighbour sums that A corner each and Shoulder to shoulder already
  use: Head of steam, Across the road, Coupled up, Sanded shoes, Hold it there.
- The frame redrawn as one line a page, opened from the between-yards and end pages; levers added
  mid-shift work from the next yard; put back only in the Depot.
- `tools/shifts.ts career` and `lever` for the 28, the README tables redone, `shift-check`
  extended (earn, spend, reload, old save comes up richer).
This already answers the owner's question: something bought after every yard, kept after a loss.

**V2:** the rest of Couplings (Weight on the cap, Capped shoes, Full set) with the link marks on
the board, Old hands with its stripe, Second look's second deal. **V3:** the hand levers, each with
its simulated habit and phone checks: Double header, Jacks and rollers, Lend a hand, Signalman,
Catch points. **Later, only if the tables ask:** a fifth turn.

## 8. The owner's choices

1. **May the frame ever be full?** Either 48 tallies for 76 worth, free to move (a build, as now), or
   everything bought in the end (steadier growth for longer, but one final frame for everyone, and
   the turns must then be tuned against it, likely with a fifth). **Recommended: never full, free to
   move.** It keeps the choice that the lever frame was built around and the day turn alive.
2. **Do hand levers belong in Switchyard?** Tapping during a wave is a new kind of play in a game
   that so far is built and watched. It is the direct answer to the quiet early waves, but it asks
   more of a thumb. **Recommended: yes, as V3, five at most, each optional and none needed to win**;
   V1 ships without them, so this can wait until the economy has been played.
