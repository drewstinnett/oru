// Times update() and draw() for every scene, optionally with the CPU throttled to imitate a slower machine.
// Usage: node perf-check.js [cel|pixel] [cpuSlowdown, e.g. 4] [only scenes whose name has this]       (add LOWFX=1 to force the game's slow mode)
// At 4x the frame average should sit at about 16.7 ms (60 fps) for every scene. Not part of CI: runners are too variable.
const { chromium } = require('playwright');
const path = require('path');

const STYLE = process.argv[2] || 'cel', RATE = +(process.argv[3] || 1);
const root = path.resolve(__dirname, '..');
const SCENES = [
  ['title', 'scene=title', ''], ['valley', 'scene=valley&x=500', ''], ['valley-dusk', 'scene=valley&x=1400', ''],
  ['eruption', 'scene=valley&x=1690', 'ArrowRight:1200'], ['loss', 'scene=loss', ''], ['travelers', 'scene=travelers', ''],
  ['run', 'scene=lightrun&t=2', ''], ['rift', 'scene=lightrun&t=20', ''], ['rift-late', 'scene=lightrun&t=28', ''], ['fall', 'scene=lightrun&t=43', ''],
  ['tunnel', 'scene=lightrun&t=55', ''], ['ending', 'scene=lightrun&end=9&got=60', ''],
  ['ch2-open', '', 'ArrowRight:1500', 'chapter2.html'], ['ch2-gate', 'x=520', 'ArrowRight:1500', 'chapter2.html'],
  ['ch2-tied', 'x=1560', '', 'chapter2.html'], ['ch2-hunt', 'scene=hunt&x=2560', 'ArrowRight:600', 'chapter2.html'], ['ch2-below', 'scene=below&x=1290', 'ArrowRight:600', 'chapter2.html'],
  ['ch2-end-turn', 'scene=unmaking', '', 'chapter2.html'], ['ch2-end-0', 'scene=unmaking&x=14', 'ArrowRight:400', 'chapter2.html'], ['ch2-end-1', 'scene=unmaking&x=38', 'ArrowRight:400', 'chapter2.html'], ['ch2-end-2', 'scene=unmaking&x=66', 'ArrowRight:400', 'chapter2.html'], ['ch2-end-3', 'scene=unmaking&x=92', 'ArrowRight:400', 'chapter2.html'], ['ch2-end-4', 'scene=unmaking&x=120', 'ArrowRight:400', 'chapter2.html'],
];

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
  console.log(`${STYLE}, CPU x${RATE}${process.env.LOWFX ? ', forced slow mode' : ''}`);
  console.log('scene'.padEnd(12), 'draw avg/p95/max'.padEnd(22), 'frame avg/p95 (ms)');
  for (const [name, q, keys, file = 'play.html'] of SCENES.filter((x) => x[0].includes(process.argv[4] || ''))) {
    const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
    if (RATE > 1) await (await page.context().newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: RATE });
    await page.goto(`file://${root}/${file}?style=${STYLE}${process.env.LOWFX ? '&lowfx=1' : ''}&${q}`);
    await page.waitForTimeout(500);
    for (const k of keys.split(',').filter(Boolean)) { const [key, ms] = k.split(':'); await page.keyboard.down(key); await page.waitForTimeout(+ms); await page.keyboard.up(key); }
    await page.evaluate(() => {
      window.__d = []; window.__f = []; const sc = G.cur, d = sc.draw;
      sc.draw = function (c) { const t0 = performance.now(); d.call(this, c); window.__d.push(performance.now() - t0); };
      let last = performance.now(); (function loop() { const n = performance.now(); window.__f.push(n - last); last = n; requestAnimationFrame(loop); })();
    });
    await page.waitForTimeout(4000);
    const r = await page.evaluate(() => {
      const st = (a) => { const s = [...a].sort((x, y) => x - y); return { avg: +(s.reduce((x, y) => x + y, 0) / s.length).toFixed(2), p95: +s[Math.floor(s.length * 0.95)].toFixed(2), max: +s[s.length - 1].toFixed(2) }; };
      return { d: st(window.__d), f: st(window.__f.slice(5)) };
    });
    console.log(name.padEnd(12), `${r.d.avg}/${r.d.p95}/${r.d.max}`.padEnd(22), `${r.f.avg}/${r.f.p95}`);
    await page.close();
  }
  await browser.close();
})();
