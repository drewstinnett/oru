// Plays chapter 2 through its beats and fails if one does not happen, or if the child ever slides. The clock is stepped (ch2-lib.js),
// so it is quick and the same every time. Usage: node ch2-check.js [part of a case's name]
const { launch, open } = require('./ch2-lib');
const bad = [];

// Two players for the hunt: one who jumps what is in the way, and one who only jumps after walking into it (and so falls in every gap).
const GOOD = [420, 760, 1080, 1600, 1920, 2300, 2700, 1420, 1760, 2080, 2500];
const player = (p, marks) => p.page.evaluate((m) => {
  let px = 0, stuck = 0;
  const wrap = (sc) => { const o = sc.update; sc.update = function (dt) { const g = G.dbg.oru(); stuck = G.input.right && Math.abs(g.x - px) < 0.1 ? stuck + 1 : 0; px = g.x; if (stuck > 4 || (sc === G.scenes.hunt && m.some((x) => x - g.x > 8 && x - g.x < 20))) { G.input.jumpPressed = true; stuck = 0; } return o.call(this, dt); }; };
  ['settlement', 'hunt', 'below'].forEach((n) => wrap(G.scenes[n]));
}, marks);
// The last part, from above. How he is played: 'good' follows the light, 'still' never moves, 'off' always walks off the edge.
const walker = (p, how) => p.page.evaluate((h) => {
  const sc = G.scenes.unmaking, o = sc.update;
  sc.update = function (dt) {
    const a = G.dbg.um.aim(), g = G.dbg.oru(), I = G.input;
    I.left = false; I.right = h === 'good' && a.x - g.x > 2; I.act = h === 'good' && a.y - g.y > 3; I.jump = h === 'off' || (h === 'good' && a.y - g.y < -3);
    const r = o.call(this, dt); if (G.dbg.flags().turned && !G.dbg.um.route()) window.__noway = true; return r;
  };
}, how);
async function unmade(p, ok, how) {
  await p.get('(G.chapter.next = null, true)'); // the last picture is looked at here; the hand-off has a case of its own
  ok(await p.step(6, 'G.dbg.flags().turned'), 'the view should go over the top of him');
  ok(await p.step(150, 'G.dbg.flags().home !== undefined'), 'he should get to his own ring of stones');
  ok(!(await p.get('window.__noway')), 'there should have been a way there the whole time');
  const falls = await p.get('G.dbg.flags().falls'); if (how !== 'good') console.log('       (' + how + ': ' + falls + ' falls, ' + Math.round(await p.get('G.time')) + 's)');
  if (how === 'good') ok(falls === 0 && (await p.get('G.dbg.flags().got')) > 8, 'following the light should keep him on his feet and give some of it back');
  else ok(falls > 3, 'he should have fallen, and been set down again');
  ok(await p.step(40, 'G.dbg.flags().done'), 'the end should run to its end');
  await p.step(5);
  ok((await black(p)) === 0, 'it should be black, all of it, and stay black');
  ok(await p.get("G.curName === 'unmaking'"), 'with no restart');
}
const black = (p) => p.get("(() => { const d = document.getElementById('game').getContext('2d').getImageData(0, 0, 320, 180).data; let m = 0; for (let i = 0; i < d.length; i += 4) m = Math.max(m, d[i], d[i + 1], d[i + 2]); return m; })()");
// from the machine's hall to the end; the press is the only thing asked for
async function toTheEnd(p, ok, how) {
  await walker(p, how);
  await p.get('(() => { const b = G.scenes.below, o = b.update; window.__trail = 0; b.update = function (dt) { o.call(this, dt); window.__trail = Math.max(window.__trail, G.dbg.trails()); }; return true; })()');
  ok(await p.step(60, 'G.dbg.flags().offer'), 'he should reach the machine, and the child should hold out a hand');
  await p.hold('right', false); await p.step(20);
  ok(await p.get(others + '.every((k) => k === 0) && !window.__who.elder'), 'they should all still be ash');
  ok(await p.get('G.dbg.flags().endAt === undefined'), 'nothing should happen until he reaches for it');
  ok(await p.get('window.__wear === 3 && G.dbg.trails() === 0'), 'the worst of it by now, and once they stand still their eyes should leave nothing behind');
  ok(await p.get('window.__trail > 2 && window.__trail <= 10'), 'and only ever a short smear while they moved');
  await p.tap('act');
  ok(await p.step(1, 'G.dbg.flags().pressed'), 'the press should set it off');
  await p.step(3); ok(await p.get(others + '.length > 0 && ' + others + '.every((k) => k === 5)'), 'and give them all back their colours');
  ok(await p.step(10, "G.curName === 'unmaking'"), 'and the world should start to go');
  await unmade(p, ok, how);
}

