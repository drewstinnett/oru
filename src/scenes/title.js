(function () {
  const G = (window.G = window.G || {});
  G.scenes = G.scenes || {};
  const GROUND = 144;
  let t;

  G.scenes.title = {
    enter() { t = 0; },
    update(dt) {
      t += dt;
      if (G.input.jumpPressed && t > 0.4) {
        G.audio && G.audio.start();
        G.go('valley');
      }
    },
    draw(ctx) {
      const pal = G.world.day;
      G.world.draw(ctx, 60 + t * 3, pal, GROUND, { t, birds: true, sunX: 292, sunY: 84 });
      const f = Math.floor(t * 1.6) % 2;
      G.drawSpr(ctx, f ? G.spr.oru.idle2 : G.spr.oru.idle, 138, GROUND + 2, 1);
      G.drawSpr(ctx, f ? G.spr.ember.idle2 : G.spr.ember.idle, 172, GROUND + 3, -1);
      G.world.fore(ctx, 60 + t * 3, pal, GROUND, t);
      G.fx.textC(ctx, 'ORU & EMBER', 25, '#2a1840', 5);
      G.fx.textC(ctx, 'ORU & EMBER', 23, '#fff6c8', 5);
      G.fx.textC(ctx, 'A STORY ABOUT LIGHT', 52, '#2a1840');
      if (Math.floor(t * 2) % 2 === 0) G.fx.textC(ctx, 'PRESS SPACE', 164, '#fff', 1);
    },
  };
})();
