// Game loop, input, scene manager, captions.
(function () {
  const G = window.G;
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  G.scenes = G.scenes || {};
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
    G.curName = name;
    G.cur = G.scenes[name];
    G.cap = null;
    G.cur.enter && G.cur.enter();
    const MUSIC = { title: 'valley', valley: 'valley', loss: 'loss', travelers: 'travelers', lightrun: 'lightrun' };
    G.audio && G.audio.scene(MUSIC[name] || name);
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

  // ---- loop --------------------------------------------------------------
  let last = performance.now();
  // Self-measured quality. If the game cannot keep up (under about 36 fps) for three seconds running, it quietly drops the
  // expensive extras (G.lowFx: the scanline wave, the rift's ghost tiles, the extra stars) instead of lagging. Sticky for the
  // session so it never flaps. ?lowfx=1 forces it, for testing.
  G.lowFx = new URLSearchParams(location.search).get('lowfx') === '1';
  let avgMs = 16.7, slowMs = 0;
  function frame(now) {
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

  const start = new URLSearchParams(location.search).get('scene') || 'title';
  G.cut(G.scenes[start] ? start : 'title');
  requestAnimationFrame(frame);
})();
