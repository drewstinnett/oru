// The front page's posters: one for every source in dev/posters/, each thumbnail and large file loads, the viewer opens,
// pages with buttons and arrow keys, and closes, and a phone-width page does not scroll sideways.
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const root = path.resolve(__dirname, '..');
const names = fs.readdirSync(path.join(root, 'dev/posters')).filter((n) => n.endsWith('.svg') && n !== 'parts.svg').map((n) => n.slice(0, -4));
const out = path.join(__dirname, 'shots');
fs.mkdirSync(out, { recursive: true });

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
  const errors = [];
  const fail = (ok, what) => ok || errors.push(what);
  for (const [w, h] of [[1280, 900], [390, 800]]) {
    const page = await browser.newPage({ viewport: { width: w, height: h } });
    page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
    page.on('console', (m) => m.type() === 'error' && errors.push('console: ' + m.text()));
    await page.goto('file://' + root + '/index.html');
    const loaded = (sel, width) => page.waitForFunction(([s, n]) => {
      const i = document.querySelector(s);
      return i.complete && i.naturalWidth === n;
    }, [sel, width], { timeout: 5000 }).then(() => true, () => false);

    const count = await page.locator('.strip a').count();
    fail(count === names.length, `page lists ${count} posters, dev/posters has ${names.length}`);
    for (let i = 0; i < count; i++) {
      await page.locator('.strip li').nth(i).scrollIntoViewIfNeeded();
      fail(await loaded(`.strip li:nth-child(${i + 1}) img`, 480), `thumbnail ${i + 1} did not load`);
    }
    fail(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `page scrolls sideways at ${w}px`);
    await page.locator('.strip').evaluate((s) => s.scrollTo(0, 0));
    await page.screenshot({ path: path.join(out, `front-${w}.png`), fullPage: true });

    await page.locator('.strip a').first().click();
    const src = () => page.locator('.viewer img').getAttribute('src');
    const seen = new Set();
    for (let i = 0; i < count; i++) {
      fail(await loaded('.viewer img', 1200), `large poster ${i + 1} did not load`);
      seen.add(await src());
      await page.keyboard.press('ArrowRight');
    }
    fail(seen.size === count, `arrow keys reached ${seen.size} of ${count} posters`);
    const first = await src();
    await page.locator('[data-step="-1"]').click();
    fail((await src()) !== first, 'previous button did not move');
    await page.screenshot({ path: path.join(out, `viewer-${w}.png`) });
    await page.keyboard.press('Escape');
    fail(!(await page.locator('.viewer').evaluate((d) => d.open)), 'Escape did not close the viewer');
    await page.close();
  }
  console.log(errors.length ? errors.join('\n') : `${names.length} posters ok`);
  await browser.close();
  process.exitCode = errors.length ? 1 : 0;
})();
