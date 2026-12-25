// Plays chapter 3 through: the valley again, the offer taken (and it all comes round), then refused, the walk back, the light that cannot
// be caught, and the morning. The clock is stepped (ch2-lib.js). Set SHOTS=dir to keep a picture of each part. Usage: node ch3-check.js
const { launch, open } = require('./ch2-lib');
const path = require('path');

(async () => {
  const browser = await launch(), p = await open(browser, '', 'chapter3.html'), fail = [];
  const ok = (c, msg) => { if (!c) fail.push(msg); };
  const shot = (n) => process.env.SHOTS && p.shot(path.join(process.env.SHOTS, n + '.png'));
  const is = (n) => `G.curName === '${n}'`;
  const press = async (k, sec) => { await p.hold(k); await p.step(sec); await p.hold(k, false); };

  // walk (the key already held) until something is true, jumping whatever he walks into
  const walk = async (sec, until) => {
    let x = -1;
    for (let t = 0; t < sec; t += 0.25) {
      if (await p.step(0.25, until)) return true;
      const now = await p.get('G.dbg.oru().x');
      if (Math.abs(now - x) < 0.5) await p.tap('jump');
      x = now;
    }
    return false;
  };
  // every frame: a standing Ember must not be travelling
  const watchSlides = () => p.page.evaluate(() => {
    window.__slid = [];
    const draw = G.drawSpr; let was, run = 0;
    G.drawSpr = function (c, s, ...r) {
      const E = G.spr.ember, e = G.dbg.ember && G.dbg.ember();
      if (e && Object.values(E).includes(s)) {
        const still = ['idle', 'idle2', 'wary', 'sit', 'sleep', 'sleep2', 'flinch'].some((n) => E[n] === s);
        run = still && was !== undefined && Math.abs(e.x - was) * 30 > 25 ? run + 1 : 0;
        if (run === 3) window.__slid.push(G.curName + ' at ' + Math.round(e.x));
        was = e.x;
      }
      return draw.call(this, c, s, ...r);
    };
  });
  const again = async () => {
    ok(await p.step(1, is('again')), 'it should all begin again');
    await p.step(5.4);
    await p.hold('right'); await p.step(8, 'G.dbg.ember().x - G.dbg.oru().x <= 112'); await p.hold('right', false);
    ok(await p.step(12, 'G.dbg.flags().friends'), 'standing still should earn them');
    await p.hold('right');
    ok(await walk(20, 'G.dbg.flags().camp'), 'he should get to the fire');
    await p.step(9); await shot('2-camp');
    ok(await p.step(20, 'G.dbg.flags().boom'), 'the mountain should blow');
    await p.step(1.5); await shot('3-boom');
    ok(await walk(30, is('travelers')), 'and the beam should come');
    await p.hold('right', false);
    await p.step(6); await shot('4-offer');
  };
  const board = async () => {
    for (let i = 0; i < 14; i++) { await p.tap('jump'); await p.step(0.6); }
    ok(await p.step(20, is('loop')), 'taking the offer should send it all round again');
    await p.step(3); await shot('5-loop');
    ok(await p.step(6, is('again')), 'and it should start over');
  };

  try {
    await p.step(1); await shot('1-star');
    await watchSlides();
    await again(); await board();
    await again(); ok(await p.get('!G.chapter.hint()'), 'no hint before the second time round'); await board();
    await again(); ok(await p.get('G.chapter.hint()'), 'twice round, there should be a hint'); await shot('6-hint');

    await p.hold('left'); ok(await p.step(12, is('back')), 'walking left should refuse them');
    await p.step(1.5); await shot('7-back');
    await walk(3); await shot('8-back-grey');
    await p.hold('left', false); const x0 = await p.get('G.dbg.oru().x');
    await press('right', 3); ok(await p.get('G.dbg.oru().x') <= x0 + 31, 'there should be no going forward again');
    await p.hold('left');
    await walk(6); await shot('9-back-fire');
    ok(await walk(30, is('first')), 'past his own fire there should be no ground');

    // it cannot be caught by walking at it, or by reaching
    await p.step(40); await p.hold('left', false);
    ok(await p.get('G.dbg.flags().found === undefined && Math.abs(G.dbg.lamp().x - G.dbg.oru().x) > 60'), 'walking at the light should never catch it');
    await p.step(1);
    for (let i = 0; i < 5; i++) { await p.tap('act'); await p.step(0.3); }
    await p.step(12);
    ok(await p.get('G.dbg.flags().found === undefined'), 'facing it and reaching, it should not come');
    await p.step(20); await shot('10-hint-turn');
    // turn his back and just keep walking, never stopping: it has to catch up
    await p.hold('right');
    await p.step(1); await shot('11a-follow');
    ok(await p.step(20, 'G.dbg.flags().found !== undefined'), 'walking away from it and never stopping, it should reach him');
    await p.hold('right', false);
    await p.step(5); await shot('11-curled');
    ok(await p.step(12, is('morning')), 'and open into the morning');
    await p.step(8); await shot('12-morning');
    fail.push(...(await p.page.evaluate(() => window.__slid)).slice(0, 3).map((w) => 'Ember slides: ' + w));
    await Promise.all([p.page.waitForURL(/play\.html/, { timeout: 15000 }), p.step(20, 'G.dbg.done()')]);
    // and the other way in: turn, then stand
    const q = await open(browser, 'scene=first', 'chapter3.html');
    await q.hold('left'); await q.step(3); await q.hold('left', false);
    await q.hold('right'); await q.step(0.2); await q.hold('right', false);
    ok(await q.step(15, 'G.dbg.flags().found !== undefined'), 'with his back turned and standing still, it should come to him');
    p.errors.push(...q.errors);
  } catch (e) { fail.push('threw: ' + e.message.split('\n')[0]); }
  if (p.errors.length) fail.push('page errors: ' + p.errors.slice(0, 3).join('; '));
  await browser.close();
  console.log(fail.length ? 'FAIL\n  ' + fail.join('\n  ') : 'ok   chapter 3, both ways, start to title');
  process.exit(fail.length ? 1 : 0);
})();
