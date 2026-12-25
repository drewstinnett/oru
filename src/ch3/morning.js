// Chapter 3, the last picture: morning at his fire, Ember asleep beside him, the mountain quiet. No words. Then the title, on its own.
(function () {
  const G = (window.G = window.G || {});
  G.scenes = G.scenes || {};
  const { clamp } = G.fx, L = G.ch3, { GROUND, AT } = L;
  const CAM = AT.home - 140, E = { up: 9, black: 16, done: 18.5 };
  let t, done;
  G.scenes.morning = {
    enter() { t = 0; done = false; G.wearOru(0); G.audio && G.audio.scene('camp'); G.dbg = G.dbg || {}; G.dbg.ember = () => null; G.dbg.done = () => done; },
    update(dt) {
      t += dt;
      if (t > E.done && !done) { done = true; G.handoff(); }
    },
    draw(ctx) {
      const o = { at: 0, t, prints: null, fire: 0, home: 0.8 };
      const pal = L.back(ctx, CAM, o);
      const x = AT.home - CAM;
      G.world.shadow(ctx, x - 40, GROUND + 1, 16);
      G.drawSpr(ctx, t < E.up ? G.spr.oru.lie : G.spr.oru.liePropped, x - 36, GROUND + 2, 1);
      G.drawSpr(ctx, L.emberFrame({ speed: 0, anim: 0, pose: 'sleep' }, t), x + 30, GROUND + 3, -1);
      L.front(ctx, CAM, pal, o);
      L.light(ctx, 400, 1 - t / 3);
      if (t > E.black) { ctx.globalAlpha = clamp((t - E.black) / 2, 0, 1); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, G.W, G.H); ctx.globalAlpha = 1; }
    },
  };
})();
