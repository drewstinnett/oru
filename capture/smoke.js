// Loads each scene directly, reports console errors, saves a screenshot per scene.
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const root = path.resolve(__dirname, '..');
const out = path.join(__dirname, 'shots');
fs.mkdirSync(out, { recursive: true });

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push('console: ' + m.text()));

  for (const scene of ['title', 'valley', 'loss', 'travelers', 'lightrun']) {
    await page.goto('file://' + root + '/play.html?scene=' + scene);
    await page.waitForTimeout(scene === 'travelers' ? 3500 : 1500);
    if (scene === 'valley') {
      await page.keyboard.down('ArrowRight');
      await page.waitForTimeout(4000);
      await page.keyboard.up('ArrowRight');
    }
    await page.screenshot({ path: path.join(out, scene + '.png') });
  }
  // chapter 2 is its own page: load it, walk a little, and screenshot it
  await page.goto('file://' + root + '/chapter2.html');
  await page.waitForTimeout(1500);
  await page.keyboard.down('ArrowRight'); await page.waitForTimeout(1500); await page.keyboard.up('ArrowRight');
  await page.screenshot({ path: path.join(out, 'chapter2.png') });
  for (const scene of ['hunt', 'below', 'unmaking']) {
    await page.goto('file://' + root + '/chapter2.html?scene=' + scene);
    await page.keyboard.down('ArrowRight'); await page.waitForTimeout(2500); await page.keyboard.up('ArrowRight');
    await page.screenshot({ path: path.join(out, 'chapter2-' + scene + '.png') });
  }
  for (const scene of ['again', 'travelers', 'loop', 'back', 'first', 'morning']) {
    await page.goto('file://' + root + '/chapter3.html?scene=' + scene);
    await page.waitForTimeout(scene === 'again' ? 5500 : 3500);
    await page.screenshot({ path: path.join(out, 'chapter3-' + scene + '.png') });
  }
  // lightrun phases by fast-forwarding the scene clock is not exposed; wait through run phase
  await page.goto('file://' + root + '/play.html?scene=lightrun');
  await page.waitForTimeout(16500);
  await page.screenshot({ path: path.join(out, 'lightrun-rift.png') });
  await page.waitForTimeout(6000);
  await page.screenshot({ path: path.join(out, 'lightrun-tunnel.png') });
  await page.waitForTimeout(18000);
  await page.screenshot({ path: path.join(out, 'lightrun-end.png') });

  console.log(errors.length ? errors.join('\n') : 'no errors');
  await browser.close();
  process.exitCode = errors.length ? 1 : 0; // a failing smoke run must fail CI
})();
