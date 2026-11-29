// Shared helpers: 3x5 pixel font, colour mixing, dithered sky, tiny physics.
(function () {
  const G = (window.G = window.G || {});
  G.W = 320;
  G.H = 180;

  // 5x7 bitmap font: each glyph is 7 rows of 5 bits, top row first. Advance is 6px, line height 9.
  const FONT_SRC = {
    A: '01110 10001 10001 11111 10001 10001 10001',
    B: '11110 10001 10001 11110 10001 10001 11110',
    C: '01110 10001 10000 10000 10000 10001 01110',
    D: '11110 10001 10001 10001 10001 10001 11110',
    E: '11111 10000 10000 11110 10000 10000 11111',
    F: '11111 10000 10000 11110 10000 10000 10000',
    G: '01110 10001 10000 10111 10001 10001 01111',
    H: '10001 10001 10001 11111 10001 10001 10001',
    I: '01110 00100 00100 00100 00100 00100 01110',
    J: '00111 00010 00010 00010 00010 10010 01100',
    K: '10001 10010 10100 11000 10100 10010 10001',
    L: '10000 10000 10000 10000 10000 10000 11111',
    M: '10001 11011 10101 10101 10001 10001 10001',
    N: '10001 11001 10101 10011 10001 10001 10001',
    O: '01110 10001 10001 10001 10001 10001 01110',
    P: '11110 10001 10001 11110 10000 10000 10000',
    Q: '01110 10001 10001 10001 10101 10010 01101',
    R: '11110 10001 10001 11110 10100 10010 10001',
    S: '01111 10000 10000 01110 00001 00001 11110',
    T: '11111 00100 00100 00100 00100 00100 00100',
    U: '10001 10001 10001 10001 10001 10001 01110',
    V: '10001 10001 10001 10001 10001 01010 00100',
    W: '10001 10001 10001 10101 10101 11011 10001',
    X: '10001 10001 01010 00100 01010 10001 10001',
    Y: '10001 10001 01010 00100 00100 00100 00100',
    Z: '11111 00001 00010 00100 01000 10000 11111',
    '0': '01110 10001 10011 10101 11001 10001 01110',
    '1': '00100 01100 00100 00100 00100 00100 01110',
    '2': '01110 10001 00001 00010 00100 01000 11111',
    '3': '11110 00001 00001 01110 00001 00001 11110',
    '4': '00010 00110 01010 10010 11111 00010 00010',
    '5': '11111 10000 11110 00001 00001 10001 01110',
    '6': '00110 01000 10000 11110 10001 10001 01110',
    '7': '11111 00001 00010 00100 01000 01000 01000',
    '8': '01110 10001 10001 01110 10001 10001 01110',
    '9': '01110 10001 10001 01111 00001 00010 01100',
    '.': '00000 00000 00000 00000 00000 01100 01100',
    ',': '00000 00000 00000 00000 01100 00100 01000',
    '!': '00100 00100 00100 00100 00100 00000 00100',
    '?': '01110 10001 00001 00010 00100 00000 00100',
    '-': '00000 00000 00000 11111 00000 00000 00000',
    ':': '00000 01100 01100 00000 01100 01100 00000',
    "'": '00100 00100 01000 00000 00000 00000 00000',
    '=': '00000 00000 11111 00000 11111 00000 00000',
    '&': '01100 10010 10100 01000 10101 10010 01101',
    '(': '00010 00100 01000 01000 01000 00100 00010',
    ')': '01000 00100 00010 00010 00010 00100 01000',
    '/': '00001 00001 00010 00100 01000 10000 10000',
    '+': '00000 00100 00100 11111 00100 00100 00000',
    '<': '00010 00100 01000 10000 01000 00100 00010',
    '>': '01000 00100 00010 00001 00010 00100 01000',
  };
  const FONT = {};
  for (const k in FONT_SRC) FONT[k] = FONT_SRC[k].split(' ').map((r) => parseInt(r, 2));

  const fx = (G.fx = {});
  fx.CW = 6;
  // Largest integer scale <= sc at which `str` still fits across the screen, so a long name never runs off it.
  fx.fitScale = (str, sc) => { while (sc > 1 && str.length * fx.CW * sc > G.W - 20) sc--; return sc; };
  fx.LH = 9;
  fx.textWidth = (s, sc = 1) => String(s).length * 6 * sc - sc;

  // Glyphs get a 1px dark outline (sc px when scaled) so text stays legible over any background.
  // Each glyph, with its outline, is painted once per colour and scale into its own tiny canvas and then blitted. Painting
  // text pixel by pixel, nine passes a frame, was the single biggest cost of the title scene.
  const glyphCache = new Map();
  const glyphFor = (ch, col, sc, outline) => {
    const key = ch + col + sc + outline;
    let cv = glyphCache.get(key);
    if (cv !== undefined) return cv;
    if (glyphCache.size > 700) glyphCache.clear(); // text whose colour changes constantly must not grow this without bound
    const g = FONT[ch];
    if (!g) { glyphCache.set(key, null); return null; }
    const pad = outline ? sc : 0;
    cv = document.createElement('canvas'); cv.width = 5 * sc + 2 * pad; cv.height = 7 * sc + 2 * pad;
    const c = cv.getContext('2d');
    const paint = (ox, oy, color) => {
      c.fillStyle = color;
      for (let r = 0; r < 7; r++) for (let c2 = 0; c2 < 5; c2++) if ((g[r] >> (4 - c2)) & 1) c.fillRect(pad + ox + c2 * sc, pad + oy + r * sc, sc, sc);
    };
    if (outline) for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [-1, 1], [1, -1]]) paint(ox * sc, oy * sc, outline);
    paint(0, 0, col);
    glyphCache.set(key, cv);
    return cv;
  };
  fx.text = (ctx, str, x, y, col = '#fff', sc = 1, outline = '#0e0818') => {
    const pad = outline ? sc : 0, cy = Math.round(y) - pad;
    let cx = Math.round(x) - pad;
    for (const ch of String(str).toUpperCase()) {
      const cv = glyphFor(ch, col, sc, outline);
      if (cv) ctx.drawImage(cv, cx, cy);
      cx += 6 * sc;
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
  // One row of alternating pixels starting at x0, in one stroke (a 1px dash pattern) instead of a fillRect per pixel.
  fx.ditherRow = (ctx, y, x0, color) => {
    ctx.save();
    ctx.strokeStyle = color; ctx.lineWidth = 1; ctx.setLineDash([1, 1]);
    ctx.beginPath(); ctx.moveTo(x0, y + 0.5); ctx.lineTo(G.W, y + 0.5); ctx.stroke();
    ctx.restore();
  };
  fx.skyBands = (ctx, cols, y0, y1) => {
    const bh = (y1 - y0) / cols.length;
    cols.forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.fillRect(0, Math.floor(y0 + i * bh), G.W, Math.ceil(bh) + 1);
    });
    if (G.opts.style === 'cel') return; // cel: hard bands, no dithered seams
    for (let i = 1; i < cols.length; i++) {
      const y = Math.floor(y0 + i * bh);
      fx.ditherRow(ctx, y, 0, cols[i - 1]); fx.ditherRow(ctx, y + 1, 1, cols[i - 1]);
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
