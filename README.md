# Oru & Ember

A pixel side-scroller about an early human, a saber-tooth cub, and a trip at the speed of light.
Plain HTML5 canvas + vanilla JS, no build step.

## Play
Open `index.html` in a browser (or `python3 -m http.server`).
Arrows / A-D to move, Space to jump or confirm, M to mute. Touch buttons appear on phones.

## Record the demo video
```
cd capture && npm install
CHROME_PATH=/path/to/chrome-headless-shell node record.js   # writes capture/out/
CHROME_PATH=... node smoke.js                              # per-scene screenshots in capture/shots/
```
`CHROME_PATH` is only needed when Playwright's own browser download isn't installed.
