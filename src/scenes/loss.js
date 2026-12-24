// Scene 2: the cold, grey morning after. Follow Ember's tracks until they stop.
(function () {
  const G = (window.G = window.G || {});
  G.scenes = G.scenes || {};
  const { clamp } = G.fx;
  const GROUND = 144, WORLD = 560, END_X = 400;
  const solids = [{ x: 410, y: GROUND - 12, w: 34, h: 12 }];
  let g, cam, t, flags, beam;

  function say(key, text, dur) {
    if (flags[key]) return;
    flags[key] = true;
    G.caption(text, dur);
  }

  G.scenes.loss = {
    enter() {
      G.wearOru(1); // days on the road: dust, a torn hem
      g = { x: 50, y: GROUND, vx: 0, vy: 0, dir: 1, anim: 0, onGround: true };
      cam = 0; t = 0; flags = {}; beam = 0;
    },
    update(dt) {
      t += dt;
      const I = G.input;
      const frozen = g.x >= END_X;
      const move = frozen ? 0 : (I.right ? 1 : 0) - (I.left ? 1 : 0);
      g.vx = move * 55;
      if (move) { g.dir = move; g.anim += dt * 6; }
      G.phys(g, dt, solids, GROUND);
      g.x = clamp(g.x, 8, END_X);
      cam = clamp(g.x - 130, 0, WORLD - G.W);

      if (frozen) {
        flags.endT = (flags.endT || 0) + dt;
        // a long quiet beat with only the fur and the one star before anything arrives
        if (flags.endT > 9.5) beam = clamp(beam + dt * 0.3, 0, 1);
        if (flags.endT > 14 && !flags.out) { flags.out = true; G.go('travelers'); }
      }
    },
    // Ember's tuft of fur, hand-pixelled so it reads as hair and not a block: ragged top, three oranges, a dark stripe,
    // and the loose strands flutter in the wind. Only this is saturated against the grey world.
    drawTuft(ctx, x, y) {
      const rows = ['...o..o..', '.oOhoOo.o', 'oOOohOoOo', 'odOdsoOd.', '..dod.d..'];
      const col = G.spr.look.tuft; // Ember's coat: orange by default, and whatever the chosen look is otherwise
      const sway = Math.sin(t * 3.1) > 0.35 ? 1 : 0;
      const px = [];
      rows.forEach((row, ry) => [...row].forEach((ch, rx) => {
        if (ch === '.') return;
        px.push([x + rx + (ry === 0 ? sway : 0), y + ry, col[ch]]); // the stray hairs on top move; the clump stays put
      }));
      G.world.glow(ctx, x + 4, y + 2, 8, col.g, 0.22);
      ctx.fillStyle = '#1c0f1e';
      px.forEach(([px_, py]) => { ctx.fillRect(px_ - 1, py, 3, 1); ctx.fillRect(px_, py - 1, 1, 3); });
      px.forEach(([px_, py, c]) => { ctx.fillStyle = c; ctx.fillRect(px_, py, 1, 1); });
    },
    draw(ctx) {
      const pal = G.world.storm;
      G.world.draw(ctx, cam, pal, GROUND, { sun: false, t, flowers: false, erupt: 0.7 }); // the mountain is still burning behind them
      G.world.drawSolids(ctx, solids, cam, pal);
      // paw prints fading toward the end
      for (let i = 0; i < 10; i++) {
        const x = 110 + i * 29 - cam;
        ctx.globalAlpha = Math.max(0.15, 1 - i * 0.09);
        ctx.fillStyle = '#2a2a33';
        ctx.fillRect(x, GROUND - 2, 3, 2);
        ctx.fillRect(x, GROUND - 4, 1, 1);
        ctx.fillRect(x + 2, GROUND - 4, 1, 1);
        ctx.globalAlpha = 1;
      }

      const S = G.spr.oru;
      const gf = g.x >= END_X ? ((flags.endT || 0) > 2 ? S.point : S.slump) : Math.abs(g.vx) > 1 ? S.walk[Math.floor(g.anim) % 4] : S.slump;
      G.drawSpr(ctx, gf, g.x - cam, g.y + 1, g.dir);

      G.world.fore(ctx, cam, pal, GROUND, t);
      G.world.rain(ctx, t, 0.5);
      G.fx.desaturate(ctx, 0.85);
      ctx.fillStyle = 'rgba(10,14,30,0.25)';
      ctx.fillRect(0, 0, G.W, G.H);

      // their fur: drawn after the world loses its colour, so it is the only saturated thing left
      this.drawTuft(ctx, Math.round(424 - cam), GROUND - 17);

      // one faint star in the grey daylight: he looks up at the place the fire taught him to look
      if ((flags.endT || 0) > 1.5) {
        ctx.globalAlpha = clamp(((flags.endT || 0) - 1.5) / 3, 0, 1) * 0.8;
        ctx.fillStyle = '#e8eefc';
        ctx.fillRect(112, 40, 1, 1); ctx.fillRect(111, 40, 3, 1); ctx.fillRect(112, 39, 1, 3);
        ctx.globalAlpha = 1;
      }

      if (beam > 0) {
        const x = 440 - cam;
        ctx.fillStyle = `rgba(190,235,255,${beam * 0.5})`;
        ctx.beginPath();
        ctx.moveTo(x - 4, 0); ctx.lineTo(x + 4, 0);
        ctx.lineTo(x + 24, GROUND); ctx.lineTo(x - 24, GROUND);
        ctx.fill();
        ctx.fillStyle = `rgba(255,255,255,${beam * 0.4})`;
        ctx.fillRect(x - 2, 0, 4, GROUND);
      }
    },
  };
})();
