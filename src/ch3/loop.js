// Chapter 3: he took their offer again. It all goes by as light, faster and faster, until there is one warm star, and again.js begins.
(function () {
  const G = (window.G = window.G || {});
  G.scenes = G.scenes || {};
  const { clamp, hash } = G.fx, L = G.ch3;
  const LEN = 5.5;
  let t;
  G.scenes.loop = {
    enter() { t = 0; L.loops += 1; G.audio && G.audio.sfx('whoosh'); },
    update(dt) { t += dt; if (t > LEN && t - dt <= LEN) G.cut('again'); },
    draw(ctx) {
      ctx.fillStyle = '#04030a'; ctx.fillRect(0, 0, G.W, G.H);
      const speed = t * t * 14, out = clamp((t - 2.6) / 2.2, 0, 1);
      for (let i = 0; i < 90; i++) {
        if (hash(i * 9.1) < out) continue;
        const a = hash(i * 3.3) * Math.PI * 2, r = (hash(i * 7.1) * 200 + t * 40 * (1 + hash(i))) % 200, len = 1 + speed * r / 400;
        ctx.strokeStyle = i % 4 ? '#e8eefc' : '#ffd27a'; ctx.globalAlpha = 1 - out;
        ctx.beginPath(); ctx.moveTo(160 + Math.cos(a) * r, 90 + Math.sin(a) * r); ctx.lineTo(160 + Math.cos(a) * (r + len), 90 + Math.sin(a) * (r + len)); ctx.stroke();
      }
      ctx.globalAlpha = 1;
      if (out > 0) L.star(ctx, 160, 52, out);
    },
  };
})();
