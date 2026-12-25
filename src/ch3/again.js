// Chapter 3, first part: the warm star does not go out, and it all happens again. The same valley, the same two lines, much shorter.
// Standing still earns them, the fire, the mountain, the tracks, and the beam (which is chapter 1's own scene, scenes/travelers.js).
// And every time round after that there is less of it (G.ch3.loops), as though it were wearing thin.
(function () {
  const G = (window.G = window.G || {});
  G.scenes = G.scenes || {};
  const { clamp } = G.fx, L = G.ch3, { GROUND, AT } = L;
  const sfx = (n) => G.audio && G.audio.sfx(n);
  const CURL_X = AT.fire - 34;
  const OPENS = [4.2, 2.6, 1.6, 1];                 // how long the star is held before it opens, by time round
  // the fire: when each line comes, how long it stays, and when he gets up. The second time it is all closer together.
  const FIRE = [{ a: 4, ad: 3.4, b: 8, bd: 3.8, end: 12.4 }, { a: 1.5, ad: 2.6, b: 4.3, bd: 3, end: 7.6 }];
  let open;
  let g, em, cam, t, flags, shake, flash, erupt, calm, wall;

  function campfire(dt) {
    const T = FIRE[Math.min(L.loops, 1)];
    const c = flags.camp, was = c.t, on = (at) => was < at && c.t >= at;
    c.t += dt;
    const sx = AT.fire - 56;
    if (g.x < sx - 1) { g.vx = 55; g.x = Math.min(sx, g.x + g.vx * dt); g.anim += dt * 7; } else { g.vx = 0; g.dir = 1; g.pose = c.t > T.a && c.t < T.b ? 'sitPoint' : 'sit'; }
    L.emberTo(em, c.t < 1.5 ? em.x : CURL_X, CURL_X - em.x > 60 ? 110 : 30, dt); em.dir = 1;
    if (em.x >= CURL_X - 0.5 && !c.curled) { c.curled = true; em.pose = 'sleep'; em.low = false; sfx('purr'); }
    if (on(T.a)) G.caption('EVERY STAR IS A LITTLE OLD.', T.ad);
    if (on(T.b)) G.caption('ORU DOES NOT UNDERSTAND. BUT HE REMEMBERS.', T.bd);
    if (c.t > T.end) { flags.camp = null; flags.camped = true; g.pose = null; em.pose = null; }
  }

  // The mountain. Ember freezes, looks back at him, and bolts.
  function boom(dt) {
    const b = flags.boom, was = b.t, on = (at) => was < at && b.t >= at;
    if (!was) em.speed = 0; // they stop dead
    b.t += dt; erupt = Math.min(1, erupt + dt * 0.55);
    if (on(0.05)) { flash = 1; shake = 1; sfx('boom'); em.pose = 'flinch'; em.dir = 1; }
    if (on(1.2)) { em.pose = 'wary'; em.dir = -1; }
    if (b.t > 2.3 && !em.gone) { em.dir = 1; em.pose = null; L.emberTo(em, em.x + 400, 170, dt); if (em.x > cam + G.W + 30) { em.gone = true; G.audio && G.audio.scene('loss'); } }
  }

  function meet(dt) {
    const d = Math.abs(g.x - em.x), moving = Math.abs(g.vx) > 1 || g.y < GROUND;
    em.dir = g.x >= em.x ? 1 : -1;
    const how = G.trust.step(em, dt, d, moving);
    calm.tick(dt, G.trust.lost(how, moving, d));
    em.pose = how === 'spooked' ? 'flinch' : em.trust > 0.15 ? 'sit' : 'wary';
    if (em.trust >= 1 || flags.past) { flags.friends = true; calm.landed(); g.pose = null; em.pose = null; em.y = GROUND; sfx('purr'); flags.hearts = 1.4; }
  }

  G.scenes.again = {
    enter() {
      G.wearOru(0);
      g = { x: 70, y: GROUND, vx: 0, vy: 0, dir: 1, anim: 0, onGround: true, pose: null };
      em = { x: AT.rock, y: GROUND - 10, dir: -1, trust: 0, speed: 0, anim: 0, pose: 'wary', low: true, gone: false };
      cam = 0; t = 0; flags = {}; shake = 0; flash = 0; erupt = 0; calm = G.nudge.make(3, 6); wall = G.nudge.wall();
      G.dbg = G.dbg || {}; G.dbg.ember = () => em; G.dbg.oru = () => g; G.dbg.flags = () => flags;
      open = OPENS[Math.min(L.loops, 3)];
      if (L.loops >= 1) { flags.friends = true; calm.landed(); em.x = 46; em.y = GROUND; em.pose = null; } // they are already his
      if (L.loops >= 2) { flags.camped = true; g.x = 620; em.x = 590; cam = g.x - 130; }              // and the mountain is about to go
      const x = +new URLSearchParams(location.search).get('x'); // ?x= skips ahead for testing: friends already, and past the opening
      if (x) { t = open; g.x = x; em.x = x - 24; em.y = GROUND; flags.friends = true; flags.camped = x > AT.fire - 80; em.pose = null; }
    },
    update(dt) {
      t += dt;
      if (t < open) return;
      if (L.loops >= 3) { G.cut('travelers'); return; } // there is nothing left of it but the offer
      shake = Math.max(0, shake - dt * 0.7); flash = Math.max(0, flash - dt * 2); flags.hearts = Math.max(0, (flags.hearts || 0) - dt);
      const I = G.input, still = flags.camp || flags.boom && flags.boom.t < 3.2 || g.x >= AT.end;
      if (!still) {
        const move = (I.right ? 1 : 0) - (I.left ? 1 : 0);
        g.vx = move * 70; if (move) { g.dir = move; g.anim += dt * 8; }
        if (I.jumpPressed && g.onGround) { g.vy = -190; sfx('jump'); }
        G.phys(g, dt, L.solids, GROUND);
        const d = Math.abs(g.x - em.x), shy = !flags.friends;
        g.stillT = move || !g.onGround ? 0 : (g.stillT || 0) + dt; wall.tick(dt, g, L.solids, shy && d < 105 ? 0 : move);
        g.pose = wall.stage ? 'point' : shy && G.trust.lowers(g, d) ? 'crouch' : null;
        g.x = clamp(g.x, 8, AT.end);
      } else if (!flags.camp) g.vx = 0;
      if (!flags.friends) { if (g.x > AT.rock + 120) flags.past = true; meet(dt); }
      else if (flags.camp) campfire(dt);
      else if (flags.boom) boom(dt);
      else {
        if (em.speed < 1 && Math.abs(g.x - em.x) < 50) L.emberTo(em, em.x, 0, dt); else L.emberTo(em, g.x - g.dir * 30, 110, dt);
        if (em.speed > 9) em.dir = g.x >= em.x ? 1 : -1;
        if (!flags.camped && g.x > AT.fire - 80) { flags.camp = { t: 0 }; G.audio && G.audio.scene('camp'); }
        else if (flags.camped && g.x > AT.boom) flags.boom = { t: 0 };
      }
      if (g.x >= AT.end) {
        flags.endT = (flags.endT || 0) + dt;
        if (flags.endT > 6 && !flags.out) { flags.out = true; G.go('travelers'); }
      }
      cam = clamp(g.x - 130, 0, L.WORLD - G.W);
    },
    draw(ctx) {
      if (t < open) { this.drawStar(ctx); return; }
      if (shake > 0) ctx.translate(Math.round((Math.random() - 0.5) * 5 * shake), Math.round((Math.random() - 0.5) * 5 * shake));
      const prints = L.PRINTS.map(() => !!flags.boom);
      const o = { at: flags.boom ? Math.max(g.x, L.AT.boom + 70 * clamp(flags.boom.t / 3, 0, 1)) : Math.min(g.x, L.AT.boom - 10), t, erupt, prints, fire: 1, tuft: !!em.gone };
      const pal = L.back(ctx, cam, o);
      if (!em.gone) { G.world.shadow(ctx, em.x - cam, em.y + 1, 13); G.drawSpr(ctx, L.emberFrame(em, t), em.x - cam, em.y + (em.pose === 'sleep' ? 2 : 1), em.dir); }
      G.world.shadow(ctx, g.x - cam, g.y + 1, 11);
      G.drawSpr(ctx, g.x >= AT.end && !g.pose ? G.spr.oru[(flags.endT || 0) > 2 ? 'point' : 'slump'] : L.oruFrame(g, t), g.x - cam, g.y + 1, g.dir);
      L.front(ctx, cam, pal, o);
      if (calm.stage >= 2) G.nudge.mark(ctx, g.x - cam, g.y - 50, G.trust.wayOf(g.x - em.x, Math.abs(g.x - em.x)), t);
      if (wall.stage >= 2) G.nudge.mark(ctx, g.x - cam, g.y - 50, '^', t);
      if (flags.hearts > 0) { ctx.globalAlpha = clamp(flags.hearts, 0, 1); G.drawSpr(ctx, G.spr.heart, em.x - cam, em.y - 20 - (1.4 - flags.hearts) * 14, 1); ctx.globalAlpha = 1; }
      const beam = clamp(((flags.endT || 0) - 3.5) / 2.5, 0, 1);
      if (beam > 0) { ctx.fillStyle = `rgba(190,235,255,${beam * 0.55})`; const x = AT.end + 44 - cam; ctx.beginPath(); ctx.moveTo(x - 4, 0); ctx.lineTo(x + 4, 0); ctx.lineTo(x + 24, GROUND); ctx.lineTo(x - 24, GROUND); ctx.fill(); }
      if (flash > 0) { ctx.fillStyle = `rgba(255,255,255,${flash * 0.8})`; ctx.fillRect(-6, -6, G.W + 12, G.H + 12); }
      L.light(ctx, 400, 1 - (t - open) / 1.2); // coming out of it
    },
    // Black, and the one warm star. It does not go out. It opens.
    drawStar(ctx) {
      ctx.fillStyle = '#000'; ctx.fillRect(-6, -6, G.W + 12, G.H + 12);
      const from = open * 0.43, u = clamp((t - from) / (open - from), 0, 1);
      L.star(ctx, 160, 52, 1);
      if (u > 0) { G.world.glow(ctx, 160, 52, 6 + u * 90, '#ffc04a', 0.3 * u); L.light(ctx, u * u * u * 340, u * 1.4); }
      if (t > from && !flags.opened) { flags.opened = true; sfx('chime'); G.audio && G.audio.scene('valley'); }
    },
  };
})();
