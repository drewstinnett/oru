// Loads each scene directly, reports console errors, saves a screenshot per scene.
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const root = path.resolve(__dirname, '..');
const out = path.join(__dirname, 'shots');
fs.mkdirSync(out, { recursive: true });

// Each job has a page of its own, so they can be watched side by side: [page, what to do there].
const wait = (p, ms) => p.waitForTimeout(ms);
const right = async (p, ms) => { await p.keyboard.down('ArrowRight'); await wait(p, ms); await p.keyboard.up('ArrowRight'); };
const JOBS = [
  // lightrun phases by fast-forwarding the scene clock is not exposed; wait through run phase. The longest, so it goes first.
  ['play.html?scene=lightrun', async (p, shot) => { await wait(p, 16500); await shot('lightrun-rift'); await wait(p, 6000); await shot('lightrun-tunnel'); await wait(p, 18000); await shot('lightrun-end'); }],
  ...['title', 'valley', 'loss', 'travelers', 'lightrun'].map((s) => ['play.html?scene=' + s, async (p, shot) => {
    await wait(p, s === 'travelers' ? 3500 : 1500); if (s === 'valley') await right(p, 4000); await shot(s);
  }]),
  // chapter 2 is its own page: load it, walk a little, and screenshot it
  ['chapter2.html', async (p, shot) => { await wait(p, 1500); await right(p, 1500); await shot('chapter2'); }],
  ...['hunt', 'below', 'unmaking'].map((s) => ['chapter2.html?scene=' + s, async (p, shot) => { await right(p, 2500); await shot('chapter2-' + s); }]),
  ...['again', 'travelers', 'loop', 'back', 'first', 'morning'].map((s) => ['chapter3.html?scene=' + s, async (p, shot) => { await wait(p, s === 'again' ? 5500 : 3500); await shot('chapter3-' + s); }]),
];
const AT_ONCE = 4; // they run in real time, so not so many that they slow each other down

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
  const errors = [], queue = JOBS.slice();
  const worker = async () => {
    for (let job; (job = queue.shift());) {
      const [url, run] = job, page = await browser.newPage({ viewport: { width: 960, height: 540 } });
      page.on('pageerror', (e) => errors.push(url + ' pageerror: ' + e.message));
      page.on('console', (m) => m.type() === 'error' && errors.push(url + ' console: ' + m.text()));
      await page.goto('file://' + root + '/' + url);
      await run(page, (name) => page.screenshot({ path: path.join(out, name + '.png') }));
      await page.close();
    }
  };
  await Promise.all(Array.from({ length: AT_ONCE }, worker));

  console.log(errors.length ? errors.join('\n') : 'no errors');
  await browser.close();
  process.exitCode = errors.length ? 1 : 0; // a failing smoke run must fail CI
})();
