// ?pet=<image> : use a picture as Ember's look. The picture is shrunk to the sprite grid, cleared of its background,
// posterised into the active style (?style=), outlined like every other sprite, and then used for every pose.
// A single picture cannot walk or purr, so the other poses are the same pixels squashed, bobbed or tilted on the grid.
// The game starts with the default Ember and swaps this in when the image has loaded; any failure (bad URL, a
// cross-origin image the canvas refuses to read) leaves the default Ember in place.
(function () {
  const G = (window.G = window.G || {});
  if (!G.opts.pet) return;
  const { Painter, OUTLINE } = G.art;
  const CEL = G.opts.style === 'cel';
  const CW = 34, CH = 28;          // same canvas as Ember's own poses (art box before the outline)
  const BOX_W = 30, BOX_H = 22;    // the picture fits in this, bottom-centred so its feet land on the ground line

  // The picture, as a grid of {r,g,b} or null.
  function sample(img) {
    const sc = Math.min(BOX_W / img.naturalWidth, BOX_H / img.naturalHeight);
    const w = Math.max(1, Math.round(img.naturalWidth * sc)), h = Math.max(1, Math.round(img.naturalHeight * sc));
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d');
    x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
    x.drawImage(img, 0, 0, w, h);
    const d = x.getImageData(0, 0, w, h).data;
    const grid = Array.from({ length: h }, (_, j) => Array.from({ length: w }, (_, i) => {
      const k = (j * w + i) * 4;
      return d[k + 3] < 128 ? null : [d[k], d[k + 1], d[k + 2]];
    }));
    return { grid, w, h };
  }

  // Photos come with a background. Flood from the edges through anything close to the corner colours.
  function clearBackground(s) {
    const { grid, w, h } = s;
    const corners = [grid[0][0], grid[0][w - 1], grid[h - 1][0], grid[h - 1][w - 1]].filter(Boolean);
    if (!corners.length) return; // already has transparency
    const ref = corners[0];
    const near = (p) => p && corners.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 70) &&
      Math.hypot(p[0] - ref[0], p[1] - ref[1], p[2] - ref[2]) < 120;
    const stack = [];
    for (let i = 0; i < w; i++) stack.push([i, 0], [i, h - 1]);
    for (let j = 0; j < h; j++) stack.push([0, j], [w - 1, j]);
    while (stack.length) {
      const [i, j] = stack.pop();
      if (i < 0 || j < 0 || i >= w || j >= h || !near(grid[j][i])) continue;
      grid[j][i] = null;
      stack.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]);
    }
  }

  // Few colours, in the style's own way: pixel keeps five tones per channel, cel three, which flattens it.
  function posterise(rgb) {
    const L = CEL ? 3 : 5, step = 255 / (L - 1);
    return `rgb(${rgb.map((v) => Math.round(Math.round(v / step) * step)).join(',')})`;
  }

  function basePainter(s) {
    const p = new Painter(CW, CH);
    const ox = Math.round((CW - s.w) / 2) + (s.w < BOX_W ? 0 : 0), oy = CH - 1 - s.h; // bottom row = ground
    for (let j = 0; j < s.h; j++) {
      for (let i = 0; i < s.w; i++) {
        const src = G.opts.petflip ? s.grid[j][s.w - 1 - i] : s.grid[j][i];
        if (src) p.px(ox + i, oy + j, posterise(src));
      }
    }
    return p;
  }

  // Nearest-neighbour squash / tilt / shift about the bottom-centre of the grid, so the pixels stay pixels.
  function pose(base, { sx = 1, sy = 1, rot = 0, dx = 0, dy = 0 }) {
    const p = new Painter(CW, CH), cx = CW / 2, cy = CH - 1, cos = Math.cos(-rot), sin = Math.sin(-rot);
    for (let y = 0; y < CH; y++) {
      for (let x = 0; x < CW; x++) {
        const rx = (x - cx - dx) / sx, ry = (y - cy - dy) / sy;
        const sxp = Math.round(cx + rx * cos - ry * sin), syp = Math.round(cy + rx * sin + ry * cos);
        const c = base.at(sxp, syp);
        if (c) p.px(x, y, c);
      }
    }
    return p;
  }

  const bake = (p) => p.outlined(OUTLINE).bake(2);

  const POSES = {
    idle: {}, idle2: { sy: 0.96 },
    walk0: { rot: -0.06 }, walk1: { dy: -1 }, walk2: { rot: 0.06 }, walk3: { dy: -1 },
    sleep: { sy: 0.6, sx: 1.04 }, sleep2: { sy: 0.64, sx: 1.04 },
    sit: { sy: 0.9, sx: 0.94 }, sadSit: { sy: 0.82, sx: 0.96 }, wary: { sy: 0.7 }, flinch: { sy: 0.64, sx: 1.05, rot: 0.05 },
    sneak0: { sy: 0.8, rot: -0.04 }, sneak1: { sy: 0.78, dy: -1 }, sneak2: { sy: 0.8, rot: 0.04 }, sneak3: { sy: 0.78, dy: -1 },
    happy: { dy: -2 }, pounce: { rot: 0.28, dy: -4 }, hop: { rot: -0.18, dy: -4 }, drape: { sy: 0.55 },
  };

  function apply(img) {
    try {
      const s = sample(img);
      clearBackground(s);
      const base = basePainter(s);
      const E = G.spr.ember;
      for (const k in POSES) E[k] = bake(pose(base, POSES[k]));
      E.walk = [E.walk0, E.walk1, E.walk2, E.walk3];
      E.sneak = [E.sneak0, E.sneak1, E.sneak2, E.sneak3];
      G.spr.emberBare = { idle: E.idle, idle2: E.idle2 }; // no separate eyes to hold back: the picture comes back whole
      G.spr.cub = E;
    } catch (e) {
      console.warn('pet: could not use the picture, keeping the default Ember:', e.message);
    }
  }

  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => apply(img);
  img.onerror = () => console.warn('pet: could not load the picture, keeping the default Ember');
  img.src = G.opts.pet;
})();
