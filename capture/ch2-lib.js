// Drives chapter 2 on a clock of its own: the page never runs by itself, each frame is stepped from here, so a minute of play takes a
// second or two and comes out the same every time. Used by ch2-check.js.
const { chromium } = require('playwright');
const path = require('path');
const root = path.resolve(__dirname, '..');

// Every pose that stands still. Seen on screen while its owner moves, it is a slide.
const STILL = ['idle', 'idle2', 'happy', 'wary', 'flinch', 'sit', 'swat', 'guard', 'give', 'tie', 'point', 'reach', 'place'];

async function open(browser, query = '', file = 'chapter2.html') {
  const page = await (await browser.newContext({ viewport: { width: 640, height: 360 } })).newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  // window.__who: everyone drawn in the last frame, by kind, and how much of their colour is left (0 none, 4 as by day, 5 all). __wear: how
  // far the ones with none have crumbled (1 to 3).
  await page.addInitScript((names) => {
    let v = 0, cb = null, seed = 7;
    performance.now = () => v;
    window.requestAnimationFrame = (f) => { cb = f; return 1; };
    Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    window.__slides = []; window.__still = 0; window.__who = {};
    const seen = {};
    const watch = () => {
      if (!G.spr2 || !G.dbg || !G.dbg.kid || !G.dbg.kid()) return;
      const k = G.dbg.kid(), d = G.drawSpr, who = {};
      G.drawSpr = function (c, s, x, ...r) {
        if (s.kind === 'kid' && names.includes(s.pose)) window.__now = s.pose; // the day look and the open one both carry their pose
        if (s.kind) (who[s.kind] = who[s.kind] || []).push(s.left);
        if (s.wear) window.__wear = s.wear;
        return d.call(this, c, s, x, ...r);
      };
      return () => { G.drawSpr = d; window.__who = who; const n = window.__now; window.__now = null; if (n) { window.__still++; const sp = seen.x === undefined || seen.who !== k ? 0 : Math.abs(k.x - seen.x) * 30; seen.run = sp > 25 ? (seen.run || 0) + 1 : 0; if (seen.run === 3) window.__slides.push(n + ' at ' + Math.round(k.x)); } else seen.run = 0; seen.x = k.x; seen.who = k; };
    };
    // advance up to `sec` seconds, or until `until` (source of an expression) is true. Returns whether it became true.
    window.__step = (sec, until) => {
      const f = until ? new Function('return (' + until + ')') : null;
      for (let i = 0; i < sec * 30; i++) { if (f && f()) return true; v += 33.34; const c = cb; const done = watch(); if (c) c(v); if (done) done(); }
      return f ? !!f() : false;
    };
  }, STILL);
  await page.goto('file://' + root + '/' + file + '?' + query);
  return {
    page, errors,
    step: (sec, until) => page.evaluate(([a, b]) => window.__step(a, b), [sec, until]),
    hold: (k, on = true) => page.evaluate(([a, b]) => { G.input[a] = b; }, [k, on]),
    tap: (k) => page.evaluate((a) => { G.input[a + 'Pressed'] = true; }, k),
    get: (expr) => page.evaluate((e) => new Function('return (' + e + ')')(), expr),
    shot: (file) => page.screenshot({ path: file }),
    slides: () => page.evaluate(() => ({ n: window.__still, bad: window.__slides })),
  };
}
const launch = () => chromium.launch({ executablePath: process.env.CHROME_PATH });
module.exports = { open, launch, root };
