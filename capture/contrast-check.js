// Numeric check that Ember's fur separates from every valley background. Fails if both the luminance ratio and
// the colour distance are low for any scene. Usage: node contrast-check.js
const { chromium } = require('playwright');
const path = require('path');

const MIN_RATIO = 1.5, MIN_CHROMA = 110;
const root = path.resolve(__dirname, '..');

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('file://' + root + '/dev/contrast.html');
  const results = await page.evaluate(() => window.results);
  await browser.close();
  let bad = 0;
  for (const r of results) {
    const ok = r.lumRatio >= MIN_RATIO || r.chroma >= MIN_CHROMA;
    if (!ok) bad++;
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${r.name.padEnd(10)} lumRatio ${String(r.lumRatio).padEnd(5)} chroma ${String(r.chroma).padEnd(4)} fur rgb(${r.fur}) ring rgb(${r.ring})`);
  }
  if (errors.length) { console.log('page errors:', errors.join('; ')); process.exit(1); }
  process.exit(bad ? 1 : 0);
})();
