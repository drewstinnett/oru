// Checks the photon -> Ember reconstruction: monotonic, structure before detail, eyes and glint last.
const { chromium } = require('playwright');
const path = require('path');
const root = path.resolve(__dirname, '..');

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('file://' + root + '/index.html?scene=valley');
  const rows = await page.evaluate(() => [0, 0.1, 0.25, 0.4, 0.6, 0.75, 0.85, 0.9, 0.95, 1].map((f) => ({ f, ...G.reveal.lit(f) })));
  await browser.close();
  const fails = [];
  let prev = -1;
  for (const r of rows) {
    console.log(`frac ${String(r.f).padEnd(5)} lit ${String(r.n).padEnd(4)}/${r.total}  ${JSON.stringify(r.bands)}`);
    if (r.n < prev) fails.push(`not monotonic at ${r.f}`);
    prev = r.n;
    if (r.f < 0.8 && (r.bands.eye || 0) > 0) fails.push(`eyes lit too early at ${r.f}`);
    if (r.f < 0.92 && (r.bands.glint || 0) > 0) fails.push(`glint lit too early at ${r.f}`);
  }
  const last = rows[rows.length - 1];
  if (last.n !== last.total) fails.push('not fully lit at 1.0');
  if (rows[0].n !== 0) fails.push('something lit at 0');
  if (errors.length) fails.push('page errors: ' + errors.join('; '));
  console.log(fails.length ? 'FAIL\n  ' + fails.join('\n  ') : 'ok');
  process.exit(fails.length ? 1 : 0);
})();
