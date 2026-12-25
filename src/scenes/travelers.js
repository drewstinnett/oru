// Scene 3: the visitors. Three hue-cycling beings, an iridescent ship, a plasma beam. The offer, and its cost.
(function () {
  const G = (window.G = window.G || {});
  G.scenes = G.scenes || {};
  const { clamp, hash } = G.fx;
  const W = 320, H = 180, GROUND = 144;
  const R = Math.round;
  const sfx = (n) => G.audio && G.audio.sfx(n);
  const hsl = (h, s, l, a = 1) => `hsla(${((h % 360) + 360) % 360},${s}%,${l}%,${a})`;

  // Short and oblique on purpose: the cost is implied, and Oru answers with one word.
  const LINES = [
    ['TRAVELERS', 'WE HEARD YOU CALLING.'],
    ['TRAVELERS', 'THEIR LIGHT IS STILL TRAVELLING.'],
    ['ORU', '...STARS.'],
    ['TRAVELERS', 'WE CAN TAKE YOU TO IT.'],
    ['TRAVELERS', 'THE VALLEY WILL NOT WAIT FOR YOU.'],
  ].map(([who, text]) => [G.pn(who), G.pn(text)]); // THEIR becomes HER / HIS if the player chose other pronouns for Ember
  const BEAM_X = 232;
  const ALIENS = [{ kind: 0, dx: -24, seed: 0.1, at: 2.6 }, { kind: 1, dx: 0, seed: 0.45, at: 3.4 }, { kind: 2, dx: 24, seed: 0.8, at: 4.2 }];

  let t, line, chars, state, gx, shipY, stars, off, octx, speak, step, reach, talk, frameN = 0;
  // Chapter 3 plays this scene again, and then he may walk away from it. It sets G.chapter.turnBack (the scene that walking off to
  // the left leads to) and G.chapter.board (where the ship leads instead of the light run). Chapter 1 sets neither.
  const chapter = () => G.chapter || {};
  const AWAY = 14;
  function walkAway(dt, scene) {
    const move = (G.input.right && gx < 80 ? 1 : 0) - (G.input.left ? 1 : 0);
    step = move;
    gx = clamp(gx + move * 55 * dt, AWAY, 80);
    // "we can take you to it": the beam leans out along the ground for him, and he steps back from it. From being taken, not from them.
    const was = reach;
    reach = line === 3 && !move ? reach + dt : Math.max(0, Math.min(reach, 1.1) - dt * 2);
    if (was < 0.2 && reach >= 0.2) sfx('whoosh');
    if (line === 3 && reach > 0.9 && reach < 1.25) { gx = clamp(gx - 36 * dt, AWAY, 80); step = -1; }
    if (gx <= AWAY && !scene.out) { scene.out = true; G.go(chapter().turnBack); }
  }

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

  function drawBeam(ctx, x, y0, a, lean = 0) { // lean: how far to the side its foot reaches (chapter 3)
    const st = G.lowFx ? 5 : 3;
    for (let yy = y0; yy < GROUND; yy += st) {
      const u = (yy - y0) / (GROUND - y0), hw = 6 + u * 34;
      for (let xx = -hw; xx < hw; xx += st) {
        const v = Math.sin(yy * 0.2 - t * 5 + xx * 0.25) * 0.5 + 0.5;
        ctx.fillStyle = hsl(190 + v * 150 + t * 30, 100, 62, (0.1 + 0.22 * v) * a * (1 + Math.min(1, Math.abs(lean) / 80) * 1.2));
        ctx.fillRect(R(x + xx + lean * u), yy, st, st);
      }
    }
    if (lean < -20) G.world.glow(ctx, x + lean, GROUND - 2, 16, '#c8f0ff', Math.min(0.5, -lean / 220)); // where it has got to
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
      if (!echo) { ctx.fillStyle = '#0a0414'; ctx.fillRect(R(x + wob - w) - 1, y - HT + i, R(w * 2) + 2, 2); }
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
        G.world.ellFill(ctx, cx, cy, 3.5, 3.5, '#0a0414');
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
      if (i) G.fx.ditherRow(ctx, i * 10, i % 2, hsl(t * 14 + 230 + (i - 1) * 12, 70, 5 + (i - 1) * 1.3));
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
      G.wearOru(2); // weeks on it: stubble, a patched tunic
      t = 0; line = chapter().firstLine ? chapter().firstLine() : 0; chars = 0; state = 'talk'; step = 0; reach = 0; talk = G.nudge.make(4, 8); gx = 80; shipY = 18; speak = 0; this.out = false;
      stars = Array.from({ length: 90 }, (_, i) => ({ x: hash(i) * 320, y: hash(i + 99) * 140, p: hash(i + 7) * 6 }));
      off = document.createElement('canvas'); off.width = W; off.height = H; octx = off.getContext('2d');
    },
    update(dt) {
      t += dt;
      shipY = Math.min(62, shipY + dt * 28);
      const talking = state === 'talk' && t > 3 && LINES[line][0] === 'TRAVELERS' && chars < LINES[line][1].length;
      speak += ((talking ? 1 : 0.15) - speak) * Math.min(1, dt * 4);
      if (t > 2.6 && !this.said) { this.said = true; sfx('arrive'); }
      if (state === 'talk' && chapter().turnBack) { walkAway(dt, this); if (this.out) return; }
      if (state === 'talk' && t > 3) {
        const full = LINES[line][1].length;
        const before = Math.floor(chars);
        chars = Math.min(full, chars + dt * 42);
        if (Math.floor(chars) !== before && Math.floor(chars) % 2 === 0) sfx(LINES[line][0] === G.opts.oru ? 'blipLow' : 'blipAlien');
        talk.tick(dt, chars >= full); // the line is said, and it is waiting for him
        if (G.input.jumpPressed) {
          talk.t = 0;
          if (chars < full) chars = full;
          else if (line < LINES.length - 1) { line++; chars = 0; }
          else state = 'board';
        }
      } else if (state === 'board') {
        gx += dt * 40;
        if (gx > BEAM_X - 12 && !this.out) { this.out = true; sfx('whoosh'); G.go(chapter().board || 'lightrun'); }
      }
    },
    draw(ctx) {
      const c = octx;
      // On a slow machine the scene underneath is repainted every other frame; the wave below still runs every frame.
      if (!G.lowFx || (frameN++ & 1) === 0) this.paint(c);
      // raster wave: scanline x-offsets grow while the travelers speak. Drawn in bands of a few rows, not one drawImage per row.
      const amp = 0.7 + speak * 2.6, band = G.lowFx ? 8 : 4;
      for (let y = 0; y < H; y += band) {
        const m = y + band / 2, h = Math.min(band, H - y);
        const dx = Math.round(Math.sin(m * 0.09 + t * 3) * amp + Math.sin(m * 0.31 - t * 5) * amp * 0.4);
        ctx.drawImage(off, 0, y, W, h, dx, y, W, h);
      }
    },
    paint(c) {
      drawSky(c);
      drawGround(c);
      const beamA = clamp((shipY - 30) / 32, 0, 1);
      drawBeam(c, BEAM_X, shipY + 8, beamA, chapter().turnBack ? (gx + 50 - BEAM_X) * G.fx.clamp(reach / 1.1, 0, 1) : 0);
      drawShip(c, BEAM_X, R(shipY));

      ALIENS.forEach((al) => {
        const k = clamp((t - al.at) / 1.2, 0, 1);
        if (k <= 0) return;
        const hover = Math.sin(t * 1.3 + al.seed * 7) * 2;
        const y = GROUND - 12 + hover - (1 - k) * 0, pulse = state === 'talk' && LINES[line][0] === 'TRAVELERS' ? speak : 0;
        const x = BEAM_X + al.dx * (0.6 + k * 0.4);
        for (let e = 2; e >= 1; e--) drawAlien(c, x + e * 4, y, al.kind, al.seed, pulse, 0.09 * k, e * 0.22);
        drawAlien(c, x, y, al.kind, al.seed, pulse, k);
        if (k < 1) { c.globalAlpha = 1 - k; c.fillStyle = '#fff'; c.fillRect(x - 12, y - 60, 24, 60); c.globalAlpha = 1; }
      });

      // home, far behind him: its smoke is the one natural thing here, and on the last line he turns to look at it
      G.world.smoke(c, 12, GROUND, t, { h: 80, k: 1.5, a: 0.6 * clamp((t - 1) / 3, 0, 1) });
      // where he may walk away from it, there is something warm back there too, from the first time: gold, low, and only just in sight
      if (chapter().turnBack && state === 'talk') {
        const a = clamp((t - 3) / 3, 0, 1), beat = 0.6 + 0.4 * Math.sin(t * 2.2);
        G.world.glow(c, 5, GROUND - 6, 16 + beat * 7, '#ffc04a', a * (0.14 + 0.16 * beat));
        for (let i = 0; i < 7; i++) { const u = (t * 0.3 + hash(i * 3.7)) % 1; c.globalAlpha = a * (1 - u); c.fillStyle = '#ffd27a'; c.fillRect(R(hash(i * 5.1) * 16 + u * 8), R(GROUND - 3 - u * 26), 1, 1); }
        c.globalAlpha = 1;
      }
      const lookBack = state === 'talk' && line === LINES.length - 1;
      const walking = state === 'board' || step;
      G.drawSpr(c, walking ? G.spr.oru.walk[Math.floor(t * 8) % 4] : (Math.floor(t * 1.6) % 2 ? G.spr.oru.idle2 : G.spr.oru.idle), gx, GROUND + 2, lookBack || G.input.left && step < 0 ? -1 : 1);

      if (state === 'talk' && t > 3 && gx > 56) this.drawDialogue(c); // walking off, he stops hearing them
      // once round, and offered it again: a small mark beside him, as at the river and the look back
      if (state === 'talk' && chapter().hint && chapter().hint() && gx > 56) G.nudge.mark(c, gx, GROUND - 46, '<', t);
    },
    drawDialogue(c) {
      const [who, txt] = LINES[line];
      const hue = Math.floor((t * 80) / 15) * 15; // in 15 degree steps, so the label's glyphs are cached (a new colour every frame was a new canvas every frame)
      const col = who === G.opts.oru ? '#f2b88c' : hsl(hue, 100, 70);
      c.fillStyle = 'rgba(6,3,14,0.9)'; c.fillRect(6, 4, 308, 54);
      c.strokeStyle = who === G.opts.oru ? '#f2b88c' : hsl(hue, 100, 60); c.strokeRect(6.5, 4.5, 307, 53);
      if (who) G.fx.text(c, who, 12, 8, col);
      const shown = G.fx.wrap(txt.slice(0, Math.floor(chars)), 48);
      shown.forEach((l, i) => G.fx.text(c, l, 12, 19 + i * G.fx.LH, '#fff6dc'));
      const last = line === LINES.length - 1 && chapter().turnBack; // there, going on is not the only answer, so it is not pointed at
      if (talk.stage >= 2 && !last) G.nudge.mark(c, 302, 44, '^', t);
      else if (chars >= txt.length && Math.floor(t * 2) % 2) G.fx.text(c, '+', 302, 48, '#fff');
    },
  };
})();
