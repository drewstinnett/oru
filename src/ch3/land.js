// Chapter 3: the valley once more, short. One strip of ground that both walks share: forward in time to the right (again.js), and back
// to the left (back.js). His fire, Ember's rock, the night's fire, where the mountain blows, and the grey world where the tracks stop.
(function () {
  const G = (window.G = window.G || {});
  const { clamp, hash } = G.fx, R = Math.round;
  const GROUND = 144, WORLD = 1100;
  const AT = { home: 30, rock: 253, snake: 440, fire: 520, boom: 700, tuft: 960, end: 940 };
  const solids = [{ x: 236, y: GROUND - 10, w: 34, h: 10 }, { x: 946, y: GROUND - 12, w: 34, h: 12 }];
  const PRINTS = Array.from({ length: 8 }, (_, i) => 724 + i * 27);

  const dusk = (x) => clamp((x - 400) / 110, 0, 1);
  const grey = (x) => clamp((x - 690) / 70, 0, 1);
  const palette = (x) => { const W = G.world; return grey(x) > 0 ? W.mixPal(W.dusk, W.storm, grey(x)) : W.mixPal(W.day, W.dusk, dusk(x)); };

  // o: at (where in the story we are, a world x), t, clock (what the weather moves by: it counts down when time runs backward), erupt,
  // prints (indices showing), fire (the night fire's size, 0 for cold), home (his own fire's size).
  function back(ctx, cam, o) {
    const W = G.world, pal = palette(o.at), clock = o.clock ?? o.t;
    W.draw(ctx, cam, pal, GROUND, { t: clock, sun: o.at < 500, birds: o.at < 420, flowers: o.at < 500, erupt: o.erupt || 0 });
    const hx = AT.home - cam;
    if (hx > -40 && hx < G.W + 40) {
      ctx.fillStyle = '#8a6a48'; ctx.fillRect(hx - 30, GROUND, 17, 2);
      if (o.home !== 0) W.fire(ctx, hx, GROUND + 2, clock, o.home ?? 1);
      ctx.fillStyle = '#8c889a'; [-10, -6, 6, 10].forEach((dx) => ctx.fillRect(R(hx + dx) - 1, GROUND + 1, 3, 2));
    }
    if (o.home !== 0) W.smoke(ctx, 14 - cam * 0.012, GROUND - 32, clock, { h: 64, k: 1.5, a: 0.6 });
    W.drawSolids(ctx, solids, cam, pal);
    const fx = AT.fire - cam;
    if (o.fire && fx > -40 && fx < G.W + 40) { W.glow(ctx, fx, GROUND - 8, 34, '#ff9a3a', 0.18); W.fire(ctx, fx, GROUND + 2, clock, o.fire); }
    ctx.fillStyle = '#2a2a33';
    PRINTS.forEach((px, i) => {
      if (!o.prints || !o.prints[i]) return;
      const x = R(px - cam); ctx.fillRect(x, GROUND - 2, 3, 2); ctx.fillRect(x, GROUND - 4, 1, 1); ctx.fillRect(x + 2, GROUND - 4, 1, 1);
    });
    return pal;
  }

  // Over the characters: the foreground grass, the weather, the colour draining, and the tuft of fur that keeps its own.
  function front(ctx, cam, pal, o) {
    const W = G.world, k = grey(o.at), clock = o.clock ?? o.t;
    W.fore(ctx, cam, pal, GROUND, clock);
    if (k > 0.2) { W.rain(ctx, clock, 0.5 * k); G.fx.desaturate(ctx, 0.85 * k); }
    const d = dusk(o.at) * (1 - k);
    if (d > 0) { ctx.fillStyle = `rgba(14,10,40,${d * 0.25})`; ctx.fillRect(0, 0, G.W, G.H); }
    const x = R(AT.tuft - cam);
    if (o.tuft && x > -20 && x < G.W + 20) {
      const col = G.spr.look.tuft;
      W.glow(ctx, x, GROUND - 15, 8, col.g, 0.22);
      [['o', -3, -16], ['O', -2, -15], ['h', 0, -15], ['o', 1, -16], ['o', -3, -14], ['O', -1, -14], ['O', 1, -14], ['d', -2, -13], ['s', 0, -13], ['d', 2, -13]]
        .forEach(([c, dx, dy]) => { ctx.fillStyle = col[c]; ctx.fillRect(x + dx + (dy === -16 && Math.sin(o.t * 3.1) > 0.35 ? 1 : 0), GROUND + dy, 2, 1); });
    }
  }

  // Ember's frame follows how they are really moving: a standing pose never travels (capture/slide-check.js says why).
  function emberFrame(e, t) {
    const S = G.spr.ember;
    if (e.speed > 6) return (e.low ? S.sneak : S.walk)[Math.floor(Math.abs(e.anim)) % 4];
    if (e.pose === 'sleep') return Math.floor(t * 0.9) % 2 ? S.sleep2 : S.sleep;
    return S[e.pose] || (Math.floor(t * 1.6) % 2 ? S.idle2 : S.idle);
  }
  // Move them toward `to` at no more than v, and remember how fast they really went.
  function emberTo(e, to, v, dt) {
    const s = clamp(to - e.x, -v * dt, v * dt);
    e.x += s; e.speed = Math.abs(s) / Math.max(dt, 0.001); e.anim += s * 0.12;
    return s;
  }
  const oruFrame = (g, t) => {
    const S = G.spr.oru;
    if (g.pose) return S[g.pose];
    if (Math.abs(g.vx) > 1) return S.walk[Math.floor(Math.abs(g.anim)) % 4];
    return Math.floor(t * 1.6) % 2 ? S.idle2 : S.idle;
  };

  // Light lifting off something that was never quite there.
  function motes(ctx, x, y, age, seed, col = '#ffd27a') {
    if (age <= 0 || age >= 1) return;
    for (let i = 0; i < 22; i++) {
      ctx.globalAlpha = Math.sin(age * Math.PI); ctx.fillStyle = i % 3 ? col : '#fff6dc';
      ctx.fillRect(R(x - 12 + hash(seed + i) * 24 - age * 20 * hash(i * 3 + seed)), R(y - hash(seed + i * 5) * 18 - age * 30 * hash(i + seed)), 1, 2);
    }
    ctx.globalAlpha = 1;
  }
  // The one warm star, where chapter 2 left it.
  function star(ctx, x, y, a = 1) {
    G.world.glow(ctx, x, y, 6, '#ffd27a', 0.22 * a);
    ctx.globalAlpha = a; ctx.fillStyle = '#ffd27a'; ctx.fillRect(x - 2, y, 5, 1); ctx.fillRect(x, y - 2, 1, 5); ctx.fillStyle = '#fff6dc'; ctx.fillRect(x, y, 1, 1); ctx.globalAlpha = 1;
  }
  const light = (ctx, r, a) => { if (a <= 0) return; ctx.globalAlpha = clamp(a, 0, 1); ctx.fillStyle = '#fff6dc'; ctx.beginPath(); ctx.arc(160, 52, Math.max(1, r), 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1; };

  G.ch3 = { GROUND, WORLD, AT, PRINTS, solids, grey, dusk, back, front, emberFrame, emberTo, oruFrame, motes, star, light, loops: 0, hash };
})();
