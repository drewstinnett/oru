# Story notes (for the full game)

## What the demo is
Oru recovers Ember's **picture**: a flat image made of light that left them long ago. How much of Ember he gets
depends on how many photons he caught (silhouette first, fur and stripes next, their eyes last; at a full catch
they blink and purr). Above about 90% a faint hint of depth appears. That is the teaser.

## What the full game does with it
- **Third dimension.** The light-run rebuilds Ember as a volume, not an image: depth slabs first, then a form you
  can walk around.
- **Fourth dimension.** Ember becomes a single object across time: their whole life at once (cub, grown, the day
  they were lost), because in spacetime the past is not gone, it is elsewhere on an axis. Photons are *moments*.
  What you collect decides how much of their life you can walk along.
- **Hard-sci-fi footing.** Light cones (you can only receive light from their past), block-universe spacetime,
  and time dilation as the price: the valley ages while Oru does not.

## Where the chase leads: chapter 3, the last (built 2026-12-24)
**Ember is the first light**, and **the player has to turn back** to break the loop. The chase is not a rescue that fails: it is the
cause of everything. "Every star is a little old" is the plant; the oldest light is where it ends. Never stated; the player is left
to put it together.

1. **The warm star comes back.** Chapter 2 ends in black; out of it, the one warm star. It does not go out this time. It opens, and
   everything begins again. The star is Ember.
2. **It all happens again**, in about two minutes, with the same art and captions. The player remembers; Oru does not, but his body
   does: when the ship's beam leans out for him, he steps back from it.
3. **The travelers make the same offer.** No prompt. Board, and it loops. Turn and walk left, and he is out. After one loop the
   `<` glyph appears.
4. **The walk back is a walk backward in time.** Colour returns, paw prints reappear one at a time, the mountain draws its smoke back
   in, the snake slides away. Ember's moments pass in reverse, and none can be touched or held.
5. **No ground.** Past the valley, past the stars, only dark and one small curled light.
6. **He does not reach for it.** Reaching ended everything. He turns his back and it follows him; if he stops, he sits, and it creeps
   in as Ember did at the campfire, in stops and starts. Then it curls against him.
7. **Last image.** The light opens outward and becomes morning at his fire. He sits up in it, Ember curled against his side; the
   mountain is quiet. They lift their head and look at him: **YOU LOOKED BACK.** Black, and it stays black.

Lives in `chapter3.html` with scenes in `src/ch3/`: `again.js` (the valley once more), `loop.js` (the offer taken), `back.js` (the walk
back), `first.js` (no ground), `morning.js`; `land.js` is the strip of valley both walks share. The offer itself is chapter 1's
`scenes/travelers.js`, with the walk-away hooks. `capture/ch3-check.js` plays it both ways. Chapter 2 hands on to it, and it ends in
black. Jump to a part: `?scene=travelers`, `?scene=back` (`&x=`), `?scene=first`, `?scene=morning`, `?x=600` near the mountain.

Why it holds together:
- The chase could never work: the oldest light (the cosmic microwave background) arrives from every direction. It cannot be run
  down; it reaches him where he stands.
- Not chasing is what works: patience earned trust (chapter 1), was used against him (chapter 2), and now starts the world.
- The travelers stay desperate, never proven wicked. Turning them down means their descendants may never get the light.
- This replaces separate third- and fourth-dimension levels (above): walking Ember's life backward, ending with no ground, is one walk.

Open:
- Is the last morning a changed world, or the loop's gentlest turn? Left unanswered on screen.
- Chapter 2's playable ending (`unmaking.js`) already walks him home, past paw prints to his ring of stones. The walk back in step 4
  has to feel different from it: time running backward, not the world falling away.

## Ember saved him first
In the valley Ember kills a snake that was crawling toward the sleeping Oru (see NARRATIVE.md, "Ember keeps watch"). It balances
the bond, since until then Ember only takes, and it gives the chase a second reason: he follows someone who once kept watch for him.
Open: does it echo in the 4D levels (a night in which Ember is the one who is awake)?

## Level 2: the Keepers (rewritten 2026-12-24)
Lives in its own page, `chapter2.html`, with scenes in `src/ch2/`: `settlement.js` (arrival, the child, the meal, the gate, the cord, the
night, the waking), `hunt.js`, `below.js` (under the fire, the machine), `unmaking.js` (the end, played from above), `people.js` for the characters and `shared.js` for the
light he carries, the fire and the ruins. `src/trust.js` is shared with Ember and `src/rift.js` with the light run. `capture/ch2-check.js` plays
it through. The hand-off from the fall is wired but off: set `G.chapter.next = 'chapter2.html'` in `play.html` to send the end of level 1
there, with the names, looks and photons in the URL. Until then chapter 2 is reached by its own link.
Jump to a part: `?x=1420` the cord, `?x=1560` tied, `?scene=hunt` (`&x=`), `?scene=below` (`&x=1300` for the machine), `?scene=unmaking` (`&x=` a column: 38 the village,
66 the road, 92 the valley, 120 nearly home).
- **When:** far future, after our civilization. The time-dilation price from the light-run arrives: the valley aged, Oru did not.
- **Arc:** trust, betrayal, escape, and the end of the universe. They need the light he still carries: their fire is dying.
- **The machine** under the fire was built by the old civilization to reach the first light. It was never understood by anyone living; a village
  keeps its fire on it. Not a bomb: a bomb ends a world, and this has to end everything.
