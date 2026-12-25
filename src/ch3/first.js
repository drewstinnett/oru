// Chapter 3: no ground. Only dark, and one small curled creature made of light. It cannot be caught: walk at it and it is as far off as
// before, reach for it and it is further. Turn your back and it follows, gaining; stand, and he sits, and it comes in as Ember did at
// the campfire, in stops and starts.
(function () {
  const G = (window.G = window.G || {});
  G.scenes = G.scenes || {};
  const { clamp, hash } = G.fx, L = G.ch3, C2 = G.ch2, R = Math.round;
  const sfx = (n, a) => G.audio && G.audio.sfx(n, a);
  // There is nothing to measure him against, so he stays in the middle and everything else moves: the light, the motes, his footfalls.
  const Y = 112, CX = 160, KEEP = 96, FAR = 130, NEAR = 20, HINT = 12, WALK = 50, FOLLOW = 64, COME = 70;
  const E = { open: 6, morning: 10.5 };
  let g, lamp, t, flags, steps, gold;

  // Ember as they will be, but still only light: whatever they look like, painted gold.
  function golden(frame, x, y, dir, a, tint) {
    gold = gold || document.createElement('canvas');
    gold.width = 80; gold.height = 60;
    const c = gold.getContext('2d');
    c.imageSmoothingEnabled = false;
    G.drawSpr(c, frame, 40, 50, dir);
    c.globalCompositeOperation = 'source-atop'; c.globalAlpha = tint; c.fillStyle = '#ffd27a'; c.fillRect(0, 0, 80, 60);
    return (ctx) => { ctx.globalAlpha = a; ctx.drawImage(gold, R(x) - 40, R(y) - 50); ctx.globalAlpha = 1; };
  }
  const sideOf = () => (lamp.x >= g.x ? 1 : -1);

  G.scenes.first = {
    enter() {
      G.wearOru(0);
      g = { x: CX, dir: -1, vx: 0, anim: 0, pose: null };
      lamp = { x: CX - 90, y: Y - 8, cyc: 0, blink: 0, speed: 0, anim: 0, dir: 1, pose: 'sleep' };
      t = 0; steps = []; flags = { still: 0, facing: 0, scroll: 0, foot: 0 };
      G.dbg = G.dbg || {}; G.dbg.oru = () => g; G.dbg.lamp = () => lamp; G.dbg.flags = () => flags; G.dbg.ember = () => null;
      G.audio && G.audio.scene('hush');
    },
    update(dt) {
      t += dt;
      steps.forEach((s) => { s.age += dt; s.x -= g.vx * dt; });
      steps = steps.filter((s) => s.age < 1.2);
      if (flags.found !== undefined) { this.updateEnd(dt); return; }
      const I = G.input, move = (I.right ? 1 : 0) - (I.left ? 1 : 0);
      g.vx = move * WALK;
      if (move) { g.dir = move; g.anim += dt * 7; flags.still = 0; this.footfall(dt); } else flags.still += dt;
      flags.scroll += g.vx * dt;
      const side = sideOf(), away = g.dir !== side;
      let d = Math.abs(lamp.x - g.x), world = 0, facing = -side; // world: how fast it really moves over the ground that is not there
      lamp.blink = Math.max(0, lamp.blink - dt);
      if (I.actPressed && !away) { lamp.blink = 1; d = Math.min(FAR, d + 40); flags.reachT = 0.8; sfx('blip'); }
      flags.reachT = Math.max(0, (flags.reachT || 0) - dt);
      const sitting = !move && away && flags.still > 0.8 && lamp.blink <= 0;
      g.pose = flags.reachT ? 'point' : sitting ? 'sit' : null;
      if (move && !away) { // walking at it: it keeps its distance, going backward
        if (d < KEEP + 40) { world = WALK; facing = -side; } else d -= WALK * dt;
      } else if (move && lamp.blink <= 0) { // turned away: it comes after him, a little faster than he goes
        d -= (FOLLOW - WALK) * dt; world = FOLLOW;
      } else if (sitting) { // still: in stops and starts, and closer each time
        lamp.cyc += dt;
        if (G.trust.striding(lamp.cyc)) { d -= COME * dt; world = COME; if (lamp.cyc % 2.2 < dt) sfx('photon', clamp(R(12 - d / 12), 0, 12)); }
      }
      if (!sitting) lamp.cyc = 0;
      if (away) flags.coming = true; else { flags.facing += dt; if (move) flags.coming = false; }
      lamp.x = g.x + side * Math.max(NEAR, d);
      lamp.dir = facing; lamp.speed = world; lamp.anim += world * dt * 0.12;
      lamp.pose = flags.coming ? 'sit' : 'sleep';
      if (away && d <= NEAR) { flags.found = t; lamp.speed = 0; sfx('purr'); G.audio && G.audio.scene('camp'); }
    },
    // every other stride leaves a ring of light where he trod
    footfall(dt) {
      flags.foot += dt;
      if (flags.foot > 0.32) { flags.foot = 0; steps.push({ x: g.x, age: 0 }); }
    },
    updateEnd(dt) {
      const e = t - flags.found, to = g.x + sideOf() * 17;
      g.vx = 0; g.pose = 'sit';
      const was = lamp.x;
      lamp.x += clamp(to - lamp.x, -20 * dt, 20 * dt);
      lamp.speed = Math.abs(lamp.x - was) / Math.max(dt, 0.001); lamp.anim += lamp.speed * dt * 0.12; lamp.dir = -sideOf();
      lamp.pose = 'sleep'; lamp.y += (Y - lamp.y) * Math.min(1, dt * 2);
      if (e >= E.open && e - dt < E.open) sfx('chime');
      if (e >= E.morning && !flags.out) { flags.out = true; G.cut('morning'); }
    },
    draw(ctx) {
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, G.W, G.H);
      this.drawDark(ctx);
      const e = flags.found === undefined ? -1 : t - flags.found;
      const side = sideOf(), d = Math.abs(lamp.x - g.x), near = clamp(1 - (d - NEAR) / (FAR - NEAR), 0, 1);
      const real = e < 0 ? 0 : clamp((e - 1.5) / 2.5, 0, 1), dim = 1 - lamp.blink * 0.85; // the light becomes who it always was
      const ly = lamp.y + (e < 0 ? Math.sin(t * 1.7) * 1.5 : 0);
      G.world.glow(ctx, lamp.x, ly - 8, 20 + near * 8 + Math.sin(t * 2.2) * 2, '#ffc04a', (0.2 + near * 0.25) * dim);
      golden(L.emberFrame(lamp, t), lamp.x, ly + 2, lamp.dir, dim, (0.85 - near * 0.25) * (1 - real))(ctx);
      for (let i = 0; i < 8; i++) { // motes lifting off it
        const age = (t * 0.5 + hash(i * 3.7)) % 1;
        ctx.globalAlpha = (1 - age) * dim * (1 - real); ctx.fillStyle = '#ffd27a';
        ctx.fillRect(R(lamp.x - 14 + hash(i * 5.3) * 28), R(ly - 4 - age * 30), 1, 1);
      }
      ctx.globalAlpha = 1;
      G.world.glow(ctx, g.x, Y - 14, 14, '#ffc04a', 0.12);
      G.drawSpr(ctx, L.oruFrame(g, t), g.x, Y + 1, g.dir);
      // a while spent facing it: a small mark on the other side of him, the way the river and the look back were shown
      if (e < 0 && flags.facing > HINT && g.dir === side && Math.floor(t * 2.5) % 3 !== 0) C2.glyph(ctx, g.x - side * 14, Y - 44, side > 0 ? '<' : '>');
      if (e > E.open) { const u = (e - E.open) / (E.morning - E.open); G.world.glow(ctx, lamp.x, Y - 8, 20 + u * 130, '#ffc04a', 0.4); ctx.globalAlpha = clamp(u * u * 1.2, 0, 1); ctx.fillStyle = '#fff6dc'; ctx.fillRect(0, 0, G.W, G.H); ctx.globalAlpha = 1; }
    },
    // What says he is moving: the last stars and a slow drift of motes going by, and the rings his feet leave.
    drawDark(ctx) {
      const gone = clamp(t / 7, 0, 1), wrap = (v) => ((v % G.W) + G.W) % G.W;
      for (let i = 0; i < 60; i++) {
        if (hash(i * 5.7) < gone) continue;
        ctx.fillStyle = i % 4 ? '#e8eefc' : '#8a90c0'; ctx.fillRect(R(wrap(hash(i * 3.3) * G.W - flags.scroll * 0.2)), R(hash(i * 7.1) * 120), 1, 1);
      }
      for (let i = 0; i < 46; i++) { // nearer motes go by faster
        const depth = 0.4 + hash(i * 1.3), len = 1 + R(Math.abs(g.vx) / WALK * depth * 4);
        ctx.globalAlpha = 0.18 + depth * 0.25; ctx.fillStyle = i % 5 ? '#8a90c0' : '#ffd27a';
        ctx.fillRect(R(wrap(hash(i * 9.7) * G.W - flags.scroll * depth)), R(30 + hash(i * 2.9) * 140 + Math.sin(t * 0.8 + i) * 2), len, 1);
      }
      ctx.lineWidth = 1;
      for (const s of steps) { ctx.strokeStyle = `rgba(160,170,230,${0.6 * (1 - s.age / 1.2)})`; ctx.beginPath(); ctx.ellipse(R(s.x), Y + 2, 3 + s.age * 14, 1 + s.age * 3, 0, 0, Math.PI * 2); ctx.stroke(); }
      ctx.globalAlpha = 1;
      if (t < 5) for (let i = 0; i < 20; i++) { // and the ground, from under him
        const fall = Math.max(0, t - 0.4 - hash(i) * 2);
        ctx.globalAlpha = clamp(1 - fall / 2, 0, 1); ctx.fillStyle = i % 2 ? '#3f7a44' : '#5e3c3c'; ctx.fillRect(i * 16, R(Y + 2 + fall * fall * 40), 15, 8);
      }
      ctx.globalAlpha = 1;
    },
  };
})();
