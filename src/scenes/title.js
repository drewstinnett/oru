(function () {
  const G = (window.G = window.G || {});
  G.scenes = G.scenes || {};
  const GROUND = 144;
  let t;

  G.scenes.title = {
    enter() { t = 0; G.wearOru(0); },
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
      G.drawSpr(ctx, f ? G.spr.oru.idle2 : G.spr.oru.idle, 160, GROUND + 2, 1); // alone: he has not found Ember yet
      G.world.fore(ctx, 60 + t * 3, pal, GROUND, t);
      const title = G.opts.oru + ' & ' + G.opts.name;
      G.fx.textC(ctx, title, 24, '#fff6c8', G.fx.fitScale(title, 4));
      G.fx.textC(ctx, 'MOVE: ARROWS   JUMP: SPACE   INTERACT: S   MUTE: M', 146, '#fff6dc', 1);
      if (Math.floor(t * 2) % 2 === 0) G.fx.textC(ctx, 'PRESS SPACE', 162, '#fff', 1);
    },
  };
})();
