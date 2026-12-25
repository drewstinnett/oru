// Synth soundtrack + SFX on WebAudio, no sample files. One looping track per scene, crossfaded.
// Ember's theme (E G A G E D C) returns in every track: bright in the valley, minor after the loss, resolved at the end.
(function () {
  const G = (window.G = window.G || {});
  const A = (G.audio = { ready: false, muted: false, intensity: 0, recon: 0, cur: null, pending: null });
  let ctx, master, comp, rev, delayIn, recDest, noiseBuf, timer;
  let track = null, bus = null, next = 0, step = 0;
  const live = []; // looping sources to stop when a track is replaced
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const h = G.fx.hash;
  const pick = (arr, x) => arr[Math.floor(h(x) * arr.length) % arr.length];

  // ---- graph --------------------------------------------------------------------
  function impulse(sec, decay) {
    const n = Math.floor(ctx.sampleRate * sec), b = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, decay);
    }
    return b;
  }

  // Pause freezes the sound with the picture; starting (a first key or tap) must not undo it.
  A.paused = false;
  A.setPaused = function (p) { A.paused = p; if (ctx && ctx.state !== 'closed') (p ? ctx.suspend() : ctx.resume()); };

  A.start = function () {
    if (ctx) { if (ctx.state === 'suspended' && !A.paused) ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    if (A.paused) ctx.suspend();
    master = ctx.createGain(); master.gain.value = A.muted ? 0 : 0.7;
    comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4;
    master.connect(comp); comp.connect(ctx.destination);
    recDest = ctx.createMediaStreamDestination(); comp.connect(recDest);
    rev = ctx.createConvolver(); rev.buffer = impulse(2.8, 2.4);
    const rg = ctx.createGain(); rg.gain.value = 0.38; rev.connect(rg); rg.connect(master);
    const dl = ctx.createDelay(1); dl.delayTime.value = 0.34;
    const fb = ctx.createGain(); fb.gain.value = 0.36;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600;
    dl.connect(lp); lp.connect(fb); fb.connect(dl); lp.connect(master); lp.connect(rev);
    delayIn = dl;
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const nd = noiseBuf.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    A.ready = true;
    timer = setInterval(tick, 25);
    if (A.pending) A.scene(A.pending);
  };

  A.toggleMute = function () {
    A.muted = !A.muted;
    if (master) master.gain.setTargetAtTime(A.muted ? 0 : 0.7, ctx.currentTime, 0.05);
  };
  addEventListener('keydown', (e) => { if (e.key === 'm' || e.key === 'M') A.toggleMute(); });
  ['keydown', 'pointerdown'].forEach((ev) => addEventListener(ev, () => A.start(), { once: true }));

  // ---- recording hook (used by capture/record.js to get an audio track) ---------
  let rec, chunks = [];
  A.startRecording = function () {
    if (!recDest || rec) return false;
    chunks = [];
    rec = new MediaRecorder(recDest.stream, { mimeType: 'audio/webm;codecs=opus' });
    rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    rec.start(500);
    return true;
  };
  A.stopRecording = () => new Promise((res) => {
    if (!rec) return res('');
    rec.onstop = () => {
      const r = new FileReader();
      r.onloadend = () => res(String(r.result).split(',')[1] || '');
      r.readAsDataURL(new Blob(chunks, { type: 'audio/webm' }));
    };
    rec.stop(); rec = null;
  });

  // ---- voice building blocks -----------------------------------------------------
  function env(g, t0, a, peak, hold, rel) {
    g.gain.cancelScheduledValues(t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t0 + a);
    g.gain.setValueAtTime(Math.max(0.0002, peak), t0 + a + hold);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + a + hold + rel);
  }
  function osc(type, freq, t0, t1, dest, detune = 0) {
    const o = ctx.createOscillator();
    o.type = type; o.frequency.setValueAtTime(freq, t0); o.detune.value = detune;
    o.connect(dest); o.start(t0); o.stop(t1);
    return o;
  }
  function sends(src, dest, rv, dl) {
    src.connect(dest);
    if (rv) { const g = ctx.createGain(); g.gain.value = rv; src.connect(g); g.connect(rev); }
    if (dl) { const g = ctx.createGain(); g.gain.value = dl; src.connect(g); g.connect(delayIn); }
  }
  function noiseSrc(t0, dur, loop = false) {
    const s = ctx.createBufferSource();
    s.buffer = noiseBuf; s.loop = loop;
    s.start(t0, Math.random() * 1.5);
    if (!loop) s.stop(t0 + dur);
    return s;
  }

  const V = {
    pad(m, t0, dur, vol, out, cut = 1500, spread = 9) {
      const g = ctx.createGain(), f = ctx.createBiquadFilter();
      f.type = 'lowpass'; f.Q.value = 2;
      f.frequency.setValueAtTime(cut * 0.5, t0); f.frequency.exponentialRampToValueAtTime(cut, t0 + dur * 0.6);
      env(g, t0, Math.min(1.2, dur * 0.3), vol, Math.max(0, dur - 1.2), 1.6);
      [-spread, 0, spread].forEach((d) => osc('sawtooth', mtof(m), t0, t0 + dur + 2, f, d));
      f.connect(g); sends(g, out, 0.55, 0.1);
    },
    pluck(m, t0, dur, vol, out, type = 'triangle', rv = 0.4, dl = 0.45) {
      const g = ctx.createGain();
      env(g, t0, 0.006, vol, 0.01, dur);
      osc(type, mtof(m), t0, t0 + dur + 0.2, g);
      osc('sine', mtof(m + 12), t0, t0 + dur, g, 4);
      sends(g, out, rv, dl);
    },
    arp(m, t0, dur, vol, out, cut, type = 'square') {
      const g = ctx.createGain(), f = ctx.createBiquadFilter();
      f.type = 'lowpass'; f.frequency.value = cut; f.Q.value = 4;
      env(g, t0, 0.004, vol, 0.01, dur);
      osc(type, mtof(m), t0, t0 + dur + 0.1, f);
      f.connect(g); sends(g, out, 0.2, 0.35);
    },
    bass(m, t0, dur, vol, out, cut = 420) {
      const g = ctx.createGain(), f = ctx.createBiquadFilter();
      f.type = 'lowpass'; f.frequency.value = cut;
      env(g, t0, 0.01, vol, dur * 0.6, 0.12);
      osc('sawtooth', mtof(m), t0, t0 + dur + 0.2, f);
      osc('sine', mtof(m), t0, t0 + dur + 0.2, g);
      f.connect(g); g.connect(out);
    },
    kick(t0, vol, out) {
      const g = ctx.createGain(), o = ctx.createOscillator();
      o.frequency.setValueAtTime(150, t0); o.frequency.exponentialRampToValueAtTime(42, t0 + 0.13);
      env(g, t0, 0.002, vol, 0.02, 0.22);
      o.connect(g); g.connect(out); o.start(t0); o.stop(t0 + 0.4);
    },
    hat(t0, vol, out, open = false) {
      const g = ctx.createGain(), f = ctx.createBiquadFilter(), n = noiseSrc(t0, 0.3);
      f.type = 'highpass'; f.frequency.value = 7500;
      env(g, t0, 0.001, vol, 0, open ? 0.16 : 0.035);
      n.connect(f); f.connect(g); g.connect(out);
    },
    clap(t0, vol, out) {
      const g = ctx.createGain(), f = ctx.createBiquadFilter(), n = noiseSrc(t0, 0.3);
      f.type = 'bandpass'; f.frequency.value = 1700; f.Q.value = 0.8;
      env(g, t0, 0.002, vol, 0.01, 0.14);
      n.connect(f); f.connect(g); sends(g, out, 0.25, 0);
    },
    bell(m, t0, vol, out) {
      const g = ctx.createGain();
      env(g, t0, 0.003, vol, 0.02, 1.6);
      osc('sine', mtof(m), t0, t0 + 1.8, g);
      osc('sine', mtof(m) * 3.51, t0, t0 + 1.2, g);
      osc('sine', mtof(m) * 5.43, t0, t0 + 0.6, g);
      sends(g, out, 0.7, 0.3);
    },
  };

  // looping noise bed (rain, wind) tied to the current track
  function bed(freq, q, vol, out) {
    const s = noiseSrc(ctx.currentTime, 0, true), f = ctx.createBiquadFilter(), g = ctx.createGain();
    f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; g.gain.value = vol;
    s.connect(f); f.connect(g); g.connect(out);
    live.push(s);
    return { f, g };
  }

  // ---- tracks ---------------------------------------------------------------------
  const THEME = [76, 79, 81, 79, 76, 74, 72];
  const THEME_MINOR = [76, 74, 72, 71]; // ends on the leading tone: one note short of home
  const T = {};

  T.valley = {
    bpm: 88,
    chords: [[48, [60, 64, 67, 71]], [45, [57, 60, 64, 67]], [41, [60, 65, 69, 64]], [43, [59, 62, 67, 71]]],
    step(i, t0, sd, o) {
      const bar = Math.floor(i / 16), s = i % 16, [root, ch] = this.chords[bar % 4];
      if (s === 0) { ch.forEach((m) => V.pad(m, t0, sd * 16, 0.045, o, 1800)); }
      if (s === 0 || s === 8) V.bass(root, t0, sd * 6, 0.22, o, 380);
      if (s === 0 || s === 8) V.kick(t0, 0.28, o);
      if (s === 4 || s === 12) V.hat(t0, 0.035, o);
      if (s % 2 === 0) V.arp(ch[[0, 1, 2, 3, 2, 1, 2, 3][(s / 2) % 8]] + (s % 8 === 6 ? 12 : 12), t0, sd * 1.6, 0.05, o, 2400, 'triangle');
      if (bar % 4 === 3 && s % 2 === 0 && s / 2 < THEME.length) V.pluck(THEME[s / 2], t0, sd * 3, 0.09, o, 'triangle', 0.55, 0.5);
    },
  };

  T.camp = {
    bpm: 62,
    chords: [[50, [62, 66, 69, 73]], [47, [59, 62, 66, 69]], [43, [62, 66, 67, 71]], [45, [64, 69, 73, 76]]],
    step(i, t0, sd, o) {
      const bar = Math.floor(i / 16), s = i % 16, [root, ch] = this.chords[bar % 4];
      if (s === 0) { ch.forEach((m) => V.pad(m, t0, sd * 16, 0.05, o, 1100, 12)); V.bass(root, t0, sd * 14, 0.16, o, 250); }
      if (s % 4 === 2 && h(i * 1.7) > 0.45) V.pluck(pick([74, 78, 81, 83, 85, 86], i), t0, 1.2, 0.07, o, 'sine', 0.7, 0.55);
      if (bar % 4 >= 2 && s % 4 === 0 && s / 4 < 4 && bar % 2 === 1) V.pluck(THEME[s / 4 + (bar % 4 === 3 ? 3 : 0)] || 72, t0, 1.6, 0.1, o, 'triangle', 0.8, 0.5);
    },
  };

  // Chapter 2. Slow and warm, the first music in a long time that is not afraid of anything. Every eighth bar, Ember's phrase from
  // the loss track comes round again, and this time it gets the one note the loss never reached: it comes home.
  T.settlement = {
    bpm: 64,
    chords: [[48, [60, 64, 67, 71]], [45, [57, 60, 64, 67]], [41, [57, 60, 65, 69]], [43, [59, 62, 67, 71]]],
    step(i, t0, sd, o) {
      const bar = Math.floor(i / 16), s = i % 16, [root, ch] = this.chords[bar % 4];
      if (s === 0) { ch.forEach((m) => V.pad(m, t0, sd * 16, 0.04, o, 1500, 10)); V.bass(root, t0, sd * 14, 0.14, o, 260); }
      if (s % 4 === 2 && h(i * 2.3) > 0.5) V.pluck(pick([72, 74, 76, 79, 81, 84], i + bar), t0, 1.4, 0.06, o, 'sine', 0.7, 0.5);
      if (bar % 8 === 7 && s % 4 === 0 && s / 4 < 4) V.pluck(THEME_MINOR[s / 4], t0, 2.2, 0.1, o, 'sine', 0.9, 0.5);
      if (bar % 8 === 0 && bar > 0 && s === 0) V.pluck(72, t0, 3.2, 0.12, o, 'triangle', 0.9, 0.5); // home
    },
  };

  T.hush = { bpm: 60, step() {} }; // the night: nothing plays, so that what does is heard

  // The settlement's own chords with the third gone sour, driven. It gets harder with A.intensity.
  T.hunt = {
    bpm: 138,
    chords: [[36, [60, 63, 66]], [33, [57, 60, 63]], [29, [56, 60, 63]], [31, [55, 59, 61]]],
    init(o) { bed(260, 0.6, 0.1, o); },
    step(i, t0, sd, o) {
      const I = A.intensity, bar = Math.floor(i / 16), s = i % 16, [root, ch] = this.chords[bar % 4];
      if (s === 0 || s === 6 || s === 8 || (I > 0.5 && s === 14)) V.kick(t0, 0.42, o);
      if (s % 2 === 0) V.bass(root + (s % 8 === 6 ? 1 : 0), t0, sd * 1.2, 0.22, o, 260 + I * 500);
      if (s === 4 || s === 12) V.clap(t0, 0.06 + I * 0.08, o);
      if (s === 0) ch.forEach((m) => V.pad(m, t0, sd * 14, 0.045, o, 800 + I * 1600, 20));
      if (I > 0.4 && s % 2 === 1) V.hat(t0, 0.03 + I * 0.03, o);
      if (bar % 4 === 3 && s % 2 === 0) V.pluck(THEME_MINOR[(s / 2) % 4], t0, 0.5, 0.05 + I * 0.05, o, 'sawtooth', 0.4, 0.3); // their theme, chased
    },
  };

  // The thing under the fire: a hum that was there before anyone, and a slow beat in it.
  T.machine = {
    bpm: 50,
    init(o) { bed(70, 1.2, 0.35, o); bed(420, 6, 0.05, o); },
    step(i, t0, sd, o) {
      const s = i % 16;
      if (s === 0) [24, 36, 37].forEach((m) => V.pad(m, t0, sd * 16, 0.09, o, 260, 14));
      if (s === 0 || s === 3) V.kick(t0, 0.26, o);
      if (s === 8 && h(i) > 0.4) V.bell(pick([61, 66, 73], i), t0, 0.025, o);
    },
  };

  // The end of everything, and it loses an instrument each time the picture loses something. What is left last is Ember's theme, one note
  // at a time, and at the very end not that. A.intensity: 0 all of it .. 1 only the theme.
  T.unmaking = {
    bpm: 92,
    chords: [[36, [60, 64, 67]], [33, [57, 60, 64]], [29, [57, 60, 65]], [31, [55, 59, 62]]],
    step(i, t0, sd, o) {
      const I = A.intensity, bar = Math.floor(i / 16), s = i % 16, [root, ch] = this.chords[bar % 4];
      if (I < 0.2 && s % 4 === 2) V.hat(t0, 0.05, o);
      if (I < 0.45 && (s === 0 || s === 7 || s === 10)) V.kick(t0, 0.36, o);
      if (I < 0.7 && s % 4 === 0) V.bass(root, t0, sd * 3, 0.2, o, 320);
      if (I < 0.45 && s % 2 === 0) V.arp(ch[(s / 2) % 3] + 12, t0, sd * 1.6, 0.05, o, 2400 - I * 3000, 'triangle');
      if (I < 0.95 && s === 0) ch.forEach((m) => V.pad(m, t0, sd * 16, 0.05 * (1 - I * 0.6), o, 1700 - I * 1200, 9));
      if (s % 4 === 0) { const n = (bar * 4 + s / 4) % 8; if (n < THEME.length) V.pluck(THEME[n], t0, 2, 0.12, o, 'triangle', 0.8, 0.5); }
    },
  };

  T.storm = {
    bpm: 70,
    init(o) { const b = bed(3800, 0.4, 0.10, o); b.g.gain.value = 0.1; },
    chords: [[33, [57, 60, 64]], [29, [53, 57, 60]], [31, [55, 58, 62]], [33, [57, 60, 63]]],
    step(i, t0, sd, o) {
      const bar = Math.floor(i / 16), s = i % 16, [root, ch] = this.chords[bar % 4];
      if (s === 0) { ch.forEach((m) => V.pad(m, t0, sd * 16, 0.05, o, 900, 16)); V.bass(root, t0, sd * 15, 0.26, o, 200); }
      if (s === 0 || s === 6) V.kick(t0, 0.3, o);
      if (s % 4 === 0) V.hat(t0, 0.02, o);
    },
  };

  T.loss = {
    bpm: 56,
    init(o) { bed(4200, 0.5, 0.11, o); bed(300, 0.7, 0.05, o); },
    step(i, t0, sd, o) {
      const bar = Math.floor(i / 16), s = i % 16;
      if (s === 0) { [45, 52, 57, 60].forEach((m) => V.pad(m, t0, sd * 16, 0.05, o, 700, 14)); }
      if (s === 2 && bar % 2 === 1) {
        THEME_MINOR.forEach((m, k) => V.pluck(m, t0 + k * sd * 2.4, 2.4, 0.11, o, 'sine', 0.9, 0.5));
      }
    },
  };

  T.travelers = {
    bpm: 72,
    chords: [[38, [50, 56, 62]], [39, [51, 57, 63]], [41, [53, 59, 65]], [36, [48, 54, 60]]],
    step(i, t0, sd, o) {
      const bar = Math.floor(i / 16), s = i % 16, [root, ch] = this.chords[bar % 4];
      if (s === 0) { ch.forEach((m, k) => V.pad(m + (k ? 12 : 0), t0, sd * 16, 0.05, o, 1600, 28)); V.bass(root, t0, sd * 15, 0.2, o, 240); }
      if (s % 2 === 0) V.arp([60, 66, 72, 66, 63, 69, 75, 69][(s / 2) % 8] + (bar % 2) * 2, t0, sd * 1.4, 0.04, o, 1800 + 900 * Math.sin(i * 0.1), 'square');
      if (s === 6 || s === 13) V.bell(pick([74, 78, 80, 84, 86, 90], i + bar), t0, 0.07, o);
      if (s === 8) { const n = noiseSrc(t0, 1.6), f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = 'bandpass'; f.Q.value = 6; f.frequency.setValueAtTime(400, t0); f.frequency.exponentialRampToValueAtTime(5000, t0 + 1.5); env(g, t0, 0.8, 0.05, 0.3, 0.5); n.connect(f); f.connect(g); sends(g, o, 0.6, 0); }
    },
  };

  T.lightrun = {
    bpm: 124,
    chords: [[33, [57, 60, 64]], [29, [53, 57, 60]], [36, [55, 60, 64]], [31, [55, 59, 62]]],
    step(i, t0, sd, o) {
      const I = A.intensity, bar = Math.floor(i / 16), s = i % 16, [root, ch] = this.chords[Math.floor(bar / 2) % 4];
      if (s % 4 === 0) V.kick(t0, 0.42, o);
      if (s % 4 === 2) V.hat(t0, 0.05 + I * 0.03, o, s % 8 === 6);
      if (s === 4 || s === 12) V.clap(t0, 0.1, o);
      const bs = [1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0][s];
      if (bs) V.bass(root + (s % 8 === 7 ? 12 : 0), t0, sd * 0.9, 0.26, o, 260 + I * 900);
      if (s === 0 && bar % 2 === 0) ch.forEach((m) => V.pad(m, t0, sd * 32, 0.04, o, 1200 + I * 2500, 12));
      const cut = 500 + I * 6500;
      let m = ch[[0, 1, 2, 1, 2, 0, 1, 2, 0, 2, 1, 2, 1, 0, 2, 1][s] % 3] + 12 + (s % 8 >= 4 ? 12 : 0);
      if (I > 0.55 && h(i * 3.3) < (I - 0.5) * 0.5) m += pick([-12, 12, 7], i);
      V.arp(m, t0, sd * 0.9, 0.06, o, cut, 'square');
      if (I > 0.35 && s % 8 === 0) V.pluck(THEME[(Math.floor(i / 8)) % THEME.length], t0, sd * 6, 0.07 + I * 0.04, o, 'triangle', 0.6, 0.5);
    },
  };

  T.end = {
    bpm: 60,
    step(i, t0, sd, o) {
      const R = A.recon, s = i % 32;
      if (s === 0) [48, 60, 64, 67, 74].forEach((m) => V.pad(m, t0, sd * 36, 0.04 + 0.03 * R, o, 900 + 900 * R, 8));
      if (i < 8 || s === 0) V.bass(36, t0, sd * 30, 0.18, o, 220);
      // their theme comes back only as far as they do; a complete Ember gets the whole phrase and its resolution
      const notes = Math.floor(R * THEME.length + 0.001);
      if (s % 4 === 0 && s / 4 < THEME.length && i >= 8 && s / 4 < notes) V.pluck(THEME[s / 4], t0, 2.2, 0.14, o, 'triangle', 0.9, 0.5);
      if (R >= 0.999 && s === 0 && i >= 32) V.bell(84, t0, 0.08, o);
    },
  };

  // ---- scheduler / scene switching --------------------------------------------------
  function tick() {
    if (!ctx || !track || ctx.state !== 'running') return;
    const sd = 60 / track.bpm / 4;
    while (next < ctx.currentTime + 0.14) { track.step(step, next, sd, bus); next += sd; step++; }
  }

  A.scene = function (name) {
    if (!A.ready) { A.pending = name; return; }
    if (A.cur === name || !T[name]) return;
    const now = ctx.currentTime;
    if (bus) {
      const old = bus, olive = live.splice(0);
      old.gain.setTargetAtTime(0, now, 0.5);
      setTimeout(() => { olive.forEach((s) => { try { s.stop(); } catch (e) { /* already stopped */ } }); old.disconnect(); }, 4000);
    }
    bus = ctx.createGain(); bus.gain.value = 0;
    bus.gain.setTargetAtTime(1, now, 0.45);
    bus.connect(master); bus.connect(rev);
    A.cur = name; track = T[name]; step = 0; next = now + 0.06;
    track.init && track.init(bus);
  };

  // ---- sound effects ----------------------------------------------------------------
  const S = {
    jump(t0) { const g = ctx.createGain(), o = ctx.createOscillator(); o.type = 'square'; o.frequency.setValueAtTime(320, t0); o.frequency.exponentialRampToValueAtTime(760, t0 + 0.12); env(g, t0, 0.003, 0.08, 0.02, 0.1); o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + 0.2); },
    photon(t0, n = 0) { const up = 1 + Math.min(n, 60) * 0.012; [1318 * up, 1760 * up].forEach((f, k) => { const g = ctx.createGain(); env(g, t0 + k * 0.06, 0.003, 0.07, 0.02, 0.18); osc('sine', f, t0 + k * 0.06, t0 + 0.4, g); sends(g, master, 0.4, 0.2); }); },
    hit(t0) { const g = ctx.createGain(), o = ctx.createOscillator(); o.frequency.setValueAtTime(220, t0); o.frequency.exponentialRampToValueAtTime(40, t0 + 0.3); env(g, t0, 0.003, 0.3, 0.05, 0.3); o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + 0.5); const n = noiseSrc(t0, 0.25), ng = ctx.createGain(); env(ng, t0, 0.002, 0.2, 0.02, 0.18); n.connect(ng); ng.connect(master); },
    blip(t0) { const g = ctx.createGain(); env(g, t0, 0.003, 0.06, 0.04, 0.05); osc('square', 880, t0, t0 + 0.15, g); g.connect(master); },
    blipLow(t0) { const g = ctx.createGain(); env(g, t0, 0.003, 0.06, 0.03, 0.05); osc('square', 262 + Math.random() * 30, t0, t0 + 0.12, g); g.connect(master); },
    blipAlien(t0) { const g = ctx.createGain(), o = ctx.createOscillator(), m = ctx.createOscillator(), mg = ctx.createGain(); o.frequency.value = 500 + Math.random() * 900; m.frequency.value = 90 + Math.random() * 200; mg.gain.value = 300; m.connect(mg); mg.connect(o.frequency); env(g, t0, 0.004, 0.05, 0.02, 0.09); o.connect(g); sends(g, master, 0.5, 0.25); o.start(t0); m.start(t0); o.stop(t0 + 0.2); m.stop(t0 + 0.2); },
    purr(t0) { const g = ctx.createGain(), o = ctx.createOscillator(), l = ctx.createOscillator(), lg = ctx.createGain(), f = ctx.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = 58; l.frequency.value = 24; lg.gain.value = 0.5; f.type = 'lowpass'; f.frequency.value = 420; const am = ctx.createGain(); am.gain.value = 0.5; l.connect(lg); lg.connect(am.gain); env(g, t0, 0.15, 0.16, 0.6, 0.35); o.connect(f); f.connect(am); am.connect(g); g.connect(master); o.start(t0); l.start(t0); o.stop(t0 + 1.4); l.stop(t0 + 1.4); },
    chime(t0) { [72, 76, 79, 84].forEach((m, k) => V.bell(m, t0 + k * 0.09, 0.07, master)); },
    hiss(t0) { const n = noiseSrc(t0, 0.5), f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = 'highpass'; f.frequency.value = 3200; env(g, t0, 0.03, 0.18, 0.08, 0.22); n.connect(f); f.connect(g); g.connect(master); },
    thud(t0) { const g = ctx.createGain(), o = ctx.createOscillator(); o.frequency.setValueAtTime(110, t0); o.frequency.exponentialRampToValueAtTime(38, t0 + 0.16); env(g, t0, 0.003, 0.16, 0.03, 0.2); o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + 0.4); const n = noiseSrc(t0, 0.12), f = ctx.createBiquadFilter(), ng = ctx.createGain(); f.type = 'lowpass'; f.frequency.value = 500; env(ng, t0, 0.002, 0.08, 0.02, 0.1); n.connect(f); f.connect(ng); ng.connect(master); },
    growl(t0) { const g = ctx.createGain(), o = ctx.createOscillator(), l = ctx.createOscillator(), lg = ctx.createGain(), f = ctx.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.setValueAtTime(96, t0); o.frequency.linearRampToValueAtTime(70, t0 + 0.6); l.frequency.value = 38; lg.gain.value = 14; l.connect(lg); lg.connect(o.frequency); f.type = 'lowpass'; f.frequency.value = 700; env(g, t0, 0.05, 0.14, 0.25, 0.12); o.connect(f); f.connect(g); g.connect(master); o.start(t0); l.start(t0); o.stop(t0 + 0.9); l.stop(t0 + 0.9); },
    splash(t0) { const n = noiseSrc(t0, 0.4), f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = 'bandpass'; f.frequency.setValueAtTime(1200, t0); f.frequency.exponentialRampToValueAtTime(3500, t0 + 0.2); env(g, t0, 0.01, 0.12, 0.05, 0.25); n.connect(f); f.connect(g); g.connect(master); },
    boom(t0) { const g = ctx.createGain(), o = ctx.createOscillator(); o.frequency.setValueAtTime(90, t0); o.frequency.exponentialRampToValueAtTime(28, t0 + 1.2); env(g, t0, 0.01, 0.5, 0.2, 1.4); o.connect(g); sends(g, master, 0.6, 0); o.start(t0); o.stop(t0 + 2); const n = noiseSrc(t0, 1.2), ng = ctx.createGain(), f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 600; env(ng, t0, 0.005, 0.3, 0.1, 1); n.connect(f); f.connect(ng); ng.connect(master); },
    rift(t0) { const g = ctx.createGain(), o = ctx.createOscillator(), f = ctx.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.setValueAtTime(60, t0); o.frequency.exponentialRampToValueAtTime(700, t0 + 24); f.type = 'lowpass'; f.frequency.setValueAtTime(240, t0); f.frequency.exponentialRampToValueAtTime(5000, t0 + 24); env(g, t0, 8, 0.07, 14, 3); o.connect(f); f.connect(g); sends(g, master, 0.6, 0.2); o.start(t0); o.stop(t0 + 27); },
    fall(t0) { const g = ctx.createGain(), o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(900, t0); o.frequency.exponentialRampToValueAtTime(40, t0 + 2.6); env(g, t0, 0.05, 0.14, 1.6, 1); o.connect(g); sends(g, master, 0.7, 0.3); o.start(t0); o.stop(t0 + 3.6); const n = noiseSrc(t0, 2.8), f = ctx.createBiquadFilter(), ng = ctx.createGain(); f.type = 'bandpass'; f.Q.value = 2; f.frequency.setValueAtTime(5000, t0); f.frequency.exponentialRampToValueAtTime(300, t0 + 2.6); env(ng, t0, 0.1, 0.12, 1.8, 0.8); n.connect(f); f.connect(ng); ng.connect(master); },
    whoosh(t0) { const n = noiseSrc(t0, 1.4), f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = 'bandpass'; f.Q.value = 3; f.frequency.setValueAtTime(300, t0); f.frequency.exponentialRampToValueAtTime(6000, t0 + 1.2); env(g, t0, 0.6, 0.16, 0.2, 0.5); n.connect(f); f.connect(g); sends(g, master, 0.5, 0); },
    arrive(t0) { [57, 61, 64, 69, 73, 76].forEach((m, k) => { const g = ctx.createGain(); env(g, t0 + k * 0.18, 0.5, 0.05, 0.8, 1.5); osc('sine', mtof(m + 12), t0 + k * 0.18, t0 + 3.5, g, k * 7); sends(g, master, 0.8, 0.2); }); },
  };
  A.sfx = function (name, arg) {
    if (!A.ready || ctx.state !== 'running' || !S[name]) return;
    S[name](ctx.currentTime + 0.005, arg);
  };
})();
