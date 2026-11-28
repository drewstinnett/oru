(function () {
  const G = (window.G = window.G || {});
  G.scenes = G.scenes || {};
  const GROUND = 144;
  const pal = G.world.warm;
  let t = 0;

  G.scenes.title = {
    enter() { t = 0; },
    update(dt) {
      t += dt;
      if (G.input.jumpPressed && t > 0.4) G.go('valley');
    },
    draw(ctx) {
      G.world.draw(ctx, 40 + t * 3, pal, GROUND);
      G.drawSpr(ctx, G.spr.oru.idle, 130, GROUND, 1);
      G.drawSpr(ctx, G.spr.cub.idle, 152, GROUND, -1);
      G.fx.textC(ctx, 'ORU & EMBER', 28, '#3a2214', 6);
      G.fx.textC(ctx, 'ORU & EMBER', 26, '#fff2c0', 6);
      G.fx.textC(ctx, 'A STORY ABOUT LIGHT', 62, '#3a2214');
      if (Math.floor(t * 2) % 2 === 0) G.fx.textC(ctx, 'PRESS SPACE', 160, '#fff', 1);
    },
  };
})();
