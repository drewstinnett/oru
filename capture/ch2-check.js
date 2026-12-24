// Plays chapter 2 through its beats and fails if one does not happen, or if the child ever slides.
//  - standing still earns the child's trust; walking at them resets it; then the meal, and the gate opens
//  - the night watch ends with the child on guard, and Oru's first step gets a swat, not a thank-you
//  - the cord is tied on, the one word is said, and the light it names is there; a player who never stops walking still gets both
//  - nothing beyond the first gate is shown until he is under it; at the bare gate he goes and the child is left, then black, with no restart
//  - a pose that stands still never travels (the child's version of slide-check.js)
// Usage: node ch2-check.js
const { chromium } = require('playwright');
const path = require('path');

const root = path.resolve(__dirname, '..');
const STILL = ['idle', 'idle2', 'happy', 'wary', 'flinch', 'sit', 'swat', 'guard', 'give', 'tie', 'point', 'reach', 'star', 'place'];
const bad = [];

async function run(browser, label, url, drive) {
  const ctx = await browser.newContext({ viewport: { width: 960, height: 540 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.goto('file://' + root + '/chapter2.html?' + url);
  await page.evaluate((STILL_NAMES) => {
    window.__slide = { frames: 0, runs: [], last: null, run: null };
    const S0 = G.spr2.get('kid'), names = {}; for (const k in S0) if (!Array.isArray(S0[k])) names[k] = S0[k];
    const orig = G.drawSpr, S = window.__slide;
    G.drawSpr = function (c, s, x, ...rest) {
      for (const k in names) {
        if (names[k] !== s) continue;
        const e = G.dbg.kid(), now = performance.now();
        if (S.last && now - S.last.t > 5 && STILL_NAMES.includes(k)) {
          const v = Math.abs(e.x - S.last.x) / ((now - S.last.t) / 1000);
          S.frames++;
          if (v > 25) { S.run = S.run || { pose: k, n: 0, v: 0 }; S.run.n++; S.run.v = Math.max(S.run.v, v); if (S.run.n === 3) S.runs.push({ pose: k, speed: Math.round(S.run.v), at: Math.round(e.x) }); } else S.run = null;
        } else if (!STILL_NAMES.includes(k)) S.run = null;
        S.last = { t: now, x: e.x };
      }
      return orig.call(this, c, s, x, ...rest);
    };
  }, STILL);
  const fail = [];
  const ok = (cond, msg) => { if (!cond) fail.push(msg); };
  const st = () => page.evaluate(() => ({ g: G.dbg.oru().x, trust: G.dbg.kid().trust, ks: G.dbg.kid().state, f: Object.assign({}, G.dbg.flags()), cs: G.dbg.cs() && G.dbg.cs().name, scene: G.curName }));
  const until = async (pred, ms, step = 100) => { for (let i = 0; i < ms / step; i++) { const s = await st(); if (pred(s)) return s; await page.waitForTimeout(step); } return st(); };
  await drive({ page, st, until, ok });
  const r = await page.evaluate(() => window.__slide);
  if (r.runs.length) fail.push('child slides: ' + JSON.stringify(r.runs.slice(0, 3)));
  if (errors.length) fail.push('page errors: ' + errors.join('; '));
  console.log((fail.length ? 'FAIL ' : 'ok   ') + label.padEnd(44) + `${r.frames} still-pose frames watched` + (fail.length ? '\n       ' + fail.join('\n       ') : ''));
  if (fail.length) bad.push(label);
  await ctx.close();
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
  await Promise.all([
    run(browser, 'trust: spooked by walking, earned by standing', '', async ({ page, st, until, ok }) => {
      await page.keyboard.down('ArrowRight'); await page.waitForTimeout(1900); await page.keyboard.up('ArrowRight'); // walk at them
      const a = await st(); ok(a.trust < 0.2 && a.ks === 'wary', 'walking at the child should leave them wary and un-trusting');
      await page.waitForTimeout(1500);
      // they have backed away: come back to within 112px, walking, then stand still (the calm builds from 120px, and only if he is not closing)
      for (let i = 0; i < 60; i++) {
        const d = await page.evaluate(() => G.dbg.kid().x - G.dbg.oru().x);
        if (d <= 112 && d >= 60) break;
        const key = d > 112 ? 'ArrowRight' : 'ArrowLeft';
        await page.keyboard.down(key); await page.waitForTimeout(120); await page.keyboard.up(key); await page.waitForTimeout(60);
      }
      const b = await until((s) => s.cs === 'give', 12000);
      ok(b.cs === 'give', 'standing still at a distance should earn trust and start the meal');
      const c = await until((s) => s.f.fed, 90000, 250); // game time can run slower than the clock when several pages share a machine
      ok(c.f.open && c.f.fed, 'the meal should end with the gate opened (at ' + JSON.stringify(c) + ')');
      ok(c.g < 330, 'Oru should not be moved by the meal');
    }),
    run(browser, 'night watch, the swat, the cord, the word', 'x=1500', async ({ page, st, until, ok }) => {
      const a = await until((s) => s.cs === 'camp', 4000); ok(a.cs === 'camp', 'reaching the kept fire should start the night');
      const b = await until((s) => !s.cs && s.f.guard, 60000, 250); ok(b.f.guard, 'the night should end with the child on guard');
      await page.keyboard.down('ArrowRight'); await page.waitForTimeout(400); await page.keyboard.up('ArrowRight');
      const swat = await page.evaluate(() => G.dbg.kid().swipe > 0 || G.dbg.kid().swipeCd > 0); ok(swat, 'his first step should get a swat at his boot');
      const c = await until((s) => s.cs === 'mark', 12000); ok(c.cs === 'mark', 'standing still after dawn should bring the cord');
      const d = await until((s) => s.f.marked, 16000, 250); ok(d.f.cord && d.f.marked, 'the cord should be tied on');
      ok(d.f.light, 'the light down the road should appear with the word');
    }),
    run(browser, 'never standing still still brings the cord', 'x=1500', async ({ page, until, ok }) => {
      await until((s) => s.f.guard, 60000, 250);
      await page.keyboard.down('ArrowRight');
      const a = await until((s) => s.f.light, 30000); await page.keyboard.up('ArrowRight');
      ok(a.f.light && a.g < 2100, 'the child should catch up with him well before the last gate');
    }),
    run(browser, 'the first gate is a threshold', 'x=560', async ({ page, st, until, ok }) => {
      const a = await st(); ok(!a.f.through, 'nothing beyond the first gate should be revealed before he is under it');
      await page.keyboard.down('ArrowRight');
      const b = await until((s) => s.f.through, 6000); await page.keyboard.up('ArrowRight');
      ok(b.f.through, 'passing under the first gate should reveal the settlement');
    }),
    run(browser, 'he goes, the child is left, then black', 'x=2300', async ({ page, st, until, ok }) => {
      await page.keyboard.down('ArrowRight');
      const c = await until((s) => s.f.ended, 12000, 100); await page.keyboard.up('ArrowRight');
      ok(c.f.ended, 'walking through the bare end gate should end the level');
      const k = await until((s) => s.f.gone, 20000, 100); ok(k.f.gone, 'he should go into the light');
      const kx = await page.evaluate(() => G.dbg.kid().x); ok(kx < k.g - 30, 'the child should be left short of the gate');
      await until((s) => s.f.blackAt !== undefined, 40000, 200);
      await page.waitForTimeout(6000);
      const d = await page.evaluate(() => { const cv = document.getElementById('game'), x = cv.getContext('2d'), p = x.getImageData(160, 90, 1, 1).data; return [p[0], p[1], p[2]]; });
      ok(d[0] + d[1] + d[2] < 12, 'the screen should be black afterwards (got ' + d + ')');
      const e = await st(); ok(e.scene === 'settlement' && e.f.ended, 'it should stay ended: no restart');
    }),
  ]);
  await browser.close();
  console.log(bad.length ? '\n' + bad.length + ' failed' : '\nall ok');
  process.exit(bad.length ? 1 : 0);
})();
