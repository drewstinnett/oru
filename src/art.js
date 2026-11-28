// Sprite painter: shaded primitives on a pixel grid, auto-outline, baked to canvases (right + mirrored).
// Gives SNES-style results (hue-shifted ramps, light from the top-left, dithered terminators, dark outline)
// without hand-typing every frame.
(function () {
  const G = (window.G = window.G || {});
  const { mix, clamp } = G.fx;
  // Cel style: two flat tone bands, inky part lines, no rim light. Pixel style (default) keeps the 3-band look.
  const CEL = G.opts.style === 'cel';

  // 4-step ramp: highlight warms toward cream, shadows cool toward purple (the classic hue shift).
  function ramp(base, o = {}) {
    return {
      hi: mix(base, o.hiTo || '#fff1cf', o.hi ?? 0.34),
      base,
      sh: mix(base, o.shTo || '#2a1840', o.sh ?? 0.34),
      dk: mix(base, o.shTo || '#2a1840', o.dk ?? 0.62),
    };
  }

  class Painter {
    constructor(w, h) {
      this.w = w; this.h = h;
      this.g = Array.from({ length: h }, () => Array(w).fill(null));
    }
    px(x, y, c) {
      x = Math.floor(x); y = Math.floor(y);
      if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.g[y][x] = c;
    }
    at(x, y) { return this.g[y] && this.g[y][x] !== undefined ? this.g[y][x] : null; }
    rect(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.px(x + i, y + j, c); }

    // Hard-banded shading (no dither): crisp light / base / shadow regions read better at small sizes.
    shadeAt(rp, s) {
      if (CEL) return s > -0.1 ? rp.base : rp.sh;
      if (s > 0.5) return rp.hi;
      if (s > -0.25) return rp.base;
      return rp.sh;
    }

    // Paint a body part on its own layer, then give it a 1px rim in a darker shade of its own colour so
    // neighbouring parts (hair/face/beard, arm/torso) stay visibly separate.
    part(fn, edge) {
      const tp = new Painter(this.w, this.h);
      fn(tp);
      for (let y = 0; y < this.h; y++) {
        for (let x = 0; x < this.w; x++) {
          const c = tp.g[y][x];
          if (!c) continue;
          const rim = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => !tp.at(x + dx, y + dy));
          this.g[y][x] = rim ? edge || mix(c, '#1a0c20', CEL ? 0.85 : 0.6) : c;
        }
      }
    }

    ell(cx, cy, rx, ry, rp) {
      for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
        for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
          const nx = (x + 0.5 - cx) / rx, ny = (y + 0.5 - cy) / ry;
          if (nx * nx + ny * ny > 1) continue;
          const s = -0.6 * nx - 0.8 * ny;
          this.px(x, y, typeof rp === 'string' ? rp : this.shadeAt(rp, s, x, y));
        }
      }
    }

    cap(x0, y0, x1, y1, r, rp) {
      const minx = Math.floor(Math.min(x0, x1) - r), maxx = Math.ceil(Math.max(x0, x1) + r);
      const miny = Math.floor(Math.min(y0, y1) - r), maxy = Math.ceil(Math.max(y0, y1) + r);
      const vx = x1 - x0, vy = y1 - y0, l2 = vx * vx + vy * vy || 1;
      for (let y = miny; y <= maxy; y++) {
        for (let x = minx; x <= maxx; x++) {
          const qx = x + 0.5, qy = y + 0.5;
          const t = clamp(((qx - x0) * vx + (qy - y0) * vy) / l2, 0, 1);
          const dx = qx - (x0 + vx * t), dy = qy - (y0 + vy * t);
          const d = Math.hypot(dx, dy);
          if (d > r) continue;
          const s = -0.6 * (dx / r) - 0.8 * (dy / r);
          this.px(x, y, typeof rp === 'string' ? rp : this.shadeAt(rp, s, x, y));
        }
      }
    }

    tri(ax, ay, bx, by, cx, cy, rp) {
      const minx = Math.floor(Math.min(ax, bx, cx)), maxx = Math.ceil(Math.max(ax, bx, cx));
      const miny = Math.floor(Math.min(ay, by, cy)), maxy = Math.ceil(Math.max(ay, by, cy));
      const sign = (px, py, x1, y1, x2, y2) => (px - x2) * (y1 - y2) - (x1 - x2) * (py - y2);
      for (let y = miny; y <= maxy; y++) {
        for (let x = minx; x <= maxx; x++) {
          const qx = x + 0.5, qy = y + 0.5;
          const d1 = sign(qx, qy, ax, ay, bx, by), d2 = sign(qx, qy, bx, by, cx, cy), d3 = sign(qx, qy, cx, cy, ax, ay);
          const neg = d1 < 0 || d2 < 0 || d3 < 0, pos = d1 > 0 || d2 > 0 || d3 > 0;
          if (neg && pos) continue;
          const s = -0.5 - (qy - miny) / Math.max(1, maxy - miny) * 0.2 + (qx < (ax + bx + cx) / 3 ? 0.8 : 0.1);
          this.px(x, y, typeof rp === 'string' ? rp : this.shadeAt(rp, s, x, y));
        }
      }
    }

    line(x0, y0, x1, y1, c) {
      x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
      const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
      let err = dx + dy;
      for (;;) {
        this.px(x0, y0, c);
        if (x0 === x1 && y0 === y1) break;
        const e2 = 2 * err;
        if (e2 >= dy) { err += dy; x0 += sx; }
        if (e2 <= dx) { err += dx; y0 += sy; }
      }
    }

    // Paint only onto pixels that already exist (stripes, spots, freckles).
    over(x, y, c) { if (this.at(Math.floor(x), Math.floor(y))) this.px(x, y, c); }
    overLine(x0, y0, x1, y1, c) {
      const t = new Painter(this.w, this.h);
      t.line(x0, y0, x1, y1, c);
      for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (t.g[y][x] && this.g[y][x]) this.g[y][x] = c;
    }

    // Light the 1px of fur just inside the silhouette on the top/left edges, so a sprite lifts off any background.
    // `only` restricts it to fur colours so eyes, nose and fangs are left alone.
    rimLight(col, only) {
      if (CEL) return;
      const edge = (x, y) => this.at(x, y) && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => !this.at(x + dx, y + dy));
      const marks = [];
      for (let y = 0; y < this.h; y++) {
        for (let x = 0; x < this.w; x++) {
          const c = this.g[y][x];
          if (!c || edge(x, y) || (only && !only.includes(c))) continue;
          if (edge(x, y - 1) || edge(x - 1, y)) marks.push([x, y]);
        }
      }
      marks.forEach(([x, y]) => { this.g[y][x] = col; });
    }

    // 1px dark outline; returns a new painter 2px larger in each axis.
    outlined(col) {
      const o = new Painter(this.w + 2, this.h + 2);
      for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) o.g[y + 1][x + 1] = this.g[y][x];
      for (let y = 0; y < o.h; y++) {
        for (let x = 0; x < o.w; x++) {
          if (o.g[y][x]) continue;
          const n = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => this.at(x - 1 + dx, y - 1 + dy));
          if (n) o.g[y][x] = col;
        }
      }
      return o;
    }

    bake(foot = 1) {
      const mk = () => { const c = document.createElement('canvas'); c.width = this.w; c.height = this.h; return c; };
      const a = mk(), b = mk();
      const ca = a.getContext('2d'), cb = b.getContext('2d');
      for (let y = 0; y < this.h; y++) {
        for (let x = 0; x < this.w; x++) {
          const c = this.g[y][x];
          if (!c) continue;
          ca.fillStyle = cb.fillStyle = c;
          ca.fillRect(x, y, 1, 1);
          cb.fillRect(this.w - 1 - x, y, 1, 1);
        }
      }
      return { r: a, l: b, w: this.w, h: this.h, foot };
    }
  }

  G.art = { Painter, ramp, OUTLINE: '#1c0f1e' };
})();
