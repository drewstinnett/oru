# Oru & Ember

A pixel side-scroller about an early human, a saber-tooth cub, and a trip at the speed of light.
Plain HTML5 canvas + WebAudio, vanilla JS, no build step, no asset files.

## Play
Open `index.html` in a browser (or `python3 -m http.server`). Touch buttons appear on phones.

| Key | Action |
| --- | --- |
| Arrows / A D | move (and steer in the tunnel) |
| Space / Up / W | jump, confirm dialogue |
| S / Down / E | interact: pet Ember, pick her up at the river |
| M | mute |

## Layout
- `src/art.js` sprite painter: lit primitives, hue-shifted ramps, auto-outline
- `src/sprites.js` Oru and Ember poses, baked once
- `src/world.js` parallax valley, river, campfire, palettes (day / dusk / storm)
- `src/audio.js` synth soundtrack and SFX (one track per scene)
- `src/scenes/` title, valley, loss, travelers, lightrun
- `dev/sprites.html` sprite sheet viewer (`?s=6` for scale)

## Debug URL params
- `?scene=valley|loss|travelers|lightrun`
- `?scene=valley&x=1440` start partway through the valley
- `?scene=lightrun&t=18` start partway through the light run (rift begins at 12s, fall at 40s)

## Capture tools (`capture/`)
```
cd capture && npm install
export CHROME_PATH=/path/to/chrome-headless-shell   # only if Playwright's own browser isn't installed
node shot.js "index.html?scene=valley" shots/x.png 1500   # one screenshot
node smoke.js                                              # screenshot every scene
FFMPEG=/path/to/ffmpeg node audio-check.js                 # render + measure every music track and SFX
FFMPEG=/path/to/ffmpeg node record.js                      # bot plays the demo -> out/oru-and-ember-demo.mp4
```
`record.js` needs a full ffmpeg (libx264 + aac). Everything under `capture/out` and `capture/shots` is gitignored.
