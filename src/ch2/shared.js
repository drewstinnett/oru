// Chapter 2: what its scenes share. The light Oru still carries, the kept fire, the ruins, the huts, and the sky going wrong.
(function () {
  const G = (window.G = window.G || {});
  const { clamp, hash, mix } = G.fx;

  // The travelers' colours (chapter 1's visitors): full saturation, hue in degrees. As a hex string, so it can be mixed.
  const hueCache = new Map();
  function hue(h, l = 0.56) {
    h = (((Math.round(h / 6) * 6) % 360) + 360) % 360; const key = h + '|' + l;
    if (!hueCache.has(key)) {
      const a = Math.min(l, 1 - l), f = (n) => { const k = (n + h / 30) % 12; return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0'); };
      hueCache.set(key, '#' + f(0) + f(8) + f(4));
    }
    return hueCache.get(key);
  }

  // What comes off them as they go: ash, blown back the way they came, and from the worst of them a spark or two.
  function flakes(ctx, x, y, h, dir, t, wear, seed) {
    const a0 = ctx.globalAlpha;
    for (let i = 0; i < 3 + wear * 2; i++) {
      const u = (t * (0.7 + hash(i + seed) * 0.5) + hash(i * 3.1 + seed)) % 1, hot = wear > 2 && i % 4 === 0;
      ctx.globalAlpha = a0 * (1 - u) * 0.85; ctx.fillStyle = hot ? '#d8702c' : i % 2 ? '#8a8690' : '#5c5864';
      ctx.fillRect(Math.round(x - dir * (3 + u * (wear > 2 ? 9 : 26)) + Math.sin(u * 7 + i) * 2), Math.round(y - h * (0.25 + hash(i * 7.7) * 0.6) - (hot ? u * 14 : u * 5)), i % 3 ? 1 : 2, 1);
    }
    ctx.globalAlpha = a0;
  }

  // One of the people, and the strands of their hair: floating and coloured while they are themselves, and hanging still once the fire has
  // had it all. left: how much of them there still is (see people.js), G.spr2.DAY if not given.
  // wear: how far they have crumbled, once there is nothing left (people.js).
  function person(ctx, s, x, y, dir, t, left = G.spr2.DAY, wear = 1) {
    const f = s.at(Math.floor(t * 5), left, wear), seed = s.kind.length + s.kind.charCodeAt(s.kind.length - 1), full = left === G.spr2.FULL;
    G.drawSpr(ctx, f, x, y, dir);
    const hx = Math.round(x - s.w / 2) + (dir >= 0 ? s.head[0] : s.w - s.head[0]), hy = Math.round(y - (s.h - s.foot)) + s.head[1];
    if (!left) { ctx.fillStyle = '#4c4954'; for (let k = 0; k < 3; k++) ctx.fillRect(hx - dir * (2 + k), hy + 3 + k, 1, 5 - k); if (wear > 1) flakes(ctx, x, y, s.h, dir, t, wear, seed); return; }
    const a0 = ctx.globalAlpha, n = full ? 9 : 2 + left;
    for (let k = 0; k < 3; k++) {
      let px = hx - dir * k * 1.6, py = hy + 1 + k * 0.7;
      for (let i = 0; i < n; i++) {
        px += Math.sin(t * (full ? 2.4 : 1.5) + k * 2 + i * 0.5 + seed) * (full ? 0.55 : 0.42) - dir * (0.3 + k * 0.28); py -= 0.9 - k * 0.2; // hair, lifting back off the crown: not feelers
        ctx.globalAlpha = a0 * 0.85 * (1 - i / (n + 3)); ctx.fillStyle = mix('#4c4954', hue(t * 60 + i * 16 + k * 60 + seed * 30, 0.6), Math.min(1, left / 4));
        ctx.fillRect(Math.round(px), Math.round(py), 1, 1);
      }
      if (full) { ctx.globalAlpha = a0 * 0.8; ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(px), Math.round(py), 1, 1); }
    }
    ctx.globalAlpha = a0;
  }

  // The light he caught in chapter 1, still on him. The people see it before the player does, it is what they want, and below it is his
  // only lamp. It is spent by standing tied at the fire and by being caught. It never decides whether the chapter can be finished.
  const MIN = 6;
  const light = { n: 0, full: 0 };
  light.reset = () => { light.full = light.n = Math.max(30, G.stats.photons); };
  light.need = () => { if (!light.full) light.reset(); };              // a scene opened on its own (?scene=) still has some
  light.lose = (v) => { light.n = Math.max(MIN, light.n - v); };
  light.k = () => clamp((light.n - MIN) / (light.full - MIN), 0, 1);     // 1: all of it, 0: the last of it, which nobody can take

  // The gold on him: a glow that is as big as what is left, and motes lifting off. `a` is how plainly it shows.
  function aura(ctx, x, y, t, a = 1) {
    const k = light.k();
    G.world.glow(ctx, x, y, 9 + 9 * k + Math.sin(t * 3), '#ffc04a', a * (0.1 + 0.16 * k));
    const n = Math.round(4 + 12 * k);
    for (let i = 0; i < n; i++) {
      const age = (t * 0.45 + hash(i * 3.7)) % 1;
      ctx.globalAlpha = a * (1 - age); ctx.fillStyle = i % 3 ? '#ffd27a' : '#fff6dc';
      ctx.fillRect(Math.round(x - 9 + hash(i * 5.3) * 18 + Math.sin(t * 2 + i) * 2), Math.round(y + 8 - age * 28), 1, i % 3 ? 1 : 2);
    }
    ctx.globalAlpha = 1;
  }

  // Light going from him to the fire along a low arc.
  // What the fire takes from the others goes the same way: `col(i)` is its colour, n how much of it there is.
  function stream(ctx, x0, y0, x1, y1, t, a = 1, n = 26, col) {
    for (let i = 0; i < n; i++) {
      const u = (t * 0.7 + i / n) % 1;
      ctx.globalAlpha = a * Math.min(1, u * 5, (1 - u) * 5); ctx.fillStyle = col ? col(i) : i % 3 ? '#ffd27a' : '#fff6dc';
      ctx.fillRect(Math.round(x0 + (x1 - x0) * u), Math.round(y0 + (y1 - y0) * u - Math.sin(u * Math.PI) * 14 + Math.sin(i * 4 + t * 5) * 2), 2, 1);
    }
    ctx.globalAlpha = 1;
  }

  // The kept fire. k: its height against an ordinary fire (0.5 dying, 4 fed). lean: how far the tip bends, in pixels.
  function flame(ctx, x, y, t, k, lean = 0) {
    ctx.fillStyle = '#4a2a16'; ctx.fillRect(x - 9, y - 3, 18, 3); ctx.fillStyle = '#6e4224'; ctx.fillRect(x - 9, y - 3, 18, 1);
    const wide = 1 + Math.max(0, k - 1) * 0.35;
    [['#c02820', 15, 8], ['#ff6a1a', 12, 6], ['#ffb02a', 9, 4], ['#fff0a0', 5, 2]].forEach(([c, h, w0], i) => {
      ctx.fillStyle = c;
      const w = Math.round(w0 * wide), full = h * k;
      for (let j = 0; j < full; j++) { // by rows, so it can lean
        const u = j / full, ww = w * Math.pow(1 - u, 0.8) + Math.sin(t * 11 + j * 0.8 + i * 2) * 0.9;
        if (ww < 0.5) continue;
        const cx = x + lean * u * u * (h / 15) + Math.sin(t * 7 + j * 0.35) * u * 1.6;
        ctx.fillRect(Math.round(cx - ww), Math.round(y - 4 - j), Math.max(1, Math.round(ww * 2)), 1);
      }
    });
    for (let i = 0; i < 6 + k * 5; i++) {
      const age = (t * 0.7 + i * 0.41) % 1;
      ctx.globalAlpha = 1 - age; ctx.fillStyle = age < 0.4 ? '#ffe27a' : '#ff8a3a';
      ctx.fillRect(Math.round(x + lean * age + Math.sin(i * 5 + t) * 7 * age * wide), Math.round(y - 14 * k - age * (18 + 22 * k)), 1, 1);
    }
    ctx.globalAlpha = 1;
  }

  // Far ruins: broken towers, bigger and nearer than the hills, grown over. hurt(x): 0..1, how gutted the ones there are; at 0.3 only the
  // crown is gone, at 1 whole floors are, and the sky shows through with the beams bent across it.
  const TOWERS = Array.from({ length: 48 }, (_, i) => ({ x: i * 96 + hash(i * 7) * 50, w: 14 + hash(i + 2) * 22, h: 36 + hash(i + 5) * 76, cut: hash(i + 8), vine: hash(i + 11) }));
  function towers(ctx, cam, pal, ground, night, fall, hurt) { // fall(i): 0..1, how far that tower has gone over
    const par = 0.55, col = mix(pal.mtn, '#1c1830', 0.55), hi = mix(pal.hill, '#2c3a2c', 0.4), dk = mix(col, '#000000', 0.25);
    TOWERS.forEach((tw, i) => {
      const x = Math.round(tw.x - cam * par);
      if (x < -120 || x > G.W + 10) return;
      const h = Math.round(tw.h), w = Math.round(tw.w), top = -h, bad = hurt ? hurt(tw.x) : 0.3, f = Math.max(fall ? fall(i) : 0, bad > 0.6 && tw.vine > 0.6 ? 0.34 : 0);
      if (f >= 1 || (bad > 0.7 && tw.cut < 0.25)) { // down: a heap of itself
        ctx.fillStyle = col; for (let j = 0; j < 5; j++) ctx.fillRect(x - h + j * Math.round(h / 5), ground - 5 - Math.round(hash(i + j) * 7), Math.round(h / 5) + 3, 14);
        ctx.fillStyle = dk; for (let j = 0; j < 4; j++) ctx.fillRect(x - h + 6 + Math.round(j * h / 4), ground - 14 - Math.round(hash(i * 3 + j) * 6), 1, 12);   // the beams still standing out of it
        return;
      }
      ctx.save(); ctx.translate(x, ground); if (f > 0) ctx.rotate(-f * f * Math.PI / 2);
      for (let yy = top, k = 0; yy < 0; yy += 9, k++) { // floor by floor
        const fh = Math.min(9, -yy), r = hash(i * 17 + k * 3), up = 1 - k * 9 / h, gone = bad > 0.35 && r < (bad - 0.25) * (0.35 + up * 0.75);
        ctx.fillStyle = col;
        if (!gone) { ctx.fillRect(0, yy, w, fh); ctx.fillStyle = dk; if (yy > top && yy < -8) for (let xx = 3; xx < w - 3; xx += 6) ctx.fillRect(xx, yy + 6, 2, 3); continue; }   // dark windows
        const side = hash(i * 5 + k) < 0.5, keep = Math.round(w * (0.2 + hash(i + k * 7) * 0.35));
        ctx.fillRect(side ? 0 : w - keep, yy, keep, fh); ctx.fillRect(side ? w - 2 : 0, yy, 2, fh);                                  // one side, and one column
        ctx.fillRect(0, yy + fh - 1, w, 1); if (r > 0.12) for (let q = 0; q < w - keep; q += 2) ctx.fillRect(side ? keep + q : q, yy + 1 + Math.round(q * 0.4 * (r > 0.3 ? 1 : 0.5)) % 8, 2, 1); // the floor, and a beam sagging across the hole
      }
      ctx.fillStyle = col; for (let q = 0; q < w; q += 3) { const n = Math.round(hash(i * 3 + q) * (4 + bad * 9)); ctx.fillRect(q, top - n, hash(q + i) < bad * 0.6 ? 1 : 3, n); }   // the broken crown
      const g = 1 - Math.max(0, bad - 0.3);                                                                                          // the green coming down: less of it where nothing lives
      ctx.fillStyle = hi; ctx.fillRect(0, top + 2, 2, Math.round(h * tw.vine * g)); ctx.fillRect(w - 3, top + 4, 3, Math.round(h * tw.vine * 0.6 * g));
      if (night > 0.5 && tw.cut > 0.7 && bad < 0.6) { ctx.fillStyle = '#ffb24a'; ctx.globalAlpha *= 0.8; ctx.fillRect(4, top + 12, 2, 3); } // a lit window: someone is home
      ctx.restore();
    });
  }

  // Where nobody has mended it: the old road heaved up in slabs, its own rubble along it, and what was left standing on it. Nothing here
  // is in his way; what he has to jump is a rock like any other (drawSolids).
  const HULKS = [[128, 0], [322, 1], [508, 0]];
  function wreck(ctx, cam, ground, x0, x1, pal, k) { // k(x): how bad it is there
    const rust = mix('#7a4a34', pal.dirt, 0.35), rustHi = mix('#a8683e', pal.dirt, 0.3), dark = mix('#241c24', pal.mtn, 0.15);
    HULKS.forEach(([wx, kind]) => { // on the far side of the road, sunk to the axles
      const x = Math.round(wx - cam), y = ground + 1; if (x < -50 || x > G.W + 50) return;
      ctx.fillStyle = rust; ctx.fillRect(x - 19, y - 7, 38, 8); ctx.fillRect(x - 11 + kind * 5, y - 13, 19, 6); ctx.fillRect(x - 21, y - 5, 3, 5);
      ctx.fillStyle = rustHi; ctx.fillRect(x - 19, y - 7, 12, 1); ctx.fillRect(x + 9, y - 7, 8, 1); ctx.fillRect(x - 11 + kind * 5, y - 13, 19, 1);
      ctx.fillStyle = dark; ctx.fillRect(x - 9 + kind * 5, y - 11, 6, 4); ctx.fillRect(x - 1 + kind * 5, y - 11, 7, 4); ctx.fillRect(x - 15, y - 3, 7, 4); ctx.fillRect(x + 7, y - 3, 7, 4); ctx.fillRect(x + 1, y - 5, 4, 2);
      ctx.fillStyle = pal.dirt; for (let i = 0; i < 44; i++) { const h = Math.round(1.5 + Math.sin(i * 0.3 + kind) * 1.5 + hash(i + wx)); ctx.fillRect(x - 22 + i, y + 1 - h, 1, h); }
      ctx.fillStyle = pal.grass; [-14, 3, 15].forEach((d) => { ctx.fillRect(x + d, y - 9, 1, 4); ctx.fillRect(x + d + 1, y - 7, 1, 3); });                    // it grows through them now
    });
    for (let i = 0, x = x0; x < x1; i++) { // slabs, each one tipped its own way, with the ground showing between
      const w = 17 + Math.round(hash(i * 1.9) * 14), bad = k(x), sx = Math.round(x - cam); x += w + 1 + Math.round(hash(i + 3) * 7 * bad);
      if (sx > G.W || sx + w < 0 || hash(i * 7.7) < bad * 0.22) continue;
      const tilt = (hash(i * 4.1) - 0.5) * 0.34 * bad, lift = hash(i * 2.7) * 2 * bad;
      for (let q = 0; q < w; q++) {
        const px = sx + q, y = Math.round(ground + 2 - lift + (q - w / 2) * tilt), crack = Math.abs(q - w * (0.3 + hash(i) * 0.4)) < 0.6;
        ctx.fillStyle = crack ? '#2c2834' : '#4a4656'; ctx.fillRect(px, y, 1, 7); if (!crack) { ctx.fillStyle = '#5e5a6a'; ctx.fillRect(px, y, 1, 1); }
        if (q > 4 && q < 13 && i % 2) { ctx.fillStyle = '#85784e'; ctx.fillRect(px, y + 3, 1, 1); }
      }
    }
    for (let i = 0; x0 + i * 13 < x1; i++) { // rubble
      const wx = x0 + i * 13 + hash(i * 3.3) * 11, x = Math.round(wx - cam); if (x < -8 || x > G.W + 4 || hash(i * 5.9) > k(wx)) continue;
      const s = 2 + Math.round(hash(i * 2.1) * 3), y = ground + 1 + (i % 3) * 4;
      ctx.fillStyle = '#3e3a48'; ctx.fillRect(x, y - s + 1, s + 1, s); ctx.fillStyle = '#6c6876'; ctx.fillRect(x, y - s + 1, s, 1);
      if (hash(i) > 0.8) { ctx.fillStyle = rust; ctx.fillRect(x + 1, y - s - 5, 1, 6); ctx.fillRect(x + 2, y - s - 6, 2, 1); }                                // a bent rod
    }
  }

  function hut(ctx, x, ground, k, col, i, open) {
    const r = Math.round(26 * k), h = Math.round(24 * k);
    if (x < -r - 4 || x > G.W + r + 4) return;
    ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, ground + 2, r, h, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = mix(col, '#000000', 0.22); // the salvaged panels it is built from
    for (let p = -r + 6; p < r - 4; p += 10) ctx.fillRect(x + p, ground + 2 - Math.round(h * Math.sqrt(Math.max(0, 1 - (p / r) ** 2))), 1, Math.round(h * 0.7));
    ctx.fillStyle = open ? '#ffb24a' : '#1c1426'; ctx.fillRect(x - 5, ground - 13, 10, 15);
    ctx.fillStyle = ['#2f9aa0', '#c8562a', '#e8c24a'][i % 3]; ctx.fillRect(x - 6, ground - 16, 12, 3); // a cloth over the door
  }

  // The road of the old world. pits: [[x0, x1], ...] where it has gone.
  function road(ctx, cam, ground, x0, x1, pits = []) {
    ctx.fillStyle = '#4a4656'; ctx.fillRect(x0 - cam, ground + 2, x1 - x0, 7);
    ctx.fillStyle = '#5a5666'; ctx.fillRect(x0 - cam, ground + 2, x1 - x0, 1);
    ctx.fillStyle = '#9a8a58';
    for (let x = x0 + Math.max(0, Math.floor((cam - x0) / 22) * 22); x < Math.min(x1, cam + G.W); x += 22) ctx.fillRect(Math.round(x - cam), ground + 5, 9, 1); // the faded line down the middle
    for (let i = 0; i * 29 < x1 - x0; i++) { // grass through the cracks
      const x = x0 + i * 29 + hash(i * 1.9) * 24 - cam;
      if (x < -4 || x > G.W + 4) continue;
      ctx.fillStyle = i % 3 ? '#4a8a44' : '#6aa850'; ctx.fillRect(Math.round(x), ground + 2 + (i % 5), 1, 2);
    }
    pits.forEach(([a, b]) => {
      const x = Math.round(a - cam), w = b - a;
      if (x > G.W || x + w < 0) return;
      ctx.fillStyle = '#07040e'; ctx.fillRect(x, ground - 2, w, G.H);
      ctx.fillStyle = '#5a5666'; for (let i = 0; i < 6; i++) { ctx.fillRect(x, ground + i * 6, 1 + Math.floor(hash(a + i) * 4), 3); ctx.fillRect(x + w - 1 - Math.floor(hash(b + i) * 4), ground + i * 6, 5, 3); } // broken edges
    });
  }

  // The sky once the fire has taken too much: red over everything, and ash and embers falling across it (as when the mountain blew).
  function ash(ctx, t, k) {
    if (k <= 0) return;
    ctx.fillStyle = `rgba(235,30,14,${0.24 * k})`; ctx.fillRect(0, 0, G.W, G.H);
    for (let i = 0; i < 46; i++) {
      const fx = (((hash(i * 3.1) * G.W - t * (18 + hash(i) * 20)) % G.W) + G.W) % G.W, fy = (hash(i + 7) * G.H + t * (26 + hash(i + 3) * 40)) % G.H;
      ctx.globalAlpha = k * 0.9; ctx.fillStyle = i % 3 === 0 ? '#ff9a3a' : '#9a949c';
      ctx.fillRect(Math.round(fx), Math.round(fy), i % 3 === 0 ? 1 : 2, 1);
    }
    ctx.globalAlpha = 1;
  }

  // The cord at his belt; `loose` is the torn end that streams behind him afterwards.
  function cord(ctx, x, y, dir, t, loose) {
    const cx = Math.round(x) + (dir > 0 ? -5 : 3), cy = Math.round(y) - 13;
    ctx.fillStyle = '#2f9aa0';
    if (loose) for (let i = 0; i < 9; i++) ctx.fillRect(cx - dir * i, cy + Math.round(Math.sin(t * 14 + i * 0.7) * 1.5 + i * 0.25), 1, 2);
    else ctx.fillRect(cx, cy, 2, 7);
    ctx.fillStyle = '#f2d9a0'; ctx.fillRect(cx - 1, cy - 1, 4, 2);
  }

  // In the dark there is only what they see with: two each now, the third has shut, and they do not blink.
  function eye(ctx, x, y, a = 1) {
    x = Math.round(x); y = Math.round(y);
    ctx.globalAlpha = a; ctx.fillStyle = '#d8d4e0'; ctx.fillRect(x - 2, y, 1, 2); ctx.fillRect(x + 2, y, 1, 2);
    ctx.globalAlpha = 1;
  }

  // And where they have been: two thin streaks that hang in the dark a moment after the eyes have gone by, waver, and go out. `trail` is a
  // list of { x, y, at, life }, oldest first (below.js keeps it): long where they dropped or climbed, and nothing at all once they stand still.
  function eyeTrail(ctx, trail, cam, t) {
    for (let i = 1; i < trail.length; i++) {
      const a = trail[i - 1], b = trail[i], u = (t - b.at) / b.life; if (u >= 1) continue;
      const n = Math.max(1, Math.ceil(Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y)))), lift = u * u * 5;
      ctx.globalAlpha = 0.62 * (1 - u) ** 1.6; ctx.fillStyle = u < 0.25 ? '#d8d4e0' : u < 0.6 ? '#9a94b4' : '#665f86';
      for (let k = 0; k < n && n < 14; k++) {
        const v = k / n, x = a.x + (b.x - a.x) * v - cam, y = a.y + (b.y - a.y) * v;
        for (const e of [-2, 2]) ctx.fillRect(Math.round(x + e + Math.sin(y * 0.3 + t * 3 + e) * u * 2), Math.round(y - lift + (e > 0 ? 2 : 0) * Math.min(1, u * 6) + Math.sin(x * 0.22 + t * 2.6 + e) * u * 2.4), 1, 1);
      }
    }
    ctx.globalAlpha = 1;
  }

  const glyph = (ctx, x, y, ch) => G.nudge.mark(ctx, x, y, ch); // see nudge.js; whoever calls this does the flashing

  // A curled animal: the shape these people see in the stars, and the shape the light makes in the heart of the machine.
  const CURL = [[0, 10], [8, 4], [17, 2], [26, 6], [31, 14], [30, 23], [23, 29], [15, 28], [11, 22], [14, 17], [-6, 14], [-2, 8], [-9, 21]];

  G.ch2 = { hue, person, CURL, light, aura, stream, flame, towers, wreck, hut, road, ash, cord, eye, eyeTrail, glyph };
})();
