// Chapter 3: he turned round. Walking left is walking back: the colour comes back, the rain goes up, the paw prints return one at a
// time, the mountain draws its smoke in, the snake slides away. Ember's moments pass the other way, and none can be touched or held.
(function () {
  const G = (window.G = window.G || {});
  G.scenes = G.scenes || {};
  const { clamp } = G.fx, L = G.ch3, { GROUND, AT } = L;
  const sfx = (n, a) => G.audio && G.audio.sfx(n, a);
  let g, cam, t, seen, prints, moments, snake;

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

  G.scenes.back = {
    enter() {
      G.wearOru(2);
      g = { x: AT.end - 20, y: GROUND, vx: 0, vy: 0, dir: -1, anim: 0, onGround: true, pose: null };
      cam = g.x - 190; t = 0; seen = g.x; prints = L.PRINTS.map(() => false); snake = 0;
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
      G.phys(g, dt, L.solids, GROUND);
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
      L.front(ctx, c, pal, o);
      const dark = 1 - clamp((g.x - 8) / 150, 0, 1); // past his own fire there is nothing yet
      if (dark > 0) { ctx.fillStyle = `rgba(4,3,10,${dark})`; ctx.fillRect(0, 0, G.W, G.H); G.drawSpr(ctx, L.oruFrame(g, t), g.x - c, g.y + 1, g.dir); }
    },
    // The snake, going back the way it came.
    drawSnake(ctx, x, a) {
      ctx.globalAlpha = a;
      for (let i = 0; i < 40; i++) {
        const y = GROUND - 3 + Math.round(Math.sin(i * 0.3 - t * 9) * 1.6);
        ctx.fillStyle = '#0c100a'; ctx.fillRect(Math.round(x + i), y - 1, 1, 5);
        ctx.fillStyle = i % 9 > 2 && i % 9 < 6 ? '#3a5a2a' : '#7aa24a'; ctx.fillRect(Math.round(x + i), y, 1, 3);
      }
      ctx.globalAlpha = 1;
    },
    exit() { this.out = false; },
  };
})();
