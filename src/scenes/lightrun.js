// Scene 4: the light run. 2D platform track -> the background dissolves -> Gronk is pulled into a 3D tunnel.
(function () {
  const G = (window.G = window.G || {});
  G.scenes = G.scenes || {};
  const { clamp, hash, rng } = G.fx;
  const W = 320, H = 180;
  const TRACK_Y = 132, GX = 90;
  const T_RUN = 14, T_RIFT = 3, T_TUNNEL = 22;
  const TOTAL = T_RUN + T_RIFT + T_TUNNEL;

  let t, phase, gx, y, vy, onGround, coyote, platforms, photons, got, flash, stars, shake;
  let px, camZ, obstacles, orbs, nextSpawn, signal, endT, spawnRand, shown;

  function build() {
    const r = rng(7);
    platforms = [{ x: -60, w: 260 }];
    photons = [];
    let x = 200;
    while (x < 3200) {
      x += 26 + r() * 16;
      const w = 80 + r() * 90;
      platforms.push({ x, w });
      for (let i = 0; i < 4; i++) photons.push({ x: x + 16 + i * 14, y: TRACK_Y - 30 - Math.sin(i / 3 * Math.PI) * 14, on: true });
      x += w;
    }
    stars = Array.from({ length: 110 }, (_, i) => ({ x: hash(i) * 640, y: hash(i + 50) * H, f: 0.08 + hash(i + 3) * 0.5 }));
  }

  const gammaAt = (tt) => 1 + Math.pow(clamp(tt / TOTAL, 0, 1), 3) * 600;

  const scene = {
    enter() {
      t = 0; phase = 'run'; gx = 0; y = TRACK_Y; vy = 0; onGround = true; coyote = 0; got = 0;
      flash = 0; shake = 0; px = 0; camZ = 0; obstacles = []; orbs = []; nextSpawn = 8; signal = 0; endT = 0;
      shown = {}; spawnRand = rng(31);
      G.endReached = false;
      build();
      G.caption('RIDE THE LIGHT. SPACE TO JUMP. COLLECT THE PHOTONS.', 4);
    },

    update(dt) {
      t += dt;
      shake = Math.max(0, shake - dt * 3);
      flash = Math.max(0, flash - dt * 1.5);
      if (phase === 'run' || phase === 'rift') this.updateRun(dt);
      else if (phase === 'tunnel') this.updateTunnel(dt);
      else if (phase === 'end') {
        endT += dt;
        G.endReached = endT > 2;
        if (endT > 7 && G.input.jumpPressed) G.go('title');
      }
    },

    updateRun(dt) {
      const I = G.input;
      const lock = phase === 'rift' && t > T_RUN + 1.8;
      const speed = (90 + t * 6) * (1 + 0.25 * ((I.right ? 1 : 0) - (I.left ? 1 : 0)));
      gx += speed * dt;

      const under = platforms.some((p) => gx > p.x - 2 && gx < p.x + p.w + 2);
      if (onGround && !under) { onGround = false; coyote = 0.1; }
      coyote -= dt;
      if (I.jumpPressed && (onGround || coyote > 0) && !lock) { vy = -230; onGround = false; coyote = 0; }
      vy += 700 * dt;
      y += vy * dt;
      if (under && vy >= 0 && y >= TRACK_Y && y < TRACK_Y + 12) { y = TRACK_Y; vy = 0; onGround = true; }
      if (y > H + 30) {
        const prev = [...platforms].reverse().find((p) => p.x + p.w < gx);
        if (prev) gx = prev.x + prev.w - 30;
        y = TRACK_Y - 24; vy = 0; flash = 0.35; shake = 0.4;
      }
      for (const p of photons) {
        if (p.on && Math.abs(p.x - gx) < 9 && Math.abs(p.y - y + 8) < 14) { p.on = false; got++; }
      }

      if (phase === 'run' && t >= T_RUN) {
        phase = 'rift'; flash = 1;
        G.caption('THE BACKGROUND IS COMING APART.', 3);
      }
      if (phase === 'rift') {
        const k = (t - T_RUN) / T_RIFT;
        if (k > 0.45 && !shown.o) { shown.o = true; G.caption('GRONK DID NOT CHOOSE THIS.', 2.6); }
        if (k >= 1) { phase = 'tunnel'; shake = 1; flash = 1; G.caption('A THIRD DIRECTION. STEER WITH < >.', 4); }
      }
    },

    updateTunnel(dt) {
      const I = G.input;
      const tt = t - T_RUN - T_RIFT;
      px = clamp(px + ((I.right ? 1 : 0) - (I.left ? 1 : 0)) * 2.4 * dt, -1.7, 1.7);
      const v = 6 + tt * 0.12;
      camZ += v * dt;
      nextSpawn -= v * dt;
      while (nextSpawn <= 0) {
        nextSpawn += 1.7;
        const lane = Math.floor(spawnRand() * 5) - 2;
        const wx = lane * 0.8;
        if (spawnRand() < 0.62) obstacles.push({ wx, z: camZ + 14, hit: false });
        else orbs.push({ wx, z: camZ + 14, on: true });
      }
      const dz = 1.2;
      for (const o of obstacles) {
        if (!o.hit && o.z - camZ < dz && o.z - camZ > dz - 0.6 && Math.abs(o.wx - px) < 0.7) {
          o.hit = true; shake = 0.8; flash = 0.5; signal = Math.max(0, signal - 6);
        }
      }
      for (const o of orbs) {
        if (o.on && o.z - camZ < dz && o.z - camZ > dz - 0.6 && Math.abs(o.wx - px) < 0.8) {
          o.on = false; got++; signal += 5;
        }
      }
      obstacles = obstacles.filter((o) => o.z - camZ > 0.2);
      orbs = orbs.filter((o) => o.z - camZ > 0.2);
      signal = clamp(signal, 0, 100);
      if (tt >= T_TUNNEL) { phase = 'end'; flash = 1; endT = 0; }
    },

    // ---- drawing --------------------------------------------------------
    drawSpace(ctx, speed) {
      ctx.fillStyle = '#04030c'; ctx.fillRect(0, 0, W, H);
      // distant planet + ring
      const pxp = 230 - gx * 0.03;
      ctx.fillStyle = '#2a1850';
      for (let yy = -28; yy <= 28; yy++) {
        const w = Math.floor(Math.sqrt(784 - yy * yy));
        ctx.fillRect(pxp - w, 60 + yy, w * 2, 1);
      }
      ctx.fillStyle = '#4a2c80';
      for (let yy = -28; yy <= -8; yy += 4) ctx.fillRect(pxp - Math.floor(Math.sqrt(784 - yy * yy)), 60 + yy, 8, 2);
      ctx.fillStyle = '#c8a0ff';
      ctx.fillRect(pxp - 44, 66, 88, 1);
      for (const s of stars) {
        const sx = ((((s.x - gx * s.f) % 640) + 640) % 640) - 160;
        if (sx < -10 || sx > W) continue;
        const len = Math.max(1, Math.floor(speed * s.f * 0.05));
        ctx.fillStyle = s.f > 0.35 ? '#ffffff' : '#8a90c0';
        ctx.fillRect(Math.floor(sx), Math.floor(s.y), len, 1);
      }
    },

    drawRun(ctx) {
      const speed = 90 + t * 6;
      const k = phase === 'rift' ? (t - T_RUN) / T_RIFT : 0;
      this.drawSpace(ctx, speed * (1 + k * 3));

      // dissolve the backdrop in 4x4 cells
      if (k > 0) {
        ctx.fillStyle = '#000';
        for (let cy = 0; cy < H / 4; cy++) {
          for (let cx = 0; cx < W / 4; cx++) {
            if (hash(cx + cy * 80 + 1) < k * 1.2) ctx.fillRect(cx * 4, cy * 4, 4, 4);
          }
        }
        // grid emerges where the world was
        ctx.fillStyle = `rgba(80,255,220,${0.25 * k})`;
        for (let i = 0; i < W; i += 16) ctx.fillRect(i, 0, 1, H);
        for (let j = 0; j < H; j += 16) ctx.fillRect(0, j, W, 1);
      }

      // track
      const wire = k > 0.5;
      for (const p of platforms) {
        const sx = Math.round(p.x - gx + GX);
        if (sx > W || sx + p.w < 0) continue;
        const col = `hsl(${(180 + t * 20) % 360},100%,60%)`;
        if (wire) {
          ctx.strokeStyle = col;
          ctx.strokeRect(sx + 0.5, TRACK_Y + 0.5, p.w, 6);
        } else {
          ctx.fillStyle = '#1b2a5a'; ctx.fillRect(sx, TRACK_Y, p.w, 10);
          ctx.fillStyle = col; ctx.fillRect(sx, TRACK_Y, p.w, 2);
        }
      }
      for (const p of photons) {
        if (!p.on) continue;
        const sx = Math.round(p.x - gx + GX);
        if (sx < -4 || sx > W + 4) continue;
        ctx.fillStyle = Math.floor(t * 8 + p.x) % 2 ? '#ffffff' : '#7ee8ff';
        ctx.fillRect(sx - 1, Math.round(p.y) - 1, 3, 3);
      }

      // gronk, lifted into the screen during the rift
      const lift = clamp((k - 0.6) / 0.4, 0, 1);
      const sc = 1 + lift * 0.0;
      const x = GX + (W / 2 - GX) * lift;
      const yy = y + (120 - y) * lift;
      let frame = G.spr.gronk.walkA;
      if (!onGround || lift > 0) frame = G.spr.gronk.jump;
      else frame = Math.floor(t * 9) % 2 ? G.spr.gronk.walkA : G.spr.gronk.walkB;
      if (lift > 0) {
        ctx.save();
        ctx.translate(x, yy - 8);
        ctx.rotate(lift * 0.9 * Math.sin(t * 6));
        ctx.globalAlpha = 1 - lift * 0.15;
        ctx.drawImage(frame.r, -6, -8, 12 * (1 - lift * 0.3), 15 * (1 - lift * 0.3));
        ctx.restore();
      } else {
        G.drawSpr(ctx, frame, x, yy, 1, sc);
      }
    },

    drawTunnel(ctx) {
      const K = 110, HY = 62, cx = W / 2;
      const tt = t - T_RUN - T_RIFT;
      ctx.fillStyle = '#05030f'; ctx.fillRect(0, 0, W, H);
      const proj = (wx, wy, d) => [Math.round(cx + ((wx - px) * K) / d), Math.round(HY + ((1 - wy) * K) / d)];

      // longitudinal floor/wall lines
      ctx.lineWidth = 1;
      for (const wx of [-2.2, -1.1, 0, 1.1, 2.2]) {
        const a = proj(wx, 0, 14), b = proj(wx, 0, 1);
        ctx.strokeStyle = 'rgba(120,80,255,0.55)';
        ctx.beginPath(); ctx.moveTo(a[0] + 0.5, a[1] + 0.5); ctx.lineTo(b[0] + 0.5, b[1] + 0.5); ctx.stroke();
      }
      for (const wx of [-2.2, 2.2]) {
        const a = proj(wx, 2.4, 14), b = proj(wx, 2.4, 1);
        ctx.strokeStyle = 'rgba(255,80,200,0.5)';
        ctx.beginPath(); ctx.moveTo(a[0] + 0.5, a[1] + 0.5); ctx.lineTo(b[0] + 0.5, b[1] + 0.5); ctx.stroke();
      }
      // rings, far to near, with objects interleaved by depth
      const items = [];
      const sp = 0.7;
      for (let n = Math.ceil(camZ / sp); n * sp - camZ + 1 < 14; n++) items.push({ d: n * sp - camZ + 1, ring: n });
      obstacles.forEach((o) => items.push({ d: o.z - camZ + 1, o, kind: 'obs' }));
      orbs.forEach((o) => items.push({ d: o.z - camZ + 1, o, kind: 'orb' }));
      items.push({ d: 1.2 + 1, gronk: true });
      items.sort((a, b) => b.d - a.d);
      for (const it of items) {
        const d = it.d;
        if (d < 0.5) continue;
        const fade = clamp(1.2 - d / 14, 0, 1);
        if (it.ring !== undefined) {
          const tl = proj(-2.2, 2.4, d), br = proj(2.2, 0, d);
          ctx.strokeStyle = `hsla(${(it.ring * 22 + t * 90) % 360},100%,62%,${fade})`;
          ctx.strokeRect(tl[0] + 0.5, tl[1] + 0.5, br[0] - tl[0], br[1] - tl[1]);
        } else if (it.kind === 'obs') {
          const a = proj(it.o.wx - 0.4, 0.8, d), b = proj(it.o.wx + 0.4, 0, d);
          ctx.fillStyle = it.o.hit ? '#552' : `hsla(340,90%,${30 + fade * 25}%,1)`;
          ctx.fillRect(a[0], a[1], b[0] - a[0], b[1] - a[1]);
          ctx.fillStyle = '#ff9ac0'; ctx.fillRect(a[0], a[1], b[0] - a[0], 1);
        } else if (it.kind === 'orb' && it.o.on) {
          const c = proj(it.o.wx, 0.5, d);
          const r = Math.max(1, Math.round(5 / d));
          ctx.fillStyle = '#7ee8ff'; ctx.fillRect(c[0] - r, c[1] - r, r * 2, r * 2);
          ctx.fillStyle = '#fff'; ctx.fillRect(c[0] - (r >> 1), c[1] - (r >> 1), Math.max(1, r), Math.max(1, r));
        } else if (it.gronk) {
          const gxs = Math.round(cx + (0 * K) / 1.0);
          const lean = clamp(((G.input.right ? 1 : 0) - (G.input.left ? 1 : 0)), -1, 1);
          const f = Math.floor(t * 10) % 2 ? G.spr.gronk.walkA : G.spr.gronk.walkB;
          G.drawSpr(ctx, f, cx + lean * 3, HY + K / 1.2 + 6, 1, 2);
        }
      }
      // sides: Gronk stays centred, the world slides with px; show lateral marker
      ctx.fillStyle = 'rgba(126,232,255,0.5)';
      ctx.fillRect(Math.round(cx + px * 12) - 1, 168, 3, 2);
      void tt;
    },

    drawHud(ctx) {
      const tt = clamp(t, 0, TOTAL);
      const gm = gammaAt(tt);
      const beta = Math.sqrt(1 - 1 / (gm * gm));
      const home = Math.round(0.5 * tt * gm * 1.0);
      ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(4, 4, 112, 26);
      G.fx.text(ctx, 'BETA ' + beta.toFixed(5), 8, 8, '#7ee8ff');
      G.fx.text(ctx, 'GAMMA ' + gm.toFixed(1), 8, 15, '#ff9ac0');
      G.fx.text(ctx, 'HOME +' + home + ' YRS', 8, 22, '#ffe08a');
      G.fx.text(ctx, 'PHOTONS ' + got, 250, 8, '#fff');
      if (phase === 'tunnel') {
        ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(250, 16, 66, 8);
        ctx.fillStyle = '#7ee8ff'; ctx.fillRect(252, 18, Math.round(62 * signal / 100), 4);
        G.fx.text(ctx, 'SIGNAL', 252, 26, '#7ee8ff');
      }
    },

    drawEnd(ctx) {
      ctx.fillStyle = '#04030c'; ctx.fillRect(0, 0, W, H);
      this.drawSpace(ctx, 60);
      const a = clamp(endT / 2, 0, 1);
      // the cub, built from light, scanning in line by line
      const cubImg = G.spr.cub.idle.r, s = 8;
      const cw = cubImg.width * s, ch = cubImg.height * s;
      const ox = Math.round((W - cw) / 2), oy = 38;
      const lines = Math.floor(clamp(endT / 3, 0, 1) * cubImg.height * s);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let row = 0; row < lines; row += 2) {
        const jitter = Math.round(Math.sin(row * 0.7 + t * 6) * (1 - clamp(endT / 4, 0, 1)) * 6);
        ctx.globalAlpha = 0.9 * a;
        ctx.drawImage(cubImg, 0, row / s | 0, cubImg.width, 1, ox + jitter, oy + row, cw, 2);
      }
      ctx.restore();
      const home = Math.round(0.5 * TOTAL * gammaAt(TOTAL));
      if (endT > 3) G.fx.textC(ctx, 'THE LIGHT REMEMBERS.', 118, '#fff6dc', 1);
      if (endT > 4.2) G.fx.textC(ctx, 'THE VALLEY HAS AGED ' + home + ' YEARS.', 130, '#ffe08a', 1);
      if (endT > 5.4) G.fx.textC(ctx, 'TO BE CONTINUED', 148, '#7ee8ff', 2);
      if (endT > 7 && Math.floor(t * 2) % 2) G.fx.textC(ctx, 'PRESS SPACE', 168, '#aaa', 1);
    },

    draw(ctx) {
      if (shake > 0) ctx.translate(Math.round((Math.random() - 0.5) * 6 * shake), Math.round((Math.random() - 0.5) * 6 * shake));
      if (phase === 'run' || phase === 'rift') { this.drawRun(ctx); this.drawHud(ctx); }
      else if (phase === 'tunnel') { this.drawTunnel(ctx); this.drawHud(ctx); }
      else this.drawEnd(ctx);
      if (flash > 0) {
        ctx.fillStyle = `rgba(255,255,255,${clamp(flash, 0, 1) * 0.85})`;
        ctx.fillRect(-8, -8, W + 16, H + 16);
      }
    },
  };
  G.scenes.lightrun = scene;
})();
