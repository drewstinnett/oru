// Plays the whole demo with a simple bot and records it to capture/out/*.webm.
// CHROME_PATH may point at a cached chrome-headless-shell if Playwright's own browser isn't installed.
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const root = path.resolve(__dirname, '..');
const out = path.join(__dirname, 'out');
fs.mkdirSync(out, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
  const ctx = await browser.newContext({
    viewport: { width: 960, height: 540 },
    recordVideo: { dir: out, size: { width: 960, height: 540 } },
  });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.error('pageerror:', e.message));
  await page.goto('file://' + root + '/index.html');

  let lastTap = 0, heldRight = false, steerDir = 1, lastSteer = 0;
  const tap = async () => { await page.keyboard.down(' '); await sleep(40); await page.keyboard.up(' '); lastTap = Date.now(); };
  const hold = async (key, on) => (on ? page.keyboard.down(key) : page.keyboard.up(key));

  const start = Date.now();
  while (Date.now() - start < 240000) {
    const s = await page.evaluate(() => ({ scene: G.curName, end: !!G.endReached }));
    const since = Date.now() - lastTap;
    if (s.end) break;

    const wantRight = ['valley', 'loss', 'lightrun'].includes(s.scene);
    if (wantRight !== heldRight && s.scene !== 'lightrun') { await hold('ArrowRight', wantRight); heldRight = wantRight; }

    if (s.scene === 'title' && since > 2500) await tap();
    else if (s.scene === 'valley' && since > 850) await tap();
    else if (s.scene === 'travelers' && since > 3200) await tap();
    else if (s.scene === 'lightrun') {
      if (since > 700) await tap();
      if (Date.now() - lastSteer > 1100) {
        lastSteer = Date.now();
        await hold('ArrowRight', false); await hold('ArrowLeft', false);
        steerDir = -steerDir;
        await hold(steerDir > 0 ? 'ArrowRight' : 'ArrowLeft', true);
      }
    }
    await sleep(60);
  }
  await sleep(5000); // linger on the ending card
  const video = page.video();
  await ctx.close();
  console.log('video:', await video.path());
  await browser.close();
})();
