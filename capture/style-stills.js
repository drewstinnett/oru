// Regenerates assets/style-<style>.png: one still of the valley per art style, shown on the setup wizard's style cards.
// Run it after changing how either style looks. Usage: node style-stills.js
const { chromium } = require('playwright');
const path = require('path');
const root = path.resolve(__dirname, '..');

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
  const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  for (const style of ['pixel', 'cel']) {
    await page.goto('file://' + root + '/play.html?scene=valley&x=500&style=' + style);
    await page.waitForTimeout(1500);
    await page.screenshot({ path: path.join(root, 'assets', 'style-' + style + '.png') });
    console.log('wrote assets/style-' + style + '.png');
  }
  await browser.close();
  process.exit(errors.length ? 1 : 0);
})();
