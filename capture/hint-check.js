// Nobody may be stuck without being shown the way out (docs/NARRATIVE.md). At every place that can stop the story, a player who is getting
// nowhere must be shown the right mark in time, and one who is doing fine must never see it. A new mechanic that can block needs a case
// here. The clock is stepped (ch2-lib.js). Set SHOTS=dir to keep a picture of each. Usage: node hint-check.js [part of a case's name]
const { launch, open } = require('./ch2-lib');
const path = require('path');
const SPR = (n) => `window.__drawn.has(G.spr.oru.${n})`; // was Oru drawn like this in the last second or so
const near = (who, d) => `Math.abs(G.dbg.${who}().x - G.dbg.oru().x) <= ${d}`;

// walk at them again and again, as someone in a hurry would
const pester = async (p) => { for (let i = 0; i < 9 && !(await p.get("window.__marks['...']")); i++) { await p.hold('right'); await p.step(0.9); await p.hold('right', false); await p.hold('left'); await p.step(0.5); await p.hold('left', false); await p.step(0.1); } };
const settle = (who) => async (p) => { await p.hold('right'); await p.step(8, near(who, 112)); await p.hold('right', false); await p.step(1); };

// name: [page, query, mark, what the lost player does, seconds it may take, the first sign (or null), what a good player does (or null)]
const CASES = {
  'ch1: Ember, crowded': ['play.html', 'scene=valley', '...', pester, 14, null, async (p) => { await settle('ember')(p); await p.step(8); }],
  'ch1: Ember, from too far off': ['play.html', 'scene=valley', '>', async () => {}, 8, null, null],
  'ch1: a rock in the way': ['play.html', 'scene=valley&x=1000', '^', async (p) => p.hold('right'), 9, SPR('point'), null],
  'ch1: the river': ['play.html', 'scene=valley&x=715', 'S', async (p) => p.hold('right'), 9, null, null],
  'ch1: the visitors, waiting': ['play.html', 'scene=travelers', '^', async () => {}, 22, null, async (p) => { await p.step(3); for (let i = 0; i < 12; i++) { await p.step(2); await p.tap('jump'); } }],
  'ch2: the child, crowded': ['chapter2.html', '', '...', pester, 14, null, async (p) => { await settle('kid')(p); await p.step(8); }],
  'ch2: the child, from too far off': ['chapter2.html', '', '>', async () => {}, 8, null, null],
  'ch2: tied, and not pulling': ['chapter2.html', 'x=1560', '>', async () => {}, 21, "window.__folk === 'point'", async (p) => { await p.hold('right'); await p.step(12); }],
  'ch2: the hunt, something in the way': ['chapter2.html', 'scene=hunt&x=700', '^', async (p) => p.hold('right'), 6, null, null],
  'ch2: the hall, something in the way': ['chapter2.html', 'scene=below&x=240', '^', async (p) => p.hold('right'), 6, SPR('point'), null],
  'ch2: the machine': ['chapter2.html', 'scene=below&x=1200', 'S', async (p) => p.hold('right'), 12, null, null],
  'ch2: from above, never up or down': ['chapter2.html', 'scene=unmaking', null, async (p) => p.hold('right'), 30, null, null],
  'ch3: Ember, crowded': ['chapter3.html', 'scene=again', '...', async (p) => { await p.step(4.5); await pester(p); }, 20, null, null],
  'ch3: the offer, once round': ['chapter3.html', 'scene=travelers', '<', async (p) => p.get('(G.ch3.loops = 1, true)'), 5, null, async (p) => { await p.step(12); }],
  'ch3: going back, standing about': ['chapter3.html', 'scene=back', '<', async () => {}, 14, null, async (p) => { await p.hold('left'); await p.step(12); }],
  'ch3: going back, pushing forward': ['chapter3.html', 'scene=back', '<', async (p) => p.hold('right'), 14, null, null],
  'ch3: the light, walked at': ['chapter3.html', 'scene=first', '>', async (p) => p.hold('left'), 10, null, async (p) => { await p.hold('right'); await p.step(8); }],
};

const watch = (p) => p.get(`(() => {
  window.__marks = {}; window.__drawn = new Set(); window.__wrong = [];
  const m = G.nudge.mark; G.nudge.mark = function (c, x, y, ch, ...r) { if (window.__marks[ch] === undefined) window.__marks[ch] = G.time; if (x < 4 || x > 316 || y < 0 || y > 170) window.__wrong.push(ch + ' off the screen at ' + Math.round(x) + ',' + Math.round(y)); return m.call(this, c, x, y, ch, ...r); };
  const d = G.drawSpr; G.drawSpr = function (c, s, ...r) { window.__drawn.add(s); if (s.kind === 'elder') { if (s.pose === 'point') window.__folk = 'point'; } return d.call(this, c, s, ...r); };
  return true; })()`);

(async () => {
  const browser = await launch(), only = process.argv[2] || '', bad = [];
  await Promise.all(Object.keys(CASES).filter((n) => n.includes(only)).map(async (name) => {
    const [page, query, ch, lost, sec, sign, fine] = CASES[name], fail = [];
    try {
      const p = await open(browser, query, page); await watch(p);
      const t0 = await p.get('G.time'), seen = ch ? `window.__marks['${ch}'] !== undefined` : "window.__marks['^'] !== undefined || window.__marks['v'] !== undefined";
      await lost(p);
      if (!(await p.step(Math.max(0, sec - ((await p.get('G.time')) - t0)), seen))) fail.push(`stuck for ${sec}s and never shown ${ch || 'up or down'}`);
      else if (sign && !(await p.get(sign))) fail.push('the mark came with nothing acted out before it');
      const at = (await p.get('G.time')) - t0;
      await p.step(0.34); if (process.env.SHOTS) await p.shot(path.join(process.env.SHOTS, name.replace(/\W+/g, '-') + '.png'));
      fail.push(...(await p.get('window.__wrong')).slice(0, 1));
      if (p.errors.length) fail.push('page errors: ' + p.errors[0]);
      if (fine) {
        const q = await open(browser, query, page); await watch(q); await fine(q);
        const m = await q.get('window.__marks'); if (m[ch] !== undefined) fail.push('someone doing fine was shown it, after ' + (m[ch] - t0).toFixed(1) + 's');
        if (q.errors.length) fail.push('page errors: ' + q.errors[0]);
      }
      console.log((fail.length ? 'FAIL ' : 'ok   ') + name.padEnd(40) + (ch || '^ v').padEnd(5) + `after ${at.toFixed(1)}s` + (fail.length ? '\n       ' + fail.join('\n       ') : ''));
    } catch (e) { fail.push('threw'); console.log('FAIL ' + name + ' threw: ' + e.message.split('\n')[0]); }
    if (fail.length) bad.push(name);
  }));
  await browser.close();
  console.log(bad.length ? '\n' + bad.length + ' failed' : '\nall ok');
  process.exit(bad.length ? 1 : 0);
})();
