// Scene 4: the light run.
// One camera, rotating. The side-scroll IS the tunnel seen edge-on: the camera yaws 90 degrees around Oru
// (side view -> behind him), the backdrop is erased far-to-near while its pixels stream toward the vanishing
// point, the track crumbles from the far end, and Oru falls through the void into the neon tunnel.
(function () {
  const G = (window.G = window.G || {});
  G.scenes = G.scenes || {};
  const { clamp, hash, rng } = G.fx;
  const W = 320, H = 180;
  const TRACK_Y = 132, UNIT = 40; // 1 world unit = 40px in the side view
  const T_RUN = 12, T_RIFT = 28, T_FALL = 2.8, T_TUNNEL = 20;
  const TOTAL = T_RUN + T_RIFT + T_FALL + T_TUNNEL;
  const sfx = (n) => G.audio && G.audio.sfx(n);
  const lerp = (a, b, s) => a + (b - a) * s;
  const ease = (s) => s * s * (3 - 2 * s);
  const TILE = 16;

  let quant, leavingEnd, arrivals, t, phase, gx, oy, vy, onGround, coyote, grace, lean, platforms, photons, got, flash, shake, stars;
  let px, camZ, obstacles, orbs, nextSpawn, signal, endT, spawnRand, shown;
  let yO, vyO, fallT, comp, V, purred;

  const FULL = 60; // photons for a complete Ember
  const gammaAt = (tt) => 1 + Math.pow(clamp(tt / TOTAL, 0, 1), 3) * 600;

  function build() {
    const r = rng(7);
    platforms = [{ x: -120, w: 380 }];
    photons = [];
    let x = 260;
    while (x < 11000) {
      x += 26 + r() * 16;
      const w = 80 + r() * 90;
      platforms.push({ x, w });
      if (platforms.length % 2 === 0) for (let i = 0; i < 4; i++) photons.push({ x: x + 16 + i * 14, h: 30 + Math.sin(i / 3 * Math.PI) * 14, on: true });
      x += w;
    }
    stars = Array.from({ length: 130 }, (_, i) => ({ x: hash(i) * 640, y: hash(i + 50) * H, f: 0.06 + hash(i + 3) * 0.55 }));
    const cc = document.createElement('canvas'); cc.width = W; cc.height = H;
    comp = { c: cc, x: cc.getContext('2d') };
    quant = [null, 1, 2, 3].map((l) => { if (!l) return null; const q = document.createElement('canvas'); q.width = W >> l; q.height = H >> l; return { c: q, x: q.getContext('2d') }; }); // the backdrop at 1/2, 1/4, 1/8: what a tile quantises to as it goes
  }

  // ---- camera ---------------------------------------------------------------
  // View params for the current moment. s=0: side view; s=1: behind Oru looking down the track.
  function computeView() {
    let s = 0;
    if (phase === 'rift') {
      const k = (t - T_RUN) / T_RIFT;
      s = ease(clamp((k - 0.42) / 0.5, 0, 1));
    } else if (phase !== 'run') s = 1;
    const th = (s * Math.PI) / 2;
    V = {
      s, sin: Math.sin(th), cos: Math.cos(th),
      D: lerp(40, 1.375, s), K: lerp(1600, 110, s), HY: lerp(96, 62, s), cx: lerp(90, 160, s),
      camY: lerp(0.9, 1, s) + (phase === 'fall' || phase === 'tunnel' || phase === 'end' ? yO : 0),
    };
  }
  // a: ahead of Oru along the track, l: lateral (toward the far side of the side view), y: up.
  function P(a, l, y) {
    const f = a * V.sin + l * V.cos + V.D;
    return [V.cx + (V.K * (a * V.cos - l * V.sin)) / f, V.HY + (V.K * (V.camY - y)) / f, f];
  }
  const R = Math.round;
  // the star colours, one per depth bucket, built once (a string per star per frame was most of the tunnel's garbage)
  const STAR_COLS = [];
  // Doppler colour for depth u (0 = passing behind, 1 = far ahead): dim red, through near-white, to bright blue.
  const shift = (u) => {
    if (u < 0.5) { const k = u * 2; return [lerp(8, 40, k), lerp(85, 12, k), lerp(42, 78, k)]; }
    const k = (u - 0.5) * 2;
    return [210, lerp(12, 75, k), lerp(78, 84, k)];
  };
  for (let i = 0; i < 12; i++) { const [h, sa, l] = shift((i + 0.5) / 12); STAR_COLS.push(`hsl(${h},${sa}%,${l + 8}%)`); }
  // A sprite tinted into one colour, baked once per sprite and colour (the slices behind Oru, the gold echoes of Ember).
  const tintCache = new Map();
  function tintOf(spr, col) {
    let m = tintCache.get(spr.r);
    if (!m) tintCache.set(spr.r, (m = new Map()));
    let c = m.get(col);
    if (!c) {
      c = document.createElement('canvas'); c.width = spr.r.width; c.height = spr.r.height;
      const g = c.getContext('2d');
      g.drawImage(spr.r, 0, 0);
      g.globalCompositeOperation = 'source-atop';
      g.fillStyle = col; g.fillRect(0, 0, c.width, c.height);
      m.set(col, c);
    }
    return c;
  }
  // The image of Ember that a photon carries: their real sprite (so it is the cat that was picked) with a gold glow around it, so it
  // still reads as light, and a black cat stays visible on a black sky.
  function glowSprite(ctx, spr, x, y, w, h, a) {
    const gold = tintOf(spr, 'rgba(255,214,120,0.95)');
    ctx.globalAlpha = a * 0.6;
    [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1]].forEach(([dx, dy]) => ctx.drawImage(gold, x + dx, y + dy, w, h));
    ctx.globalAlpha = a;
    ctx.drawImage(spr.r, x, y, w, h);
  }
  const darkOf = (spr) => tintOf(spr, 'rgba(120,80,255,0.6)');
  function quad(ctx, pts, fill, stroke) {
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(R(p[0]), R(p[1])) : ctx.moveTo(R(p[0]), R(p[1]))));
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.stroke(); }
  }
  function line3(ctx, p0, p1, col) {
    ctx.strokeStyle = col; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(R(p0[0]) + 0.5, R(p0[1]) + 0.5); ctx.lineTo(R(p1[0]) + 0.5, R(p1[1]) + 0.5); ctx.stroke();
  }

  const scene = {
    enter() {
      t = 0; phase = 'run'; gx = 0; oy = 0; vy = 0; onGround = true; coyote = 0; grace = 0; lean = 0; arrivals = []; leavingEnd = false; got = 0;
      flash = 0; shake = 0; px = 0; camZ = 0; obstacles = []; orbs = []; nextSpawn = 8; signal = 0; endT = 0;
      shown = {}; spawnRand = rng(31); yO = 0; vyO = 0; fallT = 0; purred = false;
      G.endReached = false;
      build();
      const qs = new URLSearchParams(location.search);
      if (qs.get('end')) { phase = 'end'; endT = +qs.get('end'); got = +qs.get('got') || 0; t = TOTAL; G.audio && G.audio.scene('end'); return; }
      const dbg = +qs.get('t');
      if (dbg) this.debugSeek(dbg);
    },

    update(dt) {
      t += dt;
      G.stats.photons = got; G.stats.total = FULL; // for the screenshot's banner
      arrivals = arrivals.filter((r) => t - r.at < (r.first ? 2 : 1));
      if (G.audio) G.audio.intensity = clamp(t / (T_RUN + T_RIFT + T_FALL + 12), 0, 1);
      shake = Math.max(0, shake - dt * 3);
      flash = Math.max(0, flash - dt * 1.5);
      if (phase === 'run' || phase === 'rift') this.updateRun(dt);
      else if (phase === 'fall') this.updateFall(dt);
      else if (phase === 'tunnel') this.updateTunnel(dt);
      else if (phase === 'end') {
        endT += dt;
        if (G.audio) G.audio.recon = clamp(got / FULL, 0, 1);
        G.endReached = endT > 2;
        if (((endT > 10 && G.input.jumpPressed) || endT > 19.5) && !leavingEnd) { leavingEnd = true; G.go('title'); } // no prompt: it ends, then the title returns
      }
    },

    riftK() { return clamp((t - T_RUN) / T_RIFT, 0, 1); },

    updateRun(dt) {
      const I = G.input;
      const k = phase === 'rift' ? this.riftK() : 0;
      grace = Math.max(0, grace - dt);
      // after a respawn the scroll crawls so he can land and take a run-up instead of walking off the edge again
      const speed = (90 + t * 6) * (1 + 0.25 * ((I.right ? 1 : 0) - (I.left ? 1 : 0))) * (grace > 0 ? 0.3 : 1);
      gx += speed * dt;

      const under = !this.crumbled(0) && platforms.some((p) => gx > p.x - 2 && gx < p.x + p.w + 2);
      if (onGround && !under) { onGround = false; coyote = 0.1; }
      coyote -= dt;
      if (I.jumpPressed && (onGround || coyote > 0) && k < 0.82) { vy = 230; onGround = false; coyote = 0; sfx('jump'); }
      vy -= 700 * dt;
      oy += vy * dt;
      if (under && vy <= 0 && oy <= 0 && oy > -12) { oy = 0; vy = 0; onGround = true; }
      if (oy < -170 && (phase === 'run' || k < 0.82)) {
        const prev = [...platforms].reverse().find((p) => p.x + p.w < gx);
        if (prev) gx = prev.x + prev.w * 0.35;
        grace = 0.7; oy = 24; vy = 0; flash = 0.35; shake = 0.4; sfx('hit');
      }
      for (const p of photons) {
        if (p.on && Math.abs(p.x - gx) < 9 && Math.abs(p.h - oy - 8) < 14) { p.on = false; got++; sfx('photon', got); arrivals.push({ at: t, age: got % 3, first: got === 1 }); }
      }

      if (phase === 'run' && t >= T_RUN) {
        phase = 'rift'; flash = 0.6; sfx('rift');
      }
      if (phase === 'rift') {
        if (k >= 1 || (k > 0.82 && !onGround && oy < -4)) {
          phase = 'fall'; fallT = 0; yO = oy / UNIT; vyO = vy / UNIT; shake = 1; flash = 1; sfx('fall');
        }
      }
    },

    // Is the track chunk at distance `a` (units ahead of Oru) already gone? Far chunks go first.
    crumbled(a, noise = 0) {
      if (phase !== 'rift' && phase !== 'fall') return false;
      if (phase === 'fall') return true;
      const k = this.riftK();
      const edge = lerp(26, -1.2, clamp((k - 0.76) / 0.22, 0, 1));
      return a + noise * 3.5 > edge;
    },

    updateFall(dt) {
      fallT += dt;
      vyO -= 9 * dt;
      yO += vyO * dt;
      camZ += (1 + fallT * 2.4) * dt;
      if (fallT >= T_FALL) {
        phase = 'tunnel'; px = 0; flash = 0.8; shake = 0.6;
      }
    },

    updateTunnel(dt) {
      const I = G.input;
      const tt = this.tunnelT();
      const steer = (I.right ? 1 : 0) - (I.left ? 1 : 0);
      px = clamp(px + steer * 2.4 * dt, -1.7, 1.7);
      lean += (steer - lean) * Math.min(1, dt * 6);
      const v = 6 + tt * 0.12;
      camZ += v * dt;
      nextSpawn -= v * dt;
      while (nextSpawn <= 0) {
        nextSpawn += 1.7;
        const wx = (Math.floor(spawnRand() * 5) - 2) * 0.8;
        if (spawnRand() < 0.62) obstacles.push({ wx, z: camZ + 14, hit: false });
        else orbs.push({ wx, z: camZ + 14, on: true });
      }
      for (const o of obstacles) {
        const a = o.z - camZ;
        if (!o.hit && a < 0.3 && a > -0.4 && Math.abs(o.wx - px) < 0.7) { o.hit = true; shake = 0.8; flash = 0.5; signal = Math.max(0, signal - 6); sfx('hit'); }
      }
      for (const o of orbs) {
        const a = o.z - camZ;
        if (o.on && a < 0.3 && a > -0.4 && Math.abs(o.wx - px) < 0.8) { o.on = false; got++; signal += 5; sfx('photon', got); arrivals.push({ at: t, age: got % 3 }); }
      }
      obstacles = obstacles.filter((o) => o.z - camZ > -1.2);
      orbs = orbs.filter((o) => o.z - camZ > -1.2);
      signal = clamp(signal, 0, 100);
      if (tt >= T_TUNNEL) { phase = 'end'; flash = 1; endT = 0; sfx('chime'); G.audio && G.audio.scene('end'); }
    },
    tunnelT() { return t - T_RUN - T_RIFT - T_FALL; },

    // ---- drawing ------------------------------------------------------------
    // The backdrop is painted once to `comp`, then it breaks into glass tiles: cracks spread, each tile pops
    // loose carrying its own piece of the picture, and tumbles away toward the vanishing point. Tiles behind
    // Oru (left) go first, so the break sweeps toward and past him.
    paintBackdrop(speed) {
      const L = comp.x;
      L.fillStyle = '#04030c'; L.fillRect(0, 0, W, H);
      for (let i = 0; i < 6; i++) {
        L.globalAlpha = 0.09;
        G.world.ellFill(L, 70 + i * 50 - gx * 0.01, 100 + Math.sin(i * 2) * 30, 80, 24, i % 2 ? '#3a1a7a' : '#7a1a6a');
      }
      L.globalAlpha = 1;
      const pxp = 230 - gx * 0.03;
      G.world.ellFill(L, pxp, 60, 28, 28, '#2a1850');
      for (let yy = -26; yy <= -6; yy += 4) G.world.ellFill(L, pxp - 4, 60 + yy, Math.sqrt(784 - yy * yy) * 0.9, 1, '#4a2c80');
      L.fillStyle = '#c8a0ff'; L.fillRect(pxp - 44, 66, 88, 1);
      for (const s of stars) {
        const sx = ((((s.x - gx * s.f) % 640) + 640) % 640) - 160;
        if (sx < -10 || sx > W) continue;
        const len = Math.max(1, Math.floor(speed * s.f * 0.05));
        L.fillStyle = s.f > 0.35 ? '#ffffff' : '#8a90c0';
        L.fillRect(Math.floor(sx), Math.floor(s.y), len, 1);
      }
    },

    // Where quantum meets Einstein. The picture is a lattice of discrete pixels (quantum); as the rift opens, spacetime shears the
    // cells into diamonds along the light-cone diagonals (relativity). The far distance goes first and the break-up works
    // toward the viewer, so the background is what disappears. Each cell quantises as it goes: its picture falls to coarser and
    // coarser pixels, and a ghost of it flickers beside it, undecided where it is. Emptied cells show the lattice behind them.
    drawBackdrop(ctx, k) {
      const speed = (90 + t * 6) * (1 + k * 1.5);
      this.paintBackdrop(speed);
      ctx.drawImage(comp.c, 0, 0);
      if (k <= 0) return;
      const f = clamp(k / 0.72, 0, 1), cols = W / TILE, rows = Math.ceil(H / TILE);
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
      for (let l = 1; l <= 3; l++) { quant[l].x.imageSmoothingEnabled = true; quant[l].x.drawImage(comp.c, 0, 0, W >> l, H >> l); } // the whole picture, coarser, once
      for (let i = 0; i < fly.length; i += 5) {
        const tx = fly[i], ty = fly[i + 1], u = fly[i + 2], c = fly[i + 3], r = fly[i + 4], hv = hash(c * 7 + r * 13);
        const cx = tx + TILE / 2, cy = ty + TILE / 2;
        const e = u * u, size = Math.max(2, TILE * (1 - e * 0.94)), sk = ease(clamp(u * 1.8, 0, 1));
        const lvl = Math.min(3, Math.round(u * 3)), n = TILE >> lvl, src = lvl ? quant[lvl].c : comp.c; // 16, 8, 4, 2: the picture quantises
        const piece = (ox, oy, al) => {
          ctx.save();
          ctx.translate(R(lerp(cx, V.cx, e * 0.92) + ox), R(lerp(cy, V.HY, e * 0.92) + oy));
          ctx.rotate(Math.PI / 4 * sk + u * (hv - 0.5) * 1.6); ctx.scale(1, 1 - 0.42 * sk); // square -> diamond
          ctx.globalAlpha = al * (1 - u * 0.7);
          ctx.fillStyle = 'rgba(110,190,255,0.28)'; ctx.fillRect(-size / 2, -size / 2, size, size);
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(src, lvl ? tx >> lvl : tx, lvl ? ty >> lvl : ty, n, n, -size / 2, -size / 2, size, size);
          ctx.strokeStyle = 'rgba(190,250,255,0.9)'; ctx.strokeRect(-size / 2 + 0.5, -size / 2 + 0.5, size - 1, size - 1);
          ctx.restore();
        };
        piece(0, 0, 1);
        if (!G.lowFx && u > 0.15 && (c + r) % 3 === 0) piece((hash(c * 3 + r + Math.floor(t * 12)) - 0.5) * 9, (hash(r * 5 + c + Math.floor(t * 12) * 3) - 0.5) * 9, 0.4); // a ghost, undecided where it is
      }
    },

    // The lattice under the track: the light-cone diagonals of a spacetime diagram, bent into a well by the mass of what stands on it.
    drawVoidGrid(ctx, k) {
      const a = clamp((k - 0.15) / 0.5, 0, 1) * (phase === 'rift' ? 1 : 0);
      if (a <= 0) return;
      ctx.globalAlpha = a * 0.55;
      ctx.strokeStyle = '#3affd0'; ctx.lineWidth = 1; ctx.beginPath(); // the whole lattice is one path, stroked once
      const Y = (aa, l) => -0.45 - 0.4 * Math.exp(-(aa * aa + l * l) / 7);
      const seg = (a0, l0, a1, l1) => {
        const N = G.lowFx ? 7 : 14;
        let pa = a0, pl = l0;
        for (let i = 1; i <= N; i++) {
          const ta = a0 + ((a1 - a0) * i) / N, tl = l0 + ((l1 - l0) * i) / N, p0 = P(pa, pl, Y(pa, pl)), p1 = P(ta, tl, Y(ta, tl));
          ctx.moveTo(R(p0[0]) + 0.5, R(p0[1]) + 0.5); ctx.lineTo(R(p1[0]) + 0.5, R(p1[1]) + 0.5);
          pa = ta; pl = tl;
        }
      };
      for (let n = -14; n <= 32; n += 1.6) {
        let lo = Math.max(-8, -3 - n), hi = Math.min(8, 24 - n); // a = n + l, kept within the drawn stretch of track
        if (lo < hi) seg(n + lo, lo, n + hi, hi);
        lo = Math.max(-8, n - 24); hi = Math.min(8, n + 3);      // a = n - l
        if (lo < hi) seg(n - lo, lo, n - hi, hi);
      }
      ctx.stroke();
      ctx.globalAlpha = 1;
    },

    // Track chunks (one unit long), photons and Oru, drawn far to near.
    drawWorld3D(ctx) {
      const items = [];
      const hue = (t * 40) % 360;
      platforms.forEach((p) => {
        const a0 = (p.x - gx) / UNIT, a1 = (p.x + p.w - gx) / UNIT;
        if (a1 < -3 || a0 > 18) return;
        for (let c = Math.floor(a0); c < a1; c++) {
          const ca = Math.max(a0, c), cb = Math.min(a1, c + 1);
          if (cb - ca < 0.02 || cb < -3 || ca > 18) continue;
          const nz = hash(Math.floor(p.x + c * 7) * 0.13);
          if (this.crumbled(ca, nz)) continue;
          items.push({ key: cb, draw: () => this.chunk(ctx, ca, cb, hue + ca * 18) });
        }
      });
      if (phase === 'run' || phase === 'rift') {
        photons.forEach((p) => {
          const a = (p.x - gx) / UNIT;
          if (!p.on || a < -3 || a > 18) return;
          items.push({ key: a, draw: () => {
            const [sx, sy, f] = P(a, 0, p.h / UNIT), sz = Math.max(2, R((V.K / f / UNIT) * 3));
            ctx.fillStyle = Math.floor(t * 8 + p.x) % 2 ? '#ffe48a' : '#ff9422';
            ctx.fillRect(R(sx - sz / 2), R(sy - sz / 2), sz, sz);
          } });
        });
      }
      items.push({ key: 0.001, draw: () => this.drawOru(ctx) });
      items.sort((a, b) => b.key - a.key).forEach((it) => it.draw());
    },

    chunk(ctx, a0, a1, hue) {
      const top = [P(a0, -1.2, 0), P(a1, -1.2, 0), P(a1, 1.2, 0), P(a0, 1.2, 0)];
      if (top.some((p) => p[2] < 0.15)) return;
      const edge = `hsl(${hue % 360},100%,62%)`;
      if (V.cos > 0.25) {
        const side = [P(a0, -1.2, 0), P(a1, -1.2, 0), P(a1, -1.2, -0.28), P(a0, -1.2, -0.28)];
        quad(ctx, side, '#1b2a5a');
      }
      quad(ctx, top, '#243a7a', edge);
    },

    drawOru(ctx) {
      const worldY = phase === 'run' || phase === 'rift' ? oy / UNIT : yO;
      const [sx, sy, f] = P(0, 0, worldY);
      const sc = V.K / f / UNIT;
      const deep = phase === 'fall' || phase === 'tunnel';
      // In the tunnel the camera is behind him and he runs away from it, so he is drawn from behind, not in profile.
      const S = deep ? G.spr.oruBack : G.spr.oru;
      const k = phase === 'rift' ? this.riftK() : 0;
      let spr;
      if (phase === 'fall') spr = S.jump;
      else if (phase === 'tunnel' || phase === 'end') spr = S.walk[Math.floor(t * 10) % 4];
      else spr = onGround ? S.walk[Math.floor(t * 9) % 4] : S.jump;
      const w = R(spr.w * sc), h = R(spr.h * sc);
      const frac = clamp(got / FULL, 0, 1);
      if (frac > 0) G.world.glow(ctx, R(sx), R(sy - 16 * sc), R(14 * sc), '#ff9422', 0.07 + 0.3 * frac);
      ctx.save();
      ctx.translate(R(sx), R(sy));
      if (deep && phase === 'tunnel') { // floor glow under his feet, so he stands in the space and not on it
        ctx.fillStyle = 'rgba(130,90,255,0.28)';
        ctx.beginPath(); ctx.ellipse(0, 0, w * 0.34, Math.max(1.5, sc * 1.5), 0, 0, Math.PI * 2); ctx.fill();
      }
      if (phase === 'fall') ctx.rotate(Math.sin(fallT * 5) * 0.5 * Math.min(1, fallT));
      if (k > 0.8 && phase === 'rift') ctx.rotate(Math.sin(t * 9) * 0.06);
      if (deep) ctx.rotate(lean * 0.09); // banks into the turn
      const ox = -R(w / 2), oy2 = -h + R(sc * spr.foot);
      if (deep) {
        // thickness: violet slices stacked behind him, swinging with the steer, so he reads as a body and not a decal
        const slices = 5, dark = darkOf(spr);
        for (let i = slices; i >= 1; i--) { // depth runs away from us, toward the vanishing point: up the screen
          ctx.drawImage(dark, ox + R(-lean * 0.7 * i), oy2 + R(-0.6 * i), w, h);
        }
      }
      ctx.drawImage(spr.r, ox, oy2, w, h);
      ctx.restore();
    },

    // In the side view, catching a photon sends a gold image of Ember up from him: this is how the game says what the
    // photons are. The first one is slower and larger so it registers; later ones are quick reminders.
    drawArrivalsRun(ctx) {
      const S = G.spr.ember, AGES = [{ spr: S.sit, k: 0.7 }, { spr: S.hop, k: 0.9 }, { spr: S.idle, k: 1 }];
      const [sx, sy] = P(0, 0, oy / UNIT);
      for (const r of arrivals) {
        const u = clamp((t - r.at) / (r.first ? 2 : 1), 0, 1), g = AGES[r.age], k = g.k * (r.first ? 1.7 : 1);
        const w = R(g.spr.w * k), h = R(g.spr.h * k);
        const a = Math.sin(Math.min(1, u * 1.4) * Math.PI) * 0.9 * (u > 0.7 ? (1 - u) / 0.3 : 1);
        glowSprite(ctx, g.spr, R(sx + 24 - w / 2 + u * 10), R(sy - 40 - h - u * 22), w, h, a);
      }
      ctx.globalAlpha = 1;
    },

    drawRunPhase(ctx) {
      const k = phase === 'rift' ? this.riftK() : 0;
      ctx.fillStyle = '#04030c'; ctx.fillRect(0, 0, W, H);
      this.drawBackdrop(ctx, k);
      this.drawVoidGrid(ctx, k);
      this.drawWorld3D(ctx);
      this.drawArrivalsRun(ctx);
    },

    // Headlight effect: at speed the whole sky bunches into a cone ahead, blue and bright; what is behind goes dim
    // and red. A bloom at the vanishing point, and stars that stream out of it and redden as they pass.
    drawStreams(ctx, ringA) {
      const vx = V.cx, vy = V.HY;
      ctx.globalAlpha = ringA;
      G.world.glow(ctx, vx, vy, 22, '#b8d4ff', 0.3);
      ctx.globalAlpha = ringA;
      for (let i = 0; i < (G.lowFx ? 55 : 90); i++) {
        const ang = hash(i * 3.1) * Math.PI * 2, rad0 = 0.25 + hash(i * 7.7 + 1) * 1.6;
        const d = (((hash(i * 5.3 + 2) - camZ * 0.05) % 1) + 1) % 1; // 0 = passing us, 1 = far ahead
        const r = rad0 * 150 * Math.pow(1 - d, 1.8);
        const x = R(vx + Math.cos(ang) * r), y = R(vy + Math.sin(ang) * r * 0.7);
        if (x < 0 || x >= W || y < 0 || y >= H) continue;
        ctx.fillStyle = STAR_COLS[Math.min(11, (d * 12) | 0)];
        ctx.globalAlpha = ringA * (0.25 + 0.75 * d);
        const sz = d < 0.22 ? 2 : 1;
        ctx.fillRect(x, y, sz, sz);
        if (d < 0.5) ctx.fillRect(R(vx + (x - vx) * 0.94), R(vy + (y - vy) * 0.94), 1, 1); // short streak
      }
      ctx.globalAlpha = 1;
    },

    // The valley he left, redshifted and dimming behind him; the home smoke is the last thing in it.
    drawLeftBehind(ctx) {
      const e = phase === 'fall' ? fallT : T_FALL + this.tunnelT();
      const u = clamp(e / (T_FALL + T_TUNNEL), 0, 1);
      const r = lerp(64, 4, Math.pow(u, 0.55)), cx = 160, cy = lerp(8, 20, u);
      const a = 0.85 * (1 - u * 0.5);
      ctx.globalAlpha = a * 0.5; G.world.ellFill(ctx, cx, cy, r * 1.35, r * 1.2, '#3a0e10');
      ctx.globalAlpha = a; G.world.ellFill(ctx, cx, cy, r, r * 0.92, '#7a2418');
      ctx.globalAlpha = a * 0.8; G.world.ellFill(ctx, cx - r * 0.2, cy - r * 0.18, r * 0.62, r * 0.5, '#a63826');
      ctx.fillStyle = '#d9867a'; ctx.globalAlpha = a; // one thin thread of smoke
      ctx.fillRect(R(cx + r * 0.1), R(cy - r * 0.9 - Math.max(3, r * 0.7)), 1, Math.max(3, R(r * 0.7)));
      ctx.globalAlpha = 1;
    },

    drawTunnelGeometry(ctx, ringA) {
      this.drawStreams(ctx, ringA);
      const dy = yO; // geometry follows Oru as he falls
      // rings, far to near; each is a rectangle in the lateral/vertical plane at distance a
      const sp = 0.7, items = [];
      // later images of the same light: a photon is seen again, fainter, farther along and off to one side, like a lens
      orbs.forEach((o) => { if (o.on) [[0.9, 0.6, 0.5], [1.8, -0.5, 0.3]].forEach(([da, dx, al]) => items.push({ a: o.z - camZ + da, o, kind: 'ghost', dx, al })); });
      for (let n = Math.ceil((camZ - 1) / sp); n * sp - camZ < 14; n++) items.push({ a: n * sp - camZ, ring: n });
      obstacles.forEach((o) => items.push({ a: o.z - camZ, o, kind: 'obs' }));
      orbs.forEach((o) => items.push({ a: o.z - camZ, o, kind: 'orb' }));
      items.push({ a: 0, oru: true });
      items.sort((p, q) => q.a - p.a);

      ctx.globalAlpha = ringA;
      for (const wx of [-2.2, -1.1, 0, 1.1, 2.2]) line3(ctx, P(0.2, -(wx - px), dy), P(16, -(wx - px), dy), 'rgba(120,80,255,0.6)');
      for (const wx of [-2.2, 2.2]) line3(ctx, P(0.2, -(wx - px), dy + 2.4), P(16, -(wx - px), dy + 2.4), 'rgba(255,80,200,0.55)');
      ctx.globalAlpha = 1;

      for (const it of items) {
        const a = it.a, f = a * V.sin + V.D;
        if (it.oru) { this.drawOru(ctx); continue; }
        if (f < 0.35) continue;
        const fade = clamp(1.2 - f / 15, 0, 1);
        if (it.ring !== undefined) {
          const tl = P(a, -(-2.2 - px), dy + 2.4), br = P(a, -(2.2 - px), dy);
          ctx.globalAlpha = ringA;
          const u = clamp(a / 12, 0, 1); // near = passing behind us = red and dim; far = ahead = blue-white and bright
          { const [h, sa, l] = shift(u); ctx.strokeStyle = `hsla(${h},${sa}%,${l}%,${fade * (0.45 + 0.55 * u)})`; }
          ctx.strokeRect(R(Math.min(tl[0], br[0])) + 0.5, R(tl[1]) + 0.5, R(Math.abs(br[0] - tl[0])), R(br[1] - tl[1]));
          ctx.globalAlpha = 1;
        } else if (it.kind === 'obs') {
          const p0 = P(a, -(it.o.wx + 0.4 - px), dy + 0.8), p1 = P(a, -(it.o.wx - 0.4 - px), dy);
          ctx.fillStyle = it.o.hit ? '#552' : `hsl(340,90%,${30 + fade * 25}%)`;
          ctx.fillRect(R(Math.min(p0[0], p1[0])), R(p0[1]), R(Math.abs(p1[0] - p0[0])), R(p1[1] - p0[1]));
          ctx.fillStyle = '#ff9ac0'; ctx.fillRect(R(Math.min(p0[0], p1[0])), R(p0[1]), R(Math.abs(p1[0] - p0[0])), 1);
        } else if (it.kind === 'ghost') {
          const c = P(a, -(it.o.wx + it.dx - px), dy + 0.5), gr = Math.max(1, R(4 / f));
          ctx.globalAlpha = it.al; ctx.fillStyle = '#ffd89a'; ctx.fillRect(R(c[0]) - gr, R(c[1]) - gr, gr * 2, gr * 2); ctx.globalAlpha = 1;
        } else if (it.kind === 'orb' && it.o.on) {
          const c = P(a, -(it.o.wx - px), dy + 0.5);
          const r = Math.max(1, R(5 / f));
          ctx.fillStyle = '#ff9422'; ctx.fillRect(R(c[0]) - r, R(c[1]) - r, r * 2, r * 2);
          ctx.fillStyle = '#ffe48a'; ctx.fillRect(R(c[0]) - (r >> 1), R(c[1]) - (r >> 1), Math.max(1, r), Math.max(1, r));
        }
      }
    },

    drawFallPhase(ctx) {
      ctx.fillStyle = '#05030f'; ctx.fillRect(0, 0, W, H);
      const ringA = clamp(fallT / 2, 0, 1);
      // remnants of the track recede overhead while the tunnel assembles around him
      this.drawLeftBehind(ctx);
      this.drawWorld3DRemnants(ctx);
      this.drawTunnelGeometry(ctx, ringA);
    },
    drawWorld3DRemnants(ctx) {
      ctx.globalAlpha = clamp(1 - fallT / 1.4, 0, 1) * 0.8;
      for (const p of platforms) {
        const a0 = (p.x - gx) / UNIT, a1 = (p.x + p.w - gx) / UNIT;
        if (a1 < -1 || a0 > 6) continue;
        for (let c = Math.floor(a0); c < a1; c++) {
          if (hash(Math.floor(p.x + c * 7) * 0.13) < 0.55) continue;
          const ca = Math.max(a0, c), cb = Math.min(a1, c + 1);
          if (cb - ca > 0.02) this.chunk(ctx, ca, cb, (t * 40 + ca * 18) % 360);
        }
      }
      ctx.globalAlpha = 1;
    },
    // Each photon he catches is a moment of Ember: a gold image of Ember at one age (cub, young, grown) arrives out of the
    // light ahead, grows toward him and fades. Different ages stand for different arrival times of the same light.
    drawArrivals(ctx) {
      const S = G.spr.ember, AGES = [{ spr: S.sit, k: 0.7 }, { spr: S.hop, k: 0.9 }, { spr: S.idle, k: 1 }];
      for (const r of arrivals) {
        const u = clamp((t - r.at) / 1, 0, 1), g = AGES[r.age];
        const x = lerp(V.cx, V.cx - 40, u * u) - (g.spr.w * g.k) / 2, y = lerp(V.HY + 6, 96, u * u) - g.spr.h * g.k;
        glowSprite(ctx, g.spr, R(x), R(y), R(g.spr.w * g.k * (0.25 + 0.75 * u)), R(g.spr.h * g.k * (0.25 + 0.75 * u)), Math.sin(u * Math.PI) * 0.85);
      }
      ctx.globalAlpha = 1;
    },
    drawTunnelPhase(ctx) {
      ctx.fillStyle = '#05030f'; ctx.fillRect(0, 0, W, H);
      this.drawLeftBehind(ctx);
      this.drawTunnelGeometry(ctx, 1);
      this.drawArrivals(ctx);
      ctx.fillStyle = 'rgba(126,232,255,0.5)';
      ctx.fillRect(R(160 + px * 12) - 1, 172, 3, 2);
    },

    // Ember, rebuilt from exactly as much light as Oru caught. No number, no words.
    drawEnd(ctx) {
      ctx.fillStyle = '#04030c'; ctx.fillRect(0, 0, W, H);
      this.paintBackdrop(60);
      ctx.drawImage(comp.c, 0, 0);
      // the thread of smoke from his own fire, still burning far behind, goes out while they are rebuilt
      G.world.smoke(ctx, 12, H - 8, t, { h: 70, k: 1.4, a: 0.5 * (1 - clamp((endT - 1.5) / 6.5, 0, 1)) });
      const final = clamp(got / FULL, 0, 1);
      // They assemble over a few seconds (up to what was caught), hold, then come apart the way they were built, eyes first.
      // What the light kept is one warm star among the cold ones; then the dark, and the title comes back on its own.
      const dissolve = clamp((endT - 9.5) / 3.5, 0, 1);
      const shownFrac = Math.min(final, endT / 7) * (1 - dissolve);
      if (dissolve < 1) G.reveal.draw(ctx, W / 2, 30, 4, shownFrac, t); // (its unrevealed-pixel shimmer would read as debris once they are gone)
      if (final >= 0.999 && endT > 8 && !purred) { purred = true; sfx('purr'); }
      const sa = clamp((endT - 11) / 2.5, 0, 1);
      if (sa > 0) {
        const sx = W / 2, sy = 86, pl = 0.88 + 0.12 * Math.sin(t * 3);
        ctx.globalAlpha = sa;
        G.world.glow(ctx, sx, sy, R(16 * pl), '#ffd27a', 0.3);
        ctx.fillStyle = '#ffe48a'; ctx.fillRect(sx - 6, sy, 13, 1); ctx.fillRect(sx, sy - 6, 1, 13);
        ctx.fillStyle = '#fff6d0'; ctx.fillRect(sx - 1, sy - 1, 3, 3);
        ctx.globalAlpha = 1;
      }
      const fade = clamp((endT - 16.5) / 2.2, 0, 1);
      if (fade > 0) { ctx.fillStyle = `rgba(4,3,12,${fade})`; ctx.fillRect(0, 0, W, H); }
    },

    draw(ctx) {
      computeView();
      if (shake > 0) ctx.translate(Math.round((Math.random() - 0.5) * 6 * shake), Math.round((Math.random() - 0.5) * 6 * shake));
      if (phase === 'run' || phase === 'rift') { this.drawRunPhase(ctx) }
      else if (phase === 'fall') { this.drawFallPhase(ctx) }
      else if (phase === 'tunnel') { this.drawTunnelPhase(ctx) }
      else this.drawEnd(ctx);
      if (flash > 0) {
        ctx.fillStyle = `rgba(255,255,255,${clamp(flash, 0, 1) * 0.85})`;
        ctx.fillRect(-8, -8, W + 16, H + 16);
      }
    },

    // debug: ?t=20 starts mid-rift for screenshots
    debugSeek(tt) {
      t = tt; gx = tt * 140;
      const f0 = T_RUN + T_RIFT;
      if (tt >= f0 + T_FALL) { phase = 'tunnel'; yO = -9; camZ = 5; }
      else if (tt >= f0) { phase = 'fall'; fallT = tt - f0; yO = -fallT * 2; vyO = -fallT * 4; }
      else if (tt >= T_RUN) phase = 'rift';
    },
  };
  G.scenes.lightrun = scene;
})();