- **Oru sets it off, unknowingly,** reaching for Ember's light. This is "the pursuit and the creation are the same event" (above) from the other side:
  his going after Ember is also what ends it all.
- **The child** betrays him fully: feeds him, ties the cord, stands guard over him, leads the hunt. Only at the very end is the arm held out.
- **Ember:** echoes only, never Ember: a fossil with long canines, a child's drawing, a constellation drawn as a curled animal (the same shape turns
  in the machine's heart), children playing the swat-at-the-boot game.
- **The people are slightly off**, only slightly: a head a little large, dark steady eyes, limbs a little long, skin a few percent
  too cool, and they do things together: turn, run in step, stop. One tunable block (`OFF`, `src/ch2/people.js`).
- **They descend from the travelers.** Mostly human, with what is left of them: a third eye, colour under
  the skin, hair that floats (`bakeAll` in `people.js`, `person` in `shared.js`). Open: did the travelers stay, and is the machine theirs, or built to follow
  them? "The vehicle they could not drive themselves" (below) may be the same question.
- **What he runs from is the fire, never who they are.** Their colours are there while they are kind. The fire takes them, as it takes his light, and
  the ones who come after him are all one ash, whatever their skin was. The press gives it back, and at the end they run beside him in colour. Keep it
  this way round: colour, or difference, is never what announces a threat.
- **They crumble as it goes on** (`crumble` in `people.js`): cracked at the fire, in tatters in the hunt, pieces gone and embers in the cracks below. Cinders:
  something done to them, all alike, never a sickness or an age. The lamps make them whole.
- **The elder** will not have it: keeps their colours, works the knot loose, stands in the way of the rest. One elder only, and never among the hunters.
- **The gate** is a threshold: it stands across the road, one post nearer than him and one further, so that he goes through the middle of it.
  Nothing and nobody beyond it is shown until he has, then the fog lifts and they all turn.
- **The one word** is the animal's own name (whatever the player chose), said by the child at the cord, pointing at his chest.
- Dropped: the first ending (a light in a second gate, the child left behind), which shipped for a few hours on 2026-12-24.
- **Next:** chapter 3 begins with that warm star coming back, which makes this ending the beginning (see "Where the chase leads").

## Science anchors (researched 2026-11-28)
Real physics the story can lean on. Nothing here is explained on screen (see NARRATIVE.md); it decides what the
fall and the ending *look* like so that it is true, not just neon.
- **Lensed supernovae: one event, arriving more than once.** A galaxy cluster bends light so the same explosion
  reaches us along several paths and at different times. SN Ares exploded about 8.8 billion years ago; one image was
  seen in August 2025 and two more are predicted in about 73 and 76 years, the longest delays predicted for a known
  lensed supernova ([phys.org](https://phys.org/news/2026-11-cosmic-magnifying-glass-reveal-supernova.html)).
  Maps straight onto Ember: their light can come back by several routes, each showing a different time of them.
  This is the honest basis for "photons are moments".
- **Relativistic aberration and the headlight effect.** Near light speed the whole sky bunches into a cone ahead
  (about 2.6 degrees at 99.9% of c), the light ahead is brighter and blueshifted, and what is behind is dimmer and
  redshifted ([NASA APOD](https://science.nasa.gov/image-article/apod-2011-october-18-movie-approaching-light-speed/),
  [Hamilton, JILA](https://jila.colorado.edu/~ajsh/insidebh/4dperspective.html)). The tunnel Oru falls into
  is, physically, the sky seen at speed.
- **The block universe is contested.** A June 2026 piece argues physicists may be blurring what exists with what
  occurs ([ScienceDaily](https://www.sciencedaily.com/releases/2026/06/260606075858.htm)), and the "emerging block"
  view has the present as the edge where the future becomes the past. That is the open question below, and it
  fits the ending: he may have only what the light kept.
- Caveat: several of the 2026 items surfaced were arXiv preprints or blog posts, not peer reviewed. Use the
  phenomena (lensing, aberration), which are settled, and treat any single new claim as flavour only.

## Open questions
- Does Oru ever choose to stay in the fourth dimension?
- What is on the other side of the vehicle the travelers could not drive themselves (see "Where the chase leads") ("too old to want
  anything that much")?
