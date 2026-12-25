// Chapter 2: the hunt. The cord has gone and they come after him, the child who fed him always in front, every one of them running the same
// way. Behind them the fire has been given more light than it can hold. Three stages, each worse: the huts, where people come out of every
// door he passes; the ruins, where the road has gone in places and the towers come down; and then the road itself.
// The fire has had everything that was theirs: they are all one ash now, whoever they were. The elder, who let him go, is not with them.
// Being caught costs him light and a stumble. Falling in a gap costs the same. Neither ever starts him again.
(function () {
  const G = (window.G = window.G || {});
  G.scenes = G.scenes || {};
  const { clamp, hash } = G.fx, C2 = G.ch2;
  const GROUND = 144, RUN = 98, RUINS = 1300, CRACKS = 2840, BREAK = 3060, WORLD = 3500;
  const sfx = (n, a) => G.audio && G.audio.sfx(n, a);
  const solids = [
    [420, 22, 10], [760, 24, 12], [1080, 30, 14],                              // the huts' things, left in the road
    [1600, 26, 12], [1920, 28, 16], [2300, 24, 14], [2700, 26, 10],            // what has come down already
  ].map(([x, w, h]) => ({ x, y: GROUND - h, w, h }));
  const PITS = [[1420, 1452], [1760, 1798], [2080, 2116], [2500, 2542]];
  const HUTS = [[190, 1, '#8a7a60', 'keeper'], [350, 0.85, '#7a8a6a', 'kidB'], [560, 1.1, '#9a7a58', 'mender'], [690, 0.9, '#8a8a78', 'keeper'], [900, 1, '#8a7a60', 'kidC'], [1000, 1.1, '#7a8a6a', 'keeper'], [1190, 1, '#9a7a58', 'mender']];
  const TOPPLE = [1360, 1700, 2030, 2400, 2660, 2880];                          // where he is when each tower goes

  let g, kid, pack, t, cam, flags, shake, flash, fallAt, topple, chunks, wall;

  const pitAt = (x) => PITS.find(([a, b]) => x > a && x < b);
  const groundAt = (x) => (pitAt(x) || (flags.broke && x > BREAK - 70) ? 999 : GROUND);
  // The pack never stumbles: how high anyone is carried over whatever is at x.
  const arc = (x) => {
    let y = 0;
    const over = (c, half, h) => { const u = (x - c) / half; if (Math.abs(u) < 1) y = Math.max(y, h * (1 - u * u)); };
    solids.forEach((s) => over(s.x + s.w / 2, s.w / 2 + 20, s.h + 10)); PITS.forEach(([a, b]) => over((a + b) / 2, (b - a) / 2 + 10, 22));
    return y;
  };

  const scene = {
    enter() {
      C2.light.need(); G.wearOru(0);
      g = { x: 70, y: GROUND, vx: 0, vy: 0, dir: 1, anim: 0, onGround: true, stumble: 0, boost: 1.2, grace: 1.5 };
      kid = { x: -40, y: GROUND, kind: 'kid', v: 0, grab: 0 };
      pack = [['kidB', 26], ['mender', 44], ['keeper', 66]].map(([kind, off]) => ({ kind, off, x: -40 - off }));
      t = 0; cam = 0; flags = { door: {} }; shake = 0; flash = 0; fallAt = {}; topple = 0; chunks = []; wall = G.nudge.wall(0.5, 1); // sooner than elsewhere: there is no time here
      G.spr2.ready(HUTS.map((h) => h[3]).concat('kid', 'kidB', 'mender', 'keeper'), ['idle', 'run', 'grab'], 2);
      G.dbg = G.dbg || {}; G.dbg.kid = () => kid; G.dbg.oru = () => g; G.dbg.flags = () => flags; G.dbg.cs = () => null;
      const x = +new URLSearchParams(location.search).get('x');
      if (x && G.scenes[new URLSearchParams(location.search).get('scene')] === this) { g.x = x; kid.x = x - 110; pack.forEach((f) => { f.x = kid.x - f.off; }); topple = TOPPLE.filter((a) => a < x).length; }
    },

    // 0 at the start, 1 when the road goes
    dire() { return clamp((g.x - 300) / (BREAK - 300), 0, 1); },

    update(dt) {
      t += dt;
      const I = G.input, d = this.dire();
      if (G.audio) G.audio.intensity = d;
      shake = Math.max(0, shake - dt * 0.9); flash = Math.max(0, flash - dt * 2.5);
      this.updateOru(dt, I);
      this.updatePack(dt);

      HUTS.forEach(([hx, , , kind], i) => { if (!flags.door[i] && g.x > hx - 6) { flags.door[i] = true; pack.push({ kind, off: 34 + pack.length * 17, x: hx, out: 0.5 }); sfx('thud'); } });
      if (topple < TOPPLE.length && g.x > TOPPLE[topple]) { topple++; flags.topple = t; shake = 0.7; sfx('boom'); }
      if (g.x > RUINS && Math.floor(t / 2.6) !== Math.floor((t - dt) / 2.6)) { shake = Math.max(shake, 0.25 + d * 0.4); sfx('thud'); } // it does not stop shaking now
      if (!flags.broke && g.x > BREAK) this.break_();
      if (flags.broke) {
        chunks.forEach((c) => { c.vy += 190 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.r += c.vr * dt; });
        if (t - flags.brokeAt > 1.7 && !flags.out) { flags.out = true; G.go('below', true); }
      }
      if (!flags.broke) cam = clamp(g.x - 172, 0, WORLD - G.W);
    },

    break_() {
      flags.broke = true; flags.brokeAt = t; shake = 1.4; flash = 0.4; g.vy = -70; sfx('boom'); sfx('fall');
      G.audio && G.audio.scene('hush');
      for (let i = 0; i < 26; i++) chunks.push({ x: BREAK - 70 + i * 13, y: GROUND + 2 + hash(i) * 8, vx: (hash(i + 2) - 0.5) * 30, vy: -40 * hash(i + 5) + 60 * Math.abs(i - 8) / 18 * -1, r: 0, vr: (hash(i + 9) - 0.5) * 5, w: 8 + hash(i + 4) * 9 });
    },

    updateOru(dt, I) {
      g.stumble = Math.max(0, g.stumble - dt); g.boost = Math.max(0, g.boost - dt); g.grace = Math.max(0, g.grace - dt);
      const free = g.stumble <= 0 && !flags.broke, move = free ? (I.right ? 1 : 0) - (I.left ? 1 : 0) : 0, pit = pitAt(g.x);
      g.vx = flags.broke ? 26 : move * (g.boost > 0 && move > 0 ? RUN + 26 : RUN);
      if (move) { g.dir = move; g.anim += dt * 11; }
      if (free && I.jumpPressed && g.onGround) { g.vy = -195; sfx('jump'); }
      if (pit && g.y > GROUND + 3) { g.vx = 0; g.x = clamp(g.x, pit[0] + 5, pit[1] - 5); }
      G.phys(g, dt, solids, groundAt(g.x)); wall.tick(dt, g, solids, free ? move : null);
      g.x = clamp(g.x, 8, WORLD - 8);
      if (pit && g.y > GROUND + 44) { this.hurt(5); flags.fell = (flags.fell || 0) + 1; g.x = pit[1] + 8; g.y = GROUND; g.vy = -150; g.boost = 0.8; } // hauled out on the far side
    },

    hurt(n) { C2.light.lose(n); flags.hurt = (flags.hurt || 0) + 1; flags.hurtAt = t; g.grace = 2.4; shake = Math.max(shake, 0.5); sfx('hit'); },

    updatePack(dt) {
      const gap = g.x - kid.x, was = kid.x;
      kid.grab = Math.max(0, kid.grab - dt);
      // As near as makes no difference while he runs; on him if he stops.
      const v = kid.grab > 0 ? 0 : clamp(88 + (gap - 86) * 0.4, 60, 190);
      kid.x += v * dt;
      const edge = flags.broke ? BREAK - 82 : 1e9;
      kid.x = Math.min(kid.x, edge, g.x - 6);
      if (gap < 17 && g.grace <= 0 && !flags.broke && kid.grab <= 0) { this.hurt(5); g.stumble = 0.45; g.boost = 1.6; kid.grab = 0.9; sfx('hiss'); }
      kid.v = (kid.x - was) / Math.max(dt, 0.001); kid.y = GROUND - arc(kid.x);
      for (const f of pack) {
        if (f.out > 0) { f.out -= dt; f.v = 0; f.y = GROUND; continue; }       // a moment in the doorway, looking at him
        const to = Math.min(kid.x - f.off, edge - f.off * 0.6), step = clamp(to - f.x, -40 * dt, 150 * dt);
        f.x += step; f.v = step / Math.max(dt, 0.001); f.y = GROUND - arc(f.x);
      }
    },

    // ---- drawing --------------------------------------------------------------
    frameOf(a) {
      const S = G.spr2.get(a.kind);
      if (a.grab > 0) return S.grab;
      if (a.y < GROUND - 1) return S.run1;
      return Math.abs(a.v) > 8 ? S.run[Math.floor(t * 11) % 4] : S.idle; // one clock for all of them: they run in step
    },
    oruFrame() {
      const S = G.spr.oru;
      if (g.stumble > 0) return S.crouch;
      if (!g.onGround) return S.jump;
      if (wall.stage) return S.point;
      return Math.abs(g.vx) > 1 ? S.walk[Math.floor(g.anim) % 4] : S.idle;
    },

    draw(ctx) {
      const W = G.world, d = this.dire(), ruin = clamp((g.x - RUINS + 200) / 500, 0, 1);
      const pal = W.mixPal(W.dusk, W.storm, ruin * 0.4);
      if (shake > 0) ctx.translate(Math.round((Math.random() - 0.5) * 6 * shake), Math.round((Math.random() - 0.5) * 6 * shake));
      ctx.fillStyle = '#04030a'; ctx.fillRect(-6, -6, G.W + 12, G.H + 12);
      W.draw(ctx, cam, pal, GROUND, { t, sun: false, birds: false, flowers: false, erupt: ruin });
      // the towers go one after another, the nearest one standing each time
      C2.towers(ctx, cam, pal, GROUND, 1, (i) => this.fallen(i));
      this.drawFireBehind(ctx, d);
      C2.road(ctx, cam, GROUND, 0, WORLD, flags.broke ? PITS.concat([[BREAK - 70, BREAK + 260]]) : PITS);
      HUTS.forEach(([hx, k, col], i) => C2.hut(ctx, Math.round(hx - cam), GROUND, k, col, i, flags.door[i]));
      this.drawCracks(ctx);
      W.drawSolids(ctx, solids, cam, pal);
      C2.ash(ctx, t, 0.25 * d + 0.75 * ruin);

      // night, except round him and the fire
      const ox = g.x - cam, k = C2.light.k(), gr = ctx.createRadialGradient(ox, g.y - 14, 10, ox, g.y - 14, 90 + 90 * k);
      gr.addColorStop(0, 'rgba(6,3,12,0)'); gr.addColorStop(1, `rgba(6,3,12,${0.62 - ruin * 0.14})`);
      ctx.fillStyle = gr; ctx.fillRect(-6, -6, G.W + 12, G.H + 12);

      [...pack].reverse().concat(kid).forEach((a) => {
        if (a.x - cam < -20 || a.x - cam > G.W + 20) return;
        W.shadow(ctx, a.x - cam, GROUND + 1, 9);
        C2.person(ctx, this.frameOf(a), a.x - cam, a.y + 1, 1, t, 0, 2);
      });
      if (g.y <= GROUND + 2) W.shadow(ctx, ox, GROUND + 1, 11);
      C2.cord(ctx, ox, g.y, g.dir, t, true);
      G.drawSpr(ctx, this.oruFrame(), ox, g.y + 1, g.dir);
      C2.aura(ctx, ox, g.y - 14, t, 1);
      if (wall.stage >= 2 || (flags.fell >= 2 && g.onGround && PITS.some(([a]) => a - g.x > 0 && a - g.x < 90))) G.nudge.mark(ctx, ox, g.y - 50, '^', t); // twice down a gap: shown before the next
      if (flags.hurtAt !== undefined) { // what they get hold of comes off him as light
        const u = (t - flags.hurtAt) / 0.9;
        if (u < 1) for (let i = 0; i < 16; i++) { ctx.globalAlpha = 1 - u; ctx.fillStyle = i % 3 ? '#ffd27a' : '#fff6dc'; ctx.fillRect(Math.round(ox - u * (30 + hash(i) * 60)), Math.round(g.y - 16 + (hash(i + 4) - 0.5) * 40 * u), 2, 2); }
        ctx.globalAlpha = 1;
      }
      for (const c of chunks) { ctx.save(); ctx.translate(Math.round(c.x - cam), Math.round(c.y)); ctx.rotate(c.r); ctx.fillStyle = '#4a4656'; ctx.fillRect(-c.w / 2, -3, c.w, 7); ctx.fillStyle = '#5a5666'; ctx.fillRect(-c.w / 2, -3, c.w, 1); ctx.restore(); }
      if (flags.broke) { ctx.fillStyle = `rgba(4,3,10,${clamp((t - flags.brokeAt - 0.7) / 0.8, 0, 1)})`; ctx.fillRect(-6, -6, G.W + 12, G.H + 12); }
      if (flash > 0) { ctx.fillStyle = `rgba(255,220,170,${flash})`; ctx.fillRect(-6, -6, G.W + 12, G.H + 12); }
    },

    // A tower starts to go when he passes its mark: whichever stands ahead of him then, on screen.
    fallen(i) {
      if (flags.topple !== undefined && flags.topple !== flags.toppled) { flags.pick = true; flags.toppled = flags.topple; }
      const x = i * 96 + hash(i * 7) * 50 - cam * 0.55;
      if (flags.pick && fallAt[i] === undefined && x > 170 && x < 300) { fallAt[i] = t; flags.pick = false; }
      return fallAt[i] === undefined ? 0 : clamp((t - fallAt[i]) / 1.5, 0, 1);
    },

    // The fire, always there at the edge of the world behind him, and bigger the further he gets.
    drawFireBehind(ctx, d) {
      const x = 20 - cam * 0.006, r = 46 + d * 90;
      [[1.5, 0.05], [1.1, 0.07], [0.75, 0.1], [0.45, 0.14]].forEach(([m, a]) => { ctx.globalAlpha = a + d * 0.04; G.world.ellFill(ctx, x, GROUND - 20 - d * 30, Math.round(r * m * 1.2), Math.round(r * m), '#ff8a2a'); });
      ctx.globalAlpha = 1;
      ctx.save(); ctx.beginPath(); ctx.rect(-6, -6, G.W + 12, GROUND + 6); ctx.clip();
      C2.flame(ctx, x, GROUND + 8, t, 3 + d * 4.5, 6);
      ctx.restore();
    },

    drawCracks(ctx) {
      const k = clamp((g.x - CRACKS) / (BREAK - CRACKS), 0, 1);
      if (k <= 0 || flags.broke) return;
      for (let i = 0; i < 16; i++) {
        let x = BREAK - 110 + i * 20 - cam, y = GROUND + 1;
        ctx.fillStyle = i % 3 ? '#07040e' : '#ff7a2a';                             // some of them are lit from below
        for (let j = 0; j < 14 * k; j++) { ctx.fillRect(Math.round(x), y, 2, 2); x += (hash(i * 9 + j) - 0.5) * 5; y += 2; }
      }
    },
  };
  G.scenes.hunt = scene;
})();
