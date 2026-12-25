// Chapter 2: the people. Painted with the same shaded primitives as Oru (art.js), baked the first time each one is drawn.
// A person is a kind (a child, a few adults), each a palette; every pose is a few numbers, like Oru's in sprites.js.
// Facing right, ground at the bottom row; `s` scales the whole figure (a child is 1, an adult about 1.3).
(function () {
  const G = (window.G = window.G || {});
  const { Painter, ramp, OUTLINE } = G.art;

  // Woven and salvaged cloth, bright where the valley's hides were dun. `trim` is the scrap sewn on at the hem and collar.
  const KINDS = {
    kid:    { s: 1,    skin: '#c98a5e', hair: '#1d140f', cloth: '#2f9aa0', trim: '#f2d9a0' }, // the child Oru meets first
    kidB:   { s: 1,    skin: '#e0aa7e', hair: '#6a3a20', cloth: '#c8562a', trim: '#f2d9a0' }, // the other child in the game
    kidC:   { s: 1,    skin: '#8a5a3a', hair: '#17100c', cloth: '#e8c24a', trim: '#2f9aa0' },
    elder:  { s: 1.28, skin: '#8a5a3a', hair: '#cfc8c0', cloth: '#d8c9a0', trim: '#c8562a' },
    mender: { s: 1.28, skin: '#f0c09a', hair: '#3a2a22', cloth: '#7a5aa0', trim: '#f2d9a0' },
    keeper: { s: 1.28, skin: '#a8703f', hair: '#17100c', cloth: '#c8892a', trim: '#2f9aa0' }, // tends the kept fire
  };

  // What is slightly wrong with them. Every change is under about ten percent, so that no single one can be named: they read as people
  // first, and a second look is what finds that something is off. One block, so it can be tuned (or turned to zero) in one place.
  // Oru and Ember are painted elsewhere and are untouched.
  const OFF = {
    head: 1.08,            // the head, a little large
    neck: 1,               // and set a pixel higher on a longer neck
    eye: 2,                // an eye a pixel taller than it should be, set a pixel higher and further forward, with no catchlight
    limb: 1.04,            // arms and legs a little long
    hand: 0.5,             // and hands a little big
    tint: '#7f9a8f', mix: 0.06, // skin drawn a few percent toward a cool grey-green: never quite a living colour
  };
  const L = (dx, lift = 0, kf = 0.8) => ({ dx, lift, kf });
  const W0 = L(-3), W1 = L(4);
  const POSES = {
    idle:  { legs: [L(-1), L(1)], arms: [[-1, 8], [1, 8]] },
    idle2: { dy: 1, legs: [L(-1), L(1)], arms: [[-1, 8], [1, 8]] },
    walk0: { legs: [W0, W1], arms: [[3, 7], [-3, 7]] },
    walk1: { dy: -1, legs: [L(0), L(1, 4, 2)], arms: [[0, 8], [0, 8]] },
    walk2: { legs: [W1, W0], arms: [[-3, 7], [3, 7]] },
    walk3: { dy: -1, legs: [L(1, 4, 2), L(0)], arms: [[0, 8], [0, 8]] },
    // shy: low and tight, arms in, head forward. Standing still. Moving, they use the crouched gait (sneak), never this.
    wary:  { crouch: 5, hd: 2, hx: 1.5, legs: [L(-3, 0, 4), L(3, 0, 4)], arms: [[2, 5], [3, 5]] },
    sneak0: { crouch: 4, hd: 2, hx: 1.5, legs: [L(-3, 0, 3), L(4, 0, 3)], arms: [[2, 5], [-1, 6]] },
    sneak1: { crouch: 4, hd: 2, hx: 1.5, dy: -1, legs: [L(0, 0, 3), L(1, 3, 3)], arms: [[2, 5], [3, 5]] },
    sneak2: { crouch: 4, hd: 2, hx: 1.5, legs: [L(4, 0, 3), L(-3, 0, 3)], arms: [[-1, 6], [2, 5]] },
    sneak3: { crouch: 4, hd: 2, hx: 1.5, dy: -1, legs: [L(1, 3, 3), L(0, 0, 3)], arms: [[3, 5], [2, 5]] },
    flinch: { crouch: 4, hd: 3, hx: -1, legs: [L(-4, 0, 3), L(4, 0, 3)], arms: [[-3, 3], [2, 2]], mouth: 1 },
    swat:  { legs: [L(-1), L(1)], arms: [[-1, 8], [9, 2]], mouth: 1 },                 // a swat, fingers spread
    happy: { dy: -2, legs: [L(-2, 1), L(2, 1)], arms: [[-4, -5], [4, -5]], mouth: 1 },
    hop:   { dy: -1, legs: [L(-2, 3, 2), L(3, 4, 2)], arms: [[-5, -4], [5, -4]], mouth: 1 },
    // keeping watch: upright and rigid, not looking at him, holding a sharpened stick; never curled up and never smiling
    guard: { hd: -1, legs: [L(-1.5), L(1.5)], arms: [[-1, 8], [3, 4]], stick: true },
    give:  { legs: [L(-1), L(1)], arms: [[-1, 8], [6, 5]] },
    // the hunt: long strides, head forward, arms out in front. Every one of them runs the same way.
    run0: { hd: 1, hx: 2, legs: [L(-6, 2, 1), L(7, 1)], arms: [[4, 3], [7, 2]] },
    run1: { hd: 1, hx: 2, dy: -2, legs: [L(-3, 5, 3), L(3, 3, 2)], arms: [[5, 3], [8, 1]] },
    run2: { hd: 1, hx: 2, legs: [L(7, 1), L(-6, 2, 1)], arms: [[7, 2], [4, 3]] },
    run3: { hd: 1, hx: 2, dy: -2, legs: [L(3, 3, 2), L(-3, 5, 3)], arms: [[8, 1], [5, 3]] },
    grab:  { hd: 1, hx: 2.5, legs: [L(-5, 0, 1), L(5)], arms: [[8, 0], [10, 2]], mouth: 1 },  // both hands out for him
    hold:  { hd: -1, legs: [L(-4), L(4)], arms: [[-9, 0], [9, 0]] },                  // arms wide, in the way: nobody gets past
    reach: { hx: 1, legs: [L(-2), L(2)], arms: [[-1, 8], [9, 0]] },                   // an arm held out after someone who is going
    place: { crouch: 6, dy: 5, hd: 0, legs: [L(-3, 0, 5), L(4, 0, 5)], arms: [[3, 5], [8, 8]] },
    tie:   { legs: [L(-1), L(1)], arms: [[4, -3], [6, -2]] },
    point: { legs: [L(-1), L(1)], arms: [[-1, 8], [7, -3]] },
    sit:   { dy: 5, crouch: 4, sit: true, legs: [L(0), L(0)], arms: [[4, 6], [6, 6]] },
  };

  // Whose descendants they are is never said. While they are kind it is all there to see: a third eye, open, and the travelers' bands moving
  // under the skin. What turns them is the fire they live on, and it does it by taking that out of them, until they are every one the same
  // ash, whoever they were, and the eye has shut. It is the loss that is frightening, never the colours: keep it that way round.
  // sprite.at(n, k): colour step n of BANDS, and how much of them is left, k: 0 ash .. DAY as they are .. FULL, brighter than by day.
  // A pose is painted once; each look is that same picture, coloured again, the first time it is asked for.
  const BANDS = 8, DAY = 4, FULL = 5;
  const ASH = { skin: ramp('#96929c'), far: ramp('#96929c', { sh: 0.5, hi: 0.1 }), hair: ramp('#4c4954'), cloth: ramp('#6c6974'), trim: ramp('#807d88') };
  // And then they crumble, as a burnt stick does that still has its shape. wear 1: cracked. 2: in tatters, coming away at the edges.
  // 3: pieces gone, and a dull glow left in the cracks. It is something done to them, all alike: cinders, never a sickness or an age.
  const CRACK = '#26222c', GLOW = '#b8562c';
  const burnt = (wear) => {
    const r = (c, o) => ramp(G.fx.mix(c, '#2e2a34', 0.1 * wear), o);
    return { sk: r('#96929c'), far: r('#96929c', { sh: 0.5, hi: 0.1 }), hr: r('#4c4954'), cl: r('#6c6974'), tr: r('#807d88') };
  };
  function crumble(p, wear, cx, cy, hem, cloth) { // cx, cy: his chest, so that the marks stay where they are on him as he moves
    const { hash } = G.fx, W0 = p.w, H0 = p.h, bx = Math.round(cx), by = Math.round(cy);
    const solid = (x, y) => x >= 0 && y >= 0 && x < W0 && y < H0 && p.g[y][x];
    const cut = [];
    for (let y = 0; y < H0; y++) for (let x = 0; x < W0; x++) {
      if (!solid(x, y)) continue;
      const u = x - bx, v = y - by, edge = !solid(x - 1, y) || !solid(x + 1, y) || !solid(x, y - 1);
      if (edge && y < H0 - 5 && hash(Math.floor(u / 2) * 7.3 + Math.floor(v / 2) * 3.1) < 0.06 + 0.07 * wear) cut.push([x, y]);            // the edges
      if (wear > 1 && Math.abs(u) < 7 && y < hem + 2 && y > hem + 1 - hash(u * 5.7) * (wear > 2 ? 11 : 8) && hash(u * 2.9 + 1) < 0.5) cut.push([x, y]);   // the cloth, torn up from the hem
      if (wear > 2) [[-4, 1, 1.9], [4, 6, 1.7], [-2, 14, 1.5], [3, -7, 1.4]].forEach(([a, b, q]) => { if (Math.hypot(u - a, v - b) < q) cut.push([x, y]); });   // whole pieces
    }
    cut.forEach(([x, y]) => { p.g[y][x] = null; });
    if (wear > 1) for (let u = -5; u <= 5; u++) if (hash(u * 2.9 + 1) >= 0.5) for (let k = 0; k < hash(u * 8.3) * 6; k++) p.px(bx + u - (k > 2 ? 1 : 0), Math.round(hem) + 1 + k, k % 3 ? cloth.sh : cloth.base);   // and hanging from it
    for (let i = 0; i < 5 + wear * 2; i++) { // cracks, from all over him, so that no side of anyone is whole
      let x = bx - 5 + (i * 4) % 11, y = by - 11 + Math.round((i * 7.3) % 25);
      for (let k = 0; k < 4 + wear * 1.5; k++) { if (solid(x, y)) p.g[y][x] = wear > 2 && (i + k) % 3 === 0 ? GLOW : CRACK; if (hash(i * 11 + k) < 0.55) y++; else x += hash(i + k * 7) < 0.5 ? -1 : 1; }
    }
  }

  function bakeAll(p, sets, at, meta, worn) {
    const o = p.outlined(OUTLINE), [ex, ey, w] = at, mixTo = G.fx.mix, hue = G.ch2.hue, looks = {};
    const make = (n, k) => {
      const q = new Painter(o.w, o.h), full = k === FULL, a = Math.min(1, k / DAY), turn = n * (360 / BANDS);
      for (let y = 0; y < o.h; y++) for (let x = 0; x < o.w; x++) {
        const c = o.g[y][x], grey = sets.ash.get(c);
        let lit = c;
        if (k && sets.skin.has(c)) lit = mixTo(c, full ? hue(turn + y * 13, 0.56) : hue(turn + y * 9, 0.7), full ? 0.36 : 0.17);
        else if (k && sets.hair.has(c)) lit = mixTo(c, hue(turn + y * 13 + 70, 0.5), full ? 0.2 : 0.12);
        q.g[y][x] = !grey || a === 1 ? lit : a === 0 ? grey : mixTo(grey, lit, a);
      }
      if (k > 1) { q.rect(ex - 1, ey - 2, w + 1, 3, OUTLINE); q.rect(ex, ey - 2, w, 2, '#ffffff'); q.px(ex + w - 1, ey - 1, hue(n * 45 + 100, 0.3)); } // open, and looking
      else for (let i = 0; i < w; i++) { q.px(ex + i, ey - 1, ASH.skin.base); q.px(ex + i, ey, ASH.skin.dk); }                                          // shut
      return Object.assign(q.bake(1), meta, { left: k });
    };
    const ash = make(0, 0);
    const cinders = [];
    ash.at = (n, k, wear) => { if (!k) return wear ? cinders[wear] || (cinders[wear] = worn(wear)) : ash; n = k < DAY ? 0 : ((n % BANDS) + BANDS) % BANDS; /* going pale, the colours stop moving */ const id = k * BANDS + n; return looks[id] || (looks[id] = make(n, k)); };
    return ash;
  }

  function paint(K, P, meta, wear = 0) {
    const s = K.s, w = Math.ceil(26 * s), h = Math.ceil(34 * s);
    const p = new Painter(w, h);
    const B = wear ? burnt(wear) : null, thin = 0.22 * Math.min(2, wear) * s;
    const skin = G.fx.mix(K.skin, OFF.tint, OFF.mix), sk = B ? B.sk : ramp(skin), hr = B ? B.hr : ramp(K.hair), cl = B ? B.cl : ramp(K.cloth), tr = B ? B.tr : ramp(K.trim);
    const dy = (P.dy || 0) * s, cr = (P.crouch || 0) * s, hd = ((P.hd || 0) + Math.min(2, wear) * 0.6) * s, hx = ((P.hx || 0) + wear * 0.35) * s;
    const gy = h - 2, hipY = gy - 10 * OFF.limb * s + cr, shY = hipY - 9 * s + dy, headY = shY - (4.4 + OFF.neck) * s + hd;
    const cx = 11 * s;

    const leg = (x0, Lg, rp) => {
      if (P.sit) { p.part((t) => { t.cap(x0, hipY + 1, x0 + 6 * s, hipY + 1, 2 * s, rp); }); p.part((t) => t.ell(x0 + 8 * s, hipY + 1, 2 * s, 1.5 * s, tr)); return; }
      const fx = x0 + Lg.dx * OFF.limb * s, fy = gy - Lg.lift * s, kx = (x0 + fx) / 2 + Lg.kf * s, ky = (hipY + fy) / 2;
      p.part((t) => { t.cap(x0, hipY, kx, ky, 2.1 * s - thin, rp); t.cap(kx, ky, fx, fy - 1.4 * s, 1.8 * s - thin, rp); });
      p.part((t) => t.ell(fx + 1 * s, fy - 0.4, 2.6 * s, 1.5 * s, tr));          // wrapped feet
    };
    const arm = (x0, A, rp) => {
      const hx1 = x0 + A[0] * OFF.limb * s, hy1 = shY + 1 * s + A[1] * OFF.limb * s;
      p.part((t) => t.cap(x0, shY + 1 * s, hx1, hy1, 1.7 * s - thin, rp));
      p.part((t) => t.ell(hx1, hy1 + 0.6, 1.5 * s + OFF.hand, 1.5 * s + OFF.hand, sk));
      return [hx1, hy1];
    };

    const skFar = B ? B.far : ramp(skin, { sh: 0.5, hi: 0.1 });
    leg(cx - 2 * s, P.legs[0], skFar); arm(cx, P.arms[0], skFar);
    leg(cx + 2 * s, P.legs[1], sk);
    // cloth: a long woven shirt with a bright hem and a collar scrap
    p.part((t) => t.cap(cx, shY + 1 * s, cx, hipY + 1.5 * s, 3.6 * s, cl));
    p.part((t) => t.cap(cx - 3.4 * s, hipY + 2 * s, cx + 3.4 * s, hipY + 2 * s, 1 * s, tr));
    p.part((t) => t.cap(cx - 2.4 * s, shY + 0.4 * s, cx + 2.4 * s, shY + 0.4 * s, 0.9 * s, tr));
    // head
    const hcx = cx + 1 * s + hx;
    p.part((t) => t.ell(hcx, headY, 3.5 * OFF.head * s, 3.5 * OFF.head * s, sk));
    p.part((t) => t.ell(hcx - 0.6 * s, headY - 1.7 * s, 3.9 * s, 2.5 * s, hr));
    p.part((t) => t.cap(hcx - 3 * s, headY - 0.6 * s, hcx - 3.2 * s, headY + 2.4 * s, 1.2 * s, hr));
    if (B) p.rect(hcx + 1.2 * s, headY - 0.4 * s - 1, 2, Math.round(2.4 * s), CRACK);                          // nothing in them now
    else p.rect(hcx + 1.2 * s + 1, headY - 0.4 * s - 1, 1, Math.max(OFF.eye, Math.round(OFF.eye * s)), OUTLINE);   // the eye: dark, steady, a little tall
    if (P.mouth) p.rect(hcx + 1.4 * s, headY + 1.6 * s, Math.max(1, Math.round(s)), 1, B ? CRACK : '#7a2030');
    const [hx2, hy2] = arm(cx, P.arms[1], sk);
    if (P.stick) { p.line(hx2, gy, hx2, hy2 - 9 * s, '#c8a66a'); p.line(hx2 + 1, gy, hx2 + 1, hy2 - 9 * s, '#8a6a3a'); p.px(hx2, hy2 - 10 * s, '#fff6dc'); } // the point
    if (B) { crumble(p, wear, cx, shY + 2 * s, hipY + 2 * s, cl); return Object.assign(p.outlined(OUTLINE).bake(1), { head: [hcx - 1 * s + 1, headY - 4 * s + 1] }, meta, { left: 0, wear }); }
    const tones = (...rs) => new Set(rs.flatMap((q) => [q.hi, q.base, q.sh, q.dk]));
    const ash = new Map([['#7a2030', ASH.hair.dk]]);
    [[cl, ASH.cloth], [tr, ASH.trim], [hr, ASH.hair], [skFar, ASH.far], [sk, ASH.skin]].forEach(([from, to]) => ['hi', 'base', 'sh', 'dk'].forEach((k) => ash.set(from[k], to[k])));
    return bakeAll(p, { skin: tones(sk, skFar), hair: tones(hr), ash },
      [Math.round(hcx + 1.2 * s) + 1, Math.round(headY - 2.6 * s) + 1, s > 1 ? 3 : 2], Object.assign({ head: [hcx - 1 * s + 1, headY - 4 * s + 1] }, meta), (w2) => paint(K, P, meta, w2));
  }

  // From above, for the end (unmaking.js), facing right. step: which foot is forward, -1..1. reach: an arm out in front.
  function paintTop(K, step, reach) {
    const s = K.s, p = new Painter(24, 24), sk = ramp(K.skin), hr = ramp(K.hair), cl = ramp(K.cloth), tr = ramp(K.trim), c = 12;
    p.part((t) => t.ell(c + step * 4, c - 3 * s, 2.6, 1.5, tr)); p.part((t) => t.ell(c - step * 4, c + 3 * s, 2.6, 1.5, tr));
    p.part((t) => t.cap(c, c - 4.6 * s, c - step * 3.5 + 1, c - 5.6 * s, 1.5, sk));
    p.part((t) => (reach ? t.cap(c, c + 4.4 * s, c + 9, c + 2.6 * s, 1.5, sk) : t.cap(c, c + 4.6 * s, c + step * 3.5 + 1, c + 5.6 * s, 1.5, sk)));
    p.part((t) => t.ell(c - 0.5, c, 3.2 * s, 5.4 * s, cl));
    p.part((t) => t.ell(c + 2.4, c, 2.6 * s, 2.8 * s, sk)); p.part((t) => t.ell(c + 0.6, c, 3.6 * s, 3.7 * s, hr));
    for (let i = 0; i < 15; i++) { const k = i % 5, r = Math.floor(i / 5) - 1; p.px(c - 2 - k, c + r * (2 + (k > 2 ? 1 : 0)), G.ch2.hue(r * 100 + k * 16 + K.cloth.charCodeAt(2) * 30, 0.62)); } // the coloured strands, streaming back
    p.px(c + 4.2 * s, c - 1, '#ffffff'); p.px(c + 4.2 * s, c + 1, '#ffffff'); p.px(c + 2.6 * s, c, '#ffffff');   // all three, from here
    return p.outlined(OUTLINE).bake();
  }
  const topCache = {};
  const getTop = (kind) => topCache[kind] || (topCache[kind] = { walk: [1, 0, -1, 0].map((n) => paintTop(KINDS[kind], n)), reach: paintTop(KINDS[kind], 0, true) });

  const cache = {};
  // G.spr2.get('kid') -> { idle, idle2, walk: [4], sneak: [4], wary, ... }, painted on first use
  function get(kind) {
    if (cache[kind]) return cache[kind];
    const K = KINDS[kind], S = {};
    for (const k in POSES) S[k] = paint(K, POSES[k], { pose: k, kind });
    S.walk = [S.walk0, S.walk1, S.walk2, S.walk3];
    S.sneak = [S.sneak0, S.sneak1, S.sneak2, S.sneak3];
    S.run = [S.run0, S.run1, S.run2, S.run3];
    return (cache[kind] = S);
  }

  // Paint what a scene is about to need while nobody can see it being done.
  const ready = (kinds, poses, wear) => new Set(kinds).forEach((k) => poses.forEach((q) => [get(k)[q]].flat().forEach((s) => s.at(0, 0, wear))));

  G.spr2 = { get, ready, getTop, BANDS, DAY, FULL, KINDS, STILL_LOW: ['wary', 'flinch', 'sit'], STILL_UP: ['idle', 'idle2', 'happy', 'swat', 'guard', 'give', 'tie', 'point', 'reach', 'place'] };
})();
