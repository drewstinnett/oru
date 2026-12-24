// Chapter 2: the settlement. Oru comes out of the fall into a far future (the valley aged while he did not), on ground that has been
// built over, ruined and built again. Nothing is explained. Oru is the stranger now: the child he meets does what Ember did, hangs back,
// hisses with their hands, and trusts him only if he stands still. The same patience, asked of the player a second time.
//
// Beats: arrival at dawn -> the child, and food left out that he takes only once their back is turned -> the gate opens -> the settlement
// (a fossil, a kept fire, a drawing, children playing a game they cannot explain) -> being looked at -> the night watch, and a
// drift of gold light after it -> the cord, and the light again -> the last gate, where he is the one who leaves and the child is the one
// left looking up. See docs/STORY.md "Level 2". The only spoken word is at the cord; the text budget for this chapter is one.
(function () {
  const G = (window.G = window.G || {});
  G.scenes = G.scenes || {};
  const { clamp, hash, mix } = G.fx;
  const GROUND = 144, WORLD = 2700;
  const ROCK0 = 240, ROCK1 = 266;                  // the rock the child starts on
  const GATE_X = 640, FOSSIL_X = 1010, DRAW_X = 1240, FIRE_X = 1560;
  const END_GATE_X = 2480;                          // the road ends at a second gate, bare, with light in it
  const sfx = (n) => G.audio && G.audio.sfx(n);
  const WORD = G.opts.name; // the one word is their name, said by someone who cannot have known it (see docs/NARRATIVE.md)

  const solids = [
    { x: 236, y: GROUND - 7, w: 34, h: 7 },
    { x: 420, y: GROUND - 7, w: 24, h: 7 },
    { x: 770, y: GROUND - 9, w: 22, h: 9 },
    { x: 1700, y: GROUND - 8, w: 26, h: 8 },
    { x: 1900, y: GROUND - 12, w: 22, h: 12 },
  ];
  const groundAt = () => GROUND;

  let g, kid, folks, cam, t, cs, flags, bond, hearts, guardT, stars, towers;

  const heartsAt = (x, y, n = 4) => { for (let i = 0; i < n; i++) hearts.push({ x: x + (i - (n - 1) / 2) * 6, y, vy: -16 - (i % 3) * 5, life: 1.5 }); };
  const startCs = (name, events) => { cs = { name, t: 0, done: {}, events }; };
  const runScript = (c, dt) => { c.t += dt; for (const e of c.events) if (!c.done[e.at] && c.t >= e.at) { c.done[e.at] = true; e.do(); } };

  // ---- the child ---------------------------------------------------------------
  const STILL_LOW = G.spr2.STILL_LOW, STILL_UP = G.spr2.STILL_UP;
  const kidPose = () => {
    if (kid.sprite) return kid.sprite;
    if (kid.swipe > 0) return 'swat';
    if (kid.joy > 0) return kid.onGround ? 'happy' : 'hop';
    if (kid.fleeing > 0 || kid.flinch > 0) return 'flinch';
    if (kid.backoff > 0) return 'wary';
    if (kid.state === 'wary') return kid.trust > 0.45 ? 'idle' : 'wary';
    if (!kid.onGround) return 'hop';
    return Math.floor(t * 1.6) % 2 ? 'idle2' : 'idle';
  };
  // A pose that stands still never travels: a crouch that moves is the crouched gait, an upright pose that moves is the walk.
  const kidFrame = () => {
    const S = G.spr2.get('kid'), pose = kidPose();
    if (!kid.onGround && (STILL_LOW.includes(pose) || STILL_UP.includes(pose))) return S.hop;
    if (kid.speed > 6 && kid.onGround) {
      const i = Math.floor(kid.anim) % 4;
      if (STILL_LOW.includes(pose)) return S.sneak[i];
      if (STILL_UP.includes(pose)) return S.walk[i];
    }
    return S[pose];
  };
  const oruFrame = () => {
    const S = G.spr.oru;
    if (g.sprite) return S[g.sprite];
    if (!g.onGround) return S.jump;
    if (Math.abs(g.vx) > 1) return S.walk[Math.floor(g.anim) % 4];
    return Math.floor(t * 1.6) % 2 ? S.idle2 : S.idle;
  };

  // Walk someone to x (scripted). Returns true on arrival.
  const walkTo = (a, x, v, dt) => {
    const d = x - a.x;
    if (Math.abs(d) < 1.5) { a.vx = 0; return true; }
    a.dir = d > 0 ? 1 : -1; a.vx = a.dir * Math.min(v, Math.abs(d) * 4);
    return false;
  };

  // ---- scripted beats --------------------------------------------------------------
  // Ember never rushed, and nor does the child. They come to him, put food down, and turn their back; he takes it only then.
  const GIVE = () => [
    { at: 0.1, do: () => { g.dir = 1; kid.state = 'cs'; kid.sprite = null; kid.fleeing = 0; } },
    { at: 0.8, do: () => { cs.goKid = g.x + 44; } },
    { at: 4.2, do: () => { cs.goKid = null; kid.dir = -1; kid.sprite = 'place'; } },
    { at: 5.4, do: () => { cs.food = { x: kid.x - 10 }; sfx('blip'); } },
    { at: 6.6, do: () => { kid.sprite = null; kid.dir = 1; cs.goKid = kid.x + 70; } },
    { at: 9.6, do: () => { cs.goKid = null; kid.dir = 1; } },                        // standing with their back to him
    { at: 10.6, do: () => { cs.goOru = cs.food.x - 14; } },
    { at: 13.6, do: () => { cs.goOru = null; g.sprite = 'crouch'; g.dir = 1; } },
    { at: 17, do: () => { cs.food = null; g.sprite = null; sfx('blip'); } },
    { at: 18, do: () => { kid.dir = -1; } },
    { at: 19, do: () => { kid.sprite = 'point'; kid.dir = 1; } },
    { at: 20.4, do: () => { kid.sprite = null; cs.goKid = GATE_X - 36; } },
    { at: 29, do: () => { cs.goKid = null; kid.sprite = 'tie'; } },
    { at: 30.2, do: () => { flags.open = true; sfx('chime'); kid.sprite = null; kid.dir = -1; } },
    { at: 31.6, do: () => { kid.state = 'guide'; bond = 1; flags.fed = true; cs = null; } },
  ];

  // At the kept fire he sits and they keep their distance; in the night they slip away to the dark side. The player never sees what
  // comes. At dawn the child is upright and rigid on that side with a sharpened stick, claws out, looking away. No thanks are taken.
  const CAMP = () => [
    { at: 0.1, do: () => { cs.goKid = FIRE_X + 34; kid.state = 'cs'; kid.sprite = null; } },
    { at: 3, do: () => { g.sprite = 'sit'; g.dir = 1; } },
    { at: 5.5, do: () => { cs.goKid = null; kid.sprite = 'sit'; kid.dir = -1; } },
    { at: 11, do: () => { cs.night = cs.t; g.sprite = 'sitSleep'; G.audio && G.audio.scene('hush'); } },
    { at: 12.4, do: () => { kid.sprite = null; kid.dir = 1; cs.goKid = FIRE_X + 160; } },
    { at: 18.5, do: () => { sfx('hiss'); } },
    { at: 19.7, do: () => { sfx('hiss'); sfx('growl'); } },
    { at: 20.3, do: () => { sfx('thud'); } },
    { at: 21.2, do: () => { sfx('thud'); } },
    // and when it is quiet, the light he has been following goes by along the horizon
    { at: 22, do: () => { cs.glimpse = cs.t; sfx('photon', 0); } },
    { at: 22.9, do: () => { sfx('photon', 4); } },
    { at: 23.8, do: () => { sfx('photon', 8); } },
    { at: 25, do: () => { cs.dawn = cs.t; flags.dawnAt = t; kid.dir = -1; cs.goKid = FIRE_X + 112; G.audio && G.audio.scene('settlement'); } },
    { at: 29.5, do: () => { cs.goKid = null; kid.dir = 1; kid.sprite = 'guard'; } },
    { at: 32, do: () => { g.sprite = 'sit'; g.dir = 1; } },
    { at: 36, do: () => { g.sprite = null; flags.camped = true; flags.guard = true; guardT = 0; cs = null; } },
  ];

  // The cord: the one thing the world gives him. The child ties it on, turns, and points down the road at the light, and says
  // the one word: whose light it is, which nobody here could know.
  const MARK = () => [
    { at: 0.1, do: () => { kid.state = 'cs'; kid.sprite = null; cs.goKid = g.x + 18; g.dir = 1; } },
    { at: 2.4, do: () => { cs.goKid = null; kid.dir = -1; kid.sprite = 'tie'; } },
    { at: 4.2, do: () => { flags.cord = true; sfx('chime'); } },
    { at: 5.6, do: () => { flags.light = true; flags.lightAt = t; sfx('photon', 0); kid.sprite = 'point'; kid.dir = 1; G.caption(WORD, 3); } },
    { at: 9.5, do: () => { kid.sprite = null; kid.dir = 1; kid.state = 'guide'; flags.marked = true; cs = null; } },
  ];

  // The last gate is the mountain turned round (NARRATIVE.md, "Why Ember runs"): there Ember looked back, Oru reached out, and Ember ran.
  // Here it is Oru who looks back and goes. The child is left where he was left, and looks up where he looked up.
  const LEAVE = () => [
    { at: 0.1, do: () => { kid.state = 'cs'; kid.sprite = null; kid.joy = kid.swipe = kid.backoff = 0; cs.goKid = END_GATE_X - 60; G.audio && G.audio.scene('hush'); } },
    { at: 1.4, do: () => { g.dir = -1; } },
    { at: 2.6, do: () => { cs.goKid = null; kid.dir = 1; kid.sprite = 'idle'; } },
    { at: 3.4, do: () => { kid.sprite = 'reach'; } },
    { at: 5.8, do: () => { g.dir = 1; cs.goOru = END_GATE_X + 6; } },
    { at: 6.6, do: () => { flags.gone = true; flags.goneAt = t; sfx('photon', 12); } },
    { at: 7.6, do: () => { G.audio && G.audio.scene('loss'); } },
    { at: 10, do: () => { kid.sprite = 'idle'; } },
    { at: 14, do: () => { kid.sprite = 'star'; } },
    { at: 20, do: () => { flags.blackAt = t; } },
    { at: 23, do: () => { G.audio && G.audio.scene('hush'); G.handoff(); } }, // only if a page follows; otherwise it stays black
  ];
  const since = (at, wait, dur) => (at === undefined ? 0 : clamp((t - at - wait) / dur, 0, 1));

  const scene = {
    enter() {
      G.wearOru(0); // a new chapter: he is fresh again, as he was drawn, with none of the road on him
      G.dbg = G.dbg || {}; G.dbg.kid = () => kid; G.dbg.oru = () => g; G.dbg.flags = () => flags; G.dbg.cs = () => cs; // for capture/ checks
      g = { x: 40, y: GROUND, vx: 0, vy: 0, dir: 1, anim: 0, onGround: true };
      kid = { x: 253, y: GROUND - 7, vx: 0, vy: 0, dir: -1, state: 'wary', trust: 0, flinch: 0, swipe: 0, swipeCd: 0, backoff: 0, joy: 0, joyHop: 0,
        fleeing: 0, anim: 0, speed: 0, prevX: 253, onGround: true, lookT: 0, lookCd: 0, idle: 0, batLove: 0, sprite: null };
      // the others: where they stand and what they are doing. The children's game is the echo; nobody remarks on it.
      folks = [
        { kind: 'elder', x: GATE_X + 70, y: GROUND, dir: -1, pose: 'idle' },
        { kind: 'kidB', x: 880, y: GROUND, dir: 1, pose: 'swat', game: 'a' },
        { kind: 'kidC', x: 902, y: GROUND, dir: -1, pose: 'wary', game: 'b' },
        { kind: 'mender', x: FOSSIL_X + 44, y: GROUND, dir: -1, pose: 'point' },
        { kind: 'elder', x: 1150, y: GROUND, dir: 1, pose: 'idle' },
        { kind: 'keeper', x: FIRE_X + 66, y: GROUND, dir: -1, pose: 'sit', keeper: true },
        { kind: 'mender', x: 1980, y: GROUND, dir: -1, pose: 'idle' },
      ].map((f) => Object.assign({ vy: 0, joy: 0, hopT: 0, onGround: true, vx: 0 }, f));
      hearts = []; flags = {}; cs = null; cam = 0; t = 0; bond = 0; guardT = 0;
      stars = Array.from({ length: 70 }, (_, i) => ({ x: hash(i) * 320, y: hash(i + 9) * 100, p: hash(i + 3) * 6 }));
      // far ruins: broken towers, bigger and nearer than the hills, grown over
      towers = Array.from({ length: 34 }, (_, i) => ({ x: i * 96 + hash(i * 7) * 50, w: 14 + hash(i + 2) * 22, h: 36 + hash(i + 5) * 76, cut: hash(i + 8), vine: hash(i + 11) }));
      this.debugStart();
    },

    // ?x=1400 jumps ahead for testing: the gate is open, the child is a friend, and anything behind that point is behind us.
    debugStart() {
      const x = +new URLSearchParams(location.search).get('x');
      if (!x) return;
      t = 60; g.x = x;
      if (x > 300) { flags.fed = flags.open = true; bond = 2; kid.state = 'guide'; kid.x = kid.prevX = x + 38; kid.y = GROUND; kid.dir = 1; kid.trust = 1; }
      if (x > FIRE_X + 120) { flags.camped = flags.marked = flags.light = true; flags.lightAt = 0; flags.cord = true; flags.dawnAt = 0; }
    },

    update(dt) {
      t += dt;
      const I = G.input;
      kid.swipe = Math.max(0, kid.swipe - dt); kid.swipeCd = Math.max(0, kid.swipeCd - dt);
      kid.backoff = Math.max(0, kid.backoff - dt); kid.joy = Math.max(0, kid.joy - dt); kid.lookCd = Math.max(0, kid.lookCd - dt);
      kid.fleeing = Math.max(0, kid.fleeing - dt);

      // The child keeps their post until he moves; then they swat at his boot, claws out, and fall in beside him. No thanks.
      if (flags.guard && !cs) {
        guardT += dt; kid.state = 'wait'; kid.sprite = 'guard';
        if (Math.abs(g.vx) > 1 || guardT > 6) {
          flags.guard = false; kid.sprite = null; kid.state = 'guide'; kid.swipe = 0.45; kid.swipeCd = 9; kid.dir = g.x >= kid.x ? 1 : -1; sfx('hiss');
          flags.markAt = t + 3.5;
        }
      }
      if (cs) runScript(cs, dt);
      this.updateOru(dt, I);
      if (cs) this.csMotion(dt);
      this.updateKid(dt, I);
      { const moved = Math.abs(kid.x - kid.prevX); kid.prevX = kid.x; kid.speed += (moved / Math.max(dt, 0.001) - kid.speed) * 0.5; kid.anim += moved * 0.12; }
      this.updateFolks(dt);

      if (!cs && !flags.fed && kid.state === 'wary' && kid.trust >= 1) startCs('give', GIVE());
      if (!cs && flags.open && !flags.camped && !flags.campStarted && g.x > FIRE_X - 80) { flags.campStarted = true; G.audio && G.audio.scene('camp'); startCs('camp', CAMP()); }
      // when he next stands still; a player who never does is caught up with, since without this the light has no name and no pointing hand
      if (!cs && flags.markAt && !flags.markStarted && g.onGround && t > flags.markAt + (Math.abs(g.vx) < 1 ? 0 : 3)) { flags.markStarted = true; startCs('mark', MARK()); }

      for (const h of hearts) { h.y += h.vy * dt; h.life -= dt; }
      hearts = hearts.filter((h) => h.life > 0);

      // The first gate: what is beyond it is only revealed once he is under the frame. The last gate: he leaves
      // (LEAVE), and it ends in black and stays there. No prompt, no restart.
      if (flags.open && !flags.through && g.x > GATE_X + 8) {
        flags.through = true; flags.throughAt = t; sfx('chime');
        folks.forEach((f) => { f.lag = 0.6; });                                   // everyone turns to look at him, together
      }
      if (!cs && !flags.ended && g.onGround && g.x > END_GATE_X - 1) { flags.ended = true; startCs('leave', LEAVE()); }
      if (!flags.ended) cam = clamp(g.x - 130, 0, WORLD - G.W);
    },

    updateOru(dt, I) {
      let move = cs || flags.ended ? 0 : (I.right ? 1 : 0) - (I.left ? 1 : 0);
      // the gate is shut until the child opens it: nobody walks into a place that has not asked them in
      if (!flags.open && g.x >= GATE_X - 12 && move > 0) move = 0;
      g.vx = move * 70;
      if (move) { g.dir = move; g.anim += dt * 8; }
      if (!cs && I.jumpPressed && g.onGround && !flags.ended) { g.vy = -190; sfx('jump'); }
      if (!cs) g.sprite = null;
      G.phys(g, dt, solids, groundAt(g.x));
      g.x = clamp(g.x, 8, WORLD - 8);
    },

    csMotion(dt) {
      if (cs.goOru !== undefined && cs.goOru !== null && !walkTo(g, cs.goOru, 40, dt)) { g.anim += dt * 6; G.phys(g, dt, solids, GROUND); }
      else if (cs.goOru !== undefined) g.vx = 0;
      if (cs.name === 'camp' && g.x < FIRE_X - 54 && cs.t < 3) { g.vx = 50; g.dir = 1; g.anim += dt * 7; G.phys(g, dt, solids, GROUND); }
    },

    updateKid(dt, I) {
      const dx = g.x - kid.x;
      if (kid.state === 'wary') {
        // Before they trust him. Walking at them, or jumping, sends them back and resets the calm; standing still builds it.
        // Nothing on screen says so: only how they stand changes. (The rule is Ember's, in trust.js.)
        const d = Math.abs(dx), moving = Math.abs(g.vx) > 1 || !g.onGround;
        kid.flinch = Math.max(0, kid.flinch - dt);
        if (d < 52 && moving && kid.swipeCd <= 0) { kid.swipe = 0.5; kid.swipeCd = 3; sfx('hiss'); } // too close: they swat at him, fingers spread
        if (G.trust.step(kid, dt, d, moving) === 'spooked') {
          kid.flinch = 0.35; kid.fleeing = 0.4;
          kid.dir = dx < 0 ? 1 : -1;                                 // they scamper away from him, the crouched way
          kid.x = clamp(kid.x + kid.dir * 50 * dt, ROCK0, GATE_X - 70);
        } else if (kid.fleeing <= 0) kid.dir = dx >= 0 ? 1 : -1;     // and when it passes, they turn and watch him
        G.phys(kid, dt, solids, GROUND);
        return;
      }
      if (kid.state === 'cs') {
        let to = cs && cs.goKid !== undefined && cs.goKid !== null ? cs.goKid : null;
        if (to !== null) walkTo(kid, to, 38, dt); else kid.vx = 0;
        G.phys(kid, dt, solids, GROUND);
        return;
      }
      if (kid.state === 'wait') { kid.vx = 0; G.phys(kid, dt, solids, GROUND); return; }

      // guide: a person who is on his side. Out in front, waiting when he stops, shy when he looks, spicy when he stands about.
      if (I.actPressed && !cs && Math.abs(dx) < 56) { kid.joy = 0.9; bond = Math.min(5, bond + 1); heartsAt(kid.x, kid.y - 26, 3); sfx('chime'); }
      const looking = bond >= 1 && !cs && g.onGround && Math.abs(g.vx) < 1 && Math.abs(dx) < 54 && dx * g.dir < 0;
      kid.lookT = looking ? kid.lookT + dt : 0;
      if (kid.lookT > 1.1 && kid.lookCd <= 0) {
        kid.lookCd = 5; kid.lookT = 0;
        if (Math.random() < 0.28) { // too much happiness at once: they hop round him, and whoever is near joins in
          kid.joy = 1.8; kid.joyHop = 0; heartsAt(kid.x, kid.y - 26, 4); sfx('chime');
          folks.forEach((f) => { if (Math.abs(f.x - g.x) < 170 && !f.keeper) f.joy = 1.4 + hash(f.x) * 0.8; });
        } else kid.backoff = 0.7;
      }
      if (bond >= 2 && Math.abs(g.vx) < 1 && g.onGround && Math.abs(dx) < 70 && !cs) {
        kid.idle += dt;
        if (kid.idle > 4 && kid.swipeCd <= 0) { kid.swipe = 0.45; kid.swipeCd = 9; kid.idle = 0; kid.batLove = 0.55; kid.dir = dx >= 0 ? 1 : -1; }
      } else kid.idle = 0;
      if (kid.batLove > 0) { kid.batLove -= dt; if (kid.batLove <= 0) { heartsAt(kid.x, kid.y - 26, 3); sfx('chime'); } }

      let tx = kid.x;
      if (Math.abs(g.vx) > 1) tx = g.x + (g.vx > 0 ? 1 : -1) * 40;     // he walks, they walk in front of him
      if (!flags.open && tx > GATE_X - 24) tx = GATE_X - 24;
      if (tx > END_GATE_X - 60) tx = END_GATE_X - 60;                 // the child stops short of the last gate, and watches him go
      const cap = 90 + clamp(Math.abs(dx) - 60, 0, 220) * 1.1;
      kid.vx = clamp((tx - kid.x) * 3, -cap, cap);
      if (Math.abs(kid.vx) < 9) kid.vx = 0;                            // either walk or stand: no drifting along in the idle pose
      if (kid.backoff > 0) kid.vx = (dx < 0 ? 1 : -1) * 40;           // shy: a few steps away from him
      if (kid.joy > 0) {
        kid.joyHop -= dt;
        if (kid.joyHop <= 0 && kid.onGround) { kid.vy = -170; kid.joyHop = 0.36; }
        kid.vx = clamp((g.x + Math.sin(kid.joy * 6) * 40 - kid.x) * 4, -120, 120);
      }
      if (Math.abs(kid.vx) > 4) kid.dir = kid.vx > 0 ? 1 : -1;
      else if (!kid.sprite && kid.swipe <= 0) kid.dir = dx >= 0 ? 1 : -1; // standing: they look back at him
      const before = kid.x;
      G.phys(kid, dt, solids, groundAt(kid.x));
      if (Math.abs(kid.vx) > 20 && kid.onGround && Math.abs(kid.x - before) < Math.abs(kid.vx) * dt * 0.2) kid.vy = -190;
    },

    updateFolks(dt) {
      for (const f of folks) {
        const dx = g.x - f.x;
        // They turn to watch the stranger, and every one of them turns after the same pause, so that they turn together: a person who
        // sees him a moment before the rest, and looks first, is exactly what is missing. (The child alone is quick and their own.)
        if (!f.game && !f.keeper && Math.abs(dx) < 230 && f.joy <= 0) {
          const want = dx >= 0 ? 1 : -1;
          if (want === f.dir) f.lag = 0.6;
          else { f.lag = (f.lag === undefined ? 0.6 : f.lag) - dt; if (f.lag <= 0) { f.dir = want; f.lag = 0.6; } }
        }
        if (f.game) { f.pose = Math.floor(t / 1.25 + (f.game === 'b' ? 0.5 : 0)) % 2 ? (f.game === 'a' ? 'swat' : 'flinch') : (f.game === 'a' ? 'idle' : 'wary'); }
        if (f.joy > 0) {
          f.joy -= dt; f.hopT -= dt;
          if (f.hopT <= 0 && f.onGround) { f.vy = -165; f.hopT = 0.4 + hash(f.x) * 0.2; if (Math.random() < 0.3) heartsAt(f.x, f.y - 34, 2); }
        }
        if (f.vy !== 0 || !f.onGround) {
          f.vy += 600 * dt; f.y += f.vy * dt; f.onGround = false;
          if (f.y >= GROUND) { f.y = GROUND; f.vy = 0; f.onGround = true; }
        }
      }
    },

    // ---- drawing -------------------------------------------------------------------
    draw(ctx) { this.drawScene(ctx); },

    drawTowers(ctx, pal, night) {
      const par = 0.55, col = mix(pal.mtn, '#1c1830', 0.55), hi = mix(pal.hill, '#2c3a2c', 0.4);
      for (const tw of towers) {
        const x = Math.round(tw.x - cam * par);
        if (x < -50 || x > G.W + 10) continue;
        const h = Math.round(tw.h), w = Math.round(tw.w), top = GROUND - h;
        ctx.fillStyle = col; ctx.fillRect(x, top, w, h);
        ctx.fillRect(x + 2, top - 3 - Math.round(tw.cut * 5), Math.max(3, w - 9), 8);   // the broken crown
        ctx.fillStyle = mix(col, '#000000', 0.25);
        for (let yy = top + 6; yy < GROUND - 6; yy += 9) for (let xx = x + 3; xx < x + w - 3; xx += 6) ctx.fillRect(xx, yy, 2, 3); // dark windows
        ctx.fillStyle = hi; ctx.fillRect(x, top + 2, 2, Math.round(h * tw.vine)); ctx.fillRect(x + w - 3, top + 4, 3, Math.round(h * tw.vine * 0.6)); // the green coming down
        if (night > 0.5 && tw.cut > 0.7) { ctx.fillStyle = '#ffb24a'; ctx.globalAlpha = 0.8; ctx.fillRect(x + 4, top + 12, 2, 3); ctx.globalAlpha = 1; } // a lit window: someone is home
      }
    },

    drawRoad(ctx) {
      const x0 = 480 - cam, x1 = END_GATE_X + 90 - cam;
      ctx.fillStyle = '#4a4656'; ctx.fillRect(x0, GROUND + 2, x1 - x0, 7);
      ctx.fillStyle = '#5a5666'; ctx.fillRect(x0, GROUND + 2, x1 - x0, 1);
      ctx.fillStyle = '#9a8a58';
      for (let x = 480; x < END_GATE_X + 90; x += 22) ctx.fillRect(Math.round(x - cam), GROUND + 5, 9, 1);   // the faded line down the middle
      for (let i = 0; i < 70; i++) { // grass through the cracks
        const x = 480 + hash(i * 1.9) * (END_GATE_X + 90 - 480) - cam;
        if (x < -4 || x > G.W + 4) continue;
        ctx.fillStyle = i % 3 ? '#4a8a44' : '#6aa850'; ctx.fillRect(Math.round(x), GROUND + 2 + (i % 5), 1, 2);
      }
    },

    // A gate: a rusted frame from the old world. The settlement's has cloth hung in it, shut until the child draws it aside; the last one
    // at the end of the road is bare, with nobody tending it and light in the doorway. Drawn in two layers: the cloth and the light go
    // behind the people, the frame goes in front of them, so that he is seen to walk under it.
    gateBack(ctx, wx, bare) {
      const x = Math.round(wx - cam);
      if (x < -50 || x > G.W + 50) return;
      if (bare) {
        const lit = 1 - since(flags.goneAt, 0.9, 1.8);                  // it goes out behind him
        if (lit <= 0) return;
        const k = clamp((g.x - (END_GATE_X - 320)) / 300, 0, 1);
        const gr = ctx.createLinearGradient(0, GROUND - 70, 0, GROUND);
        gr.addColorStop(0, '#fff6dc'); gr.addColorStop(1, '#ffe9a8');
        ctx.globalAlpha = (0.25 + 0.75 * k) * lit; ctx.fillStyle = gr; ctx.fillRect(x - 12, GROUND - 70, 24, 71); ctx.globalAlpha = 1;
        ctx.globalAlpha = 0.22 * k * lit; G.world.ellFill(ctx, x, GROUND - 30, 46, 48, '#ffe9a8'); ctx.globalAlpha = 1;      // it spills out onto the road
        for (let i = 0; i < 14; i++) {                                                                                  // motes lifting out of it
          const age = (t * 0.22 + hash(i * 2.1)) % 1;
          ctx.globalAlpha = (0.3 + 0.7 * k) * (1 - age) * lit; ctx.fillStyle = i % 3 ? '#fff6dc' : '#ffd27a';
          ctx.fillRect(Math.round(x - 10 + hash(i * 5.3) * 20 + Math.sin(t + i) * 2), Math.round(GROUND - age * 70), 1, 2);
        }
        ctx.globalAlpha = 1;
        return;
      }
      const open = flags.open ? clamp((t - (flags.openT || (flags.openT = t))) / 1.2, 0, 1) : 0;
      const cw = Math.round(22 * (1 - open));
      ctx.fillStyle = '#2f9aa0'; ctx.fillRect(x - 10, GROUND - 68, cw, 68);
      ctx.fillStyle = '#f2d9a0'; ctx.fillRect(x - 10, GROUND - 68, cw, 2); ctx.fillRect(x - 10, GROUND - 8, cw, 2);
      if (open > 0) { ctx.fillStyle = '#2f9aa0'; ctx.fillRect(x - 12, GROUND - 68, 3, 40); ctx.fillRect(x + 9, GROUND - 68, 3, 40); }   // drawn aside
      for (let i = 0; i < 4; i++) { ctx.fillStyle = ['#c8562a', '#e8c24a', '#2f9aa0', '#f2d9a0'][i]; ctx.fillRect(x - 16 + i * 10, GROUND - 68, 2, 9 + (i % 2) * 4); } // tied scraps
    },
    gateFront(ctx, wx, bare) {
      const x = Math.round(wx - cam);
      if (x < -50 || x > G.W + 50) return;
      const post = bare ? '#5a2c1c' : '#7a3a22', hi = bare ? '#8a4a2e' : '#b8643a';
      ctx.fillStyle = post; ctx.fillRect(x - 15, GROUND - 74, 4, 76); ctx.fillRect(x + 12, GROUND - 74, 4, 76); ctx.fillRect(x - 17, GROUND - 76, 36, 5);
      ctx.fillStyle = hi; ctx.fillRect(x - 15, GROUND - 74, 1, 76); ctx.fillRect(x - 17, GROUND - 76, 36, 1);
      ctx.fillStyle = '#c8562a'; ctx.fillRect(x - 15, GROUND - 40, 4, 3); ctx.fillRect(x + 12, GROUND - 58, 4, 3);                // rust through
      ctx.fillStyle = '#3a7a3e'; ctx.fillRect(x - 16, GROUND - 56, 2, 26); ctx.fillRect(x + 14, GROUND - 66, 2, 22);             // vines
      ctx.globalAlpha = 0.3; ctx.fillStyle = '#120818'; ctx.fillRect(x - 11, GROUND - 71, 23, 4); ctx.globalAlpha = 1;            // the shadow under the lintel
    },

    // The same light seen from far off: gold, low, at the edge of the world, and nearer with every step until it is the light in the gate.
    drawFarLight(ctx) {
      if (!flags.light) return;
      const a = since(flags.lightAt, 0, 1.5) * (1 - since(flags.goneAt, 0.9, 1.8));
      if (a <= 0) return;
      const k = clamp((g.x - FIRE_X) / (END_GATE_X - FIRE_X), 0, 1), x = Math.min(Math.round(END_GATE_X - cam), 298), y = GROUND - 36;
      G.world.glow(ctx, x, y, 17 + k * 13 + Math.sin(t * 2), '#ffc04a', a * 0.5);
      ctx.globalAlpha = a; G.world.ellFill(ctx, x, y, 5, 6, '#ffd27a'); G.world.ellFill(ctx, x, y, 3, 4, '#fff6dc');
      for (let i = 0; i < 9; i++) {
        const age = (t * 0.25 + hash(i * 3.7)) % 1;
        ctx.globalAlpha = a * (1 - age); ctx.fillStyle = i % 3 ? '#ffd27a' : '#fff6dc';
        ctx.fillRect(Math.round(x - 12 + hash(i * 5.3) * 24), Math.round(y + 10 - age * 44), 1, 2);
      }
      ctx.globalAlpha = 1;
    },

    // In the night, once the scuffle is over: a few motes of that light going by in the dark, all one way. Nobody remarks on it.
    drawGlimpse(ctx) {
      if (!cs || cs.glimpse === undefined) return;
      const s = cs.t - cs.glimpse;
      for (let i = 0; i < 12; i++) {
        const k = (s - hash(i * 2.3) * 1.6) / 3.2;
        if (k <= 0 || k >= 1) continue;
        const x = Math.round(222 + k * 104 + hash(i) * 8), y = Math.round(104 - k * 16 + hash(i * 4.1) * 14 + Math.sin(s * 3 + i) * 2);
        G.world.glow(ctx, x, y, 4, '#ffd27a', 0.22 * Math.sin(k * Math.PI));
        ctx.globalAlpha = Math.sin(k * Math.PI); ctx.fillStyle = i % 3 ? '#ffd27a' : '#fff6dc'; ctx.fillRect(x, y, 2, 2);
      }
      ctx.globalAlpha = 1;
    },

    // Until he is under the first frame, nothing beyond it is to be seen: a fog stands where the settlement is. It thins over a second
    // once he is through.
    drawFog(ctx, pal) {
      const a = flags.through ? 1 - clamp((t - flags.throughAt) / 1.2, 0, 1) : 1;
      if (a <= 0) return;
      const x0 = Math.round(GATE_X + 26 - cam);
      ctx.fillStyle = pal.sky[4];
      for (let i = 0; i < 12; i++) { ctx.globalAlpha = a * 0.97 * ((i + 1) / 12); ctx.fillRect(x0 + i * 4, 0, 4, GROUND - 2); } // it thickens over the first few pixels
      ctx.globalAlpha = a * 0.97; ctx.fillRect(x0 + 48, 0, G.W, GROUND - 2);
      ctx.globalAlpha = 1;
    },

    drawHuts(ctx, pal) {
      [[760, 1.0, '#8a7a60'], [960, 0.85, '#7a8a6a'], [1330, 1.1, '#9a7a58'], [1440, 0.9, '#8a8a78'], [1790, 1.0, '#8a7a60'], [2010, 1.1, '#7a8a6a']].forEach(([wx, k, col], i) => {
        const x = Math.round(wx - cam), r = Math.round(26 * k), h = Math.round(24 * k);
        if (x < -r - 4 || x > G.W + r + 4) return;
        ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, GROUND + 2, r, h, 0, Math.PI, 0); ctx.fill();
        ctx.fillStyle = mix(col, '#000000', 0.22); // the salvaged panels it is built from
        for (let p = -r + 6; p < r - 4; p += 10) ctx.fillRect(x + p, GROUND + 2 - Math.round(h * Math.sqrt(Math.max(0, 1 - (p / r) ** 2))) , 1, Math.round(h * 0.7));
        ctx.fillStyle = '#1c1426'; ctx.fillRect(x - 5, GROUND - 13, 10, 15);
        ctx.fillStyle = ['#2f9aa0', '#c8562a', '#e8c24a'][i % 3]; ctx.fillRect(x - 6, GROUND - 16, 12, 3); // a cloth over the door
      });
    },

    // Behind a rope, on a slab, under a sheet roof: a long-dead animal, on its side. Long upper teeth. Nobody here is sad about it.
    drawFossil(ctx) {
      const x = Math.round(FOSSIL_X - cam), y = GROUND;
      if (x < -60 || x > G.W + 60) return;
      ctx.fillStyle = '#6a6678'; ctx.fillRect(x - 32, y - 4, 64, 6); ctx.fillStyle = '#8a869a'; ctx.fillRect(x - 32, y - 4, 64, 1);
      ctx.fillStyle = '#7a6a56'; ctx.fillRect(x - 34, y - 40, 2, 38); ctx.fillRect(x + 32, y - 40, 2, 38); // poles
      ctx.fillStyle = '#c8b898'; ctx.fillRect(x - 38, y - 44, 76, 5); ctx.fillStyle = '#a89878'; ctx.fillRect(x - 38, y - 40, 76, 1);   // the sheet
      const B = '#efe4c8', S = '#b8a888';
      ctx.fillStyle = B;
      for (let i = 0; i < 12; i++) { const vx = x - 24 + i * 3, vy = y - 12 + Math.round(Math.sin(i * 0.5) * 1.5); ctx.fillRect(vx, vy, 2, 2); }         // spine
      for (let i = 1; i < 11; i++) { const vx = x - 24 + i * 3; ctx.fillRect(vx, y - 10, 1, 4 - (i > 8 ? 2 : 0)); ctx.fillRect(vx + 1, y - 7, 1, 1); }   // ribs
      ctx.fillStyle = S; ctx.fillRect(x - 24, y - 6, 34, 1);
      ctx.fillStyle = B;
      ctx.fillRect(x - 30, y - 10, 5, 2); ctx.fillRect(x - 33, y - 9, 3, 1);                                                                             // tail
      [[-18, 5], [-10, 4], [4, 5], [10, 4]].forEach(([lx, ly]) => { ctx.fillRect(x + lx, y - 6, 2, ly); ctx.fillRect(x + lx - 1, y - 6 + ly, 4, 1); });  // legs
      ctx.fillRect(x + 12, y - 15, 9, 7); ctx.fillStyle = S; ctx.fillRect(x + 12, y - 9, 9, 1);                                                          // skull
      ctx.fillStyle = '#1c1426'; ctx.fillRect(x + 16, y - 13, 2, 2);                                                                                      // socket
      ctx.fillStyle = '#fffbe8'; ctx.fillRect(x + 20, y - 9, 2, 8); ctx.fillRect(x + 17, y - 9, 1, 3);                                                   // the long teeth
    },

    // A scratched drawing on a leaning panel: a striped cat with one tooth too long. Someone small made it.
    drawDrawing(ctx) {
      const x = Math.round(DRAW_X - cam);
      if (x < -30 || x > G.W + 30) return;
      ctx.fillStyle = '#5a5a6a'; ctx.fillRect(x - 15, GROUND - 40, 30, 41); ctx.fillStyle = '#7a7a8a'; ctx.fillRect(x - 15, GROUND - 40, 30, 1);
      ctx.fillStyle = '#8a4a2a'; ctx.fillRect(x - 14, GROUND - 12, 6, 4); ctx.fillRect(x + 6, GROUND - 32, 5, 3);    // rust
      ctx.fillStyle = '#e8dcc0';
      ctx.fillRect(x - 9, GROUND - 24, 14, 1); ctx.fillRect(x - 10, GROUND - 23, 1, 7); ctx.fillRect(x - 9, GROUND - 16, 13, 1);                     // body
      ctx.fillRect(x + 4, GROUND - 27, 7, 1); ctx.fillRect(x + 3, GROUND - 26, 1, 7); ctx.fillRect(x + 11, GROUND - 26, 1, 5); ctx.fillRect(x + 4, GROUND - 20, 7, 1); // head
      ctx.fillRect(x + 4, GROUND - 29, 1, 2); ctx.fillRect(x + 10, GROUND - 29, 1, 2);                                                               // ears
      ctx.fillRect(x + 9, GROUND - 19, 1, 6);                                                                                                         // the one tooth, too long
      for (let i = 0; i < 4; i++) ctx.fillRect(x - 6 + i * 3, GROUND - 23, 1, 4);                                                                    // stripes
      ctx.fillRect(x - 9, GROUND - 15, 1, 5); ctx.fillRect(x + 1, GROUND - 15, 1, 5); ctx.fillRect(x - 12, GROUND - 28, 1, 5); ctx.fillRect(x - 11, GROUND - 29, 2, 1); // legs, tail
      for (let i = 0; i < 5; i++) ctx.fillRect(x - 12 + i * 2, GROUND - 36, 1, 3);                                                                    // tally marks
    },

    drawKeptFire(ctx, d) {
      const W = G.world, x = Math.round(FIRE_X - cam);
      if (x < -90 || x > G.W + 90) return;
      [[70, 28], [52, 21], [36, 15]].forEach(([rx, ry]) => { ctx.globalAlpha = 0.04 + d * 0.06; W.ellFill(ctx, x, GROUND - 6, rx, ry, '#ff9a3a'); });
      ctx.globalAlpha = 1;
      W.fire(ctx, x, GROUND + 2, t, 1);
      ctx.fillStyle = '#7e7a86'; [-10, -6, 6, 10].forEach((dx) => ctx.fillRect(x + dx - 1, GROUND + 1, 3, 2));
      ctx.fillStyle = '#a8a4b0'; [-10, 6].forEach((dx) => ctx.fillRect(x + dx - 1, GROUND + 1, 3, 1));
      ctx.fillStyle = '#6a5a4a'; for (let i = 0; i < 6; i++) ctx.fillRect(x - 30 + i * 12, GROUND + 3, 8, 3);   // the worn ring of stones round it
      ctx.fillStyle = '#9a6a3c'; ctx.fillRect(x + 14, GROUND - 8, 5, 6); ctx.fillStyle = '#c8562a'; ctx.fillRect(x + 14, GROUND - 8, 5, 1);   // a pot of wood, kept ready
      W.smoke(ctx, x + 4, GROUND - 30, t, { h: 60, k: 1.2, a: 0.5, col: '#a49cac' });                                                         // the smoke thread, again
    },

    drawConstellation(ctx, a) {
      if (a <= 0) return;
      const P = [[0, 10], [8, 4], [17, 2], [26, 6], [31, 14], [30, 23], [23, 29], [15, 28], [11, 22], [14, 17], [-6, 14], [-2, 8], [-9, 21]]; // a curled animal
      const ox = 224, oy = 26;
      ctx.save(); ctx.globalAlpha = a * 0.25; ctx.fillStyle = '#fff6dc';
      for (let i = 0; i < 9; i++) { const [x0, y0] = P[i], [x1, y1] = P[i + 1]; for (let k = 0; k < 6; k++) ctx.fillRect(Math.round(ox + x0 + (x1 - x0) * k / 6), Math.round(oy + y0 + (y1 - y0) * k / 6), 1, 1); }
      ctx.globalAlpha = a;
      P.forEach(([x, y], i) => { ctx.fillStyle = i === 12 ? '#ffd27a' : '#fff6dc'; ctx.fillRect(ox + x, oy + y, i === 12 ? 2 : 1, i === 12 ? 2 : 1); });  // the last one is warm: the long tooth
      ctx.restore();
    },

    drawNight(ctx) {
      if (!cs || cs.night === undefined) return 0;
      const a = clamp((cs.t - cs.night) / 1.5, 0, 1) * (cs.dawn === undefined ? 1 : 1 - clamp((cs.t - cs.dawn) / 3, 0, 1)) * 0.985;
      if (a <= 0) return 0;
      const fx = FIRE_X - cam, fy = GROUND - 6, r = 64 + Math.sin(t * 9) * 3 + (cs.night + 8 > cs.t ? 0 : -18);
      const gr = ctx.createRadialGradient(fx, fy, 6, fx, fy, r);
      gr.addColorStop(0, 'rgba(4,3,10,0.15)'); gr.addColorStop(0.8, 'rgba(4,3,10,1)'); gr.addColorStop(1, 'rgba(4,3,10,1)');
      ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = gr; ctx.fillRect(0, 0, G.W, G.H); ctx.restore();
      return a;
    },

    drawScene(ctx) {
      const W = G.world;
      // dawn at the start, evening on the way to the fire, and again the dawn after the night
      const pp = flags.dawnAt !== undefined ? 1 - clamp((t - flags.dawnAt) / 12, 0, 1) : Math.max(1 - clamp(t / 40, 0, 1), clamp((g.x - 1250) / 260, 0, 1));
      const pal = W.mixPal(W.day, W.dusk, pp);
      W.draw(ctx, cam, pal, GROUND, { t, sun: pp < 0.85, birds: pp < 0.3, flowers: true });
      if (pp > 0.45) {
        for (const s of stars) {
          ctx.fillStyle = Math.sin(t * 2 + s.p) > 0 ? '#fff6dc' : '#8a80b0';
          ctx.globalAlpha = (pp - 0.45) * 1.8;
          ctx.fillRect(Math.floor(s.x), Math.floor(s.y), 1, 1);
        }
        ctx.globalAlpha = 1;
      }
      this.drawTowers(ctx, pal, pp);
      this.drawRoad(ctx);
      this.drawHuts(ctx, pal);
      this.gateBack(ctx, GATE_X, false);
      this.gateBack(ctx, END_GATE_X, true);
      this.drawFossil(ctx);
      this.drawDrawing(ctx);
      this.drawKeptFire(ctx, pp);
      this.drawFarLight(ctx);
      W.drawSolids(ctx, solids, cam, pal);
      if (cs && cs.food) G.drawSpr(ctx, G.spr.food, cs.food.x - cam, GROUND + 1, 1);

      for (const f of folks) {
        const S = G.spr2.get(f.kind);
        W.shadow(ctx, f.x - cam, f.y + 1, 9);
        G.drawSpr(ctx, S[f.joy > 0 ? (f.onGround ? 'happy' : 'hop') : f.pose], f.x - cam, f.y + 1, f.dir);
      }
      this.drawFog(ctx, pal);                                  // under the child and Oru, over everyone and everything else
      W.shadow(ctx, kid.x - cam, kid.y + 1, 8);
      G.drawSpr(ctx, kidFrame(), kid.x - cam, kid.y + 1, kid.dir);
      const here = 1 - since(flags.goneAt, 0, 0.8);            // he goes into the light, and then he is not there
      if (here > 0) {
        ctx.save(); ctx.globalAlpha = here;
        if (here === 1) W.shadow(ctx, g.x - cam, g.y + 1, 11);
        G.drawSpr(ctx, oruFrame(), g.x - cam, g.y + 1, g.dir);
        ctx.restore();
      }
      if (flags.cord && !g.sprite && here === 1) { // the one thing the world has given him: a teal cord at his belt, a scrap of cream at the knot
        const cx = Math.round(g.x - cam) + (g.dir > 0 ? -5 : 3), cy = Math.round(g.y) - 13;
        ctx.fillStyle = '#2f9aa0'; ctx.fillRect(cx, cy, 2, 7); ctx.fillStyle = '#f2d9a0'; ctx.fillRect(cx - 1, cy - 1, 4, 2); ctx.fillStyle = '#1c0f1e'; ctx.fillRect(cx, cy + 7, 2, 1);
      }
      this.gateFront(ctx, GATE_X, false);
      this.gateFront(ctx, END_GATE_X, true);
      W.fore(ctx, cam, pal, GROUND, t);
      for (const h of hearts) { ctx.globalAlpha = clamp(h.life, 0, 1); G.drawSpr(ctx, G.spr.heart, h.x - cam, h.y, 1); }
      ctx.globalAlpha = 1;

      if (pp > 0) { ctx.fillStyle = `rgba(14,10,40,${pp * 0.2})`; ctx.fillRect(0, 0, G.W, G.H); }
      const dark = this.drawNight(ctx);
      this.drawGlimpse(ctx);
      this.drawConstellation(ctx, Math.max(clamp((pp - 0.55) * 2.2, 0, 1) * 0.55, dark * 0.9));
      this.drawEnd(ctx);
    },

    // The smoke of the kept fire, hanging at the edge of the world however far he walks (as his own did in the valley), and what is left when
    // he has gone: the colour drains from everything but the child, one star comes out, and it is gold. Then black.
    drawEnd(ctx) {
      if (g.x > FIRE_X + 300) W_smoke(ctx, 0);
      const grey = since(flags.goneAt, 1.2, 3), star = since(flags.goneAt, 4.5, 2.5);
      if (grey > 0) {
        G.fx.desaturate(ctx, 0.85 * grey);
        ctx.fillStyle = `rgba(10,14,30,${0.45 * grey})`; ctx.fillRect(0, 0, G.W, G.H);
        G.drawSpr(ctx, kidFrame(), kid.x - cam, kid.y + 1, kid.dir);
      }
      if (star > 0) {
        G.world.glow(ctx, 116, 42, 6, '#ffd27a', 0.25 * star);
        ctx.globalAlpha = star; ctx.fillStyle = '#ffd27a'; ctx.fillRect(114, 42, 5, 1); ctx.fillRect(116, 40, 1, 5);
        ctx.fillStyle = '#fff6dc'; ctx.fillRect(116, 42, 1, 1); ctx.globalAlpha = 1;
      }
      if (flags.blackAt !== undefined) { ctx.globalAlpha = since(flags.blackAt, 0, 2.5); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, G.W, G.H); ctx.globalAlpha = 1; }
    },
  };

  // the smoke of the kept fire, hanging at the edge of the world however far he walks (as his own did in the valley)
  function W_smoke(ctx, k) {
    G.world.smoke(ctx, 14 - cam * 0.012, GROUND - 32, t, { h: 64, k: 1.5, a: 0.7 * (1 - k * 0.6), col: '#a49cac' });
  }

  G.scenes.settlement = scene;
})();
