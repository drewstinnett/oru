// Parallax valley renderer shared by the title, valley and loss scenes.
// Three palettes (day / dusk / storm) that can be blended; trees are baked per blended palette.
(function () {
  const G = (window.G = window.G || {});
  const { mix, hash, clamp } = G.fx;
  const { Painter, ramp } = G.art;
  const CEL = G.opts.style === 'cel'; // cel: flat tones, no stipple or dither texture

  const day = {
    sky: ['#5fb0ec', '#7cc4f2', '#9fd6f5', '#c4e6f0', '#eef0c8'],
    mtn: '#8196cc', mtnHi: '#b8c6ee', volc: '#6a5a82', hill: '#78b25a', hillDk: '#5f9c48',
    canopy: '#3e9a4a', trunk: '#6b4428', grass: '#58b840', grassHi: '#92e064', dirt: '#9a6a3c',
    rock: '#a89c90', cloud: '#ffffff', sun: '#fff6c0', water: '#3a9ad8',
  };
  const dusk = {
    sky: ['#2b2a5c', '#58368a', '#a4487a', '#e8685a', '#ffa860'],
    mtn: '#5a3f7a', mtnHi: '#8c5ea0', volc: '#3a2a4a', hill: '#4a6a4e', hillDk: '#3a5a42',
    canopy: '#2a5a3e', trunk: '#3a2438', grass: '#3f7a44', grassHi: '#74aa5c', dirt: '#5e3c3c',
    rock: '#6c5c6c', cloud: '#f0a0a8', sun: '#ffd890', water: '#4a4a9c',
  };
  const storm = {
    sky: ['#2a2f48', '#333956', '#414868', '#52607e', '#667592'],
    mtn: '#3a3f58', mtnHi: '#4e5574', volc: '#2a2e44', hill: '#3e4e48', hillDk: '#33423e',
    canopy: '#2a3b39', trunk: '#2a2220', grass: '#41604a', grassHi: '#547258', dirt: '#4a3a34',
    rock: '#5a5a66', cloud: '#505872', sun: '#7d86a0', water: '#2a3c58',
  };
  // The far future: long dead, not freshly burned. Dust in the air, the green gone to straw.
  const blight = {
    sky: ['#7e8a94', '#979d9c', '#b2ac9c', '#c8b698', '#d4b88a'],
    mtn: '#86828c', mtnHi: '#a09a9c', volc: '#6a6270', hill: '#8a8060', hillDk: '#726a4e',
    canopy: '#66653f', trunk: '#4a3e38', grass: '#85804a', grassHi: '#a89e5e', dirt: '#77604a',
    rock: '#8e867e', cloud: '#bcb0a2', sun: '#f0d6a4', water: '#6a7a78',
  };
  const KEYS = ['mtn', 'mtnHi', 'volc', 'hill', 'hillDk', 'canopy', 'trunk', 'grass', 'grassHi', 'dirt', 'rock', 'cloud', 'sun', 'water'];

  // t is quantised so the baked-tree cache stays small.
  function mixPal(a, b, t) {
    t = Math.round(clamp(t, 0, 1) * 24) / 24;
    const o = { sky: a.sky.map((c, i) => mix(c, b.sky[i], t)) };
    for (const k of KEYS) o[k] = mix(a[k], b[k], t);
    return o;
  }

  // ---- baked trees ------------------------------------------------------------
  const treeCache = {};
  function bakeTrees(pal) {
    const cn = ramp(pal.canopy, { hi: 0.3 }), tr = ramp(pal.trunk);
    const out = [];
    // broadleaf
    let p = new Painter(46, 62);
    p.cap(23, 61, 23, 32, 2.8, tr);
    p.cap(23, 42, 14, 32, 1.4, tr); p.cap(23, 40, 32, 30, 1.4, tr);
    [[23, 20, 14, 12], [11, 31, 9, 8], [35, 31, 9, 8], [23, 11, 9.5, 8]].forEach(([x, y, rx, ry]) => p.ell(x, y, rx, ry, cn));
    for (let i = 0; i < (CEL ? 0 : 90); i++) {
      const x = Math.floor(hash(i) * 46), y = Math.floor(hash(i + 200) * 40);
      if (p.at(x, y)) p.px(x, y, hash(i + 400) > 0.5 ? cn.hi : cn.sh);
    }
    out.push(p.bake());
    // pine
    p = new Painter(36, 66);
    const pc = ramp(mix(pal.canopy, '#0d3a2a', 0.35), { hi: 0.25 });
    p.cap(18, 65, 18, 44, 2.2, tr);
    p.tri(18, 14, 4, 40, 32, 40, pc); p.tri(18, 6, 7, 28, 29, 28, pc); p.tri(18, 0, 10, 16, 26, 16, pc);
    for (let i = 0; i < (CEL ? 0 : 60); i++) {
      const x = Math.floor(hash(i + 50) * 36), y = Math.floor(hash(i + 90) * 42);
      if (p.at(x, y)) p.px(x, y, hash(i + 7) > 0.5 ? pc.hi : pc.sh);
    }
    out.push(p.bake());
    // bush
    p = new Painter(30, 18);
    [[15, 11, 10, 6], [7, 12, 6, 4], [23, 12, 6, 4]].forEach(([x, y, rx, ry]) => p.ell(x, y, rx, ry, cn));
    out.push(p.bake());
    return out;
  }
  function trees(pal) {
    const k = pal.canopy + pal.trunk;
    return treeCache[k] || (treeCache[k] = bakeTrees(pal));
  }

  // What is left of them where everything died: a bare one, a snapped one, a stump.
  const deadCache = {};
  function deadTrees(pal) {
    if (deadCache[pal.trunk]) return deadCache[pal.trunk];
    const tr = ramp(mix(pal.trunk, '#8a8078', 0.22)), out = [];
    const make = (w, h, caps) => { const p = new Painter(w, h); caps.forEach((c) => p.cap(...c, tr)); out.push(p.bake()); };
    make(44, 60, [[22, 59, 21, 26, 2.6], [21, 30, 24, 8, 1.6], [22, 34, 9, 20, 1.3], [9, 20, 5, 11, 0.8], [22, 24, 34, 13, 1.2], [34, 13, 40, 11, 0.7], [23, 16, 17, 5, 0.8], [33, 14, 34, 5, 0.6]]);
    make(44, 40, [[14, 39, 15, 16, 2.8], [15, 16, 13, 12, 1.4], [16, 17, 18, 11, 1], [17, 17, 36, 32, 1.8], [36, 32, 42, 38, 1], [30, 27, 36, 24, 0.7]]);   // snapped, its top hanging
    make(20, 14, [[10, 13, 10, 6, 3], [8, 6, 7, 3, 1], [12, 6, 13, 2, 0.9]]);
    return (deadCache[pal.trunk] = out);
  }

  // ---- primitives -------------------------------------------------------------
  function ellFill(ctx, cx, cy, rx, ry, col) {
    ctx.fillStyle = col;
    for (let y = -ry; y <= ry; y++) {
      const w = Math.floor(rx * Math.sqrt(Math.max(0, 1 - (y / ry) ** 2)));
      ctx.fillRect(Math.round(cx - w), Math.round(cy + y), w * 2, 1);
    }
  }
  const PUFFS = [[0, 0, 11, 6], [11, -3, 9, 7], [-10, 1, 8, 5], [20, 1, 8, 5], [5, -6, 7, 5]];
  function cloud(ctx, x, y, s, col, shade) {
    for (const [dx, dy, rx, ry] of PUFFS) ellFill(ctx, x + dx * s, y + dy * s + 2, rx * s, ry * s, shade);
    for (const [dx, dy, rx, ry] of PUFFS) ellFill(ctx, x + dx * s, y + dy * s, rx * s, ry * s, col);
  }

  function draw(ctx, cam, pal, ground, opts = {}) {
    const W = G.W, H = G.H, t = opts.t || 0;
    G.fx.skyBands(ctx, pal.sky, 0, ground);

    if (opts.sun !== false) {
      const sx = opts.sunX ?? 244, sy = opts.sunY ?? 44;
      [[30, 0.1], [23, 0.14], [18, 0.22]].forEach(([r, a]) => {
        ctx.globalAlpha = a; ellFill(ctx, sx, sy, r, r, pal.sun);
      });
      ctx.globalAlpha = 1;
      ellFill(ctx, sx, sy, 14, 14, pal.sun);
      ellFill(ctx, sx - 4, sy - 4, 5, 4, mix(pal.sun, '#ffffff', 0.6));
    }

    // clouds (two parallax speeds, slow drift)
    for (let i = 0; i < 6; i++) {
      const sp = 0.05 + (i % 3) * 0.04;
      const x = ((((i * 113 + 40 - cam * sp + t * (1.5 + i * 0.6)) % 460) + 460) % 460) - 70;
      cloud(ctx, x, 14 + hash(i + 5) * 44, 0.8 + (i % 2) * 0.35, pal.cloud, mix(pal.cloud, pal.sky[2], 0.45));
    }

    // birds
    if (opts.birds) {
      ctx.fillStyle = '#2a2a44';
      for (let i = 0; i < 3; i++) {
        const bx = ((t * (14 + i * 3) + i * 90) % 380) - 30, by = 46 + i * 11 + Math.sin(t * 1.3 + i) * 4;
        const up = Math.sin(t * 9 + i * 2) > 0;
        ctx.fillRect(bx, by + (up ? 0 : 1), 2, 1); ctx.fillRect(bx + 2, by + (up ? 1 : 0), 1, 1); ctx.fillRect(bx + 3, by + (up ? 0 : 1), 2, 1);
      }
    }

    // volcano + glowing crater + smoke
    {
      const vx = 380 - cam * 0.14;
      if (vx > -120 && vx < W + 120) {
        ctx.fillStyle = pal.volc;
        for (let x = -70; x <= 70; x++) {
          const h = Math.abs(x) < 9 ? 64.5 : 74 - Math.abs(x) * 1.05;
          if (h > 0) ctx.fillRect(Math.round(vx + x), ground - h, 1, h);
        }
        ctx.fillStyle = mix(pal.volc, pal.mtnHi, 0.4);
        for (let x = -70; x < 0; x++) ctx.fillRect(Math.round(vx + x), ground - (74 - Math.abs(x) * 1.05), 1, 2);
        ctx.fillStyle = '#ff7a2a'; ctx.fillRect(Math.round(vx - 8), ground - 68, 16, 2);
        ctx.fillStyle = '#ffd25a'; ctx.fillRect(Math.round(vx - 4), ground - 69, 8, 1);
        for (let i = 0; i < 6; i++) {
          const age = ((t * 0.12 + i / 6) % 1);
          ctx.globalAlpha = (1 - age) * 0.55;
          ellFill(ctx, vx + Math.sin(i * 2 + t * 0.3) * 4 + age * 14, ground - 72 - age * 44, 5 + age * 7, 4 + age * 5, mix(pal.volc, pal.cloud, 0.45));
        }
        ctx.globalAlpha = 1;
        const er = opts.erupt || 0; // 0..1: the mountain blows. A lava fountain, an ash plume climbing and spreading, lava down the slope.
        if (er > 0) {
          ctx.globalAlpha = 0.35 * er; ellFill(ctx, vx, ground - 70, 26 * er + 6, 14 * er + 4, '#ff6a1a');
          for (let i = 0; i < 30; i++) {
            const ph = (t * 0.8 + i / 30) % 1, sx = (hash(i * 1.3) - 0.5) * 64 * er;
            const fx = vx + sx * ph, fy = ground - 70 - (96 * ph - 84 * ph * ph) * er * (0.6 + hash(i) * 0.6);
            ctx.globalAlpha = (1 - ph * 0.6) * er; ctx.fillStyle = ph < 0.45 ? '#ffd25a' : ph < 0.75 ? '#ff7a2a' : '#c02820';
            ctx.fillRect(Math.round(fx), Math.round(fy), ph < 0.3 ? 2 : 1, ph < 0.3 ? 2 : 1);
          }
          for (let j = 0; j < 9; j++) {
            const age = (t * 0.22 + j / 9) % 1;
            ctx.globalAlpha = (1 - age) * 0.85 * er;
            ellFill(ctx, vx + Math.sin(j * 2.3 + t * 0.4) * 6 + age * 26, ground - 74 - age * 96 * er, 8 + age * 24, 6 + age * 15, mix(pal.volc, '#1a1418', 0.55));
          }
          ctx.globalAlpha = er; ctx.fillStyle = '#ff7a2a';
          for (let x = 4; x < 48; x++) if (hash(x * 1.7 + Math.floor(t * 6)) > 0.4) ctx.fillRect(Math.round(vx + x * 0.9), Math.round(ground - (74 - x * 0.9 * 1.05) + 1), 1, 2);
          ctx.globalAlpha = 1;
        }
      }
    }

    // far mountains with lit left slopes and snow
    for (let x = 0; x < W; x++) {
      const f = (wx) => 54 + 20 * Math.sin(wx * 0.021) + 11 * Math.sin(wx * 0.057 + 2) + 5 * Math.sin(wx * 0.13);
      const wx = x + cam * 0.2;
      const h = f(wx);
      ctx.fillStyle = pal.mtn;
      ctx.fillRect(x, ground - h, 1, h);
      ctx.fillStyle = pal.mtnHi;
      if (h > f(wx - 1)) { ctx.fillStyle = mix(pal.mtn, pal.mtnHi, 0.45); ctx.fillRect(x, ground - h + 2, 1, 12); ctx.fillStyle = pal.mtnHi; }
      ctx.fillRect(x, ground - h, 1, 2);
      if (h > 70) { ctx.fillStyle = mix(pal.cloud, pal.mtnHi, 0.2); ctx.fillRect(x, ground - h, 1, Math.min(6, (h - 70) * 0.9 + 2)); }
    }

    // rolling hills, striped for texture
    for (let x = 0; x < W; x++) {
      const wx = x + cam * 0.4;
      const h = 24 + 9 * Math.sin(wx * 0.03 + 1) + 4 * Math.sin(wx * 0.09);
      ctx.fillStyle = pal.hill;
      ctx.fillRect(x, ground - h, 1, h);
      ctx.fillStyle = pal.hillDk;
      if (CEL) ctx.fillRect(x, ground - h * 0.4, 1, h * 0.4); // one flat shadow band instead of stippled stripes
      else for (let d = 6; d < h; d += 6) ctx.fillRect(x, ground - h + d + ((x + d) % 3 === 0 ? 1 : 0), 1, 1);
      ctx.fillStyle = mix(pal.hill, '#ffffff', 0.18);
      ctx.fillRect(x, ground - h, 1, 1);
    }

    // trees and bushes
    const tr = trees(pal), ruin = opts.ruinAt, dead = ruin && deadTrees(pal); // ruinAt(x): 0..1, how far gone the world is there (chapter 2)
    if (opts.haze > 0) { [[60, 0.5], [40, 0.7], [22, 1]].forEach(([h, k]) => { ctx.globalAlpha = opts.haze * 0.22 * k; ctx.fillStyle = pal.sky[4]; ctx.fillRect(0, ground - h - 14, W, h + 14); }); ctx.globalAlpha = 1; }
    for (let i = -1; i < 11; i++) {
      const base = Math.floor((cam * 0.7) / 80) + i;
      const kind = Math.floor(hash(base + 3) * 3);
      const spr = ruin && hash(base + 21) < ruin((base * 80 - 160) / 0.7 + 160) * 1.1 ? dead[kind] : tr[kind]; // by where it is when he is beside it
      const tx = base * 80 + hash(base) * 40 - cam * 0.7;
      ctx.drawImage(spr.r, Math.round(tx - spr.w / 2), ground - spr.h + 2 - (kind === 2 ? 0 : 0), spr.w, spr.h);
    }

    // ground: grass with blades, strata, pebbles, flowers
    ctx.fillStyle = pal.dirt;
    ctx.fillRect(0, ground, W, H - ground);
    const dirtDk = mix(pal.dirt, '#1a0c20', 0.28), dirtHi = mix(pal.dirt, '#ffe8c0', 0.16);
    for (let x = 0; x < W; x++) {
      const wx = Math.floor(x + cam);
      const bare = ruin && hash(Math.floor(wx / 9 + Math.sin(wx * 0.3) * 0.4) * 3.1) < ruin(wx) * 0.75; // worn through to the dust
      ctx.fillStyle = bare ? dirtDk : pal.grass; ctx.fillRect(x, ground, 1, bare ? 2 : 4);
      if (bare) { ctx.fillStyle = dirtHi; ctx.fillRect(x, ground, 1, 1); if (hash(wx * 2.3) > 0.9) { ctx.fillStyle = pal.rock; ctx.fillRect(x, ground - 1, 2, 1); } continue; }
      ctx.fillStyle = pal.grassHi; ctx.fillRect(x, ground, 1, 1);
      if (hash(wx * 1.7) > 0.55) ctx.fillRect(x, ground - 1, 1, 1 + (hash(wx) > 0.85 ? 1 : 0));
      ctx.fillStyle = mix(pal.grass, '#1a0c20', 0.3); ctx.fillRect(x, ground + 4, 1, 1);
      const w1 = ground + 12 + Math.round(Math.sin(wx * 0.05) * 2), w2 = ground + 24 + Math.round(Math.sin(wx * 0.04 + 2) * 2);
      ctx.fillStyle = dirtDk; ctx.fillRect(x, w1, 1, 1); ctx.fillRect(x, w2, 1, 1);
      if (!CEL && hash(wx + 9) > 0.93) {
        const py = ground + 7 + Math.floor(hash(wx + 3) * (H - ground - 10));
        ctx.fillStyle = hash(wx) > 0.5 ? dirtHi : dirtDk; ctx.fillRect(x, py, 2, 1);
        ctx.fillStyle = dirtDk; ctx.fillRect(x, py + 1, 2, 1);
      }
      if (opts.flowers !== false && hash(wx + 77) > 0.975 && !(ruin && ruin(wx) > 0.3)) {
        const c = ['#ff6a9a', '#ffe36a', '#ffffff', '#b48aff'][Math.floor(hash(wx + 5) * 4)];
        ctx.fillStyle = pal.grass; ctx.fillRect(x, ground - 2, 1, 2);
        ctx.fillStyle = c; ctx.fillRect(x - 1, ground - 4, 3, 1); ctx.fillRect(x, ground - 5, 1, 3);
        ctx.fillStyle = '#ffcc40'; ctx.fillRect(x, ground - 4, 1, 1);
      }
    }
  }

  function drawSolids(ctx, solids, cam, pal) {
    const hi = mix(pal.rock, '#fff1cf', 0.3), lo = mix(pal.rock, '#2a1840', 0.32), dk = mix(pal.rock, '#2a1840', 0.55);
    for (const s of solids) {
      const x = Math.round(s.x - cam);
      if (x > G.W || x + s.w < 0 || s.hidden) continue;
      for (let j = 0; j < s.h; j++) {
        for (let i = 0; i < s.w; i++) {
          if ((j === 0 && (i < 1 || i > s.w - 2)) || (j === 1 && (i < 0 || i > s.w - 1) && false)) continue;
          const nx = i / s.w, ny = j / s.h;
          let c = pal.rock;
          if (nx + ny < 0.55) c = hi;
          else if (nx + ny > 1.35) c = lo;
          if (!CEL && (i + j) % 2 === 0 && Math.abs(nx + ny - 0.55) < 0.08) c = hi;
          if (!CEL && hash(i * 7 + j * 13 + s.x) > 0.93) c = dk;
          ctx.fillStyle = c; ctx.fillRect(x + i, s.y + j, 1, 1);
        }
      }
      ctx.fillStyle = dk; ctx.fillRect(x, s.y + s.h - 1, s.w, 1);
      for (let i = 0; i < s.w; i++) if (hash(i + s.x * 3) > 0.45) { ctx.fillStyle = pal.grassHi; ctx.fillRect(x + i, s.y - 1, 1, 1); ctx.fillStyle = pal.grass; ctx.fillRect(x + i, s.y, 1, 1 + (hash(i) > 0.7 ? 1 : 0)); }
    }
  }

  // Tall foreground grass swaying in front of the characters.
  function fore(ctx, cam, pal, ground, t) {
    for (let x = 0; x < G.W; x += 3) {
      const wx = Math.floor(x + cam * 1.15);
      if (hash(wx * 0.37) < 0.78) continue;
      const sway = Math.round(Math.sin(t * 2 + wx * 0.2));
      const h = 7 + Math.floor(hash(wx) * 7);
      ctx.fillStyle = mix(pal.grass, '#1a0c20', 0.25);
      ctx.fillRect(x, G.H - h, 1, h); ctx.fillRect(x + sway, G.H - h - 2, 1, 2);
      ctx.fillStyle = pal.grass; ctx.fillRect(x + 1, G.H - h + 2, 1, h - 2);
      ctx.fillStyle = pal.grassHi; ctx.fillRect(x + sway * 2, G.H - h - 3, 1, 1);
    }
  }

  function river(ctx, x0, x1, cam, ground, t, pal) {
    const sx = Math.round(x0 - cam), w = x1 - x0;
    if (sx > G.W || sx + w < 0) return;
    const top = ground + 4;
    ctx.fillStyle = mix(pal.dirt, '#1a0c20', 0.2); ctx.fillRect(sx - 3, ground, w + 6, 6);
    const bands = [mix(pal.water, '#ffffff', 0.2), pal.water, mix(pal.water, '#10204a', 0.3), mix(pal.water, '#10204a', 0.55)];
    bands.forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(sx, top + i * 9 - (i ? 0 : 0), w, i === 3 ? G.H : 9); });
    for (let x = 0; x < w; x += 2) {
      const wx = x + x0;
      if (Math.sin(wx * 0.5 + t * 3) > 0.7) { ctx.fillStyle = '#d8f4ff'; ctx.fillRect(sx + x, top + 1 + Math.round(Math.sin(wx + t * 2)), 2, 1); }
      if (hash(wx + Math.floor(t * 2)) > 0.93) { ctx.fillStyle = '#ffffff'; ctx.fillRect(sx + x, top + 12 + (x % 7), 1, 1); }
    }
    ctx.fillStyle = pal.grass; ctx.fillRect(sx - 4, ground, 4, 3); ctx.fillRect(sx + w, ground, 4, 3);
  }

  function fire(ctx, x, y, t, s = 1) {
    // logs
    ctx.fillStyle = '#4a2a16'; ctx.fillRect(x - 9 * s, y - 3 * s, 18 * s, 3 * s);
    ctx.fillStyle = '#6e4224'; ctx.fillRect(x - 9 * s, y - 3 * s, 18 * s, 1 * s);
    ctx.fillStyle = '#2a160c'; ctx.fillRect(x - 6 * s, y - 5 * s, 12 * s, 2 * s);
    // layered flames
    [['#c02820', 15, 8], ['#ff6a1a', 12, 6], ['#ffb02a', 9, 4], ['#fff0a0', 5, 2]].forEach(([c, h, w], i) => {
      ctx.fillStyle = c;
      for (let dx = -w; dx <= w; dx++) {
        const f = 1 - Math.abs(dx) / (w + 1);
        const fl = Math.sin(t * 11 + dx * 1.3 + i * 2) * 1.6 + Math.sin(t * 17 + dx * 0.7) * 1.2;
        const hh = Math.max(1, Math.round(h * f * f + fl));
        ctx.fillRect(Math.round(x + dx * s), Math.round(y - 4 * s - hh * s), s, hh * s);
      }
    });
    // sparks
    for (let i = 0; i < 9; i++) {
      const age = (t * 0.7 + i * 0.41) % 1;
      ctx.globalAlpha = 1 - age;
      ctx.fillStyle = age < 0.4 ? '#ffe27a' : '#ff8a3a';
      ctx.fillRect(Math.round(x + Math.sin(i * 5 + t) * 7 * age * s), Math.round(y - 16 * s - age * 44), 1, 1);
    }
    ctx.globalAlpha = 1;
  }

  // A thin column of smoke rising from (x, y). Used for Oru's home fire wherever it is still in sight.
  function smoke(ctx, x, y, t, o = {}) {
    const h = o.h || 50, a = o.a ?? 0.5, col = o.col || '#c9c0c8';
    for (let i = 0; i < 7; i++) {
      const age = (t * 0.1 + i / 7) % 1;
      ctx.globalAlpha = (1 - age) * a * Math.min(1, age * 6);
      ellFill(ctx, x + Math.sin(i * 2 + t * 0.3) * 2.5 + age * 9, y - age * h, (1.5 + age * 3) * (o.k || 1), (1.2 + age * 2.5) * (o.k || 1), col);
    }
    ctx.globalAlpha = 1;
  }

  function rain(ctx, t, amount, col = '#aab6d0') {
    ctx.fillStyle = col;
    const n = Math.floor(70 * amount);
    for (let i = 0; i < n; i++) {
      const x = (i * 53 + t * 50) % G.W;
      const y = (i * 37 + t * 330) % G.H;
      ctx.fillRect(Math.floor(x), Math.floor(y), 1, 3);
    }
  }

  // Soft contact shadow under a character, and a warm glow behind one in dark scenes.
  function shadow(ctx, x, y, rx) {
    ctx.globalAlpha = 0.3; ellFill(ctx, x, y, rx, 2, '#120818'); ctx.globalAlpha = 1;
  }
  function glow(ctx, x, y, r, col, a) {
    [[1.3, 0.35], [0.95, 0.5], [0.6, 0.8]].forEach(([k, m]) => {
      ctx.globalAlpha = a * m; ellFill(ctx, x, y, Math.round(r * k * 1.3), Math.round(r * k), col);
    });
    ctx.globalAlpha = 1;
  }

  G.world = { blight, shadow, glow, day, warm: day, dusk, storm, mixPal, draw, drawSolids, fore, river, fire, smoke, rain, ellFill };
})();
