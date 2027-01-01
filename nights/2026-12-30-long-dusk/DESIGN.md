# Design: The Long Dusk

**What it is.** A calm pixel-art exploration game, grown out of Lantern Moss.
The sun stopped halfway down a hundred years ago. You wear the hood of the
Lantern and collect the small lights that would let the night, and then the
morning, come. Along the way you learn that someone stopped the sun on purpose.

**The one rule.** *A light left in a stone changes the place around it. A light
you carry is your own reach.* A lit stone grows a bridge, dries a ford, draws the
moths. Every light left behind is one you don't have with you, so each place asks
the same small question in a new way: what stays, and what comes along?

**How it's told.** In light, movement and faces first, sound second and words last.
Whoever you meet says a line or two of a few words. Carvings are pictures. When
something won't work, the walker thinks of what is missing, in a picture. No text
repeats what you just saw. Everything the hints say is there for those who ask, in
steps: the first only points, the next ones tell more, none gives the answer away.

**What a puzzle has to do.** Show its rule before it can be solved, take more than one
deliberate step once you know it, and not be solved by walking in or tapping about.

**The mill, where you first have to think.** Two fords cross the river, each open only
while its stone is lit, and moths sit in the lane you need. They go to the lit stone nearest
to them. So a light does two jobs at once: it opens a way and it draws the moths, and you
have to work out where it does both without blocking you. Every stone can be taken back, and
the far bank always has a way home, so trying something costs nothing. Underroot asks it once
more with moths in a doorway and two stones.

**What matters stays.** Anything that moves either tells you something or can be used. What
only looked like a puzzle has gone: a snail that stepped aside in the dark, a lantern that
swung by itself, a light that flew in for no reason.

**What grows on you.** Two things, and neither is a bigger number for its own
sake:

- **Lights.** Two in the clearing, one at the mill, one in Underroot. The lantern
  shows how many are with you. You take three into the valley and find no more there: by
  then it's about where you leave them.
- **Barefoot.** Tansy talks you out of your shoes. From then on moss grows under
  you on still water, one step for each light you carry. Ponds that were walls in
  the first ten minutes become ways through, and the hollow tree becomes a
  shortcut home.

**Why you want to see the next place.** You always see it before you can reach
it: a ledge with a dark stone on the first screen, an island in the pond, a light
out on the weir, and from the top of the valley the sun itself. Eight carvings, two in each place, tell what the last Lantern did. The map says
which place still holds one, and moths and glimmering moss lead there if you wait, one
step that can be done at a time.

**What only a few find (a trial).** There are three layers: the way through is for
everybody, the carvings are for the curious, and under them lies one secret that runs
through all the places. *Still water shows the stars, but only to somebody without a
light.* The first screen shows it before you can know what it is: the pond beside the start
is full of stars until you catch your first light. They come back whenever your lantern is
empty. In Underroot, at the mill and in the valley there is a puddle small enough to stand
in. Stand there without a light and its star stays. From then on it also shines in the first
pond, whatever you carry.

- The game says nothing about it: no hint, no moth, no mark on the map, no button.
- It turns the one rule around. Everywhere else a light you carry is your reach. Here you
  have to be without one.
- Underroot's puddle lies on the way through, right behind the moths in the doorway, so
  everybody walks past it and has something to wonder about. The mill's is below the moths. The valley's asks you to hop out on your last light and leave it there.
- A star that stays shines up round your feet for a moment. With reduced motion it is the
  same light and the same rings, standing still.
- With all three, the first pond answers: when you come near, thin lines of light join them
  and the small stars come up too, even with a full lantern. It is only something to look
  at. The stars open nothing yet, so nobody misses out, and what they do where the sun is
  tied is still open.
- A cross of cold light is always a star. The carvings glint with a warm, slanting gleam
  and the moss near them glimmers in round, yellow-green dots.
- A screen reader is told what the water looks like (dark, or full of small lights) when you
  stop beside it, and again when that changes. It gets the same clue as the eye and never
  the reason.

**Who you meet.** Orrel, a boulder who rests loudly and knows more than they say.
Mirren, a heron and baker who has been about to open for a hundred years. Tansy,
an acorn-hatted minder of small doors, whose charges have almost been asleep
forever. The Bales, who follow shade and say nothing. And at the top of the valley the
other Lantern, who got there long before you and sat down.

**What you decide.** One light has to be given away for good: to Mirren's wheel,
or to the root that was Underroot's night-light. Either opens a different way up
to the ledge, and you see it happen. Give it to the root and the small doors sleep.
Give it to the wheel and Mirren can bake. The place looks and sounds different
afterwards. In the valley you meet it
again, as a step in the big pond: a flat stone or the root, in the same place, worth the
same. There is no right answer and no wrong one.

**What light does in the valley.** A light left next to a tall stone throws a shadow, and
the Bales follow it. So you don't only choose where a light stays, but also who goes where
because of it. A Bale never comes to you, only to shade, and stays where it stopped. None
of them can end up anywhere that shuts you out. You see all of it on the first screen: one Bale in a gap,
one stone, one shadow.

**Pace.** The first three places take about 7 to 10 minutes, measured with people who had
never seen it. The plan said 15 to 20, but fewer words made it shorter. The valley
has not been timed with new players yet. One place is still to come. A visit can be two minutes: it saves
as you walk, on the device, and you come back to where you stood.

**What it will never do.** Chase you, count down, end the walk, let you get
stuck, or put something out of reach for good. The solver in `tools/solve.ts` walks
every state the game can be in, after the last scene too, and checks that the ending
and all eight carvings can be reached from each one, by following the moths too. The three
stars can be reached from each one as well, without any help from the moths.

**How the rest grows (planned, not built).** The strongest idea so far is that where you
leave a light changes the place, so the rest leans on that and on little else:

- **Five places in all.** The clearing, the mill, Underroot and the valley are built. The
  place where the sun was stopped is the last one.
- **Every new place gives the light a new use, not a new mechanic.** So far a light left in
  a stone grows moss, moves water, draws moths, wakes what sleeps
  and casts a shadow that others follow. Where the sun stopped, it could be the time of
  day: lit, a spot stands still, and dark, it goes on.
- **The test for a new idea:** can you show it with the same stone, the same lantern and no
  new button? If not, it belongs in another game.

**What is left, in one line.** The place where the sun is tied, which you see from the top
of the valley, and the choice of whether to let it go down.
