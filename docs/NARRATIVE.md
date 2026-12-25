# Narrative principles

This game aims for **medium-to-high subtext compared to most games**. Everything on screen has to earn its place.

## Rules
1. **Show the cause, not the feeling.** Don't write "THEY ARE WARM"; show Ember curled against him at the fire.
2. **If a behaviour, a colour or a sound can carry it, cut the caption.**
3. **Leave the last step of the inference to the player.** Plant, then pay off later; never explain the payoff.
4. **At most one explicit line per scene**, and make it a good one. Whole demo: about 8 lines.
5. **No UI that explains the game's physics or feelings.** No meters, no science readout. Feedback is diegetic
   (an aura, a pitch, a colour, an animal's behaviour).
6. **Controls are taught by the title card and by a small glyph near the thing, never a caption bar.**
7. **Color is meaning.** In the grey world after the loss, their orange fur is the only saturated thing left.
8. **Nobody is stuck without being shown the way out.** If a mechanic can stop the story, it is hinted at before the player is frustrated. First
   the world acts the answer out; then, if that was not enough, a small mark of the key itself. Never a word. See "Never stuck", below.

## The motif: knowing is not remembering
- *Plant* (campfire): Oru points at the stars. "Every star is a little old." "Oru does not understand. But he
  remembers."
- *Echo* (loss): at the end of their tracks he looks up, in the same pose. No words.
- *Echo* (travelers): told the light is still travelling, his one word is "...stars."
- *Echo* (light run): photons are their light, warm gold. Each one caught warms Oru's silhouette and flashes a small cloud of gold motes beside him for under half a second: as many motes as photons caught so far,
  scattered, never in the order that builds Ember, and gone again between catches. It is not recognisable as anyone; only the ending shows what the light was.
- *Echo* (the fall): the valley he left hangs overhead as a dim red sphere that shrinks (the smoke thread is its last
  pixel); ahead the sky bunches into a cone and goes from red to blue-white; the flash of gathered light grows denser with each
  photon (still not a picture of anyone), and uncaught photons are seen again, fainter, farther along: the same light
  arriving by more than one path. Real physics (see STORY.md), no captions.
- *Echo* (audio): their theme in the loss track stops one note short. At the end it resolves only as far as the
  reconstruction does.
- *Inversion* (ending): at the fire he understood nothing and remembered everything; at the end he
  understands everything and has only what the light kept.
- *Seed* (ending, for the full game): the one warm gold star is the first of the oldest light. The chase for Ember leads to the beginning of
  everything (STORY.md, "Where the chase leads"); the demo only plants it and never says so.
- *Close* (ending): the picture is held, then comes apart the way it was built (eyes first). What the light kept is one warm
  gold star among the cold ones, then the dark, and the title returns on its own. No prompt, no caption.

## The thread: what the light costs
Oru's own fire is the home he gives up. It is planted, never explained, and paid off by absence.
- *Plant* (valley): a stone-ringed fire and a worn hide where he starts. A press near it feeds the fire. Its smoke
  hangs at the edge of the world however far he walks.
- *Echo* (travelers): on "the valley will not wait for you" he turns, and the only natural thing in that sky is
  the smoke.
- *Payoff* (ending): the same smoke thins and is gone before the end screen finishes. No caption.

## Ember has had it hard
Shown by posture and behaviour only: thin, a torn ear, claws (small white ticks on every pose), low on their rock.
Threats (walking at them, jumping) reset their calm; only standing still builds it. They eat only once his back is
turned, and trail far behind until bond grows.
Ember is spicy and still loved. Crowd them early and they hiss and swipe with the claws out; once they are his
friend, if he just stands there they bat at his boot, claws out, and then purr.

Being looked at: once they are his friend, if Oru stops and faces them they are shy and usually back off a step or two; about
one time in four it is too much happiness at once and they explode out with joy, hopping in circles round him, hearts and a purr.

Movement is part of who they are, so it is never faked. A pose that stands still may never travel: a crouch that moves is the
crouched gait (sneak), an upright pose that moves is the walk, in the air is a hop, and the legs advance with the ground
covered. `capture/slide-check.js` watches every mood and fails the build if a standing pose is ever seen sliding.

At the campfire they still will not rush: they creep in from the dark in stops and starts (longer if they trust him
less), sit close, and only then curl against him. The camera then rises to look straight down on the two of them
at the fire, which is where the second line of the scene lands.

## Ember keeps watch
The one beat where Ember gives instead of takes. After the overhead shot Oru's head drops and the night goes black but for the
fire; the music stops. Oru has lain down by it (seen from above first), which is why he can sleep through what follows. Ember, curled at
his feet on the dark side, lifts their head toward the dark while the fire sinks, then rises and slips out of the light. Ember uncurls and slips out of the light to the left, where they cannot be seen, so the rest is something
we saw them go to do. Only sound: a hiss out of the dark, a scuffle, a thud, a growl cut short, then a held silence. The player
never sees the fight. At dawn Ember walks back into the light dragging the dead snake and leaves it between Oru and the dark,
then sits upright and rigid, claws out, looking away; Oru wakes to it. No hearts, no purr, no caption (the text budget is unchanged). Ember does not take thanks: when he moves, they swat
at his boot, then fall in behind him. It is a plant: the one who vanishes is the one who once kept him alive, so the tracks in
the loss scene are a debt, never stated.

## Looking back, and the hint
Being looked at only happens if Oru turns round to face Ember, and a player can walk the whole valley without finding it. So after about
40 seconds of walking together with no look yet, Ember stops trailing and sits, staring at his back until he comes to them; after about 20
more, a small `<` shows over them (a glyph near the thing, like the river's `S`). The first look that lands switches both off for good.
(Chapter 2's child walks in front of him, so facing them is natural there and it needs no hint.)

## Never stuck
Every place the story can stop has two hints (`src/nudge.js`), on a clock that runs only while the player is getting nowhere, and
`capture/hint-check.js` plays a lost player and a good one at each. **A new mechanic that can block needs a row here and a case there.**

| Where it stops | First, acted out | Then, the mark |
|---|---|---|
| Winning Ember, or the child in chapter 2 | He lowers himself whenever he stands still near them, and they sit up at once | `...` over him, or the way to them if he is too far off |
| A rock in the road | He looks up over it | `^` |
| The gaps in the hunt | He is hauled out, always | `^` before the next, once he has been down two |
| The river | Ember comes to the bank | `S` |
| The visitors' lines | The small `+` | `^` |
| Tied at the fire | The knot can be seen to hold; pulling makes the elder hurry; then they point the way | `>` |
| The machine | They stop, and the child holds out a hand | `S` |
| The end, from above | The light bends away up or down | `^` or `v`, if he has never tried them |
| The offer (chapter 3) | Something gold and low behind him on the left, the first time | `<` once it has all been round |
| Walking back | Lit prints, one after another | `<` |
| The light that cannot be caught | It comes nearer whenever his back is turned | the way to turn |

## The journey shows
Oru is never aged, only worn by the road, in four steps (`G.wearOru`): the valley as drawn; the loss, dust to the knee and a torn hem; the
visitors, stubble and a patched tunic; the fall, hair grown past his shoulders, a scar, a bedroll across his back, boots bound
in hide. His chosen skin, hair and tunic colours still apply. No caption says any of it.
Chapter 2 starts him fresh again, as first drawn.

## The rift: where quantum meets Einstein
The picture is made of discrete pixels (quantum); as the rift opens, spacetime shears the cells into diamonds along the
light-cone diagonals (relativity). The far horizon goes first and the break-up works toward the viewer, so the background is
what disappears and the foreground is last. Each cell quantises as it goes (its picture falls to coarser and coarser pixels,
with a flickering ghost of it beside it, undecided where it is), cracks spread along the 45 degree lines, emptied cells show a
diamond lattice, and the lattice under the track is bent into a well by the mass standing on it. No caption.

## Why Ember runs
The mountain blows. A boom, the ground shaking, a lava fountain and an ash plume over the horizon, the sky going red and
embers and ash falling. Ember freezes and stares at it, looks back at Oru (who reaches out), and then bolts. The mountain
is still burning behind them in the grey world after, so the loss has a cause that is never explained. No caption.

## Chapter 2: trust, and what it was for
The child Oru meets is Ember again, and he is the one being decided about. Same rule, same patience: walking at them resets the calm,
standing still builds it (`src/trust.js`, shared). They bring food and turn their back so he can eat unwatched; they are shy, or overjoyed.
The people are slightly off (see STORY.md) and turn to look at him all together.

**How long it has been** is only seen. He comes down among gutted towers, a heaved road, dead trees and dust, and it eases as he nears the gate: past it is
the one place anyone has mended. It is long dead, not freshly burned, so that what the hunt does to it can still be worse. The way through is never in
doubt: what he must jump is a rock like any other.

**Every kindness is true the first time and something else the second.** Never pointed out:
- *The food* was bait. *The cord* tied on him is a leash. *The one who keeps watch* over his sleep, upright and rigid like Ember after the
  snake, is facing him and not the dark.
- *The one word*, Ember's name, is said pointing at his chest. It sounds like a gift. It is what they see in him: the light he caught.
- *The kept fire* is low, and leans to him as he passes; motes lift off him near it. It is dying, and he is what it needs. They are not
  cruel. They are desperate, and nobody there would say it was wrong.
- *The hand held out* at the machine is the same gesture as the meal.

**Whose children they are.** The travelers' (chapter 1), a very long way down, and it is only ever seen: a third eye, colours that move under the
skin, hair that floats, an old drawing of someone tall under a disc. It is there from the first, while they are kind. Nobody remarks on it.

**What turns them is the fire.** The nearer they are to it, the paler. The eyes that come on in the dark come in twos: the third has shut. When he
wakes, the last of their colour is running into the fire beside his own light, and then they are all the same ash. It is the loss that is
frightening. The colours never are, and what hunts him is never a kind of person. The press gives them back, and when they go, they go up in them.

**Not everyone.** The elder is the only colour left at the fire. They work the knot loose, and stand with their arms out in front of the rest. Pulling is
still his to do: until the knot is loose it will not give, and after that it gives only if he pulls.

**The verb turns.** Standing still is what earned their trust; tied at the fire, standing still is what feeds it. He gets free by pulling
away for as long as it takes. No prompt says so.

**The light is the lamp.** What he carries shows as a glow on him. Being tied, being caught and falling all cost some, and below the ground it is
all there is to see by, so the player sees what was taken. It never decides whether the chapter can be finished, and nothing starts him again.

**The hunt** gets worse in three stages (the huts, the ruins, the road going) and the fire is always at the edge of the world behind him, as the
smoke of his own once was, but growing. The child is in front the whole way. When he falls they stop at the edge, in a row, and look down.

**In the dark** there are only their eyes, with a short smear behind them as they come. Keep it short: a few pixels, never a line. When they
have him they stop, and there is nothing left moving at all.

**The end.** The light in the heart of the machine is what they took from him, and if you look long enough it is curled up. He reaches for it, and
the player makes that press: the game waits as long as it takes. He does not know what it is. It ends everything, because he loved someone.
The lamps come on and for a moment it is beautiful, and then the player plays the end instead of watching it (`unmaking.js`).

**The turn.** Chapter 1 swung the camera behind him; this one goes over him, like the shot at the campfire. The hall folds flat and is a floor, and the floor
is dropping away. It is a different game: any direction, from above.
- *The picture runs out* as the universe does, a step at each place: all its colours (the hall), a few (the village), one (the road), outlines (the
  valley), dots (home). Ember's gold is in all of them. Each mote of it he catches gives the colour back round him for a moment, so the player finds out
  what that light is worth without being told: the valley is only green where he is carrying Ember.
- *Where it leads* is home. Their kept fire is a burnt ring; then the road; then the river he once carried Ember over; then paw prints; then his own ring of
  stones and the worn hide, where the game began. That is all that is left of everything.
- *The people* are not after him any more. They run where he runs, and go all at once. The child is last, on one tile across a gap, arm held out to him.
- Then the child, then Oru, then the stars, one at a time, the warm one last. Black, silence, no prompt, no caption.
- Falling costs light and sets him down further on. Standing still does not stop it. There is always a way, and `ch2-check.js` holds that to be true.

## Chapter 3: turn back
The same things again, and the player knows them. Nothing new is said: only the two lines at the fire.

**He does not remember; his body does.** On "we can take you to it" the ship's beam leans out along the ground for him, and he steps
back from it. He is wary of being taken, never of who they are: nothing has him recoil from their faces, hands or colours. It does not
stop him: the player does that, or does not.

**Turning round is the whole choice.** No prompt. Press on and the ship takes him, and it all goes round; walk off to the left and he stops
hearing them. After once round, a small `<` beside him, as at the river and the look back.

**Walking left is walking back.** Colour returns, the rain goes up, paw prints come back one at a time, the mountain draws its smoke in, the
snake slides away. Ember's moments play backward in gold and are only light before he gets to them. There is no going forward again.

**It cannot be caught, and it follows.** Walk at the light and it stays as far off; reach, and it is further. Turn away and it comes after
him, gaining; stand, and he sits, and it comes in stops and starts, as Ember did at the campfire. It is Ember's shape in gold. With no
ground to read, motes stream past and his footfalls ring, so that walking is seen.

**Going round wears it thin.** The second time Ember is already his and the fire is short; the third begins at the mountain; after that
there is nothing but the star and the offer, and the offer itself starts partway through. The way back is never shortened.

**The last picture** is morning at his own fire: he sits up, Ember curled against him, the mountain quiet. Ember lifts their head and
looks at him, and then the one new line: YOU LOOKED BACK. It is what they waited for on the rock and the road. Black, and it stays black.

## Line budget
Keep `capture/text-budget.js` green. If a new line is added, another has to go. Chapter 2 has a budget of its own: one word.
Chapter 3 has the two campfire lines, said again, and the last line of the game.
