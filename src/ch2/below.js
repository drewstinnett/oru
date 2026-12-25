// Chapter 2: under the fire. He has fallen into what the old world left, and the light still on him is the only lamp there is, so whatever
// the hunt took from him is now what he cannot see. They come down after him. The way ends at the machine: built to reach the first light,
// never understood, and for longer than anyone remembers the thing a village has kept its fire on. What they took from him is in its heart.
// He reaches for it. The game waits for that press; nobody else does it.
//
// The lamps come on, for a moment it is beautiful, and then the view starts to tip: unmaking.js has the rest.
(function () {
  const G = (window.G = window.G || {});
  G.scenes = G.scenes || {};
  const { clamp, hash, mix } = G.fx, C2 = G.ch2;
  const GROUND = 150, WORLD = 1560, HOLE_X = 70, MX = 1340, MY = GROUND - 56, RING = 42;
  const sfx = (n, a) => G.audio && G.audio.sfx(n, a);
  const solids = [[300, 30, 12], [520, 26, 18], [760, 34, 14], [980, 40, 20]].map(([x, w, h]) => ({ x, y: GROUND - h, w, h }));
  const E = { lights: 1.6, turn: 4 };                    // in seconds from the press

  let g, kid, pack, t, cam, flags, shake, flash, mask, wasE, wall;

  const since = (e, at, dur) => clamp((e - at) / dur, 0, 1);
  const arc = (x) => { let y = 0; for (const s of solids) { const u = (x - s.x - s.w / 2) / (s.w / 2 + 18); if (Math.abs(u) < 1) y = Math.max(y, (s.h + 7) * (1 - u * u)); } return y; };

  const scene = {
    enter() {
      C2.light.need(); G.wearOru(0);
      mask = mask || G.rift.buffer();
      g = { x: HOLE_X, y: -30, vx: 0, vy: 40, dir: 1, anim: 0, onGround: false };
      // the child first, then the others, all down the same way he came; three more find another way round
      const mk = (kind, i, off) => ({ kind, off, x: HOLE_X - 26 + (i % 3) * 14, y: -40, at: 4.5 + i * 1.1, v: 0, dir: 1 });
      kid = mk('kid', 0, 0);
      pack = ['kidB', 'mender', 'keeper', 'mender', 'kidC'].map((k, i) => mk(k, i + 1, 17 + i * 15));
      ['mender', 'keeper', 'mender'].forEach((kind, i) => pack.push({ kind, far: true, off: 62 + i * 17, x: MX + 260 + i * 17, y: GROUND, at: 0, v: 0, dir: -1 }));
      t = 0; cam = 0; flags = {}; shake = 0; flash = 0; wasE = 0; wall = G.nudge.wall();
      G.spr2.ready([kid, ...pack].map((f) => f.kind), ['idle', 'walk', 'hop'], 3); G.spr2.ready(['kid'], ['give'], 3);
      G.dbg = G.dbg || {}; G.dbg.kid = () => kid; G.dbg.trails = () => [kid, ...pack].reduce((n, f) => n + (f.trail || []).length, 0); G.dbg.oru = () => g; G.dbg.flags = () => flags; G.dbg.cs = () => null;
      const q = new URLSearchParams(location.search), x = +q.get('x');
      if (x && G.scenes[q.get('scene')] === this) { t = 20; g.x = x; g.y = GROUND; flags.landed = true; [kid, ...pack].forEach((f) => { f.at = 0; f.y = GROUND; if (!f.far) f.x = x - 70 - f.off; }); }
    },

    endT() { return flags.endAt === undefined ? -1 : t - flags.endAt; },

    update(dt) {
      t += dt;
      const I = G.input, e = this.endT();
      shake = Math.max(0, shake - dt * 0.9); flash = Math.max(0, flash - dt * 1.6);
      if (e >= 0) this.updateEnd(e);
      this.updateOru(dt, I, e);
      if (e < 0) this.updatePack(dt);
      if (e < E.lights) this.updateEyes();
      const near = clamp(1 - Math.abs(g.x - MX) / 420, 0, 1);
      if (e < 0 && near > 0 && Math.floor(t / 1.7) !== Math.floor((t - dt) / 1.7)) sfx('photon', Math.round(near * 12)); // it has his light, and it sounds like it

      // The end of the way. They are all round him, and they stop. The child holds out a hand, as when they brought the food.
      if (!flags.at && g.x > MX - 34) { flags.at = true; flags.atT = t; }
      if (flags.at && !flags.offer && t - flags.atT > 2.4 && Math.abs(kid.v) < 8) { flags.offer = true; flags.offerAt = t; }
      if (flags.offer && e < 0 && t - flags.offerAt > 1.2 && I.actPressed && g.onGround) {
        flags.endAt = t; flags.pressed = true; g.x = clamp(g.x, MX - 22, MX + 6);
        sfx('photon', 14); G.audio && G.audio.scene('hush');
      }
      cam = clamp(g.x - 140, 0, WORLD - G.W);
    },

    updateOru(dt, I, e) {
      const move = !flags.landed || flags.down > 0 || e >= 0 ? 0 : (I.right ? 1 : 0) - (I.left ? 1 : 0);
      flags.down = Math.max(0, (flags.down || 0) - dt);
      g.vx = move * 66;
      if (move) { g.dir = move; g.anim += dt * 7.5; }
      if (flags.landed && !(flags.down > 0) && e < 0 && I.jumpPressed && g.onGround) { g.vy = -190; sfx('jump'); }
      G.phys(g, dt, solids, GROUND); wall.tick(dt, g, solids, move);
      g.x = flags.at ? clamp(g.x, MX - 38, MX + 30) : clamp(g.x, 12, WORLD - 12);
      if (!flags.landed && g.onGround) { flags.landed = true; flags.down = 1.6; shake = 0.8; sfx('thud'); }
    },

    // They do not run now. There is nowhere for him to go: they come at a walk, and stop when he stops, a little nearer than before.
    updatePack(dt) {
      const go = (f, to, v) => {
        if (t < f.at) return;
        if (f.y < GROUND - 1 && !f.down) { f.y = Math.min(GROUND, f.y + 52 * dt); f.climb = f.y < GROUND; if (!f.climb) f.down = true; return; }
        f.down = true; f.climb = false;
        const d = to - f.x, s = Math.abs(d) < 1.5 ? 0 : clamp(d * 2.5, -v, v) * dt;
        f.x += s; f.v = s / Math.max(dt, 0.001); if (Math.abs(f.v) > 4) f.dir = f.v > 0 ? 1 : -1; else f.dir = g.x >= f.x ? 1 : -1;
        f.y = GROUND - arc(f.x);
      };
      const stop = flags.at ? MX - 74 : g.x - 58;
      go(kid, Math.max(kid.x, stop), 64);                     // never backward: if he walks at them they hold where they are
      for (const f of pack) go(f, f.far ? (flags.at ? MX + f.off : f.x) : kid.x - f.off, f.far ? 58 : 66);
    },

    // Where their eyes are, and where they have just been.
    updateEyes() {
      for (const f of [kid, ...pack]) {
        if (t < f.at || f.v === undefined) continue;
        f.trail = (f.trail || []).filter((p) => t - p.at < p.life);
        const x = f.x + f.dir * 3, y = f.y - (G.spr2.KINDS[f.kind].s > 1 ? 28 : 21), l = f.eyeAt || (f.eyeAt = { x, y }), far = Math.hypot(x - l.x, y - l.y);
        if (far > 0.7) { f.trail.push({ x, y, at: t, life: Math.abs(y - l.y) > Math.abs(x - l.x) * 0.35 ? 1.5 : 0.75 }); f.eyeAt = { x, y }; }
      }
    },

    updateEnd(e) {
      const on = (at) => wasE < at && e >= at;
      if (on(E.lights)) { flash = 0.5; sfx('chime'); sfx('arrive'); }
      if (on(E.turn)) G.cut('unmaking');                   // no fade: it is the same moment
      wasE = e;
    },

    // ---- drawing --------------------------------------------------------------
    // The hall: ribs of the old world, taller than the picture. lit: 0 dead .. 1 every lamp in it.
    drawHall(ctx, lit) {
      const wall = mix('#141826', '#5a6a86', lit), rib = mix('#1e2436', '#9ab0c8', lit), far = mix('#0c0f1a', '#34425e', lit), floor = mix('#20222e', '#6a7288', lit);
      ctx.fillStyle = far; ctx.fillRect(-6, -6, G.W + 12, G.H + 12);
      for (let i = -1; i < 9; i++) { // far arches
        const x = Math.round(i * 54 - (cam * 0.4) % 54);
        ctx.fillStyle = wall; ctx.fillRect(x, 0, 12, GROUND); ctx.fillRect(x, 26, 54, 5); ctx.fillRect(x + 12, 31, 5, 4); ctx.fillRect(x + 49, 31, 5, 4);
        ctx.fillStyle = lit > 0.02 ? mix('#1a2030', '#fff2c8', lit) : '#1a2030'; ctx.fillRect(x + 24, 34, 18, 2);                                     // a lamp
        if (lit > 0) { ctx.globalAlpha = lit * 0.12; ctx.beginPath(); ctx.moveTo(x + 24, 36); ctx.lineTo(x + 42, 36); ctx.lineTo(x + 58, GROUND); ctx.lineTo(x + 8, GROUND); ctx.fill(); ctx.globalAlpha = 1; }
      }
      for (let i = 0; i < 12; i++) { // near ribs, panels, hanging cable
        const wx = i * 142 + 20, x = Math.round(wx - cam);
        if (x < -40 || x > G.W + 10) continue;
        ctx.fillStyle = rib; ctx.fillRect(x, 0, 18, GROUND); ctx.fillStyle = mix(rib, '#000000', 0.35); ctx.fillRect(x + 13, 0, 5, GROUND); ctx.fillRect(x - 4, GROUND - 8, 26, 8);
        ctx.fillStyle = mix('#0a0c14', '#1a2438', lit); ctx.fillRect(x + 3, GROUND - 52, 9, 22);
        for (let k = 0; k < 6; k++) { ctx.fillStyle = lit > 0.3 && hash(i * 7 + k + Math.floor(t * 3)) > 0.3 ? '#7affd8' : mix('#1a2a2a', '#2a5a54', lit); ctx.fillRect(x + 5 + (k % 2) * 3, GROUND - 49 + Math.floor(k / 2) * 6, 2, 2); }
        ctx.fillStyle = mix('#10131e', '#3a4660', lit); for (let k = 0; k < 40; k++) ctx.fillRect(x + 18 + k * 3, Math.round(12 + Math.sin(k / 39 * Math.PI) * (12 + hash(i) * 16)), 3, 1);
      }
      ctx.fillStyle = floor; ctx.fillRect(-6, GROUND, G.W + 12, G.H - GROUND + 6);
      ctx.fillStyle = mix(floor, '#ffffff', 0.15); ctx.fillRect(-6, GROUND, G.W + 12, 1);
      ctx.fillStyle = mix(floor, '#000000', 0.4); for (let i = -1; i < 12; i++) ctx.fillRect(Math.round(i * 32 - cam % 32), GROUND + 1, 1, 40);
      for (const s of solids) { // machines nobody has touched
        const x = Math.round(s.x - cam); if (x > G.W || x + s.w < 0) continue;
        ctx.fillStyle = mix('#2a2e3e', '#8290a8', lit); ctx.fillRect(x, s.y, s.w, s.h); ctx.fillStyle = mix('#3a4054', '#b8c6d8', lit); ctx.fillRect(x, s.y, s.w, 2); ctx.fillStyle = '#10121c'; ctx.fillRect(x + 4, s.y + 5, s.w - 8, 2);
      }
    },

    // The ring, the fire coming down into it from the village above, and the heart. e: seconds since the press, or -1.
    drawMachine(ctx, lit, e) {
      const x = Math.round(MX - cam); if (x < -120 || x > G.W + 120) return;
      const spin = t * 0.25 + (e > 0 ? Math.min(e, 12) ** 2 * 0.22 : 0), hot = e < 0 ? 0 : since(e, 0, 2);
      ctx.fillStyle = mix('#262a3a', '#8a98b0', lit); ctx.fillRect(x - 58, GROUND - 6, 116, 6); ctx.fillRect(x - 40, GROUND - 14, 12, 8); ctx.fillRect(x + 28, GROUND - 14, 12, 8);
      for (let i = 0; i < 5; i++) { ctx.globalAlpha = 0.07 + 0.05 * Math.sin(t * 8 + i); ctx.fillStyle = i % 2 ? '#ff8a2a' : '#ffd27a'; ctx.fillRect(x - 9 + i * 2, -6, 18 - i * 4, MY + 6); } // the fire, from underneath
      ctx.globalAlpha = 1;
      for (let i = 0; i < 22; i++) { const u = (t * 0.5 + hash(i * 1.9)) % 1; ctx.globalAlpha = 1 - u * 0.5; ctx.fillStyle = i % 3 ? '#ffd27a' : '#fff6dc'; ctx.fillRect(Math.round(x + (hash(i) - 0.5) * 14 * (1 - u)), Math.round(u * MY), 1, 2); }
      ctx.globalAlpha = 1;
      for (let k = 0; k < 2; k++) {
        const r = RING - k * 12, n = k ? 40 : 64;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2 + spin * (k ? -1.6 : 1), gap = i % 8 === 0;
          ctx.fillStyle = gap ? mix('#ff9a3a', '#fffbe8', Math.max(lit, hot)) : mix(k ? '#3a4058' : '#4a5068', '#c8d8ea', lit); const w = gap ? 3 : k ? 3 : 5;
          ctx.fillRect(Math.round(x + Math.cos(a) * r - w / 2), Math.round(MY + Math.sin(a) * r - w / 2), w, w);
        }
      }
      // the heart: gold, and if you look long enough, curled up
      G.world.glow(ctx, x, MY, 17 + hot * 14 + Math.sin(t * 2.2) * 1.5, '#ffc04a', 0.3 + hot * 0.25);
      C2.CURL.forEach(([cx, cy], i) => {
        const px = x + (cx - 12) * 0.46 + Math.sin(t * 1.3 + i) * 0.6, py = MY + (cy - 16) * 0.46 + Math.cos(t * 1.1 + i) * 0.6;
        ctx.fillStyle = i === 12 ? '#fffbe8' : '#ffd27a'; ctx.fillRect(Math.round(px), Math.round(py), 2, 2);
      });
    },

    // The dark: everything but what he lights, the hole he fell down, and the machine.
    drawDark(ctx, lit) {
      if (lit >= 1) return;
      const m = mask.x, hole = (x, y, r, a = 1) => { const gr = m.createRadialGradient(x, y, r * 0.25, x, y, r); gr.addColorStop(0, `rgba(0,0,0,${a})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); m.fillStyle = gr; m.fillRect(x - r, y - r, r * 2, r * 2); };
      m.globalCompositeOperation = 'source-over'; m.clearRect(0, 0, G.W, G.H); m.fillStyle = `rgba(3,3,9,${0.97 * (1 - lit)})`; m.fillRect(0, 0, G.W, G.H);
      m.globalCompositeOperation = 'destination-out';
      hole(g.x - cam, g.y - 14, 40 + 58 * C2.light.k() + Math.sin(t * 3) * 1.5);
      hole(HOLE_X - cam, 0, 90, 0.7); hole(MX - cam, MY, 96, 0.95);
      ctx.drawImage(mask.c, -6, -6, G.W + 12, G.H + 12);
    },

    folkFrame(f, e) {
      const S = G.spr2.get(f.kind);
      if (f.climb) return S.hop;
      if (f === kid && flags.offer) return S.give;
      if (f.y < GROUND - 1) return S.hop;
      return e < 0 && Math.abs(f.v) > 4 ? S.walk[Math.floor(t * 7) % 4] : S.idle; // in step
    },
    // The press lets go of everything the fire ever took. It comes back into them as the lamps come on.
    drawPeople(ctx, e) {
      const back = Math.round(since(e, E.lights, 0.9) * G.spr2.FULL);
      for (const f of [...pack].reverse().concat(kid)) {
        if (t < f.at || f.x - cam < -20 || f.x - cam > G.W + 20) continue;
        if (f.climb) { ctx.fillStyle = '#5a4a3a'; ctx.fillRect(Math.round(f.x - cam) + 4, -6, 1, Math.round(f.y) + 6); }
        C2.person(ctx, this.folkFrame(f, e), f.x - cam, f.y + 1, f.dir, t, back, 3);
      }
      const S = G.spr.oru;
      const fr = e >= 0 ? S.point : flags.down > 0 ? S.crouch : !g.onGround ? S.jump : wall.stage ? S.point : Math.abs(g.vx) > 1 ? S.walk[Math.floor(g.anim) % 4] : S.idle;
      if (e < 0) C2.cord(ctx, g.x - cam, g.y, g.dir, t * 0.2, true);
      G.drawSpr(ctx, fr, g.x - cam, g.y + 1, g.dir);
      C2.aura(ctx, g.x - cam, g.y - 14, t, 1);
    },

    // The hall as it stands with every lamp lit and nobody in it, for unmaking.js to tip over. Returns where he and the others are on screen.
    still(ctx) {
      if (flags === undefined || flags.endAt === undefined) { this.enter(); g.x = MX - 10; g.y = GROUND; t = 30; kid.x = MX - 74; pack.forEach((f) => { f.at = 0; f.x = f.far ? MX + f.off : kid.x - f.off; }); cam = clamp(g.x - 140, 0, WORLD - G.W); }
      this.drawHall(ctx, 1); this.drawMachine(ctx, 1, 4);
      return { oru: g.x - cam, ground: GROUND, heart: [MX - cam, MY], folk: [kid, ...pack].map((f) => ({ kind: f.kind, x: f.x - cam })).concat({ kind: 'elder', x: -24 }) };   // and the elder, only now catching up
    },

    draw(ctx) {
      const e = this.endT();
      if (shake > 0) ctx.translate(Math.round((Math.random() - 0.5) * 6 * shake), Math.round((Math.random() - 0.5) * 6 * shake));
      const lit = e < 0 ? 0 : since(e, E.lights, 0.18);
      this.drawHall(ctx, lit); this.drawMachine(ctx, lit, e);
      this.drawPeople(ctx, e);
      this.drawDark(ctx, lit);
      if (e < E.lights) pack.concat(kid).forEach((f, i) => { // near enough to him they are seen, not only their eyes
        if (t < f.at || !f.trail) return;
        C2.eyeTrail(ctx, f.trail, cam, t);
        const moving = f.climb || Math.abs(f.v) > 4, out = moving && (t * 0.31 + i * 0.37) % 1 < 0.16;      // now and then a pair goes out, and only the streak is left. Once they stop, never
        if (Math.abs(f.x - g.x) > 46 && !out) C2.eye(ctx, f.x - cam + f.dir * 3, f.y - (G.spr2.KINDS[f.kind].s > 1 ? 28 : 21), 0.95);
      });
      if (lit > 0) this.drawMotes(ctx, lit);
      if (wall.stage >= 2) G.nudge.mark(ctx, g.x - cam, g.y - 50, '^', t);
      if (flags.offer && e < 0 && t - flags.offerAt > 1.2 && Math.floor(t * 2.5) % 3 !== 0) C2.glyph(ctx, MX - cam, MY - 28, 'S');
      if (flash > 0) { ctx.globalAlpha = clamp(flash, 0, 1); ctx.fillStyle = '#fff6dc'; ctx.fillRect(-6, -6, G.W + 12, G.H + 12); ctx.globalAlpha = 1; }
    },

    // For as long as the lamps are on, the whole hall is full of it.
    drawMotes(ctx, a) {
      for (let i = 0; i < 70; i++) { const u = (t * 0.12 + hash(i * 2.7)) % 1; ctx.globalAlpha = a * Math.sin(u * Math.PI); ctx.fillStyle = i % 4 ? '#ffd27a' : '#ffffff'; ctx.fillRect(Math.round(hash(i) * G.W + Math.sin(t + i) * 5), Math.round(GROUND - u * 140), 1, i % 4 ? 1 : 2); }
      ctx.globalAlpha = 1;
    },

  };
  G.scenes.below = scene;
})();
