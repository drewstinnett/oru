// The picture coming apart: chapter 1's rift, and the end of everything in chapter 2. See NARRATIVE.md, "The rift".
(function () {
  const G = (window.G = window.G || {});
  const { clamp, hash } = G.fx;
  const W = 320, H = 180, TILE = 16, R = Math.round;
  const lerp = (a, b, s) => a + (b - a) * s, ease = (s) => s * s * (3 - 2 * s);

  // A canvas to paint the picture on (`x` is its context), and the coarser copies a tile quantises to as it goes (1/2, 1/4, 1/8).
  function buffer() {
    const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return { c, x: c.getContext('2d') }; };
    return Object.assign(mk(W, H), { quant: [null, 1, 2, 3].map((l) => (l ? mk(W >> l, H >> l) : null)) });
  }

  // Break the picture in `buf` (already drawn to ctx) into tiles. f: 0 whole .. 1 gone, the far horizon (top centre) first.
  // o: { t, vx, vy }, the clock and the vanishing point the pieces fall toward.
  function shatter(ctx, buf, f, o) {
    const cols = W / TILE, rows = Math.ceil(H / TILE);
    const CRACK = 0.07, FLIGHT = 0.3;
    const OX = W / 2, OY = 36, far = Math.hypot(W / 2, H - OY); // the order starts at the far horizon, top centre, whatever the camera is doing
    const vac = [], fly = [], cracks = []; // cells that have let go, pieces in flight, cells still cracking
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const tx = c * TILE, ty = r * TILE, cx = tx + TILE / 2, cy = ty + TILE / 2;
        const dist = Math.hypot(cx - OX, (cy - OY) * 1.15) / far; // 0 at the far horizon, 1 at the near corners (the foreground, last)
        const d = f - (0.4 * hash(c + r * 31 + 5) + 0.6 * dist) * 0.62;
        if (d <= 0) continue;
        if (d < CRACK) { cracks.push(cx, cy, d / CRACK); continue; }
        const u = clamp((d - CRACK) / FLIGHT, 0, 1);
        vac.push(tx, ty, u);
        if (u < 1) fly.push(tx, ty, u, c, r);
      }
    }
    // Everything is batched: one path for the emptied cells, a few for their lattice lines, one for the cracks.
    ctx.fillStyle = '#04030c'; ctx.beginPath();
    for (let i = 0; i < vac.length; i += 3) ctx.rect(vac[i], vac[i + 1], TILE, TILE);
    ctx.fill();
    ctx.lineWidth = 1;
    for (let bk = 0; bk < 4; bk++) { // what is left behind is the lattice: each cell's two diagonals, brighter while it is fresh
      ctx.strokeStyle = `rgba(58,255,208,${0.1 + 0.3 * (1 - (bk + 0.5) / 4)})`; ctx.beginPath();
      for (let i = 0; i < vac.length; i += 3) {
        if (Math.min(3, Math.floor(vac[i + 2] * 4)) !== bk) continue;
        const tx = vac[i], ty = vac[i + 1];
        ctx.moveTo(tx, ty); ctx.lineTo(tx + TILE, ty + TILE); ctx.moveTo(tx + TILE, ty); ctx.lineTo(tx, ty + TILE);
      }
      ctx.stroke();
    }
    if (cracks.length) { // light-cone cracks: two 45 degree lines spread from the middle of the cell before it lets go
      ctx.strokeStyle = 'rgba(200,255,255,0.8)'; ctx.beginPath();
      for (let i = 0; i < cracks.length; i += 3) {
        const cx = cracks[i], cy = cracks[i + 1], len = TILE * 0.62 * cracks[i + 2];
        ctx.moveTo(R(cx - len) + 0.5, R(cy - len) + 0.5); ctx.lineTo(R(cx + len) + 0.5, R(cy + len) + 0.5);
        ctx.moveTo(R(cx - len) + 0.5, R(cy + len) + 0.5); ctx.lineTo(R(cx + len) + 0.5, R(cy - len) + 0.5);
      }
      ctx.stroke();
    }
    if (!fly.length) return;
    for (let l = 1; l <= 3; l++) { buf.quant[l].x.imageSmoothingEnabled = true; buf.quant[l].x.drawImage(buf.c, 0, 0, W >> l, H >> l); } // the whole picture, coarser, once
    for (let i = 0; i < fly.length; i += 5) {
      const tx = fly[i], ty = fly[i + 1], u = fly[i + 2], c = fly[i + 3], r = fly[i + 4], hv = hash(c * 7 + r * 13);
      const cx = tx + TILE / 2, cy = ty + TILE / 2;
      const e = u * u, size = Math.max(2, TILE * (1 - e * 0.94)), sk = ease(clamp(u * 1.8, 0, 1));
      const lvl = Math.min(3, Math.round(u * 3)), n = TILE >> lvl, src = lvl ? buf.quant[lvl].c : buf.c; // 16, 8, 4, 2: the picture quantises
      const piece = (ox, oy, al) => {
        ctx.save();
        ctx.translate(R(lerp(cx, o.vx, e * 0.92) + ox), R(lerp(cy, o.vy, e * 0.92) + oy));
        ctx.rotate(Math.PI / 4 * sk + u * (hv - 0.5) * 1.6); ctx.scale(1, 1 - 0.42 * sk); // square -> diamond
        ctx.globalAlpha = al * (1 - u * 0.7);
        ctx.fillStyle = 'rgba(110,190,255,0.28)'; ctx.fillRect(-size / 2, -size / 2, size, size);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(src, lvl ? tx >> lvl : tx, lvl ? ty >> lvl : ty, n, n, -size / 2, -size / 2, size, size);
        ctx.strokeStyle = 'rgba(190,250,255,0.9)'; ctx.strokeRect(-size / 2 + 0.5, -size / 2 + 0.5, size - 1, size - 1);
        ctx.restore();
      };
      piece(0, 0, 1);
      if (!G.lowFx && u > 0.15 && (c + r) % 3 === 0) piece((hash(c * 3 + r + Math.floor(o.t * 12)) - 0.5) * 9, (hash(r * 5 + c + Math.floor(o.t * 12) * 3) - 0.5) * 9, 0.4); // a ghost, undecided where it is
    }
  }

  G.rift = { buffer, shatter };
})();
