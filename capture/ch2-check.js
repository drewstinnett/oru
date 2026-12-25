// Plays chapter 2 through its beats and fails if one does not happen, or if the child ever slides. The clock is stepped (ch2-lib.js),
// so it is quick and the same every time. Usage: node ch2-check.js [part of a case's name]
const { launch, open } = require('./ch2-lib');
const bad = [];

const CASES = {
  'trust: spooked by walking, earned by standing': ['', async (p, ok) => {
    await p.hold('right'); await p.step(2.2); await p.hold('right', false);
    ok(await p.get("G.dbg.kid().trust < 0.2 && G.dbg.kid().state === 'wary'"), 'walking at the child should leave them wary');
    await p.step(1.5);
    await p.hold('right'); await p.step(8, 'G.dbg.kid().x - G.dbg.oru().x <= 112'); await p.hold('right', false);
    ok(await p.step(12, "G.dbg.cs() && G.dbg.cs().name === 'give'"), 'standing still at a distance should earn trust and start the meal');
    ok(await p.step(60, 'G.dbg.flags().fed && G.dbg.flags().open'), 'the meal should end with the gate opened');
    ok(await p.get('!G.dbg.flags().through'), 'nothing beyond the gate should be revealed before he is under it');
    await p.hold('right');
    ok(await p.step(15, 'G.dbg.flags().through'), 'passing under the gate should reveal the settlement');
  }],
  'the cord, the word, the sleep, the waking': ['x=1400', async (p, ok) => {
    await p.hold('right');
    ok(await p.step(5, "G.dbg.cs() && G.dbg.cs().name === 'camp'"), 'reaching the kept fire should start the evening');
    ok(await p.step(30, 'G.dbg.flags().cord'), 'the cord should be tied on');
    ok(await p.get('G.dbg.cs().night === undefined'), 'and before he sleeps');
    ok(await p.step(5, 'G.cap && G.cap.text === G.opts.name.toUpperCase() || G.cap && G.cap.text === G.opts.name'), 'the one word should be said');
    ok(await p.step(60, 'G.dbg.flags().taken'), 'he should wake tied at the fire');
  }],
  'tied: standing still never frees him, pulling does': ['x=1560', async (p, ok) => {
    const n0 = await p.get('G.ch2.light.n');
    await p.step(40);
    ok(await p.get('!G.dbg.flags().snapped && G.scenes.settlement === G.cur'), 'standing still should never break the cord');
    ok(await p.get('G.ch2.light.n') < n0 - 10, 'and should cost him light');
    await p.hold('left'); ok(!(await p.step(6, 'G.dbg.flags().snapped')), 'pulling toward the fire should not break it'); await p.hold('left', false);
    await p.hold('right'); ok(await p.step(8, 'G.dbg.flags().snapped'), 'pulling away should break it');
  }],
};

(async () => {
  const browser = await launch(), only = process.argv[2] || '';
  await Promise.all(Object.keys(CASES).filter((n) => n.includes(only)).map(async (name) => {
    const [query, drive] = CASES[name], fail = [], p = await open(browser, query);
    try { await drive(p, (c, msg) => { if (!c) fail.push(msg); }); } catch (e) { fail.push('threw: ' + e.message.split('\n')[0]); }
    const s = await p.slides();
    if (s.bad.length) fail.push('child slides: ' + s.bad.slice(0, 3).join(', '));
    if (p.errors.length) fail.push('page errors: ' + p.errors.slice(0, 3).join('; '));
    console.log((fail.length ? 'FAIL ' : 'ok   ') + name.padEnd(54) + `${s.n} still-pose frames watched` + (fail.length ? '\n       ' + fail.join('\n       ') : ''));
    if (fail.length) bad.push(name);
  }));
  await browser.close();
  console.log(bad.length ? '\n' + bad.length + ' failed' : '\nall ok');
  process.exit(bad.length ? 1 : 0);
})();
