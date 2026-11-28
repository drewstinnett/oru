// Shared helpers: 3x5 pixel font, colour mixing, dithered sky, tiny physics.
(function () {
  const G = (window.G = window.G || {});
  G.W = 320;
  G.H = 180;

  // 3x5 bitmap font; each char is 5 rows of 3 bits (top row first, left bit = 4).
  const FONT_SRC = {
    A: '25755', B: '65656', C: '34443', D: '65556', E: '74647', F: '74644', G: '34553',
    H: '55755', I: '72227', J: '11152', K: '56565', L: '44447', M: '57755', N: '65555',
    O: '25552', P: '65644', Q: '25563', R: '65655', S: '34216', T: '72222', U: '55557',
    V: '55552', W: '55775', X: '55255', Y: '55222', Z: '71247',
    0: '75557', 1: '26227', 2: '61247', 3: '61216', 4: '55711', 5: '74616', 6: '34757',
    7: '71222', 8: '75757', 9: '75716',
    '.': '00002', ',': '00024', '!': '22202', '?': '61202', '-': '00700', ':': '02020',
    "'": '22000', '=': '07070', '&': '25253', '(': '12221', ')': '42224', '/': '11244', '+': '02720',
  };
  const FONT = {};
  for (const k in FONT_SRC) FONT[k] = FONT_SRC[k].split('').map(Number);

  const fx = (G.fx = {});

  fx.textWidth = (s, sc = 1) => String(s).length * 4 * sc - sc;

  fx.text = (ctx, str, x, y, col = '#fff', sc = 1) => {
    ctx.fillStyle = col;
    let cx = Math.round(x);
    for (const ch of String(str).toUpperCase()) {
      const g = FONT[ch];
      if (g) {
        for (let r = 0; r < 5; r++) {
          for (let c = 0; c < 3; c++) {
            if ((g[r] >> (2 - c)) & 1) ctx.fillRect(cx + c * sc, Math.round(y) + r * sc, sc, sc);
          }
        }
      }
      cx += 4 * sc;
    }
  };

  fx.textC = (ctx, str, y, col, sc = 1) => fx.text(ctx, str, (G.W - fx.textWidth(str, sc)) / 2, y, col, sc);

  fx.wrap = (str, max) => {
    const out = [];
    let line = '';
    for (const w of String(str).split(' ')) {
      if ((line + ' ' + w).trim().length > max) {
        out.push(line);
        line = w;
      } else {
        line = (line + ' ' + w).trim();
      }
    }
    if (line) out.push(line);
    return out;
  };

  const hex = (c) => {
    const n = parseInt(c.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  fx.mix = (a, b, t) => {
    const A = hex(a), B = hex(b);
    return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('');
  };

  fx.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  fx.hash = (n) => {
    const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return s - Math.floor(s);
  };
  fx.rng = (seed) => () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  // Horizontal colour bands with a 2-row checker dither on each seam.
  fx.skyBands = (ctx, cols, y0, y1) => {
    const bh = (y1 - y0) / cols.length;
    cols.forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.fillRect(0, Math.floor(y0 + i * bh), G.W, Math.ceil(bh) + 1);
    });
    for (let i = 1; i < cols.length; i++) {
      const y = Math.floor(y0 + i * bh);
      ctx.fillStyle = cols[i - 1];
      for (let x = 0; x < G.W; x += 2) ctx.fillRect(x, y, 1, 1);
      for (let x = 1; x < G.W; x += 2) ctx.fillRect(x, y + 1, 1, 1);
    }
  };

  // Pull saturation toward grey; the "world lost its colour" effect.
  fx.desaturate = (ctx, k) => {
    if (k <= 0) return;
    ctx.save();
    ctx.globalCompositeOperation = 'saturation';
    ctx.globalAlpha = k;
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, G.W, G.H);
    ctx.restore();
  };

  // Rise-and-fall tiny platformer physics. p = {x, y (feet), vx, vy, onGround}.
  G.phys = (p, dt, solids, ground) => {
    const hw = 4, hh = 14;
    p.x += p.vx * dt;
    for (const s of solids) {
      if (p.x + hw > s.x && p.x - hw < s.x + s.w && p.y > s.y && p.y - hh < s.y + s.h) {
        if (p.y - s.y <= 7 && p.vy >= 0) p.y = s.y;
        else if (p.vx > 0) p.x = s.x - hw;
        else if (p.vx < 0) p.x = s.x + s.w + hw;
      }
    }
    const prev = p.y;
    p.vy += 600 * dt;
    p.y += p.vy * dt;
    p.onGround = false;
    if (p.vy >= 0) {
      for (const s of solids) {
        if (p.x + hw > s.x && p.x - hw < s.x + s.w && prev <= s.y + 0.5 && p.y >= s.y) {
          p.y = s.y; p.vy = 0; p.onGround = true;
        }
      }
    }
    if (p.y >= ground) { p.y = ground; p.vy = 0; p.onGround = true; }
  };
})();
