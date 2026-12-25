// Chapter 3: no ground. Only dark, and one small curled light. It cannot be caught: walk at it and it is as far off as before, reach
// for it and it is further. He turns his back and stands still, and it comes in as Ember did at the campfire, in stops and starts.
(function () {
  const G = (window.G = window.G || {});
  G.scenes = G.scenes || {};
  const { clamp, hash } = G.fx, L = G.ch3, C2 = G.ch2, R = Math.round;
  const sfx = (n, a) => G.audio && G.audio.sfx(n, a);
  const Y = 112, KEEP = 96, NEAR = 20, HINT = 25;
  const E = { curl: 0, open: 6, morning: 10.5 };
  let g, lamp, t, flags;

  G.scenes.first = {
    enter() {
      G.wearOru(0);
      g = { x: 230, dir: -1, vx: 0, anim: 0, pose: null };
      lamp = { x: 70, y: 100, cyc: 0, blink: 0 };
      t = 0; flags = { still: 0, facing: 0 };
      G.dbg = G.dbg || {}; G.dbg.oru = () => g; G.dbg.lamp = () => lamp; G.dbg.flags = () => flags; G.dbg.ember = () => null;
      G.audio && G.audio.scene('hush');
    },
    update(dt) {
      t += dt;
      if (flags.found !== undefined) { this.updateEnd(dt); return; }
      const I = G.input, move = (I.right ? 1 : 0) - (I.left ? 1 : 0);
      g.vx = move * 50;
      const toward = move && move === (lamp.x >= g.x ? 1 : -1) && Math.abs(lamp.x - g.x) < KEEP + 40;
      if (move) { g.dir = move; g.anim += dt * 7; flags.still = 0; } else flags.still += dt;
      // Walking at it, it keeps its distance; and when it can go no further, neither does he, however long he walks.
      if (toward) { const s = clamp(lamp.x + move * 50 * dt, 18, 302) - lamp.x; lamp.x += s; g.x = clamp(g.x + s, 30, 290); }
      else g.x = clamp(g.x + g.vx * dt, 30, 290);
      const side = lamp.x >= g.x ? 1 : -1, d = Math.abs(lamp.x - g.x), away = g.dir !== side;
      lamp.blink = Math.max(0, lamp.blink - dt);
      if (I.actPressed && !away) { lamp.blink = 1; lamp.x = clamp(lamp.x + side * 50, 18, 302); g.pose = 'point'; flags.reachT = 0.8; sfx('blip'); }
      flags.reachT = Math.max(0, (flags.reachT || 0) - dt);
      const waiting = !move && away && lamp.blink <= 0;
      g.pose = flags.reachT ? 'point' : waiting && flags.still > 1.2 ? 'sit' : null;
      if (waiting && flags.still > 1.2) {
        lamp.cyc += dt;
        if (G.trust.striding(lamp.cyc)) { lamp.x += Math.sign(g.x - lamp.x) * 26 * dt; lamp.y += (Y - 8 - lamp.y) * dt; if (lamp.cyc % 2.2 < dt) sfx('photon', clamp(R(12 - d / 12), 0, 12)); }
        if (Math.abs(lamp.x - g.x) <= NEAR) { flags.found = t; sfx('purr'); G.audio && G.audio.scene('camp'); }
      } else { lamp.cyc = 0; flags.facing += dt; }
    },
    updateEnd(dt) {
      const e = t - flags.found, side = lamp.x >= g.x ? 1 : -1;
      lamp.x += (g.x + side * 17 - lamp.x) * Math.min(1, dt * 2); lamp.y += (Y - lamp.y) * Math.min(1, dt * 2);
      g.pose = 'sit';
      if (e >= E.open && e - dt < E.open) sfx('chime');
      if (e >= E.morning && !flags.out) { flags.out = true; G.cut('morning'); }
    },
    draw(ctx) {
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, G.W, G.H);
      const gone = clamp(t / 7, 0, 1);
      for (let i = 0; i < 60; i++) { // the last of the stars, going out
        if (hash(i * 5.7) < gone) continue;
        ctx.fillStyle = i % 4 ? '#e8eefc' : '#8a90c0'; ctx.fillRect(R(hash(i * 3.3) * G.W), R(hash(i * 7.1) * 120), 1, 1);
      }
      if (t < 5) for (let i = 0; i < 20; i++) { // and the ground, from under him
        const fall = Math.max(0, t - 0.4 - hash(i) * 2);
        ctx.globalAlpha = clamp(1 - fall / 2, 0, 1); ctx.fillStyle = i % 2 ? '#3f7a44' : '#5e3c3c'; ctx.fillRect(i * 16, R(Y + 2 + fall * fall * 40), 15, 8);
      }
      ctx.globalAlpha = 1;
      const e = flags.found === undefined ? -1 : t - flags.found;
      const side = lamp.x >= g.x ? 1 : -1, shape = e < 0 ? 0 : clamp((e - 1.5) / 2.5, 0, 1); // the light becomes who it always was
      const lx = lamp.x, ly = lamp.y + (e < 0 ? Math.sin(t * 1.7) * 1.5 : 0), dim = 1 - lamp.blink * 0.85;
      G.world.glow(ctx, lx, ly - 8, 20 + Math.sin(t * 2.2) * 2, '#ffc04a', 0.3 * dim);
      C2.CURL.forEach(([cx, cy], i) => {
        ctx.globalAlpha = dim * (1 - shape); ctx.fillStyle = i === 12 ? '#fffbe8' : '#ffd27a';
        ctx.fillRect(R(lx + (cx - 12) * 0.42 + Math.sin(t * 1.3 + i) * 0.6), R(ly - 8 + (cy - 16) * 0.42 + Math.cos(t * 1.1 + i) * 0.6), 2, 2);
      });
      ctx.globalAlpha = 1;
      G.world.glow(ctx, g.x, Y - 14, 14, '#ffc04a', 0.12);
      G.drawSpr(ctx, L.oruFrame(g, t), g.x, Y + 1, g.dir);
      if (shape > 0) { ctx.globalAlpha = shape; G.drawSpr(ctx, L.emberFrame({ speed: 0, anim: 0, pose: 'sleep' }, t), lx, Y + 2, -side); ctx.globalAlpha = 1; }
      // left long enough facing it, a small mark on the other side of him: the way the river and the look back were shown
      if (e < 0 && flags.facing > HINT && g.dir === side && Math.floor(t * 2.5) % 3 !== 0) C2.glyph(ctx, g.x - side * 14, Y - 44, side > 0 ? '<' : '>');
      if (e > E.open) { const u = (e - E.open) / (E.morning - E.open); G.world.glow(ctx, lx, Y - 8, 20 + u * 130, '#ffc04a', 0.4); ctx.globalAlpha = clamp(u * u * 1.2, 0, 1); ctx.fillStyle = '#fff6dc'; ctx.fillRect(0, 0, G.W, G.H); ctx.globalAlpha = 1; }
    },
  };
})();
