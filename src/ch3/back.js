// Chapter 3: he turned round. Walking left is walking back: the colour comes back, the rain goes up, the paw prints return one at a
// time, the mountain draws its smoke in, the snake slides away. Ember's moments pass the other way, and none can be touched or held.
(function () {
  const G = (window.G = window.G || {});
  G.scenes = G.scenes || {};
  const { clamp } = G.fx, L = G.ch3, { GROUND, AT } = L;
  const sfx = (n, a) => G.audio && G.audio.sfx(n, a);
  let g, cam, t, seen, prints, moments, snake, way, wall;

  // Each moment waits until he is near enough to see it, plays backward, and is light before he gets there.
  // from/to: where Ember goes while it plays (backward: they face the way they came from, or were going).
  const MOMENTS = [
    { from: 840, to: 700, v: 120, dir: 1, pose: 'flinch' },           // bolting, unbolted
    { from: AT.fire - 34, to: AT.fire - 120, v: 26, dir: 1, pose: 'sleep', hold: 1.6 }, // curled at the fire, and creeping back out into the dark
    { from: AT.rock, to: AT.rock, v: 0, dir: -1, pose: 'wary', y: GROUND - 10 },          // on their rock, before they knew him
  ];

  function play(m, dt) {
    if (m.done) return;
    if (!m.on) { if (g.x - m.from > 120) return; m.on = true; sfx('photon', 6); }
    m.t += dt;
    if (m.gone === undefined) {
      if (m.t > (m.hold || 0.4)) L.emberTo(m.em, m.to, m.v, dt);
      if (g.x - m.em.x < 36 || m.t > 9) m.gone = 0;
    } else { m.em.speed = 0; m.gone += dt / 1.1; if (m.gone >= 1) m.done = true; }
  }

  // A live one, painted like the other animals: a tapered body in an S that travels, diamonds down its back, a pale belly, a flat head
  // held up with one eye, and a forked tongue that flicks.
  let frames;
  function snakeFrames() {
    if (frames) return frames;
    const { Painter, ramp, OUTLINE } = G.art;
    const skin = ramp('#6f9a3c', { hi: 0.4 }), belly = '#e0d8a0', mark = '#33491f';
    frames = [0, 1, 2, 3].map((f) => {
      const p = new Painter(60, 18), phase = (f / 4) * Math.PI * 2;
      const at = (i) => [3 + i, 11 + Math.sin(i * 0.24 - phase) * 2.6 * Math.min(1, (44 - i) / 12) - Math.max(0, i - 36) * 0.5];
      p.part((q) => { for (let i = 0; i < 44; i++) { const [x0, y0] = at(i), [x1, y1] = at(i + 1); q.cap(x0, y0, x1, y1, 0.6 + Math.min(1, i / 18) * 2, skin); } });
      for (let i = 8; i < 40; i += 6) { const [x, y] = at(i); [[0, -2], [-1, -1], [0, -1], [1, -1], [0, 0]].forEach(([dx, dy]) => p.over(x + dx, y + dy, mark)); }
      for (let i = 10; i < 45; i++) { const [x, y] = at(i); p.over(x, y + 2, belly); }
      const [hx, hy] = at(45);
      p.part((q) => { q.ell(hx + 2, hy - 0.5, 4.2, 2.8, skin); q.ell(hx + 5, hy, 2.6, 1.8, skin); });
      p.px(hx + 3, hy - 1.5, '#ffe36a'); p.px(hx + 4, hy - 1.5, OUTLINE); p.line(hx + 2, hy + 1.6, hx + 7, hy + 1, belly);
      if (f < 2) { p.line(hx + 8, hy + 0.5, hx + 10, hy + 0.5, '#d8384a'); p.px(hx + 11, hy - 0.5, '#d8384a'); p.px(hx + 11, hy + 1.5, '#d8384a'); }
      return p.outlined(OUTLINE).bake();
    });
    return frames;
  }

  G.scenes.back = {
    enter() {
      G.wearOru(2);
      g = { x: AT.end - 20, y: GROUND, vx: 0, vy: 0, dir: -1, anim: 0, onGround: true, pose: null };
      cam = g.x - 190; t = 0; seen = g.x; prints = L.PRINTS.map(() => false); snake = 0; way = G.nudge.make(4, 8); wall = G.nudge.wall();
      moments = MOMENTS.map((m) => ({ ...m, t: 0, em: { x: m.from, y: m.y || GROUND, dir: m.dir, pose: m.pose, speed: 0, anim: 0 } }));
      G.dbg = G.dbg || {}; G.dbg.oru = () => g; G.dbg.moments = () => moments; G.dbg.ember = () => null;
      const x = +new URLSearchParams(location.search).get('x');
      if (x) { g.x = seen = x; cam = x - 190; }
    },
    update(dt) {
      t += dt;
      const I = G.input, move = (I.right ? 1 : 0) - (I.left ? 1 : 0);
      g.vx = move * 70; if (move) { g.dir = move; g.anim += dt * 8; }
      if (I.jumpPressed && g.onGround) { g.vy = -190; sfx('jump'); }
      G.phys(g, dt, L.solids, GROUND); wall.tick(dt, g, L.solids, move);
      g.pose = wall.stage ? 'point' : null;
      way.tick(dt, move >= 0 && !moments.some((m) => m.on && !m.done && m.t < 4)); // stopping to watch is not being lost
      g.x = clamp(g.x, 6, seen + 30); // there is no going forward again
      seen = Math.min(seen, g.x);
      G.wearOru(g.x > 700 ? 2 : g.x > 300 ? 1 : 0); // the road comes off him
      L.PRINTS.forEach((px, i) => { if (!prints[i] && g.x < px + 8) { prints[i] = true; sfx('blip'); } });
      moments.forEach((m) => play(m, dt));
      if (g.x < AT.snake + 110) { if (!snake) sfx('hiss'); snake += dt; }
      if (g.x <= 8 && !this.out) { this.out = true; G.go('first'); }
      cam += (clamp(g.x - 190, -60, L.WORLD - G.W) - cam) * Math.min(1, dt * 3);
    },
    draw(ctx) {
      const u = clamp((g.x - AT.home) / 200, 0, 1), c = Math.round(cam);
      const o = { at: g.x, t, clock: 5000 - t, erupt: clamp((g.x - 560) / 260, 0, 1), prints, fire: g.x > 300 ? clamp((g.x - 300) / 200, 0, 1) : 0, home: u < 1 ? u : 1, tuft: g.x > 860 };
      const pal = L.back(ctx, c, o);
      if (snake > 0 && snake < 4) this.drawSnake(ctx, AT.snake - snake * 34 - c, 1 - clamp(snake - 3, 0, 1));
      moments.forEach((m, i) => {
        if (!m.on || m.done) return;
        const x = m.em.x - c, gone = m.gone || 0;
        G.world.glow(ctx, x, m.em.y - 10, 18, '#ffc04a', 0.22 * (1 - gone));
        ctx.globalAlpha = 0.7 * (1 - gone); G.drawSpr(ctx, L.emberFrame(m.em, t), x, m.em.y + 1, m.em.dir); ctx.globalAlpha = 1;
        L.motes(ctx, x, m.em.y, gone, i * 41);
      });
      G.world.shadow(ctx, g.x - c, g.y + 1, 11);
      G.drawSpr(ctx, L.oruFrame(g, t), g.x - c, g.y + 1, g.dir);
      if (way.stage) for (let i = 0; i < 4; i++) { // the way he came from: prints, one after another, lit
        const a = Math.max(0, Math.sin(t * 3 - i * 0.9)), x = Math.round(g.x - c) - 22 - i * 15;
        G.world.glow(ctx, x + 1, GROUND - 2, 6, '#ffc04a', 0.3 * a); ctx.globalAlpha = a; ctx.fillStyle = '#ffd27a'; ctx.fillRect(x, GROUND - 2, 3, 2); ctx.fillRect(x, GROUND - 4, 1, 1); ctx.fillRect(x + 2, GROUND - 4, 1, 1); ctx.globalAlpha = 1;
      }
      L.front(ctx, c, pal, o);
      if (way.stage >= 2) G.nudge.mark(ctx, g.x - c, g.y - 50, '<', t); else if (wall.stage >= 2) G.nudge.mark(ctx, g.x - c, g.y - 50, '^', t);
      const dark = 1 - clamp((g.x - 8) / 150, 0, 1); // past his own fire there is nothing yet
      if (dark > 0) { ctx.fillStyle = `rgba(4,3,10,${dark})`; ctx.fillRect(0, 0, G.W, G.H); G.drawSpr(ctx, L.oruFrame(g, t), g.x - c, g.y + 1, g.dir); }
    },
    // The snake, going back the way it came: head still toward the fire, sliding off tail first.
    drawSnake(ctx, x, a) {
      ctx.globalAlpha = a;
      G.drawSpr(ctx, snakeFrames()[Math.floor(t * 9) % 4], x + 24, GROUND + 2, 1);
      ctx.globalAlpha = 1;
    },
    exit() { this.out = false; },
  };
})();