// how much of their colour is left in those on screen (ch2-lib's __who): the elder, and everybody else
const others = 'Object.entries(window.__who).filter(([k]) => k !== "elder").flatMap((e) => e[1])';

// Chapter 1's ending, nine seconds in, and what has to be true on the other side of it.
const FALLEN = 'scene=lightrun&end=9&got=47&name=BISCUIT';
async function arrives(p, ok, go) {
  await Promise.all([p.page.waitForURL(/chapter2\.html/, { timeout: 15000 }), go()]);
  ok(/name=BISCUIT/.test(p.page.url()) && !/scene=/.test(p.page.url()), 'the names should ride along, and the scene should not');
  await p.step(1);
  ok(await p.get("G.curName === 'settlement'"), 'chapter 2 should begin');
  ok(await p.get('G.stats.photons === 47 && G.ch2.light.full === 47'), 'the light he caught should come with him');
}

const CASES = {
  'trust: spooked by walking, earned by standing': ['', async (p, ok) => {
    await p.hold('right'); await p.step(2.2); await p.hold('right', false);
    ok(await p.get("G.dbg.kid().trust < 0.2 && G.dbg.kid().state === 'wary'"), 'walking at the child should leave them wary');
    await p.step(1.5);
    await p.hold('right'); await p.step(8, 'G.dbg.kid().x - G.dbg.oru().x <= 112'); await p.hold('right', false);
    ok(await p.step(12, "G.dbg.cs() && G.dbg.cs().name === 'give'"), 'standing still at a distance should earn trust and start the meal');
    ok(await p.step(60, 'G.dbg.flags().fed && G.dbg.flags().open'), 'the meal should end with the gate opened');
    ok(await p.get('!G.dbg.flags().through'), 'nothing beyond the gate should be revealed before he is under it');
    await p.hold('right'); await p.step(15, 'G.dbg.oru().x > 630');
    ok(await p.get("Object.keys(window.__who).join() === 'kid'"), 'and nobody seen in the fog, only the child beside him');
    ok(await p.get(others + '.every((k) => k === 4)'), 'by day the child should have all their colours, and the third eye open');
    ok(await p.step(15, 'G.dbg.flags().through'), 'passing under the gate should reveal the settlement');
    await p.step(0.2); ok(await p.get('window.__who.elder'), 'and the first of them is waiting there');
  }],
  'the cord, the word, the sleep, the waking': ['x=1400', async (p, ok) => {
    await p.hold('right');
    ok(await p.step(5, "G.dbg.cs() && G.dbg.cs().name === 'camp'"), 'reaching the kept fire should start the evening');
    ok(await p.step(30, 'G.dbg.flags().cord'), 'the cord should be tied on');
    ok(await p.get('G.dbg.cs().night === undefined'), 'and before he sleeps');
    ok(await p.step(5, 'G.cap && G.cap.text === G.opts.name.toUpperCase() || G.cap && G.cap.text === G.opts.name'), 'the one word should be said');
    ok(await p.get(others + '.every((k) => k > 0 && k < 4)'), 'this near the fire they should be paler, but still themselves');
    ok(await p.step(60, 'G.dbg.flags().taken'), 'he should wake tied at the fire');
    await p.hold('right', false); await p.step(6);
    ok(await p.get(others + '.length > 4 && ' + others + '.every((k) => k === 0)'), 'the fire should have had all their colour, everybody the same');
    ok(await p.get('window.__who.elder.join() === "5"'), 'except the elder');
  }],
  'tied: pulling is no use until the elder has the knot loose': ['x=1560', async (p, ok) => {
    await p.hold('right'); ok(await p.step(12, 'G.dbg.flags().loose'), 'the elder should come and work the knot loose');
    ok(await p.get('!G.dbg.flags().snapped'), 'and it should not give before that');
    ok(await p.step(4, 'G.dbg.flags().snapped'), 'but soon after, if he pulls');
  }],
  'tied: standing still never frees him, pulling does': ['x=1560', async (p, ok) => {
    const n0 = await p.get('G.ch2.light.n');
    await p.step(40);
    ok(await p.get('!G.dbg.flags().snapped && G.scenes.settlement === G.cur'), 'standing still should never break the cord');
    ok(await p.get('G.ch2.light.n') < n0 - 10, 'and should cost him light');
    await p.hold('left'); ok(!(await p.step(6, 'G.dbg.flags().snapped')), 'pulling toward the fire should not break it'); await p.hold('left', false);
    await p.hold('right'); ok(await p.step(8, 'G.dbg.flags().snapped'), 'pulling away should break it');
    ok(await p.step(6, "G.curName === 'hunt'"), 'and he should run');
  }],
  'the hunt: run well and nobody touches him': ['scene=hunt', async (p, ok) => {
    await player(p, GOOD); await p.hold('right');
    await p.step(9); ok(await p.get(others + '.length > 2 && ' + others + '.every((k) => k === 0) && !window.__who.elder'), 'what comes after him should all be ash, and the elder not among them');
    ok(await p.get('window.__wear === 2'), 'and coming apart');
    ok(await p.step(60, 'G.dbg.flags().broke'), 'the road should give way');
    ok(await p.get('!G.dbg.flags().hurt'), 'a clean run should cost no light');
    ok(await p.step(6, "G.curName === 'below'"), 'and he should fall into the dark');
  }],
  'the hunt: stand still and be caught, never restarted': ['scene=hunt', async (p, ok) => {
    const n0 = await p.get('G.ch2.light.n'); await p.step(14);
    ok(await p.get('G.dbg.flags().hurt >= 2'), 'standing still should get him caught, more than once');
    ok(await p.get('G.ch2.light.n') < n0, 'and cost light');
    ok(await p.get("G.curName === 'hunt' && G.dbg.oru().x > 60"), 'but not start him again');
  }],
  'the hunt and below, played badly, no light left': ['scene=hunt', async (p, ok) => {
    await player(p, []); await p.get('G.ch2.light.lose(999)'); await p.hold('right');
    ok(await p.step(90, "G.curName === 'below'"), 'falling in every gap should still get him there');
    await toTheEnd(p, ok, 'off');
  }],
  'the end: standing still, no light left': ['scene=unmaking', async (p, ok) => { await p.get('G.ch2.light.lose(999)'); await walker(p, 'still'); await unmade(p, ok, 'still'); }],
  'chapter 1 ends and leads here by itself, with the journey': [FALLEN, async (p, ok) => {
    await p.step(8); ok(/play\.html/.test(p.page.url()), 'the ending should be left to play out');
    await arrives(p, ok, () => p.step(6));
  }, 'play.html'],
  'chapter 1, a jump once the ending has been seen': [FALLEN, async (p, ok) => {
    await p.step(2); await arrives(p, ok, async () => { await p.tap('jump'); await p.step(0.1); });
  }, 'play.html'],
  'the end hands on to chapter 3, with the journey': ['scene=unmaking&x=120&name=BISCUIT', async (p, ok) => {
    await walker(p, 'good'); await p.step(30, 'G.dbg.flags().home !== undefined');
    await Promise.all([p.page.waitForURL(/chapter3\.html/, { timeout: 15000 }), p.step(40, 'G.dbg.flags().done')]);
    ok(/name=BISCUIT/.test(p.page.url()) && !/scene=/.test(p.page.url()), 'the names should ride along, and the scene should not');
  }],
  'the whole chapter, start to end': ['', async (p, ok) => {
    await player(p, GOOD); await p.hold('right');
    await p.step(8, 'G.dbg.kid().x - G.dbg.oru().x <= 112'); await p.hold('right', false);
    ok(await p.step(70, 'G.dbg.flags().fed'), 'fed'); await p.hold('right');
    for (const s of ['hunt', 'below']) ok(await p.step(120, `G.curName === '${s}'`), 'he should get to: ' + s);
    await toTheEnd(p, ok, 'good');
    console.log('       (whole chapter: ' + Math.round(await p.get('G.time')) + 's of play)');
  }],
};

(async () => {
  const browser = await launch(), only = process.argv[2] || '';
  await Promise.all(Object.keys(CASES).filter((n) => n.includes(only)).map(async (name) => {
    const [query, drive, file] = CASES[name], fail = [], p = await open(browser, query, file);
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
