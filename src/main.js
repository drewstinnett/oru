// Game loop, input, scene manager, captions.
(function () {
  const G = window.G;
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  G.scenes = G.scenes || {};
  // What differs between the pages (play.html, chapter2.html): each may set G.chapter before this file loads. With nothing set
  // it is chapter 1, exactly as it was. start: the first scene; music: scene -> track; fresh: scenes that begin a new journey (the
  // photon count resets); stage: scene -> the name on a screenshot's banner; next: the page that follows this chapter, if any.
  const CH = Object.assign({
    start: 'title',
    music: { title: 'valley', valley: 'valley', loss: 'loss', travelers: 'travelers', lightrun: 'lightrun' },
    fresh: ['title', 'valley'],
    stage: { valley: 'THE VALLEY', loss: 'THE LOSS', travelers: 'THE VISITORS', lightrun: 'THE LIGHT RUN' },
    next: null,
  }, G.chapter);
  G.chapter = CH;
  G.input = { left: false, right: false, jump: false, jumpPressed: false, act: false, actPressed: false };
  G.curName = null;
  G.time = 0;

  // ---- input -------------------------------------------------------------
  const KEYS = {
    ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right',
    ArrowUp: 'jump', w: 'jump', ' ': 'jump', Enter: 'jump',
    ArrowDown: 'act', s: 'act', e: 'act', Shift: 'act',
  };
  addEventListener('keydown', (e) => {
    const k = KEYS[e.key];
    if (!k) return;
    e.preventDefault();
    if (k === 'jump' && !G.input.jump) G.input.jumpPressed = true;
    if (k === 'act' && !G.input.act) G.input.actPressed = true;
    G.input[k] = true;
  });
  addEventListener('keyup', (e) => {
    const k = KEYS[e.key];
    if (k) G.input[k] = false;
  });
  document.querySelectorAll('#pad button').forEach((b) => {
    const k = b.dataset.k;
    const down = (e) => {
      e.preventDefault();
      if (k === 'jump' && !G.input.jump) G.input.jumpPressed = true;
      if (k === 'act' && !G.input.act) G.input.actPressed = true;
      G.input[k] = true;
      b.classList.add('on');
    };
    const up = (e) => {
      e.preventDefault();
      G.input[k] = false;
      b.classList.remove('on');
    };
    b.addEventListener('pointerdown', down);
    ['pointerup', 'pointercancel', 'pointerleave'].forEach((n) => b.addEventListener(n, up));
  });

  // ---- scene manager -----------------------------------------------------
  let fade = 0, fadeDir = 0, pending = null;
  G.go = (name, quick) => {
    if (pending) return;
    pending = name;
    fadeDir = 1;
    G.fadeSpeed = quick ? 3 : 1.6;
  };
  G.cut = (name) => {
    if (CH.fresh.includes(name)) G.stats.photons = 0; // a new journey
    G.curName = name;
    G.cur = G.scenes[name];
    G.cap = null;
    G.cur.enter && G.cur.enter();
    G.audio && G.audio.scene(CH.music[name] || name);
  };

  // ---- captions ----------------------------------------------------------
  G.cap = null;
  G.caption = (text, dur = 3) => { G.cap = { text: G.pn(text), t: 0, dur }; }; // G.pn: the chosen names and pronouns
  function drawCaption(dt) {
    if (!G.cap) return;
    const c = G.cap;
    c.t += dt;
    if (c.t > c.dur) { G.cap = null; return; }
    const a = Math.min(1, c.t * 4, (c.dur - c.t) * 4);
    const lines = G.fx.wrap(c.text, 47);
    const h = lines.length * G.fx.LH + 7;
    ctx.save();
    ctx.globalAlpha = 0.82 * a;
    ctx.fillStyle = '#0a0612';
    ctx.fillRect(10, 171 - h, 300, h);
    ctx.globalAlpha = a;
    lines.forEach((l, i) => G.fx.textC(ctx, l, 171 - h + 4 + i * G.fx.LH, '#fff6dc'));
    ctx.restore();
  }

  // ---- screenshot -------------------------------------------------------------
  // A shareable picture of the moment: the game frame at 4x (crisp, nearest-neighbour) with a banner under it carrying the names,
  // where you are on the journey, how many photons you have caught, and where to play. P, or the camera button (play.html).
  // It saves a PNG, or opens the share sheet where the device has one. The banner is on the picture only: the game has no UI for it.
  // A later chapter is opened with the journey so far in the URL (?photons=), so the banner still tells the truth.
  G.stats = { photons: Math.max(0, Math.min(60, +new URLSearchParams(location.search).get('photons') || 0)), total: 60 };
  // Go on to the next chapter, if there is one: it is another page, so the journey rides in the URL (names and looks are
  // already there; the photons are added). Returns false when this is the last chapter.
  G.handoff = () => {
    if (!CH.next) return false;
    const q = new URLSearchParams(location.search);
    ['scene', 'x'].forEach((k) => q.delete(k));
    q.set('photons', String(G.stats.photons));
    location.href = CH.next + '?' + q.toString();
    return true;
  };
  let shotFlash = 0;
  G.screenshot = () => {
    const S = 4, W = G.W * S, H = G.H * S, BAND = 84;
    const out = document.createElement('canvas'); out.width = W; out.height = H + BAND;
    const x = out.getContext('2d'); x.imageSmoothingEnabled = false;
    x.drawImage(canvas, 0, 0, W, H);
    x.fillStyle = '#0b0814'; x.fillRect(0, H, W, BAND);
    x.fillStyle = '#ffb43a'; x.fillRect(0, H, W, 3);
    const T = G.fx.text, tw = G.fx.textWidth, right = (str, y, col, sc) => T(x, str, W - 24 - tw(str, sc), H + y, col, sc);
    T(x, G.opts.oru + ' & ' + G.opts.name, 24, H + 16, '#fff6c8', 4);
    const site = /github\.io$/.test(location.hostname) ? (location.hostname + location.pathname.replace(/[^/]*$/, '').replace(/\/$/, '')).toUpperCase() : '';
    if (site) T(x, site, 24, H + 54, '#8a82a8', 2);
    if (CH.stage[G.curName]) right(CH.stage[G.curName], 16, '#fff6c8', 3);
    if (G.stats.photons > 0) right(G.stats.photons + ' / ' + G.stats.total + ' PHOTONS CAUGHT', 50, '#ffd27a', 2);
    shotFlash = 0.5;
    if (G.audio) G.audio.sfx('blip');
    out.toBlob(async (blob) => {
      if (!blob) return;
      const name = 'oru-and-ember-' + (G.curName || 'game') + '-' + new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14) + '.png';
      const file = new File([blob], name, { type: 'image/png' });
      try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: G.opts.oru + ' & ' + G.opts.name }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    }, 'image/png');
  };
  addEventListener('keydown', (e) => { if ((e.key === 'p' || e.key === 'P') && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) G.screenshot(); });
  const shotBtn = document.getElementById('shot');
  if (shotBtn) {
    if (window.top !== window.self) shotBtn.hidden = true; // not inside a preview frame
    shotBtn.addEventListener('click', () => { G.screenshot(); shotBtn.blur(); }); // blur: Space must keep jumping, not re-press the button
  }

  // ---- pause -------------------------------------------------------------------
  // Esc (P is the screenshot) or the button beside the camera. The picture and the sound both stop; the frame is dimmed once with
  // two bars, no words. A hidden tab pauses too. Held keys are let go so nothing sticks on return.
  G.paused = false;
  G.setPaused = (p) => {
    if (p === G.paused || (p && !G.cur)) return;
    G.paused = p;
    if (G.audio) G.audio.setPaused(p);
    const b = document.getElementById('pause');
    if (b) { b.setAttribute('aria-pressed', p ? 'true' : 'false'); b.blur(); }
    if (p) {
      Object.keys(G.input).forEach((k) => { G.input[k] = false; });
      ctx.save();
      ctx.fillStyle = 'rgba(6,4,14,0.55)'; ctx.fillRect(0, 0, G.W, G.H);
      ctx.fillStyle = '#fff6dc'; ctx.fillRect(G.W / 2 - 7, G.H / 2 - 9, 5, 18); ctx.fillRect(G.W / 2 + 3, G.H / 2 - 9, 5, 18);
      ctx.restore();
    } else last = performance.now();
  };
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !e.repeat) { e.preventDefault(); G.setPaused(!G.paused); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden) G.setPaused(true); });
  const pauseBtn = document.getElementById('pause');
  if (pauseBtn) pauseBtn.addEventListener('click', () => G.setPaused(!G.paused));

  // ---- loop --------------------------------------------------------------
  let last = performance.now();
  // Self-measured quality. If the game cannot keep up (under about 36 fps) for three seconds running, it quietly drops the
  // expensive extras (G.lowFx: the scanline wave, the rift's ghost tiles, the extra stars) instead of lagging. Sticky for the
  // session so it never flaps. ?lowfx=1 forces it, for testing.
  G.lowFx = new URLSearchParams(location.search).get('lowfx') === '1';
  let avgMs = 16.7, slowMs = 0;
  function frame(now) {
    if (G.paused) { last = now; requestAnimationFrame(frame); return; }
    const raw = Math.min(100, now - last); // a hidden tab's one long frame must not count
    if (!G.lowFx && G.time > 1) { avgMs += (raw - avgMs) * 0.05; slowMs = avgMs > 28 ? slowMs + raw : 0; if (slowMs > 3000) G.lowFx = true; }
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); // first rAF timestamp can predate `last`
    last = now;
    G.time += dt;

    if (G.cur) {
      G.cur.update(dt);
      ctx.save();
      G.cur.draw(ctx);
      ctx.restore();
    }
    drawCaption(dt);
    if (shotFlash > 0) { ctx.fillStyle = `rgba(255,255,255,${shotFlash})`; ctx.fillRect(0, 0, G.W, G.H); shotFlash = Math.max(0, shotFlash - dt * 3); } // the shutter

    if (fadeDir) {
      fade += fadeDir * dt * G.fadeSpeed;
      if (fadeDir > 0 && fade >= 1) {
        fade = 1;
        G.cut(pending);
        pending = null;
        fadeDir = -1;
      } else if (fadeDir < 0 && fade <= 0) {
        fade = 0;
        fadeDir = 0;
      }
    }
    if (fade > 0) {
      ctx.fillStyle = `rgba(0,0,0,${fade})`;
      ctx.fillRect(0, 0, G.W, G.H);
    }

    G.input.jumpPressed = false;
    G.input.actPressed = false;
    requestAnimationFrame(frame);
  }

  const start = new URLSearchParams(location.search).get('scene') || CH.start;
  G.cut(G.scenes[start] ? start : CH.start);
  requestAnimationFrame(frame);
})();
