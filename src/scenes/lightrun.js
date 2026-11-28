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

  let t, phase, gx, oy, vy, onGround, coyote, platforms, photons, got, flash, shake, stars;
  let px, camZ, obstacles, orbs, nextSpawn, signal, endT, spawnRand, shown;
  let yO, vyO, fallT, comp, V;

  const gammaAt = (tt) => 1 + Math.pow(clamp(tt / TOTAL, 0, 1), 3) * 600;

  function build() {
    const r = rng(7);
    platforms = [{ x: -120, w: 380 }];
    photons = [];
    let x = 260;
    while (x < 4200) {
      x += 26 + r() * 16;
      const w = 80 + r() * 90;
      platforms.push({ x, w });
      for (let i = 0; i < 4; i++) photons.push({ x: x + 16 + i * 14, h: 30 + Math.sin(i / 3 * Math.PI) * 14, on: true });
      x += w;
    }
    stars = Array.from({ length: 130 }, (_, i) => ({ x: hash(i) * 640, y: hash(i + 50) * H, f: 0.06 + hash(i + 3) * 0.55 }));
    const cc = document.createElement('canvas'); cc.width = W; cc.height = H;
    comp = { c: cc, x: cc.getContext('2d') };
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
      t = 0; phase = 'run'; gx = 0; oy = 0; vy = 0; onGround = true; coyote = 0; got = 0;
      flash = 0; shake = 0; px = 0; camZ = 0; obstacles = []; orbs = []; nextSpawn = 8; signal = 0; endT = 0;
      shown = {}; spawnRand = rng(31); yO = 0; vyO = 0; fallT = 0;
      G.endReached = false;
      build();
      G.caption('RIDE THE LIGHT. SPACE TO JUMP. COLLECT THE PHOTONS.', 4);
      const dbg = +new URLSearchParams(location.search).get('t');
      if (dbg) this.debugSeek(dbg);
    },

    update(dt) {
      t += dt;
      if (G.audio) G.audio.intensity = clamp(t / (T_RUN + T_RIFT + T_FALL + 12), 0, 1);
      shake = Math.max(0, shake - dt * 3);
      flash = Math.max(0, flash - dt * 1.5);
      if (phase === 'run' || phase === 'rift') this.updateRun(dt);
      else if (phase === 'fall') this.updateFall(dt);
      else if (phase === 'tunnel') this.updateTunnel(dt);
      else if (phase === 'end') {
        endT += dt;
        G.endReached = endT > 2;
        if (endT > 7 && G.input.jumpPressed) G.go('title');
      }
    },

    riftK() { return clamp((t - T_RUN) / T_RIFT, 0, 1); },

    updateRun(dt) {
      const I = G.input;
      const k = phase === 'rift' ? this.riftK() : 0;
      const speed = (90 + t * 6) * (1 + 0.25 * ((I.right ? 1 : 0) - (I.left ? 1 : 0)));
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
        if (prev) gx = prev.x + prev.w - 30;
        oy = 24; vy = 0; flash = 0.35; shake = 0.4; sfx('hit');
      }
      for (const p of photons) {
        if (p.on && Math.abs(p.x - gx) < 9 && Math.abs(p.h - oy - 8) < 14) { p.on = false; got++; sfx('photon'); }
      }

      if (phase === 'run' && t >= T_RUN) {
        phase = 'rift'; flash = 0.6; sfx('rift');
        G.caption('THE BACKGROUND IS COMING APART.', 3.4);
      }
      if (phase === 'rift') {
        if (k > 0.2 && !shown.t) { shown.t = true; G.caption('REALITY IS BREAKING INTO TILES.', 3.4); }
        if (k > 0.55 && !shown.o) { shown.o = true; G.caption('ORU DID NOT CHOOSE THIS.', 3); }
        if (k > 0.8 && !shown.f) { shown.f = true; G.caption('EVEN THE GROUND IS LEAVING.', 2.6); }
        if (k >= 1 || (k > 0.82 && !onGround && oy < -4)) {
          phase = 'fall'; fallT = 0; yO = oy / UNIT; vyO = vy / UNIT; shake = 1; flash = 1; sfx('fall');
          G.caption('A THIRD DIRECTION. HE FALLS INTO IT.', 3.4);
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
        G.caption('STEER WITH < >. STAY IN THE LIGHT.', 4);
      }
    },

    updateTunnel(dt) {
      const I = G.input;
      const tt = this.tunnelT();
      px = clamp(px + ((I.right ? 1 : 0) - (I.left ? 1 : 0)) * 2.4 * dt, -1.7, 1.7);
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
        if (o.on && a < 0.3 && a > -0.4 && Math.abs(o.wx - px) < 0.8) { o.on = false; got++; signal += 5; sfx('photon'); }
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

    drawBackdrop(ctx, k) {
      const speed = (90 + t * 6) * (1 + k * 1.5);
      this.paintBackdrop(speed);
      ctx.drawImage(comp.c, 0, 0);
      if (k <= 0) return;
      const f = clamp(k / 0.72, 0, 1), cols = W / TILE, rows = Math.ceil(H / TILE);
      const CRACK = 0.07, FLIGHT = 0.3;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const key = 0.6 * hash(c + r * 31 + 5) + 0.4 * (c / cols);
          const d = f - key * 0.62;
          if (d <= 0) continue;
          const tx = c * TILE, ty = r * TILE, hv = hash(c * 7 + r * 13);
          if (d < CRACK) {
            // hairline cracks spread across the tile before it lets go
            const g = d / CRACK;
            ctx.strokeStyle = `rgba(200,255,255,${0.5 + 0.5 * g})`;
            ctx.lineWidth = 1;
            for (let n = 0; n < 3; n++) {
              const a = hv * 6 + n * 2.1, len = TILE * 0.55 * g;
              ctx.beginPath(); ctx.moveTo(tx + TILE / 2 + 0.5, ty + TILE / 2 + 0.5);
              ctx.lineTo(R(tx + TILE / 2 + Math.cos(a) * len) + 0.5, R(ty + TILE / 2 + Math.sin(a) * len) + 0.5); ctx.stroke();
            }
            continue;
          }
          const u = clamp((d - CRACK) / FLIGHT, 0, 1);
          ctx.fillStyle = '#04030c'; ctx.fillRect(tx, ty, TILE, TILE);
          ctx.strokeStyle = `rgba(58,255,208,${0.1 + 0.3 * (1 - u)})`;
          ctx.strokeRect(tx + 0.5, ty + 0.5, TILE - 1, TILE - 1);
          if (u < 1) {
            const e = u * u, size = Math.max(2, TILE * (1 - e * 0.94));
            const px = lerp(tx + TILE / 2, V.cx, e * 0.92), py = lerp(ty + TILE / 2, V.HY, e * 0.92);
            ctx.save();
            ctx.translate(R(px), R(py));
            ctx.rotate(u * (hv - 0.5) * 7);
            ctx.globalAlpha = 1 - u * 0.7;
            ctx.fillStyle = 'rgba(110,190,255,0.28)'; ctx.fillRect(-size / 2, -size / 2, size, size);
            ctx.drawImage(comp.c, tx, ty, TILE, TILE, -size / 2, -size / 2, size, size);
            ctx.strokeStyle = 'rgba(190,250,255,0.9)';
            ctx.strokeRect(-size / 2 + 0.5, -size / 2 + 0.5, size - 1, size - 1);
            ctx.restore();
          }
        }
      }
    },

    drawVoidGrid(ctx, k) {
      const a = clamp((k - 0.15) / 0.5, 0, 1) * (phase === 'rift' ? 1 : 0);
      if (a <= 0) return;
      ctx.globalAlpha = a * 0.55;
      const col = '#3affd0';
      for (let l = -8; l <= 8; l += 1.2) line3(ctx, P(-3, l, -0.45), P(24, l, -0.45), col);
      for (let aa = -3; aa <= 24; aa += 1) line3(ctx, P(aa, -8, -0.45), P(aa, 8, -0.45), col);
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
            ctx.fillStyle = Math.floor(t * 8 + p.x) % 2 ? '#ffffff' : '#7ee8ff';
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
      const S = G.spr.oru;
      const k = phase === 'rift' ? this.riftK() : 0;
      let spr;
      if (phase === 'fall') spr = S.jump;
      else if (phase === 'tunnel' || phase === 'end') spr = S.walk[Math.floor(t * 10) % 4];
      else spr = onGround ? S.walk[Math.floor(t * 9) % 4] : S.jump;
      const w = R(spr.w * sc), h = R(spr.h * sc);
      ctx.save();
      ctx.translate(R(sx), R(sy));
      if (phase === 'fall') ctx.rotate(Math.sin(fallT * 5) * 0.5 * Math.min(1, fallT));
      if (k > 0.8 && phase === 'rift') ctx.rotate(Math.sin(t * 9) * 0.06);
      ctx.drawImage(spr.r, -R(w / 2), -h + R(sc * spr.foot), w, h);
      ctx.restore();
    },

    drawRunPhase(ctx) {
      const k = phase === 'rift' ? this.riftK() : 0;
      ctx.fillStyle = '#04030c'; ctx.fillRect(0, 0, W, H);
      this.drawBackdrop(ctx, k);
      this.drawVoidGrid(ctx, k);
      this.drawWorld3D(ctx);
    },

    drawTunnelGeometry(ctx, ringA) {
      const hueBase = t * 90;
      const dy = yO; // geometry follows Oru as he falls
      // rings, far to near; each is a rectangle in the lateral/vertical plane at distance a
      const sp = 0.7, items = [];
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
          ctx.strokeStyle = `hsla(${(it.ring * 22 + hueBase) % 360},100%,62%,${fade})`;
          ctx.strokeRect(R(Math.min(tl[0], br[0])) + 0.5, R(tl[1]) + 0.5, R(Math.abs(br[0] - tl[0])), R(br[1] - tl[1]));
          ctx.globalAlpha = 1;
        } else if (it.kind === 'obs') {
          const p0 = P(a, -(it.o.wx + 0.4 - px), dy + 0.8), p1 = P(a, -(it.o.wx - 0.4 - px), dy);
          ctx.fillStyle = it.o.hit ? '#552' : `hsl(340,90%,${30 + fade * 25}%)`;
          ctx.fillRect(R(Math.min(p0[0], p1[0])), R(p0[1]), R(Math.abs(p1[0] - p0[0])), R(p1[1] - p0[1]));
          ctx.fillStyle = '#ff9ac0'; ctx.fillRect(R(Math.min(p0[0], p1[0])), R(p0[1]), R(Math.abs(p1[0] - p0[0])), 1);
        } else if (it.kind === 'orb' && it.o.on) {
          const c = P(a, -(it.o.wx - px), dy + 0.5);
          const r = Math.max(1, R(5 / f));
          ctx.fillStyle = '#7ee8ff'; ctx.fillRect(R(c[0]) - r, R(c[1]) - r, r * 2, r * 2);
          ctx.fillStyle = '#fff'; ctx.fillRect(R(c[0]) - (r >> 1), R(c[1]) - (r >> 1), Math.max(1, r), Math.max(1, r));
        }
      }
    },

    drawFallPhase(ctx) {
      ctx.fillStyle = '#05030f'; ctx.fillRect(0, 0, W, H);
      const ringA = clamp(fallT / 2, 0, 1);
      // remnants of the track recede overhead while the tunnel assembles around him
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
    drawTunnelPhase(ctx) {
      ctx.fillStyle = '#05030f'; ctx.fillRect(0, 0, W, H);
      this.drawTunnelGeometry(ctx, 1);
      ctx.fillStyle = 'rgba(126,232,255,0.5)';
      ctx.fillRect(R(160 + px * 12) - 1, 172, 3, 2);
    },

    drawHud(ctx) {
      const tt = clamp(t, 0, TOTAL);
      const gm = gammaAt(tt);
      const beta = Math.sqrt(1 - 1 / (gm * gm));
      const home = Math.round(0.5 * tt * gm);
      ctx.fillStyle = 'rgba(8,4,16,0.7)'; ctx.fillRect(4, 4, 108, 35);
      G.fx.text(ctx, 'BETA ' + beta.toFixed(5), 8, 7, '#7ee8ff');
      G.fx.text(ctx, 'GAMMA ' + gm.toFixed(1), 8, 17, '#ff9ac0');
      G.fx.text(ctx, 'HOME +' + home + ' YRS', 8, 27, '#ffe08a');
      ctx.fillStyle = 'rgba(8,4,16,0.7)'; ctx.fillRect(244, 4, 72, phase === 'tunnel' ? 38 : 15);
      G.fx.text(ctx, 'PHOTONS ' + got, 248, 7, '#fff');
      if (phase === 'tunnel') {
        ctx.fillStyle = '#1a1030'; ctx.fillRect(248, 19, 64, 6);
        ctx.fillStyle = '#7ee8ff'; ctx.fillRect(249, 20, Math.round(62 * signal / 100), 4);
        G.fx.text(ctx, 'SIGNAL', 248, 29, '#7ee8ff');
      }
    },

    drawEnd(ctx) {
      ctx.fillStyle = '#04030c'; ctx.fillRect(0, 0, W, H);
      this.paintBackdrop(60);
      ctx.drawImage(comp.c, 0, 0);
      const a = clamp(endT / 2, 0, 1);
      // Ember, rebuilt from light, scanning in line by line
      const img = G.spr.ember.idle.r, s = 4;
      const cw = img.width * s, ch = img.height * s;
      const ox = Math.round((W - cw) / 2), oy2 = 20;
      const lines = Math.floor(clamp(endT / 3, 0, 1) * img.height);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let row = 0; row < lines; row++) {
        const jitter = Math.round(Math.sin(row * 0.9 + t * 6) * (1 - clamp(endT / 4, 0, 1)) * 8);
        ctx.globalAlpha = 0.95 * a;
        ctx.drawImage(img, 0, row, img.width, 1, ox + jitter, oy2 + row * s, cw, s);
      }
      ctx.restore();
      void ch;
      const home = Math.round(0.5 * TOTAL * gammaAt(TOTAL));
      if (endT > 3) G.fx.textC(ctx, 'THE LIGHT REMEMBERS EMBER.', 122, '#fff6dc', 1);
      if (endT > 4.2) G.fx.textC(ctx, 'THE VALLEY HAS AGED ' + home + ' YEARS.', 134, '#ffe08a', 1);
      if (endT > 5.4) G.fx.textC(ctx, 'TO BE CONTINUED', 150, '#7ee8ff', 2);
      if (endT > 7 && Math.floor(t * 2) % 2) G.fx.textC(ctx, 'PRESS SPACE', 171, '#ccc', 1);
    },

    draw(ctx) {
      computeView();
      if (shake > 0) ctx.translate(Math.round((Math.random() - 0.5) * 6 * shake), Math.round((Math.random() - 0.5) * 6 * shake));
      if (phase === 'run' || phase === 'rift') { this.drawRunPhase(ctx); this.drawHud(ctx); }
      else if (phase === 'fall') { this.drawFallPhase(ctx); this.drawHud(ctx); }
      else if (phase === 'tunnel') { this.drawTunnelPhase(ctx); this.drawHud(ctx); }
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
