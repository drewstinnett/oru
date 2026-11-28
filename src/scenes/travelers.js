// Scene 3: the visitors. Three hue-cycling beings, an iridescent ship, a plasma beam. The offer, and its cost.
(function () {
  const G = (window.G = window.G || {});
  G.scenes = G.scenes || {};
  const { clamp, hash } = G.fx;
  const W = 320, H = 180, GROUND = 144;
  const R = Math.round;
  const sfx = (n) => G.audio && G.audio.sfx(n);
  const hsl = (h, s, l, a = 1) => `hsla(${((h % 360) + 360) % 360},${s}%,${l}%,${a})`;

  const LINES = [
    ['', 'A NEW STAR FALLS INTO THE VALLEY AND DOES NOT GO OUT.'],
    ['TRAVELERS', 'SMALL FIRE-MAKER. WE COME FROM VERY FAR. WE ARE NOT GODS.'],
    ['TRAVELERS', 'EMBER IS GONE. BUT LIGHT REMEMBERS. THE LIGHT OF HER LAST MORNING IS STILL TRAVELLING OUTWARD.'],
    ['TRAVELERS', 'OUTRUN THAT LIGHT, TURN AROUND, AND YOU WILL SEE HER AGAIN. AS SHE WAS.'],
    ['ORU', '...EMBER.'],
    ['TRAVELERS', 'OUR CRAFT CAN DO IT. IT NEEDS A PILOT WHO WILL NOT TURN BACK. WE ARE TOO OLD TO WANT ANYTHING THAT MUCH.'],
    ['TRAVELERS', 'THE COST: NEAR LIGHT SPEED YOUR TIME SLOWS. THE VALLEY\'S DOES NOT. EVERYONE YOU KNOW WILL BE DUST.'],
    ['ORU', 'ORU WILL GO. EMBER IS WORTH THE WORLD.'],
    ['TRAVELERS', 'THEN HOLD ON. THE WORLD WILL GO FLAT, AND THEN NOT FLAT. THE UNIVERSE HAS MORE SIDES THAN YOU WERE SHOWN.'],
  ];
  const BEAM_X = 232;
  const ALIENS = [{ kind: 0, dx: -24, seed: 0.1, at: 2.6 }, { kind: 1, dx: 0, seed: 0.45, at: 3.4 }, { kind: 2, dx: 24, seed: 0.8, at: 4.2 }];

  let t, line, chars, state, gx, shipY, stars, off, octx, speak;

  // ---- ship -------------------------------------------------------------------
  function drawShip(ctx, x, y) {
    // iridescent hull: spans whose hue shifts along x and with time
    for (let yy = -8; yy <= 8; yy++) {
      const hw = Math.floor(46 * Math.sqrt(1 - (yy / 9.5) ** 2));
      for (let xx = -hw; xx < hw; xx += 3) {
        ctx.fillStyle = hsl(t * 50 + xx * 3 + yy * 14, 90, 38 + (yy < 0 ? 14 + yy * -0.8 : -6), 1);
        ctx.fillRect(x + xx, y + yy, Math.min(3, hw - xx), 1);
      }
    }
    ctx.fillStyle = '#ffffff55'; ctx.fillRect(x - 30, y - 6, 22, 1);
    // glass dome
    G.world.ellFill(ctx, x, y - 8, 14, 7, hsl(190 + Math.sin(t) * 40, 100, 70, 0.85));
    G.world.ellFill(ctx, x - 4, y - 11, 5, 2, '#ffffff');
    // rotating ring of lights (front brighter than back)
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * Math.PI * 2 + t * 1.4;
      const rx = 58, ry = 11, back = Math.sin(a) < 0;
      ctx.fillStyle = hsl(i * 9 + t * 80, 100, back ? 38 : 72);
      const s = back ? 1 : 2;
      ctx.fillRect(R(x + Math.cos(a) * rx), R(y + 2 + Math.sin(a) * ry), s, s);
    }
    // energy rings pulsing out beneath
    for (let r = 0; r < 4; r++) {
      const u = ((t * 0.7 + r / 4) % 1);
      ctx.strokeStyle = hsl(t * 90 + r * 70, 100, 65, (1 - u) * 0.7);
      ctx.beginPath(); ctx.ellipse(x, y + 8 + u * 14, 18 + u * 30, 3 + u * 5, 0, 0, Math.PI * 2); ctx.stroke();
    }
  }

  function drawBeam(ctx, x, y0, a) {
    for (let yy = y0; yy < GROUND; yy += 2) {
      const u = (yy - y0) / (GROUND - y0), hw = 6 + u * 34;
      for (let xx = -hw; xx < hw; xx += 2) {
        const v = Math.sin(yy * 0.2 - t * 5 + xx * 0.25) * 0.5 + 0.5;
        ctx.fillStyle = hsl(190 + v * 150 + t * 30, 100, 62, (0.1 + 0.22 * v) * a);
        ctx.fillRect(R(x + xx), yy, 2, 2);
      }
    }
  }

  // ---- aliens -----------------------------------------------------------------
  function slice(kind, u, pulse, i, seed) {
    let w;
    if (kind === 0) w = u < 0.22 ? 4 + Math.sin((u / 0.22) * Math.PI) * 5 : u < 0.4 ? 3 : 3 + (u - 0.4) * 14;
    else if (kind === 1) w = u < 0.45 ? Math.sin((u / 0.45) * Math.PI) * 15 + 2 : 2 + (u - 0.45) * 2;
    else w = u < 0.5 ? u * 20 + 1 : (1 - u) * 20 + 3;
    return w * (1 + pulse * 0.25 + 0.1 * Math.sin(t * 3 + i * 0.3 + seed * 9));
  }

  function drawAlien(ctx, x, y, kind, seed, pulse, alpha, echo = 0) {
    const HT = kind === 1 ? 40 : 52, tt = t - echo;
    for (let i = 0; i < HT; i += 2) {
      const u = i / HT, w = slice(kind, u, pulse, i, seed);
      const wob = Math.sin(tt * 2.2 + i * 0.18 + seed * 9) * 3 * (0.3 + u);
      const hue = tt * 70 + i * 7 + seed * 330;
      ctx.fillStyle = hsl(hue, 100, 56, alpha);
      ctx.fillRect(R(x + wob - w), y - HT + i, R(w * 2), 2);
      ctx.fillStyle = hsl(hue + 70, 100, 78, alpha * 0.85);
      ctx.fillRect(R(x + wob - w * 0.35), y - HT + i, Math.max(1, R(w * 0.7)), 2);
    }
    if (echo) return;
    const hy = y - HT + (kind === 1 ? 10 : 8);
    // tendrils
    for (let k = 0; k < 3; k++) {
      let px = x + (k - 1) * 4, py = hy - 8;
      for (let s = 0; s < 14; s++) {
        px += Math.sin(t * 2.4 + k * 2 + s * 0.5 + seed * 9) * 1.1 + (k - 1) * 0.25; py -= 1.5;
        ctx.fillStyle = hsl(t * 90 + s * 14 + k * 60, 100, 70, alpha * (1 - s / 16));
        ctx.fillRect(R(px), R(py), 1, 1);
      }
      ctx.fillStyle = '#ffffff'; ctx.fillRect(R(px), R(py), 2, 2);
    }
    // eyes: three, blinking, pupils wandering
    const open = Math.sin(t * 0.9 + seed * 20) > -0.92;
    [[-4, 1], [4, 1], [0, -3]].forEach(([ex, ey], i) => {
      const cx = x + ex, cy = hy + ey;
      if (open) {
        G.world.ellFill(ctx, cx, cy, 2.5, 2.5, '#ffffff');
        const ox = Math.round(Math.sin(t * 1.3 + i) * 1), oy = Math.round(Math.cos(t * 1.7 + i));
        ctx.fillStyle = hsl(t * 120 + i * 100, 100, 30); ctx.fillRect(cx + ox - 1, cy + oy - 1, 2, 2);
        ctx.fillStyle = '#000'; ctx.fillRect(cx + ox, cy + oy, 1, 1);
      } else { ctx.fillStyle = '#ffffff'; ctx.fillRect(cx - 2, cy, 4, 1); }
    });
    // kaleidoscope halo
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + t * (kind === 1 ? -0.9 : 0.9);
      const r = 13 + Math.sin(t * 2 + k) * 2;
      ctx.fillStyle = hsl(t * 110 + k * 45, 100, 70, alpha);
      ctx.fillRect(R(x + Math.cos(a) * r), R(hy + Math.sin(a) * r * 0.8), 2, 2);
      ctx.fillStyle = hsl(t * 110 + k * 45 + 120, 100, 60, alpha * 0.5);
      ctx.fillRect(R(x + Math.cos(a * 2) * r * 0.55), R(hy + Math.sin(a * 2) * r * 0.45), 1, 1);
    }
    if (kind === 1) {
      for (let k = 0; k < 5; k++) {
        for (let s = 0; s < 14; s++) {
          const px = x + (k - 2) * 4 + Math.sin(t * 2.5 + s * 0.45 + k) * 2.5, py = y + s - 2;
          ctx.fillStyle = hsl(t * 80 + k * 50 + s * 10, 100, 65, alpha * (1 - s / 16));
          ctx.fillRect(R(px), py, 1, 1);
        }
      }
    }
  }

  // ---- background ---------------------------------------------------------------
  function drawSky(ctx) {
    for (let i = 0; i < 15; i++) {
      ctx.fillStyle = hsl(t * 14 + 230 + i * 12, 70, 5 + i * 1.3);
      ctx.fillRect(0, i * 10, W, 10);
      if (i) { ctx.fillStyle = hsl(t * 14 + 230 + (i - 1) * 12, 70, 5 + (i - 1) * 1.3); for (let x = i % 2; x < W; x += 2) ctx.fillRect(x, i * 10, 1, 1); }
    }
    // kaleidoscopic rays and moire rings from the ship
    for (let k = 0; k < 14; k++) {
      const a = (k / 14) * Math.PI * 2 + t * 0.12;
      ctx.strokeStyle = hsl(k * 26 + t * 40, 100, 60, 0.07);
      ctx.beginPath(); ctx.moveTo(BEAM_X, shipY); ctx.lineTo(BEAM_X + Math.cos(a) * 400, shipY + Math.sin(a) * 400); ctx.stroke();
    }
    for (let r = 14; r < 300; r += 13) {
      ctx.strokeStyle = hsl(r * 1.4 + t * 60, 100, 60, 0.07);
      ctx.beginPath(); ctx.arc(BEAM_X, shipY, r + Math.sin(t + r) * 2, 0, Math.PI * 2); ctx.stroke();
    }
    for (const s of stars) {
      ctx.fillStyle = Math.sin(t * 2 + s.p) > 0.2 ? '#fff' : hsl(s.p * 60 + t * 30, 80, 70);
      ctx.fillRect(Math.floor(s.x), Math.floor(s.y), 1, 1);
    }
  }

  function drawGround(ctx) {
    ctx.fillStyle = '#0a0818'; ctx.fillRect(0, GROUND, W, H - GROUND);
    for (let x = 0; x < W; x += 8) {
      ctx.fillStyle = hsl(x * 1.5 + t * 60, 100, 50, 0.35); ctx.fillRect(x, GROUND, 1, H - GROUND);
    }
    for (let y = GROUND; y < H; y += 6) {
      ctx.fillStyle = hsl(y * 4 + t * 60, 100, 50, 0.3); ctx.fillRect(0, y, W, 1);
    }
    ctx.fillStyle = hsl(t * 60, 100, 60, 0.9); ctx.fillRect(0, GROUND, W, 1);
  }

  G.scenes.travelers = {
    enter() {
      t = 0; line = 0; chars = 0; state = 'talk'; gx = 80; shipY = 18; speak = 0; this.out = false;
      stars = Array.from({ length: 90 }, (_, i) => ({ x: hash(i) * 320, y: hash(i + 99) * 140, p: hash(i + 7) * 6 }));
      off = document.createElement('canvas'); off.width = W; off.height = H; octx = off.getContext('2d');
    },
    update(dt) {
      t += dt;
      shipY = Math.min(62, shipY + dt * 28);
      const talking = state === 'talk' && t > 3 && LINES[line][0] === 'TRAVELERS' && chars < LINES[line][1].length;
      speak += ((talking ? 1 : 0.15) - speak) * Math.min(1, dt * 4);
      if (t > 2.6 && !this.said) { this.said = true; sfx('arrive'); }
      if (state === 'talk' && t > 3) {
        const full = LINES[line][1].length;
        const before = Math.floor(chars);
        chars = Math.min(full, chars + dt * 42);
        if (Math.floor(chars) !== before && Math.floor(chars) % 2 === 0) sfx(LINES[line][0] === 'ORU' ? 'blipLow' : 'blipAlien');
        if (G.input.jumpPressed) {
          if (chars < full) chars = full;
          else if (line < LINES.length - 1) { line++; chars = 0; }
          else state = 'board';
        }
      } else if (state === 'board') {
        gx += dt * 40;
        if (gx > BEAM_X - 12 && !this.out) { this.out = true; sfx('whoosh'); G.go('lightrun'); }
      }
    },
    draw(ctx) {
      const c = octx;
      drawSky(c);
      drawGround(c);
      const beamA = clamp((shipY - 30) / 32, 0, 1);
      drawBeam(c, BEAM_X, shipY + 8, beamA);
      drawShip(c, BEAM_X, R(shipY));

      ALIENS.forEach((al) => {
        const k = clamp((t - al.at) / 1.2, 0, 1);
        if (k <= 0) return;
        const hover = Math.sin(t * 1.3 + al.seed * 7) * 2;
        const y = GROUND - 12 + hover - (1 - k) * 0, pulse = state === 'talk' && LINES[line][0] === 'TRAVELERS' ? speak : 0;
        const x = BEAM_X + al.dx * (0.6 + k * 0.4);
        for (let e = 3; e >= 1; e--) drawAlien(c, x + e * 3, y, al.kind, al.seed, pulse, 0.16 * k, e * 0.18);
        drawAlien(c, x, y, al.kind, al.seed, pulse, k);
        if (k < 1) { c.globalAlpha = 1 - k; c.fillStyle = '#fff'; c.fillRect(x - 12, y - 60, 24, 60); c.globalAlpha = 1; }
      });

      G.drawSpr(c, state === 'board' ? G.spr.oru.walk[Math.floor(t * 8) % 4] : (Math.floor(t * 1.6) % 2 ? G.spr.oru.idle2 : G.spr.oru.idle), gx, GROUND + 2, 1);

      if (state === 'talk' && t > 3) this.drawDialogue(c);

      // raster wave: scanline x-offsets grow while the travelers speak
      const amp = 0.7 + speak * 2.6;
      for (let y = 0; y < H; y++) {
        const dx = Math.round(Math.sin(y * 0.09 + t * 3) * amp + Math.sin(y * 0.31 - t * 5) * amp * 0.4);
        ctx.drawImage(off, 0, y, W, 1, dx, y, W, 1);
      }
    },
    drawDialogue(c) {
      const [who, txt] = LINES[line];
      const hue = t * 80;
      const col = who === 'ORU' ? '#f2b88c' : hsl(hue, 100, 70);
      c.fillStyle = 'rgba(0,0,0,0.8)'; c.fillRect(8, 6, 304, 46);
      c.strokeStyle = who === 'ORU' ? '#f2b88c' : hsl(hue, 100, 60); c.strokeRect(8.5, 6.5, 303, 45);
      if (who) G.fx.text(c, who, 14, 10, col);
      const shown = G.fx.wrap(txt.slice(0, Math.floor(chars)), 72);
      shown.forEach((l, i) => {
        if (who !== 'ORU' && speak > 0.4) { G.fx.text(c, l, 13, 19 + i * 8, 'rgba(255,60,140,0.8)'); G.fx.text(c, l, 15, 19 + i * 8, 'rgba(60,240,255,0.8)'); }
        G.fx.text(c, l, 14, 19 + i * 8, '#fff6dc');
      });
      if (chars >= txt.length && Math.floor(t * 2) % 2) G.fx.text(c, '+', 300, 44, '#fff');
    },
  };
})();
