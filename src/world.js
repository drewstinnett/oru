// Parallax valley renderer shared by the title, valley and loss scenes.
(function () {
  const G = (window.G = window.G || {});
  const { mix, hash } = G.fx;

  const warm = {
    sky: ['#ffe2a8', '#ffd098', '#ffbc88', '#f9a479', '#ee8a70'],
    mtn: '#b57a6c', hill: '#80a055', canopy: '#4f8c3b', trunk: '#5a3a22',
    grass: '#70b040', dirt: '#8a5a32', rock: '#9a8e80', sun: '#fff4c8',
  };
  const storm = {
    sky: ['#2a2f48', '#333956', '#414868', '#52607e', '#667592'],
    mtn: '#3a3f58', hill: '#3e4e48', canopy: '#2a3b39', trunk: '#2a2220',
    grass: '#41604a', dirt: '#4a3a34', rock: '#5a5a66', sun: '#7d86a0',
  };

  function mixPal(a, b, t) {
    const o = { sky: a.sky.map((c, i) => mix(c, b.sky[i], t)) };
    for (const k of ['mtn', 'hill', 'canopy', 'trunk', 'grass', 'dirt', 'rock', 'sun']) o[k] = mix(a[k], b[k], t);
    return o;
  }

  function draw(ctx, cam, pal, ground, opts = {}) {
    const W = G.W, H = G.H;
    G.fx.skyBands(ctx, pal.sky, 0, ground);
    if (opts.sun !== false) {
      ctx.fillStyle = pal.sun;
      const sx = 240, sy = 46, r = 16;
      for (let y = -r; y <= r; y++) {
        const w = Math.floor(Math.sqrt(r * r - y * y));
        ctx.fillRect(sx - w, sy + y, w * 2, 1);
      }
    }
    // far mountains
    ctx.fillStyle = pal.mtn;
    for (let x = 0; x < W; x++) {
      const wx = x + cam * 0.2;
      const h = 56 + 20 * Math.sin(wx * 0.021) + 11 * Math.sin(wx * 0.057 + 2) + 5 * Math.sin(wx * 0.13);
      ctx.fillRect(x, ground - h, 1, h);
    }
    // rolling hills
    ctx.fillStyle = pal.hill;
    for (let x = 0; x < W; x++) {
      const wx = x + cam * 0.4;
      const h = 24 + 9 * Math.sin(wx * 0.03 + 1) + 4 * Math.sin(wx * 0.09);
      ctx.fillRect(x, ground - h, 1, h);
    }
    // trees
    for (let i = -1; i < 12; i++) {
      const base = Math.floor((cam * 0.7) / 90) + i;
      const tx = base * 90 + hash(base) * 50 - cam * 0.7;
      const th = 30 + hash(base + 9) * 16;
      ctx.fillStyle = pal.trunk;
      ctx.fillRect(Math.round(tx), ground - th * 0.55, 4, th * 0.55);
      ctx.fillStyle = pal.canopy;
      ctx.fillRect(Math.round(tx) - 8, ground - th, 20, th * 0.35);
      ctx.fillRect(Math.round(tx) - 5, ground - th - 6, 14, 8);
      ctx.fillRect(Math.round(tx) - 11, ground - th * 0.72, 26, 6);
    }
    // ground
    ctx.fillStyle = pal.dirt;
    ctx.fillRect(0, ground, W, H - ground);
    ctx.fillStyle = pal.grass;
    ctx.fillRect(0, ground, W, 3);
    ctx.fillStyle = mix(pal.dirt, '#000000', 0.25);
    for (let x = 0; x < W; x += 3) {
      const wx = Math.floor(x + cam);
      if (hash(wx) > 0.7) ctx.fillRect(x, ground + 6 + Math.floor(hash(wx + 3) * (H - ground - 8)), 2, 1);
    }
    ctx.fillStyle = mix(pal.grass, '#ffffff', 0.15);
    for (let x = 0; x < W; x += 2) {
      const wx = Math.floor(x + cam);
      if (hash(wx + 40) > 0.82) ctx.fillRect(x, ground - 2, 1, 2);
    }
  }

  function drawSolids(ctx, solids, cam, pal) {
    for (const s of solids) {
      const x = Math.round(s.x - cam);
      if (x > G.W || x + s.w < 0) continue;
      ctx.fillStyle = pal.rock;
      ctx.fillRect(x, s.y, s.w, s.h);
      ctx.fillStyle = mix(pal.rock, '#ffffff', 0.25);
      ctx.fillRect(x, s.y, s.w, 2);
      ctx.fillStyle = mix(pal.rock, '#000000', 0.3);
      ctx.fillRect(x + s.w - 2, s.y + 2, 2, s.h - 2);
    }
  }

  function rain(ctx, t, amount, col = '#aab6d0') {
    ctx.fillStyle = col;
    const n = Math.floor(70 * amount);
    for (let i = 0; i < n; i++) {
      const x = (i * 53 + t * 50) % G.W;
      const y = (i * 37 + t * 330) % G.H;
      ctx.fillRect(Math.floor(x), Math.floor(y), 1, 3);
    }
  }

  G.world = { warm, storm, mixPal, draw, drawSolids, rain };
})();
