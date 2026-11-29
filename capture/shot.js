// Usage: node shot.js <page relative to repo root (e.g. play.html?scene=valley), may include ?query> <out.png> [waitMs] [width] [height] [keys]
// keys: optional "right:3000" style holds, comma separated (e.g. "ArrowRight:3000,Space:100").
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const [, , page_, out_, wait = '1000', w = '960', h = '540', keys = ''] = process.argv;
const root = path.resolve(__dirname, '..');

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
  const page = await browser.newPage({ viewport: { width: +w, height: +h } });
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push('console: ' + m.text()));
  await page.goto('file://' + root + '/' + page_);
  for (const k of keys.split(',').filter(Boolean)) {
    const [key, ms] = k.split(':');
    const kk = key === 'Space' ? ' ' : key;
    await page.keyboard.down(kk);
    await page.waitForTimeout(+ms);
    await page.keyboard.up(kk);
  }
  await page.waitForTimeout(+wait);
  fs.mkdirSync(path.dirname(path.resolve(out_)), { recursive: true });
  await page.screenshot({ path: out_ });
  console.log(errors.length ? errors.join('\n') : 'no errors');
  await browser.close();
})();
