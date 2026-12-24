// Rebuilds Ember's picture from light. Each pixel of their sprite gets a threshold; the fraction of photons
// caught decides which pixels come back. Order: outline, fur, stripes/cream, eyes, and the glint in their eye last.
(function () {
  const G = (window.G = window.G || {});
  const { hash, clamp } = G.fx;

  // thresholds are drawn from these bands, so structure comes back before detail
  const BANDS = { outline: [0, 0.24], fur: [0.2, 0.64], detail: [0.6, 0.84], eye: [0.82, 0.93], glint: [0.93, 1] };

  function pixels(canvas) {
    const x = canvas.getContext('2d');
    const d = x.getImageData(0, 0, canvas.width, canvas.height).data;
    return { d, w: canvas.width, h: canvas.height };
  }

  // Build per-pixel data for one pose. `bare` is the same pose painted without eyes, so the eye pixels are
  // exactly the ones that differ.
  function build(withEyes, bare, seed) {
    const a = pixels(withEyes), b = pixels(bare), out = [];
    for (let y = 0; y < a.h; y++) {
      for (let x = 0; x < a.w; x++) {
        const i = (y * a.w + x) * 4;
        if (a.d[i + 3] === 0) continue;
        const [r, g, bl] = [a.d[i], a.d[i + 1], a.d[i + 2]];
        const same = b.d[i] === r && b.d[i + 1] === g && b.d[i + 2] === bl && b.d[i + 3] === a.d[i + 3];
        let band;
        if (!same) band = r > 200 && g > 190 ? 'glint' : 'eye';
        else if (r < 50 && g < 40) band = 'outline';
        else if (r > 230 && g > 200 && bl > 140) band = 'detail';       // cream belly, muzzle, paws, fangs
        else if (r < 110 && g < 50) band = 'detail';                     // stripes
        else band = 'fur';
        const [lo, hi] = BANDS[band];
        out.push({ x, y, c: `rgb(${r},${g},${bl})`, thr: lo + (hi - lo) * hash(x * 31 + y * 17 + seed), band });
      }
    }
    return out;
  }

  const sets = {};
  function setFor(name) {
    if (sets[name]) return sets[name];
    const S = G.spr.ember, N = G.spr.emberBare;
    return (sets[name] = build(S[name].r, N[name].r, name === 'idle' ? 3 : 9));
  }

  // Draw Ember assembled from light. frac 0..1. Unrevealed pixels shimmer faintly as static.
  function draw(ctx, cx, top, sc, frac, t) {
    const full = frac >= 0.999;
    const pose = full && Math.floor(t * 1.4) % 2 ? 'idle2' : 'idle';
    const set = setFor(pose);
    const w = G.spr.ember[pose].w;
    const blink = full && t % 3.2 < 0.14;
    const ox = Math.round(cx - (w * sc) / 2);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const copies = frac >= 0.9 ? [[-3, 0.12], [3, 0.12], [0, 1]] : [[0, 1]];
    for (const [dx, a] of copies) {
      for (let i = 0; i < set.length; i++) {
        const p = set[i];
        if (frac >= p.thr) {
          if (blink && (p.band === 'eye' || p.band === 'glint')) continue;
          ctx.globalAlpha = a;
          ctx.fillStyle = p.c;
          ctx.fillRect(ox + dx * sc + p.x * sc, top + p.y * sc, sc, sc);
        } else if (a === 1 && hash(i + Math.floor(t * 9) * 131) < 0.035) {
          ctx.globalAlpha = 0.3;
          ctx.fillStyle = '#ffb060';
          ctx.fillRect(ox + p.x * sc, top + p.y * sc, sc, sc);
        }
      }
    }
    ctx.restore();
  }

  // Motes of gold light, one pair per photon caught, scattered at random over where Ember will be and never in the order that
  // builds them (that is what draw() is for). Jittered and drifting, so it reads as light gathering and not as a creature.
  function fragment(ctx, cx, top, sc, frac, t, alpha) {
    const set = setFor('idle'), ord = sets.idle_r || (sets.idle_r = set.map((p, i) => ({ p, k: hash(i * 12.9 + 4) })).sort((a, b) => a.k - b.k).map((o) => o.p));
    const n = Math.round(ord.length * clamp(frac, 0, 1) * 0.4), w = G.spr.ember.idle.w, ox = Math.round(cx - (w * sc) / 2);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < n; i++) {
      const p = ord[i], ph = Math.floor(t * 3 + i * 0.37);
      const jx = Math.round((hash(i * 3.1 + ph) - 0.5) * 7), jy = Math.round((hash(i * 5.7 + ph) - 0.5) * 7);
      ctx.globalAlpha = alpha * (0.5 + 0.5 * hash(i * 7 + Math.floor(t * 6)));
      ctx.fillStyle = i % 3 ? '#ffc864' : '#fff0b0';
      ctx.fillRect(ox + p.x * sc + jx, top + p.y * sc + jy, sc, sc);
    }
    ctx.restore();
  }

  // For tests: how many pixels are lit at a given fraction, and which bands.
  function lit(frac) {
    const set = setFor('idle'), bands = {};
    let n = 0;
    for (const p of set) if (frac >= p.thr) { n++; bands[p.band] = (bands[p.band] || 0) + 1; }
    return { n, total: set.length, bands };
  }

  G.reveal = { draw, fragment, lit, clamp };
})();
