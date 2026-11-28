// Scene 1: the peaceful valley. Gronk meets the cub; a storm rolls in and the cub runs off.
(function () {
  const G = (window.G = window.G || {});
  G.scenes = G.scenes || {};
  const { clamp, hash } = G.fx;
  const GROUND = 144, WORLD = 1400;

  const solids = [
    { x: 244, y: GROUND - 10, w: 30, h: 10 },
    { x: 380, y: GROUND - 6, w: 20, h: 6 },
    { x: 560, y: GROUND - 20, w: 24, h: 20 },
    { x: 650, y: GROUND - 6, w: 18, h: 6 },
    { x: 668, y: GROUND - 14, w: 18, h: 14 },
    { x: 686, y: GROUND - 22, w: 20, h: 22 },
    { x: 840, y: GROUND - 20, w: 30, h: 20 },
  ];

  let g, cub, fly, hearts, flags, cam, t, stormT, flash, leaving;

  function say(key, text, dur) {
    if (flags[key]) return;
    flags[key] = true;
    G.caption(text, dur);
  }

  function burstHearts(x, y) {
    for (let i = 0; i < 5; i++) hearts.push({ x: x + (i - 2) * 5, y, vy: -18 - i * 3, life: 1.4 });
  }

  const scene = {
    enter() {
      g = { x: 60, y: GROUND, vx: 0, vy: 0, dir: 1, anim: 0, onGround: true };
      cub = { x: 258, y: GROUND - 10, vx: 0, vy: 0, dir: -1, state: 'sleep', t: 0, anim: 0, onGround: true };
      fly = { x: 0, y: 0, on: false };
      hearts = [];
      flags = {};
      cam = 0; t = 0; stormT = 0; flash = 0; leaving = 0;
      G.caption('ARROWS OR A/D TO WALK. SPACE TO JUMP.', 4);
    },

    update(dt) {
      t += dt;
      const I = G.input;
      const move = (I.right ? 1 : 0) - (I.left ? 1 : 0);
      if (!leaving || leaving < 1.5) g.vx = move * 70;
      else g.vx = 0;
      if (move) { g.dir = move; g.anim += dt * 9; }
      if (I.jumpPressed && g.onGround) g.vy = -190;
      G.phys(g, dt, solids, GROUND);
      g.x = clamp(g.x, 8, WORLD - 8);
      cam = clamp(g.x - 130, 0, WORLD - G.W);

      stormT = clamp((g.x - 860) / 180, 0, 1);
      flash = Math.max(0, flash - dt * 2);
      this.updateCub(dt);

      hearts.forEach((h) => { h.y += h.vy * dt; h.life -= dt; });
      hearts = hearts.filter((h) => h.life > 0);

      if (cub.state === 'run' && !leaving) leaving = 0.001;
      if (leaving) {
        leaving += dt;
        if (leaving > 5.5 && !flags.out) { flags.out = true; G.go('loss'); }
      }
    },

    updateCub(dt) {
      cub.t += dt;
      const dx = g.x - cub.x;
      if (cub.state === 'sleep') {
        if (Math.abs(dx) < 36) {
          cub.state = 'follow';
          burstHearts(cub.x, cub.y - 12);
          G.caption('THE CUB WAKES. IT SMELLS GRONK\'S MEAT.', 3.5);
          flags.met = t;
        }
        return;
      }
      if (flags.met && !flags.friends && t - flags.met > 3.6) {
        flags.friends = true;
        G.caption('GRONK AND THE CUB. FRIENDS.', 3);
        burstHearts(cub.x, cub.y - 12);
      }
      if (cub.state === 'follow') {
        const tx = g.x - g.dir * 20;
        cub.vx = clamp((tx - cub.x) * 3, -110, 110);
        if (Math.abs(dx) > 150) cub.x = g.x - g.dir * 40;
        if (g.x > 470 && !flags.fly) {
          flags.fly = true;
          fly = { x: g.x + 90, y: GROUND - 30, on: true, t0: t };
          cub.state = 'play';
          cub.pt = 0;
        }
        if (g.x > 1000 && !flags.run) {
          flags.run = true;
          cub.state = 'run';
          flash = 1;
          G.caption('A STRANGE LIGHT ON THE RIDGE. THE CUB BOLTS.', 4);
        }
      } else if (cub.state === 'play') {
        cub.pt += dt;
        const bx = fly.x + 40 * Math.sin(cub.pt * 1.4);
        fly.px = bx;
        fly.py = GROUND - 28 + 10 * Math.sin(cub.pt * 3);
        cub.vx = clamp((bx - cub.x) * 2.5, -80, 80);
        if (cub.onGround && Math.floor(cub.pt * 1.6) !== Math.floor((cub.pt - dt) * 1.6)) cub.vy = -150;
        if (cub.pt > 4) { cub.state = 'follow'; fly.on = false; }
      } else if (cub.state === 'run') {
        cub.vx = 150;
        if (cub.x > WORLD + 40) cub.state = 'gone';
      }
      if (cub.state === 'gone') return;
      if (Math.abs(cub.vx) > 4) cub.dir = cub.vx > 0 ? 1 : -1;
      const before = cub.x;
      if (g.vy < -100 && g.onGround === false && cub.onGround && cub.state === 'follow') cub.jumpIn = 0.12;
      if (cub.jumpIn > 0) { cub.jumpIn -= dt; if (cub.jumpIn <= 0 && cub.onGround) cub.vy = -190; }
      G.phys(cub, dt, solids, GROUND);
      if (Math.abs(cub.vx) > 20 && cub.onGround && Math.abs(cub.x - before) < Math.abs(cub.vx) * dt * 0.2) cub.vy = -200;
      cub.anim += Math.abs(cub.vx) * dt * 0.12;
    },

    draw(ctx) {
      const pal = G.world.mixPal(G.world.warm, G.world.storm, stormT);
      G.world.draw(ctx, cam, pal, GROUND, { sun: stormT < 0.9 });
      G.world.drawSolids(ctx, solids, cam, pal);

      if (fly.on && fly.px !== undefined) {
        ctx.fillStyle = Math.floor(t * 8) % 2 ? '#ffe36a' : '#ffb347';
        const x = Math.round(fly.px - cam), y = Math.round(fly.py);
        ctx.fillRect(x - 2, y, 2, 2); ctx.fillRect(x + 1, y, 2, 2);
        ctx.fillStyle = '#7a3a10'; ctx.fillRect(x, y + 1, 1, 2);
      }

      if (cub.state !== 'gone') {
        const frame = cub.state === 'sleep' ? G.spr.cub.idle : (Math.floor(cub.anim) % 2 ? G.spr.cub.walk : G.spr.cub.idle);
        const sy = cub.state === 'sleep' ? cub.y + 1 : cub.y;
        G.drawSpr(ctx, frame, cub.x - cam, sy, cub.dir);
        if (cub.state === 'sleep' && Math.floor(t * 1.5) % 2 === 0) G.fx.text(ctx, 'Z', cub.x - cam + 4, cub.y - 18, '#fff');
      }

      let gf = G.spr.gronk.idle;
      if (!g.onGround) gf = G.spr.gronk.jump;
      else if (Math.abs(g.vx) > 1) gf = Math.floor(g.anim) % 2 ? G.spr.gronk.walkA : G.spr.gronk.walkB;
      G.drawSpr(ctx, gf, g.x - cam, g.y, g.dir);

      for (const h of hearts) {
        ctx.globalAlpha = clamp(h.life, 0, 1);
        G.drawSpr(ctx, G.spr.heart, h.x - cam, h.y, 1);
      }
      ctx.globalAlpha = 1;

      if (stormT > 0.3) G.world.rain(ctx, t, (stormT - 0.3) / 0.7);
      if (stormT > 0) {
        ctx.fillStyle = `rgba(10,12,30,${stormT * 0.25})`;
        ctx.fillRect(0, 0, G.W, G.H);
      }
      if (flash > 0) {
        ctx.fillStyle = `rgba(255,255,255,${flash * 0.8})`;
        ctx.fillRect(0, 0, G.W, G.H);
      }
      if (cub.state === 'gone' && leaving > 1.5) {
        ctx.save();
        ctx.globalAlpha = clamp((leaving - 1.5) / 2, 0, 1);
        G.fx.textC(ctx, 'GRONK!', 70, '#fff', 3);
        ctx.restore();
        say('call', 'GRONK CALLS. THE CUB DOES NOT COME BACK.', 3.5);
      }
    },
  };

  G.scenes.valley = scene;
})();
