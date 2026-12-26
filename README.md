<p align="center">
  <a href="https://drewstinnett.github.io/oru/"><img src="og.png" width="720" alt="A Little Old: a pixel side-scroller. Click to play in your browser."></a>
</p>

<h1 align="center">A Little Old</h1>

<p align="center">
  <a href="https://drewstinnett.github.io/oru/"><b>Play in your browser</b></a> &nbsp;·&nbsp;
  <a href="https://drewstinnett.github.io/oru/setup.html"><b>Customise it</b></a> &nbsp;·&nbsp;
  <a href="#layout">How it is built</a>
  <br>
  <a href="https://github.com/drewstinnett/oru/actions/workflows/pages.yml"><img src="https://github.com/drewstinnett/oru/actions/workflows/pages.yml/badge.svg" alt="Pages deploy status"></a>
</p>

A pixel side-scroller about an early human, a saber-tooth cub, and a trip at the speed of light.
Plain HTML5 canvas + WebAudio, vanilla JS, no build step, no asset files.

## Play
Online at https://drewstinnett.github.io/oru/ (the links above). Locally, open `play.html` in a browser (or `python3 -m http.server` and visit `/`). Touch buttons appear on phones.

| Key | Action |
| --- | --- |
| Arrows / A D | move (and steer in the tunnel) |
| Space / Up / W | jump, confirm dialogue |
| S / Down / E | interact: pet Ember, pick them up at the river |
| M | mute |
| P / the camera button | save a picture of the moment to share: the frame at 4x with a banner (the game's title, where you are, photons caught) |

## Layout
- `index.html` the landing page (Play / Customise), `play.html` the game itself, `chapter2.html` chapter 2 (its own page, scenes in `src/ch2/`, follows chapter 1, or go straight to `/chapter2.html`), `chapter3.html` chapter 3, the last (scenes in `src/ch3/`, follows chapter 2), `og.png` the link-preview image
- `src/opts.js` build-time options read from the URL (see below); loads first
- `src/pet.js` turns `?pet=` into Ember's sprites
- `assets/` the wizard's per-style stills (`node capture/style-stills.js` regenerates them); `assets/posters/` the front page's film posters (`node capture/posters.js`
  renders them from the SVG sources in `dev/posters/`: layout, lettering and credits per poster, with the printing filters (paint, cut paper, comic ink, grain) in `parts.svg`; fonts and their OFL licences are in `dev/posters/fonts/`).
  The pictures in them are `dev/posters/plates/`, rendered from code in Blender by `dev/posters/blender/`: `cast.py` is Ember, Oru and the snake, `realistic.py` and `sky.py` the photographic one, `plates.py` the rest
- `setup.html` + `src/setup.js` the customisation wizard; it builds the URL options and never touches the game
- `src/art.js` sprite painter: lit primitives, hue-shifted ramps, auto-outline
- `src/sprites.js` Oru and Ember poses, baked once
- `src/world.js` parallax valley, river, campfire, palettes (day / dusk / storm)
- `src/audio.js` synth soundtrack and SFX (one track per scene)
- `src/reveal.js` rebuilds Ember's picture from the photons caught
- `src/scenes/` title, valley, loss, travelers, lightrun
- `docs/NARRATIVE.md` the subtext rules; `docs/STORY.md` notes for the full game
- `dev/sprites.html` sprite sheet viewer (`?s=6` for scale)

## Customise
Open `setup.html` for a short wizard: your hero (name, pronouns, skin, hair, tunic), Ember's name and pronouns, the art style, your own animal from a picture (crop it, clear its
background, mirror it), and what they are fed. It previews the real game as you go and ends in a link you can play, bookmark
or send. Nothing is stored; the link is the whole setup, and plain `play.html` is always the original game.
`capture/wizard-check.js` drives the wizard end to end.

