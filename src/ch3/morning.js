// Chapter 3, the last picture: morning at his fire. He sits up in it, Ember curled against his side, the mountain quiet. Then they lift
// their head and look at him, and there is one line. Black, and it stays black: there is nothing after it.
(function () {
  const G = (window.G = window.G || {});
  G.scenes = G.scenes || {};
  const { clamp } = G.fx, L = G.ch3, { GROUND, AT } = L;
  const CAM = AT.home - 130, E = { look: 5, line: 6.4, black: 12.5, gone: 15.5 };
  let t, said;
  G.scenes.morning = {
    enter() { t = 0; said = false; G.wearOru(0); G.audio && G.audio.scene('camp'); G.dbg = G.dbg || {}; G.dbg.ember = () => null; G.dbg.done = () => t >= E.gone; },
    update(dt) {
      t += dt;
      if (t >= E.look && t - dt < E.look && G.audio) G.audio.sfx('purr');
      if (t >= E.line && !said) { said = true; G.caption('YOU LOOKED BACK.', 4.8); }
      if (t >= E.gone && t - dt < E.gone) G.audio && G.audio.scene('hush');
    },
    draw(ctx) {
      const o = { at: 0, t, prints: null, fire: 0, home: 0.8 };
      const pal = L.back(ctx, CAM, o);
      const x = AT.home - CAM, oru = x + 36, ember = x + 62;
      G.world.shadow(ctx, oru, GROUND + 1, 12); G.world.shadow(ctx, ember, GROUND + 1, 13);
      G.drawSpr(ctx, G.spr.oru.sit, oru, GROUND + 1, 1);
      G.drawSpr(ctx, t < E.look ? L.emberFrame({ speed: 0, anim: 0, pose: 'sleep' }, t) : G.spr.ember.sit, ember, GROUND + 2, -1);
      L.front(ctx, CAM, pal, o);
      L.light(ctx, 400, 1 - t / 3);
      if (t > E.black) { ctx.globalAlpha = clamp((t - E.black) / (E.gone - E.black), 0, 1); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, G.W, G.H); ctx.globalAlpha = 1; }
    },
  };
})();
