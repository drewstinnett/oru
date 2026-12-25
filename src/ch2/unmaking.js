// Chapter 2: the end of everything, played. Chapter 1 swung the camera behind him; this goes over him, like the shot at the campfire, and
// what is left of the world is a floor, seen from above, dropping away a tile at a time. He can walk any way he likes. Ember's light goes
// ahead of him, through the hall, over the village, down the road and into the valley he came from, to the ring of stones he lit his own
// fire in. And the picture runs out as it goes: all its colours, then a few, then one, then outlines, then dots. The gold never does, and each
// mote of it he catches gives the colour back round him for a moment.
//
// Falling costs light and sets him down further on. There is always a way (the route), and nothing can stop him getting there, not even
// standing still.
(function () {
  const G = (window.G = window.G || {});
  G.scenes = G.scenes || {};
  const { clamp, hash } = G.fx, C2 = G.ch2, R = Math.round;
  const T = 16, COLS = 142, ROWS = 30, HOME = 134, START = 8, SPEED = 64, TURN = 3.4;
  const PLACES = [28, 62, 88, 118, 999];                       // where each place ends, in columns: hall, village, road, valley, home. Also the five looks.
  const RIVER = [98, 102];
  // The last shot, in seconds from reaching the stones.
  const E = { clear: 3.2, look: 3.6, child: 7.2, oru: 10, stars: 11.4, last: 17.4, black: 18.8, done: 20.6 };
  const sfx = (n, a) => G.audio && G.audio.sfx(n, a);
  const since = (e, at, dur) => clamp((e - at) / dur, 0, 1);

  let vert, g, kid, folk, t, cam, flags, front, drop, objs, motes, lamp, pulse, wall, shake, wallAt, prints;

  // ---- the ground ---------------------------------------------------------------
  const placeOf = (c) => PLACES.findIndex((p) => c < p);
  const mid = (c) => 15 + Math.sin(c * 0.09) * 3.4 * clamp((c - 14) / 20, 0, 1) * clamp((HOME - c) / 14, 0, 1) + Math.sin(c * 0.23 + 1) * 1.2 * clamp((c - 14) / 20, 0, 1) * clamp((HOME - c) / 14, 0, 1);
  const halfAt = (c) => [5.4, 6.6, 3.2, 6, 3.6][placeOf(c)] + (hash(c * 1.7) - 0.5) * (c < 28 ? 0 : 1.6);
  const onRoute = (c, r) => Math.abs(r - mid(c)) <= 1.35;       // three tiles wide, unbroken from start to end: this never goes before the front does
  const inMap = (c, r) => c >= 0 && c < COLS && r >= 0 && r < ROWS && Math.abs(r - mid(c)) <= halfAt(c);
  const holed = (c, r) => !onRoute(c, r) && c > START + 6 && hash(c * 3.1 + r * 17.7) < [0.1, 0.2, 0.3, 0.38, 0.5][placeOf(c)];
  const key = (c, r) => c * ROWS + r;
  // drop[key]: when this tile starts to go. It cracks for CRACK seconds first, and then it falls.
  const CRACK = 0.8, FALL = 0.7;
  const goneAt = (c, r) => { const d = drop[key(c, r)]; return d === undefined ? 0 : clamp((t - d - CRACK) / FALL, 0, 1); };
  const solid = (c, r) => { const d = drop[key(c, r)]; return inMap(c, r) && (d === undefined || t < d + CRACK); };
  const tileAt = (x, y) => [Math.floor(x / T), Math.floor(y / T)];
  const letGo = (c, r, wait = 0) => { const k = key(c, r); if (inMap(c, r) && drop[k] === undefined) drop[k] = t + wait; };
  const spot = (c) => ({ x: (c + 0.5) * T, y: (Math.round(mid(c)) + 0.5) * T });

  // ---- the five looks --------------------------------------------------------------
  // 0 all of it, 1 a few colours, 2 one colour, 3 outlines, 4 dots. Each picture is put through once per look, and kept.
  const kept = new Map();
  function look(cv, L) {
    if (L <= 0) return cv;
    let set = kept.get(cv); if (!set) kept.set(cv, (set = []));
    if (set[L]) return set[L];
    const w = cv.width, h = cv.height, src = cv.getContext('2d').getImageData(0, 0, w, h), a = src.data, out = document.createElement('canvas'); out.width = w; out.height = h;
    const o = out.getContext('2d'), im = o.createImageData(w, h), b = im.data;
    const lum = (x, y) => { if (x < 0 || y < 0 || x >= w || y >= h) return -1; const i = (y * w + x) * 4; return a[i + 3] < 40 ? -1 : (a[i] * 0.3 + a[i + 1] * 0.59 + a[i + 2] * 0.11) / 255; };
    const RAMP = [[10, 12, 26], [44, 54, 92], [104, 124, 170], [206, 220, 244]];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4, l = lum(x, y); if (l < 0) continue;
      let c = null;
      if (L === 1) c = [a[i], a[i + 1], a[i + 2]].map((v) => R(v / 85) * 85);
      else if (L === 2) c = RAMP[Math.min(3, Math.floor(l * 5))];
      else if (L === 3) { const e = [[1, 0], [0, 1], [-1, 0], [0, -1]].some(([dx, dy]) => { const m = lum(x + dx, y + dy); return m < 0 || l - m > 0.13; }); c = e ? [126, 148, 196] : [7, 8, 18]; }
      else if ((x % 4 === 1 && y % 4 === 1) && l > 0.04) c = [150, 164, 200];
      else if (w === T && h === T) c = [4, 3, 10];
      if (!c) continue;
      b[i] = c[0]; b[i + 1] = c[1]; b[i + 2] = c[2]; b[i + 3] = 255;
    }
    o.putImageData(im, 0, 0);
    return (set[L] = out);
  }
  // The look of a place on the ground. Where one place meets the next they are mixed; and round him, while the light he caught lasts, all of it.
  function lookAt(x, y, seed) {
    const d = Math.hypot(x - g.x, y - g.y), c = x / T + (seed - 0.5) * 7;
    if (pulse > 0 && d < pulse * 78 - seed * 16) return 0;
    if (flags.home !== undefined) { const s = spot(HOME); if (Math.hypot(x - s.x, y - s.y) < 34 || Math.hypot(x - kid.x, y - kid.y) < 14) return 0; return 4; }
    return clamp(placeOf(clamp(c, 0, COLS)), 0, 4);
  }

  // ---- pictures ---------------------------------------------------------------------
  const make = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d')); return c; };
  let art;
  function paintArt() {
    if (art) return art;
    const speck = (x, n, cols, s) => { for (let i = 0; i < n; i++) { x.fillStyle = cols[i % cols.length]; x.fillRect(Math.floor(hash(s + i) * 15), Math.floor(hash(s + i + 50) * 15), 1 + (i % 2), 1); } };
    const tile = (base, edge, fn) => make(T, T, (x) => { x.fillStyle = base; x.fillRect(0, 0, T, T); if (fn) fn(x); x.fillStyle = edge; x.fillRect(0, T - 1, T, 1); x.fillRect(T - 1, 0, 1, T); });
    const grass = (s, fn) => tile('#4f9a48', '#428a3e', (x) => { speck(x, 9, ['#6cb858', '#3f8a3c'], s); if (fn) fn(x); });
    const E0 = G.world.ellFill;
    art = {
      hall: [0, 1].map((s) => tile(s ? '#6a7288' : '#626a80', '#4a5268', (x) => { x.fillStyle = '#7e88a0'; x.fillRect(0, 0, T, 1); x.fillRect(0, 0, 1, T); speck(x, 3, ['#586078'], s); })),
      strip: tile('#6a7288', '#4a5268', (x) => { x.fillStyle = '#fff2c8'; x.fillRect(5, 0, 5, T); x.fillStyle = '#ffffff'; x.fillRect(7, 0, 1, T); }),
      dirt: [0, 1].map((s) => tile('#9a7248', '#86623e', (x) => speck(x, 8, ['#b08858', '#846040'], s + 20))),
      grass: [0, 1, 2].map((s) => grass(s * 9)),
      flower: grass(40, (x) => { [['#ff6a9a', 4, 5], ['#ffe36a', 11, 10]].forEach(([c, a, b]) => { x.fillStyle = c; x.fillRect(a - 1, b, 3, 1); x.fillRect(a, b - 1, 1, 3); x.fillStyle = '#ffffff'; x.fillRect(a, b, 1, 1); }); }),
      road: tile('#54505f', '#47434f', (x) => speck(x, 6, ['#625e6e', '#6aa850'], 60)),
      line: tile('#54505f', '#47434f', (x) => { x.fillStyle = '#c0ae6a'; x.fillRect(3, 7, 9, 2); }),
      water: [0, 1].map((s) => tile('#3a86c8', '#3278b8', (x) => { x.fillStyle = '#8ad0f0'; x.fillRect(2 + s * 5, 4, 5, 1); x.fillRect(8 - s * 5, 11, 4, 1); })),
      ford: tile('#3a86c8', '#3278b8', (x) => { E0(x, 8, 8, 6, 5, '#8c889a'); E0(x, 7, 6, 4, 2, '#b4b0c2'); }),
      hut: ['#8a7a60', '#7a8a6a', '#9a7a58'].map((c, i) => make(48, 48, (x) => { E0(x, 24, 24, 23, 23, '#2a1a20'); E0(x, 24, 24, 21, 21, c); E0(x, 20, 19, 13, 12, G.fx.mix(c, '#fff1cf', 0.2)); x.strokeStyle = G.fx.mix(c, '#000000', 0.35); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + 0.3; x.beginPath(); x.moveTo(24 + Math.cos(a) * 5, 24 + Math.sin(a) * 5); x.lineTo(24 + Math.cos(a) * 21, 24 + Math.sin(a) * 21); x.stroke(); } E0(x, 24, 24, 4, 4, '#1c1426'); x.fillStyle = ['#2f9aa0', '#c8562a', '#e8c24a'][i]; x.fillRect(42, 19, 4, 10); })),
      tree: [0, 1].map((s) => make(40, 40, (x) => { E0(x, 20, 21, 18, 17, '#1c3a24'); E0(x, 19, 19, 16, 15, '#2f7a3a'); [[13, 13, 7], [24, 15, 6], [18, 24, 7]].forEach(([a, b, q]) => E0(x, a + s * 2, b, q, q - 1, '#46963e')); E0(x, 14, 12, 4, 3, '#74b84e'); })),
      burnt: make(44, 44, (x) => { E0(x, 22, 22, 20, 20, '#3a2a24'); E0(x, 22, 22, 15, 15, '#1c1216'); for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; E0(x, 22 + Math.cos(a) * 18, 22 + Math.sin(a) * 18, 3, 2, '#7e7a86'); } speck(x, 5, ['#ff7a2a'], 70); }),
      ring: make(52, 52, (x) => { x.translate(26, 26); for (let k = 0; k < 40; k++) { const a = k * Math.PI / 20; x.fillStyle = k % 5 ? '#c8d8ea' : '#ff9a3a'; x.fillRect(R(Math.cos(a) * 23) - 2, R(Math.sin(a) * 23) - 2, 4, 4); } }),
      // his own: the ring of stones and the worn hide, as they were on the first morning, and very old
      home: make(48, 40, (x) => { E0(x, 11, 27, 9, 6, '#8a5a34'); E0(x, 10, 26, 7, 4, '#a87444'); [[7, 25], [12, 28], [14, 24]].forEach(([a, b]) => { x.fillStyle = '#5a3820'; x.fillRect(a, b, 2, 1); }); E0(x, 28, 18, 9, 8, '#3a2a24'); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5; E0(x, 28 + Math.cos(a) * 10, 18 + Math.sin(a) * 9, 3, 2, k % 2 ? '#8c889a' : '#a8a4b0'); } x.fillStyle = '#4a2a16'; x.fillRect(22, 17, 12, 2); x.fillRect(27, 12, 2, 12); }),
      print: make(7, 7, (x) => { x.fillStyle = '#d8a040'; x.fillRect(1, 2, 3, 3); x.fillRect(5, 1, 1, 1); x.fillRect(6, 3, 1, 1); x.fillRect(5, 5, 1, 1); }),
    };
    return art;
  }
  function tilePic(c, r) {
    const p = placeOf(c), n = Math.floor(hash(c * 7 + r * 3) * 6), m = Math.abs(r - mid(c));
    if (p === 0) return c % 7 === 3 ? art.strip : art.hall[(c + r) % 2];
    if (p === 1) return m < 1 ? art.road : n < 2 ? art.dirt[n] : m < 3.4 ? art.dirt[n % 2] : art.grass[n % 3];
    if (p === 2) return r === Math.round(mid(c)) && c % 2 ? art.line : m < 2 ? art.road : art.grass[n % 3];
    if (c >= RIVER[0] && c < RIVER[1]) return onRoute(c, r) ? art.ford : art.water[(c + r) % 2];
    if (c > HOME - 3 && m < 2.4) return art.dirt[n % 2];
    return n === 5 ? art.flower : art.grass[n % 3];
  }
  // Turned to face one of four ways: 0 right, 1 down, 2 left, 3 up.
  const turned = new Map();
  function facing(cv, d) {
    if (!d) return cv;
    let s = turned.get(cv); if (!s) turned.set(cv, (s = []));
    return s[d] || (s[d] = make(cv.width, cv.height, (x) => { x.translate(cv.width / 2, cv.height / 2); x.rotate(d * Math.PI / 2); x.drawImage(cv, -cv.width / 2, -cv.height / 2); }));
  }
  const heading = (dx, dy, was) => (Math.abs(dx) < 0.01 && Math.abs(dy) < 0.01 ? was : Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 0 : 2) : dy > 0 ? 1 : 3);

  const scene = {
    enter() {
      C2.light.need(); paintArt();
      wall = wall || G.rift.buffer(); wall.x.clearRect(0, 0, G.W, G.H); wallAt = G.scenes.below.still(wall.x);
      t = 0; flags = { place: 0, falls: 0 }; front = START - 6.5; drop = {}; pulse = 0; shake = 0;
      const s0 = spot(START);
      g = { x: s0.x, y: s0.y, d: 0, anim: 0, falling: 0, safe: 0, moving: false };
      lamp = { x: s0.x + 6, y: s0.y - 30 };
      const at = (f) => ({ kind: f.kind, x: g.x + (f.x - wallAt.oru), y: g.y, d: 0, anim: 0, gone: 0 });
      [kid, ...folk] = wallAt.folk.map(at);
      folk.forEach((f, i) => { f.lane = [-3.2, 3, -2, 2.2, 4, -4.2, 0.6, 1.4][i] || 0; f.back = 1.2 + (i % 4) * 1.1; });
      // what stands on the ground: [picture, column, rows from the route, how near he can come]
      objs = [[art.ring, START, 0, 0], [art.burnt, 40, 0, 0], [art.hut[0], 34, -5, 25], [art.hut[1], 45, 5, 25], [art.hut[2], 50, -5, 25], [art.hut[1], 56, 5, 25], [art.hut[0], 37, 5, 25],
        [art.tree[0], 66, 3, 0], [art.tree[1], 74, -3, 0], [art.tree[0], 82, 3, 0], [art.tree[1], 91, -4.5, 0], [art.tree[0], 95, 4, 0], [art.tree[1], 106, 4.5, 0], [art.tree[0], 111, -4.5, 0], [art.tree[1], 116, 4, 0], [art.home, HOME, 0, 0]]
        .map(([cv, c, dr, rad]) => ({ cv, c, r: Math.round(mid(c) + dr), x: (c + 0.5) * T, y: (Math.round(mid(c) + dr) + 0.5) * T, rad, high: rad || art.tree.includes(cv) }));
      motes = [];
      for (let c = START + 7; c < HOME - 5; c += 4) { const r = Math.round(mid(c) + [0, 2, -1, 1, -2][Math.floor(hash(c) * 5)]), s = holed(c, r) || !inMap(c, r) ? Math.round(mid(c)) : r; motes.push({ x: (c + 0.5) * T, y: (s + 0.5) * T, c }); }
      // Ember's, going the way they went. They were gone from the mud a very long time ago; these are the light's.
      prints = []; for (let c = 104; c < HOME - 3; c += 0.8) prints.push({ x: (c + 0.5) * T, y: (mid(c) + 0.5) * T + (Math.floor(c / 0.8) % 2 ? 4 : -4), c });
      cam = { x: g.x - 140, y: g.y - 150 };
      document.querySelectorAll('#pad button').forEach((b) => { if (b.dataset.k === 'act') b.textContent = 'v'; if (b.dataset.k === 'jump') b.textContent = '^'; }); // here they are down and up
      G.dbg = G.dbg || {}; G.dbg.kid = () => null; G.dbg.oru = () => g; G.dbg.flags = () => flags; G.dbg.cs = () => null;
      vert = G.nudge.make(1.5, 3);
      G.dbg.um = { aim: () => { const c = Math.min(HOME, g.x / T + 1.6); return { x: (c + 0.5) * T, y: (mid(c) + 0.5) * T }; }, col: () => g.x / T, route: () => this.routeLeft() };
      const q = new URLSearchParams(location.search), x = +q.get('x');                                                   // ?scene=unmaking&x=90: that column
      if (x && G.scenes[q.get('scene')] === this) { const s = spot(x); Object.assign(g, s); t = TURN; front = x - 5; kid.x = s.x + 16; kid.y = s.y; folk.forEach((f) => { f.x = s.x - 30; f.y = s.y; if (x > 76) f.gone = 1; }); if (x > 76) flags.folk = 0; cam = { x: g.x - 130, y: g.y - 90 }; }
    },

    // For the checks: can the stones be walked to from where he is (or from the next place he would be put)?
    routeLeft() {
      const s = this.nextSafe(), seen = new Set(), q = [solid(...tileAt(g.x, g.y)) ? tileAt(g.x, g.y) : tileAt(s.x, s.y)];
      while (q.length) { const [c, r] = q.pop(); if (seen.has(key(c, r)) || !solid(c, r)) continue; if (c === HOME) return true; seen.add(key(c, r)); q.push([c + 1, r], [c - 1, r], [c, r + 1], [c, r - 1]); }
      return false;
    },
    nextSafe() { return spot(Math.min(HOME, Math.max(Math.floor(g.x / T) + 3, Math.floor(front) + 5))); },

    update(dt) {
      t += dt;
      pulse = Math.max(0, pulse - dt / 2.4); shake = Math.max(0, shake - dt);
      if (t < TURN) { this.moveCam(dt, 0.12); return; }
      if (!flags.turned) { flags.turned = true; sfx('boom'); shake = 0.8; }
      const e = flags.home === undefined ? -1 : t - flags.home;
      if (e < 0) { this.updateOru(dt); this.updateFront(dt); this.updateFolk(dt); this.updateLight(dt); } else this.updateLast(dt, e);
      const p = placeOf(g.x / T);
      if (p > flags.place) { flags.place = p; shake = 0.6; sfx('thud'); }
      if (G.audio) G.audio.intensity = flags.place / 4;
      this.moveCam(dt, 3.5);
    },
    moveCam(dt, k) { cam.x += (g.x - (flags.home === undefined ? 128 : 178) - cam.x) * Math.min(1, dt * k); cam.y += (g.y - 92 - cam.y) * Math.min(1, dt * k); },

    updateOru(dt) {
      const I = G.input;
      g.safe = Math.max(0, g.safe - dt);
      if (g.falling > 0) {
        g.falling += dt;
        if (g.falling > 0.9) { // set down further on, where there is ground
          Object.assign(g, this.nextSafe(), { falling: 0, safe: 1.4 }); front = Math.min(front, g.x / T - 4); pulse = Math.max(pulse, 0.45); sfx('blipLow');
        }
        return;
      }
      let dx = (I.right ? 1 : 0) - (I.left ? 1 : 0), dy = (I.act ? 1 : 0) - (I.jump ? 1 : 0);
      g.moving = !!(dx || dy);
      // it is a new game here, and nothing has said that up and down are his now: if the way bends and he has never tried them, it is shown
      if (dy) vert.landed(); else vert.tick(dt, Math.abs(G.dbg.um.aim().y - g.y) > 14);
       g.d = heading(dx, dy, g.d);
      const l = Math.hypot(dx, dy) || 1;
      dx = dx / l * SPEED * dt; dy = dy / l * SPEED * dt;
      g.x = clamp(g.x + dx, 4, COLS * T - 4); g.y += dy; if (g.moving) g.anim += dt * 8;
      for (const o of objs) { if (!o.rad || goneAt(o.c, o.r) > 0) continue; const ex = g.x - o.x, ey = g.y - o.y, d = Math.hypot(ex, ey) || 1; if (d < o.rad) { g.x = o.x + ex / d * o.rad; g.y = o.y + ey / d * o.rad; } }
      if (!solid(...tileAt(g.x, g.y))) { g.falling = dt; flags.falls++; C2.light.lose(3); sfx('hit'); return; }
      if (Math.hypot(g.x - spot(HOME).x, g.y - spot(HOME).y) < 26) this.arrive();
    },

    // The edge of what is left. It hangs back when it is close to him and hurries when it is not, so he always hears it and it is seldom fair.
    updateFront(dt) {
      const gap = g.x / T - front;
      if (!g.falling && g.safe <= 0) front += dt * SPEED / T * clamp(gap / 5.2, 0.32, 1.5);
      front = Math.min(front, HOME - 1.5);                       // right up to the stones: nobody is left waiting just short of them
      const f = Math.floor(front), oc = g.x / T;
      for (let c = Math.max(0, f - 7); c <= f; c++) for (let r = 0; r < ROWS; r++) letGo(c, r, hash(c * 5 + r * 11) * 0.5);
      for (let c = Math.floor(oc) + 1; c < oc + 9; c++) for (let r = 0; r < ROWS; r++) if (holed(c, r) && c - oc < 3 + hash(c + r * 9) * 6) letGo(c, r);       // and holes ahead
    },

    // Nobody is after anybody now. They run where he runs; then the ground goes from under all of them at the same moment. The child is quicker.
    updateFolk(dt) {
      const run = (f, c, off, v) => {
        const tx = (c + 0.5) * T, ty = (mid(c) + 0.5 + off) * T, dx = tx - f.x, dy = ty - f.y, d = Math.hypot(dx, dy), s = Math.min(d, v * dt * clamp(d / 14, 0.2, 1.7));
        if (d > 2) { f.x += dx / d * s; f.y += dy / d * s; f.d = heading(dx, dy, f.d); f.anim += s * 0.13; }
      };
      const oc = g.x / T;
      run(kid, Math.min(oc + 1.3, HOME - 5), 1.15, SPEED);
      if (flags.folk === undefined && oc > 70) {
        flags.folk = t; sfx('thud');
        folk.forEach((f) => { const [c, r] = tileAt(f.x, f.y); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (!onRoute(c + a, r + b) || c + a < oc - 1.5) letGo(c + a, r + b, -CRACK * 0.6); });
      }
      for (const f of folk) {
        if (flags.folk !== undefined) f.gone = clamp((t - flags.folk - 0.35) / 0.9, 0, 1);
        else run(f, Math.max(oc - f.back, front + 1.6), clamp(f.lane, -halfAt(oc) + 1, halfAt(oc) - 1), SPEED * 0.98);
      }
    },

    updateLight(dt) {
      const c = Math.min(HOME, g.x / T + 5.2), s = { x: (c + 0.5) * T, y: (mid(c) + 0.5) * T };
      lamp.x += (s.x - lamp.x) * Math.min(1, dt * 1.8); lamp.y += (s.y - lamp.y) * Math.min(1, dt * 1.8);
      if (g.falling) return;
      for (const m of motes) if (!m.got && Math.hypot(m.x - g.x, m.y - g.y) < 15) { m.got = true; pulse = 1; C2.light.n = Math.min(C2.light.full, C2.light.n + 1); flags.got = (flags.got || 0) + 1; sfx('photon', flags.got * 2); }
    },

    arrive() {
      flags.home = t; flags.falls0 = flags.falls; g.moving = false; g.d = 2;
      kid.home = { x: (HOME - 5 + 0.5) * T, y: (Math.round(mid(HOME)) + 0.5) * T };
      const hr = Math.round(mid(HOME));
      // everything else goes, from the outside in; the stones and the one tile the child is on are what is left
      for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) {
        if (Math.abs(c - HOME) <= 1 && Math.abs(r - hr) <= 1) continue;
        if (c === HOME - 5 && r === hr) continue;
        const d = Math.hypot(c - HOME, r - hr); letGo(c, r, clamp(1.7 - d * 0.16, 0, 1.7) + hash(c + r * 7) * 0.3);
      }
      G.audio && G.audio.scene('hush'); sfx('photon', 16);
    },

    updateLast(dt, e) {
      const s = spot(HOME), k = Math.min(1, dt * 2.4), was = flags.e || 0, on = (at) => was < at && e >= at;
      g.x += (s.x - 13 - g.x) * k; g.y += (s.y + 8 - g.y) * k;                                                      // on the old hide, beside where the fire was
      g.d = 2;
      kid.x += (kid.home.x - kid.x) * k; kid.y += (kid.home.y - kid.y) * k; kid.d = 0;
      lamp.x += (s.x - 20 - lamp.x) * k * 0.6; lamp.y += (s.y - 46 - lamp.y) * k * 0.6;                                      // it goes up, and is the warm star
      if (on(E.done)) { flags.done = true; G.handoff(); }                                                                 // only if a page follows; otherwise it stays black
      flags.e = e;
    },

    // ---- drawing ----------------------------------------------------------------------
    draw(ctx) {
      ctx.fillStyle = '#04030a'; ctx.fillRect(-6, -6, G.W + 12, G.H + 12);
      if (shake > 0) ctx.translate(R((Math.random() - 0.5) * 5 * shake), R((Math.random() - 0.5) * 5 * shake));
      const e = flags.home === undefined ? -1 : t - flags.home;
      this.drawStars(ctx, e);
      if (t < TURN) { this.drawTurn(ctx); return; }
      this.drawGround(ctx, e); this.drawWalkers(ctx, e); this.drawLight(ctx, e);
      if (e > E.black) { ctx.globalAlpha = since(e, E.black, 0.6); ctx.fillStyle = '#000'; ctx.fillRect(-6, -6, G.W + 12, G.H + 12); ctx.globalAlpha = 1; }
    },

    // The view goes over the top of him: the wall leans back and shortens to nothing while the floor it stood on opens out below it.
    drawTurn(ctx) {
      const u = clamp((t - 0.2) / (TURN - 0.5), 0, 1), p = u * u * (3 - 2 * u), a = p * Math.PI / 2, up = Math.cos(a), flat = Math.sin(a);
      const ox = wallAt.oru, oy = wallAt.ground + (g.y - cam.y - wallAt.ground) * p, seam = oy - flat * 88;                          // where he stands; where wall meets floor
      ctx.save(); ctx.beginPath(); ctx.rect(-6, seam, G.W + 12, G.H - seam + 6); ctx.clip();
      ctx.translate(ox - (g.x - cam.x), oy); ctx.scale(1, Math.max(0.02, flat)); ctx.translate(0, -(g.y - cam.y));
      this.drawGround(ctx, -1); ctx.restore();
      if (up > 0.02) { const h = wallAt.ground * up; ctx.globalAlpha = Math.min(1, up * 3); ctx.drawImage(wall.c, 0, 0, G.W, wallAt.ground, 0, R(seam - h), G.W, R(h)); ctx.globalAlpha = 1; }
      const S = G.spr.oru.point, fold = (img, w, h, x) => ctx.drawImage(img, R(x - w / 2), R(oy + 1 - (h - 1) * up), w, Math.max(1, R(h * up)));
      wallAt.folk.forEach((f) => { const q = G.spr2.get(f.kind).idle.at(Math.floor(t * 5), G.spr2.FULL); if (p < 0.6) fold(f.x < ox ? q.r : q.l, q.w, q.h, f.x); else this.stamp(ctx, G.spr2.getTop(f.kind).walk[1].r, f.x, oy, 0, 0, clamp((p - 0.6) * 4, 0, 1)); });
      if (p < 0.6) fold(S.r, S.w, S.h, ox); else this.stamp(ctx, G.spr.getTopWalk()[1].r, ox, oy, 0, 0, clamp((p - 0.6) * 4, 0, 1));
      const hx = wallAt.heart[0], hy = (seam - (wallAt.ground - wallAt.heart[1]) * up) * (1 - p) + (lamp.y - cam.y) * p;             // the heart lifts out of the machine
      this.heart(ctx, hx + (lamp.x - cam.x - hx) * p, hy);
    },

    stamp(ctx, cv, x, y, d, L, a = 1, k = 1) {
      const c = look(facing(cv, d), L), w = cv.width * k, h = cv.height * k, was = ctx.globalAlpha;
      ctx.globalAlpha = was * a; ctx.drawImage(c, R(x - w / 2), R(y - h / 2), R(w), R(h)); ctx.globalAlpha = was;
    },

    drawGround(ctx, e) {
      const c0 = Math.floor(cam.x / T) - 2, c1 = c0 + 25, r0 = Math.floor(cam.y / T) - 1, r1 = r0 + 14, solids = [];
      const last = e < 0 ? 0 : since(e, E.oru, 1.4);
      const put = (cv, x, y, L, gone, size) => { // falling: it shrinks away from us, and darkens
        const k = 1 - gone * 0.75; ctx.globalAlpha = (1 - gone) * (1 - last); ctx.drawImage(look(cv, L), R(x - size * k / 2), R(y - size * k / 2 + gone * 6), R(size * k), R(size * k));
      };
      for (let c = c0; c <= c1; c++) for (let r = r0; r <= r1; r++) {
        if (!inMap(c, r)) continue;
        const gone = goneAt(c, r); if (gone >= 1) continue;
        const x = (c + 0.5) * T - cam.x, y = (r + 0.5) * T - cam.y, h = hash(c * 1.3 + r * 7.7), L = lookAt((c + 0.5) * T, (r + 0.5) * T, h);
        if (gone > 0) put(tilePic(c, r), x, y, L, gone, T); else solids.push(c, r, x, y, L);
      }
      ctx.globalAlpha = 1 - last;
      for (let i = 0; i < solids.length; i += 5) { // the ground's own edge, so that it has a thickness, and then the ground
        const x = R(solids[i + 2] - 8), y = R(solids[i + 3] - 8), L = solids[i + 4];
        if (!solid(solids[i], solids[i + 1] + 1)) { ctx.fillStyle = ['#3a2a2a', '#550055', '#2c365c', '#2a3350', '#0a0a14'][L]; ctx.fillRect(x, y + T, T, 4); }
      }
      for (let i = 0; i < solids.length; i += 5) {
        const c = solids[i], r = solids[i + 1], d = drop[key(c, r)], x = R(solids[i + 2] - 8), y = R(solids[i + 3] - 8), j = d !== undefined && t > d ? (Math.floor(t * 24 + c + r) % 2) : 0;
        ctx.drawImage(look(tilePic(c, r), solids[i + 4]), x + j, y);
        if (d !== undefined && t > d) { const k = clamp((t - d) / CRACK, 0, 1) * 7; ctx.strokeStyle = 'rgba(200,255,255,0.85)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x + 8.5 - k, y + 8.5 - k); ctx.lineTo(x + 8.5 + k, y + 8.5 + k); ctx.moveTo(x + 8.5 - k, y + 8.5 + k); ctx.lineTo(x + 8.5 + k, y + 8.5 - k); ctx.stroke(); } // the light-cone cracks, again
      }
      for (const p of prints) { const [c, r] = tileAt(p.x, p.y); if (p.x > cam.x - 8 && p.x < cam.x + G.W + 8 && solid(c, r)) { ctx.globalAlpha = 0.8 * (1 - last); ctx.drawImage(art.print, R(p.x - cam.x - 3), R(p.y - cam.y - 3)); } }
      for (const o of objs) if (!o.high) this.drawObj(ctx, o, last);
      ctx.globalAlpha = 1;
    },
    drawObj(ctx, o, last = 0) {
      const x = o.x - cam.x, y = o.y - cam.y; if (x < -40 || x > G.W + 40 || y < -40 || y > G.H + 40) return;
      const gone = o.cv === art.home ? 0 : goneAt(o.c, o.r); if (gone >= 1) return;
      ctx.globalAlpha = 1; this.stamp(ctx, o.cv, x, y + gone * 8, 0, lookAt(o.x, o.y, 0.5), (1 - gone) * (1 - last) * (o.high && !o.rad && Math.hypot(o.x - g.x, o.y - g.y) < 24 ? 0.55 : 1), 1 - gone * 0.75);
    },

    going(ctx, x, y, gone, theirs, seed) {
      if (gone <= 0 || gone >= 1) return;
      for (let i = 0; i < 26; i++) { const a = hash(seed + i) * 6.3, d = 4 + gone * 26 * hash(i * 3 + seed); ctx.globalAlpha = Math.sin(gone * Math.PI); ctx.fillStyle = theirs ? C2.hue(i * 40 + t * 90, 0.66) : i % 3 ? '#ffd27a' : '#fff6dc'; ctx.fillRect(R(x + Math.cos(a) * d), R(y + Math.sin(a) * d), 2, 2); }
      ctx.globalAlpha = 1;
    },
    drawWalkers(ctx, e) {
      const goneKid = e < 0 ? 0 : since(e, E.child, 1.4), goneOru = e < 0 ? 0 : since(e, E.oru, 1.5);
      const one = (cv, a, L, gone, theirs, seed, k = 1) => { const x = a.x - cam.x, y = a.y - cam.y; if (gone < 1) { ctx.globalAlpha = 0.25 * (1 - gone); G.world.ellFill(ctx, x + 1, y + 2, 7 * k, 6 * k, '#04030a'); ctx.globalAlpha = 1; this.stamp(ctx, cv, x, y, a.d, L, 1 - gone, k); } this.going(ctx, x, y, gone, theirs, seed); };
      folk.forEach((f, i) => one(G.spr2.getTop(f.kind).walk[Math.floor(f.anim + i) % 4].r, f, Math.min(3, lookAt(f.x, f.y, 0.5)), f.gone, true, i * 31, 1 - f.gone * 0.5));
      const S = G.spr2.getTop('kid');
      one(e >= E.look ? S.reach.r : S.walk[e < 0 ? Math.floor(kid.anim) % 4 : 1].r, kid, Math.min(3, lookAt(kid.x, kid.y, 0.5)), goneKid, true, 5);
      const L = Math.min(3, lookAt(g.x + 60, g.y, 0.5) && (pulse > 0 || e >= 0) ? 0 : placeOf(g.x / T)), f = clamp(g.falling / 0.9, 0, 1), W = G.spr.getTopWalk();
      if (e < 0 && !f) C2.aura(ctx, g.x - cam.x, g.y - cam.y, t, 0.8);
      ctx.save(); if (g.safe > 0 && Math.floor(t * 10) % 2) ctx.globalAlpha = 0.6;
      if (f > 0) { this.stamp(ctx, W[1].r, g.x - cam.x, g.y - cam.y + f * 8, g.d, L, 1 - f, 1 - f * 0.8); } else one(W[g.moving ? Math.floor(g.anim) % 4 : 1].r, g, L, goneOru, false, 77);
      ctx.restore();
      for (const o of objs) if (o.high) this.drawObj(ctx, o); // roofs and leaves are above everyone
      ctx.globalAlpha = 1;
      this.drawMark(ctx);
    },

    drawMark(ctx) {
      if (vert.stage < 2 || flags.home !== undefined || g.falling) return;
      const up = G.dbg.um.aim().y < g.y;
      G.nudge.mark(ctx, g.x - cam.x, g.y - cam.y + (up ? -32 : 22), up ? '^' : 'v', t, true);   // on a touch screen the buttons show these arrows here
    },

    // What he is following: gold in every look there is, and curled up.
    heart(ctx, x, y, k = 1) {
      G.world.glow(ctx, x, y, (15 + Math.sin(t * 2.2) * 1.5) * k, '#ffc04a', 0.32);
      C2.CURL.forEach(([cx, cy], i) => { ctx.fillStyle = i === 12 ? '#fffbe8' : '#ffd27a'; ctx.fillRect(R(x + ((cx - 12) * 0.42 + Math.sin(t * 1.3 + i) * 0.6) * k), R(y + ((cy - 16) * 0.42 + Math.cos(t * 1.1 + i) * 0.6) * k), 2, 2); });
    },
    drawLight(ctx, e) {
      for (const m of motes) {
        const x = m.x - cam.x, y = m.y - cam.y + Math.sin(t * 3 + m.c) * 2; if (m.got || x < -8 || x > G.W + 8 || !solid(...tileAt(m.x, m.y))) continue;
        G.world.glow(ctx, x, y, 6, '#ffc04a', 0.35); ctx.fillStyle = '#ffd27a'; ctx.fillRect(R(x) - 1, R(y) - 2, 3, 5); ctx.fillRect(R(x) - 2, R(y) - 1, 5, 3); ctx.fillStyle = '#fffbe8'; ctx.fillRect(R(x), R(y) - 1, 1, 3);
      }
      if (e < 0) { this.heart(ctx, lamp.x - cam.x, lamp.y - cam.y); return; }
      const star = since(e, E.child, 3), out = 1 - since(e, E.last, 1.1), x = lamp.x - cam.x, y = lamp.y - cam.y;
      if (star < 1) this.heart(ctx, x, y, 1 - star * 0.9);
      if (star > 0 && out > 0) { G.world.glow(ctx, x, y, 6, '#ffd27a', 0.22 * star * out); ctx.globalAlpha = star * out; ctx.fillStyle = '#ffd27a'; ctx.fillRect(R(x) - 2, R(y), 5, 1); ctx.fillRect(R(x), R(y) - 2, 1, 5); ctx.fillStyle = '#fff6dc'; ctx.fillRect(R(x), R(y), 1, 1); ctx.globalAlpha = 1; }
    },

    // Under the floor there is only this. At the end they go out one at a time, and the warm one last.
    drawStars(ctx, e) {
      const N = 70, a = clamp(t / TURN, 0, 1);
      for (let i = 0; i < N; i++) {
        if (e > E.stars + Math.sqrt(i / N) * 5) continue;                                                             // slowly, then faster
        const x = (((hash(i * 3.3) * 360 - cam.x * 0.08) % 360) + 360) % 360 - 20, y = (((hash(i * 7.1) * 220 - cam.y * 0.08) % 220) + 220) % 220 - 20;
        ctx.globalAlpha = a * (0.55 + 0.4 * Math.sin(t * 2 + i)); ctx.fillStyle = i % 4 ? '#e8eefc' : '#8a90c0'; ctx.fillRect(Math.floor(x), Math.floor(y), 1, 1);
      }
      ctx.globalAlpha = 1;
    },
  };
  G.scenes.unmaking = scene;
})();
