// Ember's movement must look natural: a pose that stands still may never travel, and a crouch that travels must be the crouched gait.
// Plays the valley through its moods (shy approach, feeding, follow, being looked at, the campfire creep, the eruption), watches
// every drawn frame of Ember, and fails if a standing-still pose is ever seen sliding along the ground (more than 25 px/s for 3
// frames running). Usage: node slide-check.js
const { chromium } = require('playwright');
const path = require('path');

const root = path.resolve(__dirname, '..');
const STILL = ['idle', 'idle2', 'happy', 'wary', 'flinch', 'sit', 'sadSit', 'sleep', 'sleep2', 'swipe'];
const bad = [];

async function watch(browser, label, url, drive) {
  const ctx = await browser.newContext({ viewport: { width: 960, height: 540 } }); // its own context: tabs in one context are throttled
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('file://' + root + '/play.html?' + url);
  await page.evaluate((STILL_NAMES) => {
    window.__slide = { frames: 0, moving: 0, runs: [], last: null, run: null };
    const names = {}; for (const k in G.spr.ember) if (!Array.isArray(G.spr.ember[k])) names[k] = G.spr.ember[k];
    const orig = G.drawSpr, S = window.__slide;
    G.drawSpr = function (ctx, s, x, ...rest) {
      for (const k in names) {
        if (names[k] !== s) continue;
        const e = G.dbg.ember(), now = performance.now();
        // every frame of Ember updates "where they were", whatever the pose; only the standing-still poses are judged
        if (S.last && now - S.last.t > 5 && STILL_NAMES.includes(k)) {
          const v = Math.abs(e.x - S.last.x) / ((now - S.last.t) / 1000);
          S.frames++;
          if (v > 25 && !e.carried) { S.moving++; S.run = S.run || { pose: k, n: 0, v: 0 }; S.run.n++; S.run.v = Math.max(S.run.v, v); if (S.run.n === 3) S.runs.push({ pose: k, speed: Math.round(S.run.v), at: Math.round(e.x) }); }
          else S.run = null;
        } else if (!STILL_NAMES.includes(k)) S.run = null;
        S.last = { t: now, x: e.x };
      }
      return orig.call(this, ctx, s, x, ...rest);
    };
  }, STILL);
  await drive(page);
  const r = await page.evaluate(() => window.__slide);
  console.log((r.runs.length ? 'FAIL ' : 'ok   ') + label.padEnd(34) + `${r.frames} still-pose frames watched` + (r.runs.length ? ', sliding: ' + JSON.stringify(r.runs.slice(0, 4)) : ''));
  if (r.runs.length) bad.push(label);
  if (errors.length) { console.log('FAIL ' + label + ' page errors: ' + errors.join('; ')); bad.push(label + ' errors'); }
  await ctx.close();
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
  const stub = (r) => (page) => page.evaluate((v) => { Math.random = () => v; }, r);
  await Promise.all([
    watch(browser, 'shy approach, feeding, following', 'scene=valley', async (p) => {
      await p.keyboard.down('ArrowRight'); await p.waitForTimeout(1500);                 // walk at them: they back off
      await p.keyboard.press('ArrowUp'); await p.waitForTimeout(600);                    // a jump startles them
      await p.keyboard.up('ArrowRight'); await p.waitForTimeout(19000);                  // stand still: calm, the feeding scene
      await p.keyboard.down('ArrowRight'); for (let i = 0; i < 12; i++) { await p.waitForTimeout(500); await p.keyboard.press('ArrowUp'); }
      await p.keyboard.up('ArrowRight');
    }),
    watch(browser, 'looked at: shy back-off', 'scene=valley&x=420', async (p) => { await stub(0.9)(p); await p.keyboard.down('ArrowLeft'); await p.waitForTimeout(150); await p.keyboard.up('ArrowLeft'); await p.waitForTimeout(6000); }),
    watch(browser, 'looked at: joy', 'scene=valley&x=420', async (p) => { await stub(0.05)(p); await p.keyboard.down('ArrowLeft'); await p.waitForTimeout(150); await p.keyboard.up('ArrowLeft'); await p.waitForTimeout(6000); }),
    watch(browser, 'campfire creep', 'scene=valley&x=1440', async (p) => { await p.keyboard.down('ArrowRight'); await p.waitForTimeout(500); await p.keyboard.up('ArrowRight'); await p.waitForTimeout(32000); }),
    watch(browser, 'eruption: startle and bolt', 'scene=valley&x=1690', async (p) => { await p.keyboard.down('ArrowRight'); await p.waitForTimeout(700); await p.keyboard.up('ArrowRight'); await p.waitForTimeout(6000); }),
  ]);
  await browser.close();
  process.exit(bad.length ? 1 : 0);
})();