## Debug URL params
- `?scene=valley|loss|travelers|lightrun`
- `?scene=valley&x=1440` start partway through the valley
- `?scene=lightrun&end=9&got=30` jump to the ending as if 30 photons were caught (60 = a complete Ember)
- `?style=cel|pixel` art style, applied when sprites are baked (default `cel`: flat two-tone with inky lines; `pixel` is the shaded, dithered original)
- `?name=Biscuit` what Ember is called where their name is shown (default `EMBER`; up to 10 of `A-Z 0-9 . ' ! ? -`)
- `?meat=meat|fish|berries|egg` the food in the feeding scene (default `meat`)
- `?oru=Kai` what Oru is called (default `ORU`; same rules as `?name=`), `?orupn=he|she|they` which pronouns the game uses for Oru (default `he`)
- `?skin=light|tan|brown|deep` `?hair=dark|brown|red|blond|grey|white` `?tunic=rust|forest|indigo|ochre|plum` how Oru looks
- `?random=1` anything you did not set yourself (Ember's coat, Oru's skin, hair and tunic, the food) is chosen at random, a different game each load;
  `?random=<anything else>` is a seed, so the same seed is the same game
- `?pronouns=they|she|he` which pronouns the game uses for Ember (default `they`; it changes the one in-game line that refers to them)
- `?look=ember|tabby|black|white|dapple|grey|calico|siamese` a premade coat for Ember. `ember` is the original saber-tooth cub; the others are
  ordinary cats (same body and poses, no saber fangs). A `?pet=` picture overrides it
- `?pet=<image url or data url>` use a picture as Ember's look: shrunk to the sprite grid, background cleared, posterised
  into the active style, outlined, and reused for every pose (squashed, bobbed or tilted). The game starts with the default
  Ember and swaps the picture in when it loads; a bad or unreadable image leaves the default Ember in place. Serve over http, or use a data URL, so the canvas may read it
- `&petflip=1` the picture faces left, so mirror it
- `?scene=lightrun&t=18` start partway through the light run (rift begins at 12s, fall at 40s)

## Capture tools (`capture/`)
```
cd capture && npm install
export CHROME_PATH=/path/to/chrome-headless-shell   # only if Playwright's own browser isn't installed
node shot.js "play.html?scene=valley" shots/x.png 1500   # one screenshot
node smoke.js                                              # screenshot every scene
node contrast-check.js                                     # Ember's fur vs every valley background
node text-budget.js                                        # fails if the demo narrates too much (docs/NARRATIVE.md)
node ch3-check.js                                          # plays chapter 3, taking the offer and refusing it
node reveal-check.js                                       # photon count -> how much of Ember comes back
node screenshot-check.js                                    # the screenshot button saves a 1280-wide picture with its banner
node slide-check.js                                         # Ember's standing poses never slide along the ground
node posters.js [name ...]                                  # render dev/posters/*.svg to assets/posters/*.webp
BLENDER=/path/to/Blender ../dev/posters/blender/render.sh [name ...]  # only to change a plate: needs Blender 4.5 LTS (not in CI)
node posters-check.js                                       # every poster on the front page loads, opens and pages
node perf-check.js cel 4                                    # draw and frame times per scene with the CPU 4x slower (not in CI)
FFMPEG=/path/to/ffmpeg node audio-check.js                 # render + measure every music track and SFX
FFMPEG=/path/to/ffmpeg node record.js                      # bot plays the demo -> out/a-little-old-demo.mp4
```
`record.js` needs a full ffmpeg (libx264 + aac). Everything under `capture/out` and `capture/shots` is gitignored.

## Deploy
Every push to `main` runs `.github/workflows/pages.yml`: the checks above (text budget, contrast, reveal, wizard, smoke)
in headless Chrome, and only if they all pass it publishes `index.html`, `play.html`, `chapter2.html`, `chapter3.html`, `setup.html`, `og.png`, `assets/` and `src/`
to GitHub Pages. `capture/`, `dev/` and `docs/` are never published.
