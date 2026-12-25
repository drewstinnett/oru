// Chapter 2: the settlement. Oru comes out of the fall into a far future (the valley aged while he did not), on ground that has been
// built over, ruined and built again. Nothing is explained. Oru is the stranger now: the child he meets does what Ember did, hangs back,
// hisses with their hands, and trusts him only if he stands still. The same patience, asked of the player a second time.
//
// Then it turns. Everything they did for him is true the first time and something else the second: the food was bait, the cord is a leash,
// the one who keeps the watch is guarding him, not the camp. Their fire is dying and he still carries light. And the verb turns with it:
// standing still is what earned their trust, and tied at the fire, standing still is what feeds it.
//
// Beats: arrival at dawn -> the child, and food left out that he takes only once their back is turned -> the gate opens -> the settlement
// (a fossil, a kept fire, a drawing, children playing a game they cannot explain) -> the cord, and the one word -> he sleeps -> he wakes
// tied at the fire -> the elder loosens the knot, he pulls free, and runs (hunt.js). See docs/STORY.md "Level 2". The text budget for this chapter is one word.
(function () {
  const G = (window.G = window.G || {});
  G.scenes = G.scenes || {};
  const { clamp, hash, mix } = G.fx;
  const GROUND = 144, WORLD = 2000;
  const ROCK0 = 240, ROCK1 = 266;                  // the rock the child starts on
  const GATE_X = 640, FOSSIL_X = 1010, DRAW_X = 1240, FIRE_X = 1560;
  const TIED_X = FIRE_X + 50, POST_X = FIRE_X + 16; // where he wakes, and what he is tied to
  const C2 = G.ch2;
  const sfx = (n) => G.audio && G.audio.sfx(n);
  const WORD = G.opts.name; // the one word is their name, said by someone who cannot have known it (see docs/NARRATIVE.md)

  const solids = [
    { x: 236, y: GROUND - 7, w: 34, h: 7 },
    { x: 420, y: GROUND - 7, w: 24, h: 7 },
    { x: 770, y: GROUND - 9, w: 22, h: 9 },
  ];
  const groundAt = () => GROUND;

  let g, kid, folks, cam, t, cs, flags, bond, hearts, stars, strain, shake, flash, calm, wall, pullHint;

  // How much of someone is left (see people.js). The fire takes it: by day only from the one who sits beside it, in the evening from anyone
  // who comes near, and on the night they turn, all of it, while he watches. The elder alone keeps theirs, and is the one who helps.
  const leftOf = (f) => {
    const { DAY, FULL } = G.spr2;
    if (f.kind === 'elder') return flags.taken ? FULL : DAY;
    if (flags.taken) return Math.round(3 * (1 - clamp((t - flags.takenAt - 1.4) / 3.2, 0, 1)));
    if (f.keeper) return cs && cs.night !== undefined ? 1 : 2;
    const evening = clamp((g.x - 1250) / 260, 0, 1), near = clamp(1.15 - Math.abs(f.x - FIRE_X) / 200, 0, 1);
    return Math.round(DAY - (cs && cs.night !== undefined ? 3 : 2) * evening * near);
  };

  // How far gone the world is at x: worst where he comes down, and less and less toward the gate. Past it is the one place anyone mended.
  const ruinAt = (x) => (x > GATE_X + 20 ? 0.1 : clamp(1.05 - Math.max(0, x - 260) / 620, 0.4, 1));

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
    if (kid.state === 'wary') return kid.trust > 0.15 ? 'idle' : 'wary';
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
    if (wall.stage) return S.point;
    if (kid.state === 'wary' && G.trust.lowers(g, Math.abs(g.x - kid.x))) return S.crouch;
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

  // At the kept fire he sits, and the child ties a cord on him and says the one word, pointing at his chest: not a gift, though it
  // looks like one. It is what they see in him. Then he sleeps, and they stand over him, upright and rigid, facing him and not the dark.
  const CAMP = () => [
    { at: 0.1, do: () => { cs.goKid = FIRE_X + 34; kid.state = 'cs'; kid.sprite = null; } },
    { at: 3, do: () => { g.sprite = 'sit'; g.dir = 1; } },
    { at: 5.5, do: () => { cs.goKid = null; kid.sprite = 'sit'; kid.dir = -1; } },
    { at: 9, do: () => { kid.sprite = null; cs.goKid = g.x + 19; } },
    { at: 12, do: () => { cs.goKid = null; kid.dir = -1; kid.sprite = 'tie'; } },
    { at: 13.8, do: () => { flags.cord = true; sfx('chime'); } },
    { at: 15.4, do: () => { kid.sprite = 'point'; G.caption(WORD, 3); cs.shine = cs.t; sfx('photon', 6); } },
    { at: 19.4, do: () => { kid.sprite = null; cs.goKid = FIRE_X + 34; } },
    { at: 22.4, do: () => { cs.goKid = null; kid.sprite = 'sit'; kid.dir = -1; } },
    { at: 25, do: () => { cs.night = cs.t; g.sprite = 'sitSleep'; G.audio && G.audio.scene('hush'); } },
    { at: 27.5, do: () => { kid.sprite = null; cs.goKid = FIRE_X - 22; } },
    { at: 30.5, do: () => { cs.goKid = null; kid.dir = -1; kid.sprite = 'guard'; } },
    { at: 34, do: () => { cs.eyes = cs.t; } },                     // out in the dark the others are up as well
    { at: 38.5, do: () => { cs.black = cs.t; } },
    { at: 39.4, do: () => { sfx('thud'); } },
    { at: 41, do: () => { this_.tie(); } },
  ];

  let this_;
  const scene = {
    enter() {
      this_ = this; C2.light.reset(); strain = 0; shake = 0; flash = 0; calm = G.nudge.make(3, 6); wall = G.nudge.wall(); pullHint = G.nudge.make(5, 10);
      G.wearOru(0); // a new chapter: he is fresh again, as he was drawn, with none of the road on him
      G.dbg = G.dbg || {}; G.dbg.kid = () => kid; G.dbg.oru = () => g; G.dbg.flags = () => flags; G.dbg.cs = () => cs; // for capture/ checks
      g = { x: 40, y: GROUND, vx: 0, vy: 0, dir: 1, anim: 0, onGround: true };
      kid = { x: 253, y: GROUND - 7, vx: 0, vy: 0, dir: -1, state: 'wary', trust: 0, flinch: 0, swipe: 0, swipeCd: 0, backoff: 0, joy: 0, joyHop: 0,
        fleeing: 0, anim: 0, speed: 0, prevX: 253, onGround: true, lookT: 0, lookCd: 0, idle: 0, batLove: 0, sprite: null };
      // the others: where they stand and what they are doing. The children's game is the echo; nobody remarks on it.
      folks = [
        { kind: 'elder', x: GATE_X + 176, y: GROUND, dir: -1, pose: 'idle' },
        { kind: 'kidB', x: 880, y: GROUND, dir: 1, pose: 'swat', game: 'a' },
        { kind: 'kidC', x: 902, y: GROUND, dir: -1, pose: 'wary', game: 'b' },
        { kind: 'mender', x: FOSSIL_X + 44, y: GROUND, dir: -1, pose: 'point' },
        { kind: 'keeper', x: 1150, y: GROUND, dir: 1, pose: 'idle' },
        { kind: 'keeper', x: FIRE_X + 66, y: GROUND, dir: -1, pose: 'sit', keeper: true },
        { kind: 'mender', x: 1980, y: GROUND, dir: -1, pose: 'idle' },
      ].map((f) => Object.assign({ vy: 0, joy: 0, hopT: 0, onGround: true, vx: 0 }, f));
      hearts = []; flags = {}; cs = null; cam = 0; t = 0; bond = 0;
      stars = Array.from({ length: 70 }, (_, i) => ({ x: hash(i) * 320, y: hash(i + 9) * 100, p: hash(i + 3) * 6 }));
      this.debugStart();
    },

    // ?x=1400 jumps ahead for testing: the gate is open, the child is a friend, and anything behind that point is behind us.
    debugStart() {
      const x = +new URLSearchParams(location.search).get('x');
      if (!x) return;
      t = 60; g.x = x;
      if (x > 300) { flags.fed = flags.open = true; bond = 2; kid.state = 'guide'; kid.x = kid.prevX = x + 38; kid.y = GROUND; kid.dir = 1; kid.trust = 1; }
      if (x === FIRE_X) { flags.campStarted = flags.cord = true; this.tie(); }   // ?x=1560: straight to being tied
    },

    // He wakes. It is still night, the fire is enormous, and all of them are there, turned to him together.
    tie() {
      cs = null; flags.taken = true; flags.takenAt = t; strain = 0;
      Object.assign(g, { x: TIED_X, y: GROUND, vx: 0, dir: -1, sprite: 'sitSleep' });
      Object.assign(kid, { x: TIED_X + 36, y: GROUND, vx: 0, dir: -1, state: 'cs', sprite: 'idle', joy: 0, swipe: 0, backoff: 0 }); kid.prevX = kid.x;
      // the others across the fire from him, the child on his side of it, between him and the way out; and the elder, apart from all of them
      const [elder, ...rest] = folks, calm = { y: GROUND, pose: 'idle', game: null, keeper: false, joy: 0, v: 0 };
      rest.forEach((f, i) => Object.assign(f, calm, { x: FIRE_X - 32 - i * 18, dir: 1 }));
      Object.assign(elder, calm, { x: FIRE_X + 132, dir: -1 });
      // paint what the next few seconds need now, while it is black, rather than one at a time in front of the player
      const paint = (kind, poses, ks) => poses.forEach((p) => [G.spr2.get(kind)[p]].flat().forEach((s) => ks.forEach((k) => { for (let n = 0; n < (k < G.spr2.DAY ? 1 : G.spr2.BANDS); n++) s.at(n, k); })));
      new Set(rest.map((f) => f.kind).concat('kid')).forEach((k) => paint(k, ['idle'], [0, 1, 2, 3]));
      G.spr2.ready(rest.map((f) => f.kind).concat('kid'), ['idle', 'grab', 'run'], 1); G.spr2.ready(['kid'], ['walk'], 1);
      paint('elder', ['idle', 'walk', 'give', 'tie', 'hold'], [G.spr2.FULL]);
      G.audio && G.audio.scene('machine');
    },

    // Tied, he can only pull. Holding away from the fire strains the cord until it goes; standing still, or giving in to it, lets it
    // slacken, and the light goes on running out of him. Nobody touches him: they only watch. No prompt.
    // The knot is another matter: the elder comes to the post and works it loose, and only then can it give.
    // If he is already pulling they hurry; and once it is loose, if he does not pull, they show him which way.
    updateElder(dt, pull) {
      const e = folks[0], since = t - flags.takenAt, was = e.x;
      if (flags.snapped) e.pose = 'hold', e.dir = -1;                         // and stands in the way of all the rest
      else if (since > 1.8) {
        e.x = Math.max(POST_X + 15, e.x - (pull ? 52 : 34) * dt); e.dir = -1;
        if (e.x === POST_X + 15 && !flags.loose) {
          flags.atKnot = (flags.atKnot || 0) + dt * (pull ? 1.7 : 1); e.pose = Math.floor(t * 3.5) % 2 ? 'give' : 'tie';
          if (flags.atKnot > 1.8) { flags.loose = true; flags.looseAt = t; sfx('blip'); }
        } else if (flags.loose) { e.pose = pullHint.stage && t % 2.4 < 1.6 ? 'point' : 'idle'; e.dir = pullHint.stage ? 1 : -1; }
      }
      e.v = (e.x - was) / Math.max(dt, 0.001);
      folks.forEach((f, i) => { // they start after him all together, and all together they are stopped
        if (!i) return;
        const to = flags.snapped && t - flags.snapAt > 0.25 ? POST_X - 6 - i * 13 : f.x, step = clamp(to - f.x, 0, 90 * dt); f.x += step; f.v = step / Math.max(dt, 0.001);
      });
    },

    updateTied(dt, I) {
      const awake = t - flags.takenAt > 2.6, pull = awake && !flags.snapped && I.right;
      this.updateElder(dt, pull);
      if (flags.snapped) pullHint.landed(); else pullHint.tick(dt, !!flags.loose && !pull);
      if (awake && (I.right || I.left || I.jumpPressed)) flags.up = true;
      g.sprite = flags.up || flags.snapped ? null : t - flags.takenAt > 1.6 ? 'sit' : 'sitSleep';
      if (flags.snapped) {
        g.vx = 96; g.dir = 1; g.anim += dt * 10; G.phys(g, dt, solids, GROUND);
        if (t - flags.snapAt > 0.35) { kid.sprite = null; kid.vx = 70; }
        if (t - flags.snapAt > 1.5 && !flags.out) { flags.out = true; G.go('hunt', true); }
        return;
      }
      C2.light.lose(dt * (pull ? 0.5 : 1.1));
      strain = clamp(strain + dt * (pull ? 0.42 : -0.5), 0, flags.loose ? 1 : 0.55);
      if (flags.up) g.dir = pull ? 1 : I.left ? -1 : g.dir;
      g.vx = 0; g.x = TIED_X + strain * 13 + (pull ? Math.sin(t * 30) * 0.6 : 0);
      if (pull) { g.anim += dt * 7; shake = Math.max(shake, strain * 0.25); if (Math.floor(t * 2.2) !== Math.floor((t - dt) * 2.2)) sfx('blipLow'); }
      if (strain >= 1) {
        flags.snapped = true; flags.snapAt = t; shake = 1; flash = 0.7; sfx('hit'); sfx('hiss');
        kid.sprite = 'grab'; kid.dir = -1;                                  // the first to move is the one who fed him
        folks.slice(1).forEach((f) => { f.pose = 'grab'; f.dir = 1; });
      }
    },

    update(dt) {
      t += dt;
      const I = G.input;
      kid.swipe = Math.max(0, kid.swipe - dt); kid.swipeCd = Math.max(0, kid.swipeCd - dt);
      kid.backoff = Math.max(0, kid.backoff - dt); kid.joy = Math.max(0, kid.joy - dt); kid.lookCd = Math.max(0, kid.lookCd - dt);
      kid.fleeing = Math.max(0, kid.fleeing - dt);

      shake = Math.max(0, shake - dt * 1.6); flash = Math.max(0, flash - dt * 2.5);
      if (cs) runScript(cs, dt);
      if (flags.taken) this.updateTied(dt, I); else this.updateOru(dt, I);
      if (cs) this.csMotion(dt);
      this.updateKid(dt, I);
      { const moved = Math.abs(kid.x - kid.prevX); kid.prevX = kid.x; kid.speed += (moved / Math.max(dt, 0.001) - kid.speed) * 0.5; kid.anim += moved * 0.12; }
      this.updateFolks(dt);

      if (!cs && !flags.fed && kid.state === 'wary' && kid.trust >= 1) startCs('give', GIVE());
      if (!cs && flags.open && !flags.camped && !flags.campStarted && g.x > FIRE_X - 80) { flags.campStarted = true; G.audio && G.audio.scene('camp'); startCs('camp', CAMP()); }

      for (const h of hearts) { h.y += h.vy * dt; h.life -= dt; }
      hearts = hearts.filter((h) => h.life > 0);

      // The gate: what is beyond it is only revealed once he is under the frame.
      if (flags.open && !flags.through && g.x > GATE_X + 8) {
        flags.through = true; flags.throughAt = t; sfx('chime');
        folks.forEach((f) => { f.lag = 0.6; });                                   // everyone turns to look at him, together
      }
      cam = clamp(g.x - (flags.taken ? 186 : 130), 0, WORLD - G.W);
    },

    updateOru(dt, I) {
      let move = cs ? 0 : (I.right ? 1 : 0) - (I.left ? 1 : 0);
      // the gate is shut until the child opens it: nobody walks into a place that has not asked them in
      if (!flags.open && g.x >= GATE_X - 28 && move > 0) move = 0;
      g.vx = move * 70;
      if (move) { g.dir = move; g.anim += dt * 8; }
      if (!cs && I.jumpPressed && g.onGround) { g.vy = -190; sfx('jump'); }
      if (!cs) g.sprite = null;
      G.phys(g, dt, solids, groundAt(g.x));
      g.stillT = move || !g.onGround ? 0 : (g.stillT || 0) + dt; wall.tick(dt, g, solids, kid.state === 'wary' && Math.abs(g.x - kid.x) < 105 ? 0 : move); // never `jump` at someone he is frightening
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
        const how = G.trust.step(kid, dt, d, moving);
        if (cs) calm.landed(); else calm.tick(dt, G.trust.lost(how, moving, d));
        if (how === 'spooked') {
          kid.flinch = 0.35; kid.fleeing = 0.4;
          kid.dir = dx < 0 ? 1 : -1;                                 // they scamper away from him, the crouched way
          kid.x = clamp(kid.x + kid.dir * 50 * dt, ROCK0, GATE_X - 70);
        } else if (kid.fleeing <= 0) kid.dir = dx >= 0 ? 1 : -1;     // and when it passes, they turn and watch him
        G.phys(kid, dt, solids, GROUND);
        return;
      }
      if (kid.state === 'cs') {
        let to = cs && cs.goKid !== undefined && cs.goKid !== null ? cs.goKid : null;
        if (to !== null) walkTo(kid, to, 38, dt); else if (!flags.snapped) kid.vx = 0;
        G.phys(kid, dt, solids, GROUND);
        return;
      }

      // guide: a person who is on his side. Out in front, waiting when he stops, shy when he looks, spicy when he stands about.
      if (I.actPressed && !cs && Math.abs(dx) < 56) { kid.joy = 0.9; bond = Math.min(5, bond + 1); heartsAt(kid.x, kid.y - 26, 3); sfx('chime'); }
      const looking = bond >= 1 && !cs && g.onGround && Math.abs(g.vx) < 1 && Math.abs(dx) < 54 && dx * g.dir < 0;
      kid.lookT = looking ? kid.lookT + dt : 0;
      if (kid.lookT > 1.1 && kid.lookCd <= 0) {
        kid.lookCd = 5; kid.lookT = 0;
        if (Math.random() < 0.28) { // too much happiness at once: they hop round him, and whoever is near joins in
          kid.joy = 1.8; kid.joyHop = 0; heartsAt(kid.x, kid.y - 26, 4); sfx('chime');
          folks.forEach((f) => { if (flags.through && Math.abs(f.x - g.x) < 170 && !f.keeper) f.joy = 1.4 + hash(f.x) * 0.8; });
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
        if (!f.game && !f.keeper && !flags.taken && Math.abs(dx) < 230 && f.joy <= 0) {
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

    // The gate: a rusted frame from the old world, standing across the road, so that it is seen at an angle: one post on the far side of
    // the road and behind everyone, the other on the near side and in front of them, and the way through runs between the two.
    // At u = 0 the near post, at u = 1 the far one: where that part of the frame is on screen, its top and its foot.
    gateAt(u) { return [Math.round(GATE_X - cam - 16 + 31 * u), Math.round(GROUND - 80 + 8 * u), Math.round(GROUND + 9 - 10 * u)]; },
    gatePost(ctx, u, w) {
      const [x, y0, y1] = this.gateAt(u);
      ctx.fillStyle = u ? '#5e2c1c' : '#7a3a22'; ctx.fillRect(x, y0, w, y1 - y0); ctx.fillStyle = u ? '#8a4a2c' : '#b8643a'; ctx.fillRect(x, y0, 1, y1 - y0);
      ctx.fillStyle = '#c8562a'; ctx.fillRect(x, y0 + 34 - u * 14, w, 3);                                                                     // rust through
      ctx.fillStyle = '#3a7a3e'; ctx.fillRect(x + (u ? w - 1 : -1), y0 + 14, 2, 26);                                                          // vines
      ctx.fillStyle = u ? '#4a4656' : '#5e5a6c'; ctx.fillRect(x - 2, y1 - 2, w + 4, 3); ctx.fillStyle = '#6e6a7e'; ctx.fillRect(x - 2, y1 - 2, w + 4, 1);   // its footing
    },
    gateBack(ctx) {
      const X = GATE_X - cam;
      if (X < -50 || X > G.W + 50) return;
      const open = flags.open ? clamp((t - (flags.openT || (flags.openT = t))) / 1.2, 0, 1) : 0;
      this.gatePost(ctx, 1, 4);
      for (let i = 0; i < 31; i++) {                                                                                                          // the cloth, drawn aside to the far post
        const u = i / 31, [x, y0, y1] = this.gateAt(u); if (u < open * 0.84) continue;
        const h = y1 - y0 - 10; ctx.fillStyle = Math.sin(i * (0.9 + open)) > 0.3 ? '#28868c' : '#2f9aa0'; ctx.fillRect(x, y0 + 5, 1, h);
        ctx.fillStyle = '#f2d9a0'; ctx.fillRect(x, y0 + 5, 1, 2); ctx.fillRect(x, y0 + h - 2, 1, 2);
      }
    },
    gateFront(ctx) {
      const X = GATE_X - cam;
      if (X < -50 || X > G.W + 50) return;
      this.gatePost(ctx, 0, 5);
      for (let i = -3; i < 37; i++) {                                                                                                         // the lintel, over his head
        const [x, y] = this.gateAt(i / 31);
        ctx.fillStyle = '#7a3a22'; ctx.fillRect(x, y - 3, 1, 6); ctx.fillStyle = '#b8643a'; ctx.fillRect(x, y - 3, 1, 1); ctx.fillStyle = '#4e2416'; ctx.fillRect(x, y + 2, 1, 1);
      }
      for (let i = 0; i < 4; i++) { const [x, y] = this.gateAt(0.2 + i * 0.2); ctx.fillStyle = ['#c8562a', '#e8c24a', '#2f9aa0', '#f2d9a0'][i]; ctx.fillRect(x, y + 3, 2, 7 + (i % 2) * 4); } // tied scraps
    },

    // Until he is through the frame, nothing beyond it is to be seen: a fog stands where the settlement is, right down to the road, and
    // nobody is drawn inside it. It thins over a second once he is through.
    drawFog(ctx, pal) {
      const a = flags.through ? 1 - clamp((t - flags.throughAt) / 1.2, 0, 1) : 1;
      if (a <= 0) return;
      const x0 = Math.round(GATE_X + 26 - cam), h = GROUND + 2;
      ctx.fillStyle = pal.sky[4];
      for (let i = 0; i < 12; i++) { ctx.globalAlpha = a * ((i + 1) / 12); ctx.fillRect(x0 + i * 4, 0, 4, h); } // it thickens over the first few pixels
      ctx.globalAlpha = a; ctx.fillRect(x0 + 48, 0, G.W, h);
      ctx.globalAlpha = 1;
    },

    drawHuts(ctx) {
      [[760, 1.0, '#8a7a60'], [960, 0.85, '#7a8a6a'], [1330, 1.1, '#9a7a58'], [1440, 0.9, '#8a8a78'], [1790, 1.0, '#8a7a60']]
        .forEach(([wx, k, col], i) => C2.hut(ctx, Math.round(wx - cam), GROUND, k, col, i));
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

    // And another, on the next panel along, older and half rubbed away: someone tall, three dots for a face, under a disc.
    drawOldDrawing(ctx) {
      const x = Math.round(DRAW_X + 42 - cam), g0 = GROUND;
      if (x < -30 || x > G.W + 30) return;
      ctx.fillStyle = '#4e4e5e'; ctx.fillRect(x - 11, g0 - 46, 22, 47); ctx.fillStyle = '#6e6e7e'; ctx.fillRect(x - 11, g0 - 46, 22, 1);
      ctx.fillStyle = '#8a4a2a'; ctx.fillRect(x - 10, g0 - 9, 5, 5);
      ctx.globalAlpha = 0.7; ctx.fillStyle = '#e8dcc0';
      ctx.fillRect(x - 6, g0 - 41, 12, 1); ctx.fillRect(x - 8, g0 - 40, 16, 1); ctx.fillRect(x - 3, g0 - 42, 6, 1);                            // the disc
      [[-7, 38], [0, 37], [7, 38]].forEach(([dx, up]) => ctx.fillRect(x + dx, g0 - up, 1, 2));                                                // and what comes down from it
      for (let i = 0; i < 9; i++) { const w = i < 3 ? 3 : 2 + Math.floor(i / 3); ctx.fillRect(x - w, g0 - 31 + i * 2, 1, 2); ctx.fillRect(x + w, g0 - 31 + i * 2, 1, 2); }
      ctx.fillRect(x - 2, g0 - 32, 5, 1);
      ctx.fillRect(x - 1, g0 - 28, 1, 1); ctx.fillRect(x + 1, g0 - 28, 1, 1); ctx.fillRect(x, g0 - 30, 1, 1);                                 // three dots
      [[-4, 6], [0, 7], [4, 6]].forEach(([dx, h]) => ctx.fillRect(x + dx, g0 - 6 - h + 1, 1, h - 2));                                        // the small ones round it
      ctx.globalAlpha = 1;
    },

    drawKeptFire(ctx, d) {
      const W = G.world, x = Math.round(FIRE_X - cam);
      if (x < -90 || x > G.W + 90) return;
      // Low, and going out. As he comes near it leans to him; fed, it is as tall as the huts.
      const fed = flags.taken ? clamp((t - flags.takenAt) / 6, 0, 1) : 0, near = clamp(1 - Math.abs(g.x - FIRE_X) / 190, 0, 1);
      const k = flags.taken ? 3 + fed * 1.2 : 0.55 + near * 0.35;
      [[70, 28], [52, 21], [36, 15]].forEach(([rx, ry]) => { ctx.globalAlpha = 0.03 + d * 0.05; W.ellFill(ctx, x, GROUND - 6 * k, rx * (0.7 + k * 0.4), ry * (0.6 + k * 0.6), '#ff9a3a'); });
      ctx.globalAlpha = 1;
      C2.flame(ctx, x, GROUND + 2, t, k, Math.sign(g.x - FIRE_X) * near * (flags.taken ? 16 : 13));
      ctx.fillStyle = '#7e7a86'; [-10, -6, 6, 10].forEach((dx) => ctx.fillRect(x + dx - 1, GROUND + 1, 3, 2));
      ctx.fillStyle = '#a8a4b0'; [-10, 6].forEach((dx) => ctx.fillRect(x + dx - 1, GROUND + 1, 3, 1));
      ctx.fillStyle = '#6a5a4a'; for (let i = 0; i < 6; i++) ctx.fillRect(x - 30 + i * 12, GROUND + 3, 8, 3);   // the worn ring of stones round it
      ctx.fillStyle = '#9a6a3c'; ctx.fillRect(x + 14, GROUND - 8, 5, 6); ctx.fillStyle = '#c8562a'; ctx.fillRect(x + 14, GROUND - 8, 5, 1);   // a pot of wood, kept ready
      W.smoke(ctx, x + 4, GROUND - 30, t, { h: 60, k: 1.2, a: 0.5, col: '#a49cac' });                                                         // the smoke thread, again
      if (flags.taken) { ctx.fillStyle = '#6a4a30'; ctx.fillRect(Math.round(POST_X - cam) - 1, GROUND - 20, 3, 22); ctx.fillStyle = '#9a7450'; ctx.fillRect(Math.round(POST_X - cam) - 1, GROUND - 20, 1, 22); }
    },

    drawConstellation(ctx, a) {
      if (a <= 0) return;
      const P = C2.CURL;
      const ox = 224, oy = 26;
      ctx.save(); ctx.globalAlpha = a * 0.25; ctx.fillStyle = '#fff6dc';
      for (let i = 0; i < 9; i++) { const [x0, y0] = P[i], [x1, y1] = P[i + 1]; for (let k = 0; k < 6; k++) ctx.fillRect(Math.round(ox + x0 + (x1 - x0) * k / 6), Math.round(oy + y0 + (y1 - y0) * k / 6), 1, 1); }
      ctx.globalAlpha = a;
      P.forEach(([x, y], i) => { ctx.fillStyle = i === 12 ? '#ffd27a' : '#fff6dc'; ctx.fillRect(ox + x, oy + y, i === 12 ? 2 : 1, i === 12 ? 2 : 1); });  // the last one is warm: the long tooth
      ctx.restore();
    },

    drawNight(ctx) {
      if (!cs || cs.night === undefined) return 0;
      const black = cs.black === undefined ? 0 : clamp((cs.t - cs.black) / 0.8, 0, 1);
      const a = clamp((cs.t - cs.night) / 1.5, 0, 1) * 0.985;
      if (a <= 0) return 0;
      const fx = FIRE_X - cam, fy = GROUND - 6, r = 64 + Math.sin(t * 9) * 3 + (cs.t - cs.night > 7 ? -10 : 0);
      const gr = ctx.createRadialGradient(fx, fy, 6, fx, fy, r);
      gr.addColorStop(0, 'rgba(4,3,10,0.15)'); gr.addColorStop(0.8, 'rgba(4,3,10,1)'); gr.addColorStop(1, 'rgba(4,3,10,1)');
      ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = gr; ctx.fillRect(0, 0, G.W, G.H); ctx.restore();
      if (cs.eyes !== undefined) { // coming on in the dark, one of them after another. By day there were three eyes to a face
        [[-128, 27], [-104, 31], [-90, 22], [64, 31], [82, 22], [98, 30], [122, 25]].forEach(([dx, up], i) => C2.eye(ctx, FIRE_X + dx - cam, GROUND - up, clamp((cs.t - cs.eyes - 0.3 * i) / 0.5, 0, 1)));
      }
      if (black > 0) { ctx.fillStyle = `rgba(4,3,10,${black})`; ctx.fillRect(0, 0, G.W, G.H); }
      return a;
    },

    drawScene(ctx) {
      const W = G.world;
      if (shake > 0) ctx.translate(Math.round((Math.random() - 0.5) * 5 * shake), Math.round((Math.random() - 0.5) * 5 * shake));
      // dawn at the start, evening on the way to the fire, and then night
      const pp = flags.taken ? 1 : Math.max(1 - clamp(t / 40, 0, 1), clamp((g.x - 1250) / 260, 0, 1));
      const gone = 1 - 0.78 * clamp((g.x - 330) / 420, 0, 1);                  // the light and the air, all of it at once
      const pal = W.mixPal(W.mixPal(W.day, W.blight, gone), W.dusk, pp * (1 - gone * 0.25));
      W.draw(ctx, cam, pal, GROUND, { t, sun: pp < 0.85, birds: pp < 0.3 && gone < 0.4, flowers: true, ruinAt, haze: gone });
      if (pp > 0.45) {
        for (const s of stars) {
          ctx.fillStyle = Math.sin(t * 2 + s.p) > 0 ? '#fff6dc' : '#8a80b0';
          ctx.globalAlpha = (pp - 0.45) * 1.8;
          ctx.fillRect(Math.floor(s.x), Math.floor(s.y), 1, 1);
        }
        ctx.globalAlpha = 1;
      }
      C2.towers(ctx, cam, pal, GROUND, pp, null, (x) => clamp(1.15 - Math.max(0, x - 200) / 560, 0.42, 1));
      C2.wreck(ctx, cam, GROUND, 0, 600, pal, ruinAt);
      C2.road(ctx, cam, GROUND, 600, WORLD);
      this.drawHuts(ctx);
      this.gateBack(ctx);
      this.drawFossil(ctx);
      this.drawDrawing(ctx);
      this.drawOldDrawing(ctx);
      this.drawKeptFire(ctx, pp);
      W.drawSolids(ctx, solids, cam, pal);
      if (cs && cs.food) G.drawSpr(ctx, G.spr.food, cs.food.x - cam, GROUND + 1, 1);

      if (flags.through) for (const f of folks) {
        if (f.x - cam < -20 || f.x - cam > G.W + 20) continue;
        const S = G.spr2.get(f.kind);
        W.shadow(ctx, f.x - cam, f.y + 1, 9);
        const fr = Math.abs(f.v || 0) > 6 ? (flags.snapped ? S.run : S.walk)[Math.floor(t * (flags.snapped ? 11 : 6)) % 4] : S[f.joy > 0 ? (f.onGround ? 'happy' : 'hop') : f.pose];
        C2.person(ctx, fr, f.x - cam, f.y + 1, f.dir, t, leftOf(f));
      }
      this.drawFog(ctx, pal);                                  // under the child and Oru, over everyone and everything else
      W.shadow(ctx, kid.x - cam, kid.y + 1, 8);
      C2.person(ctx, kidFrame(), kid.x - cam, kid.y + 1, kid.dir, t, leftOf(kid));
      G.drawSpr(ctx, oruFrame(), g.x - cam, g.y + 1, g.dir);
      if (flags.taken) this.drawTied(ctx);
      else if (flags.cord) C2.cord(ctx, g.x - cam, g.y + (g.sprite ? 4 : 0), g.dir, t);
      // what they see in him: it lifts off him near the fire, and plainly when the word is said
      const near = clamp((g.x - (FIRE_X - 260)) / 180, 0, 1), shine = cs && cs.shine !== undefined ? clamp((cs.t - cs.shine) / 0.6, 0, 1) * clamp((cs.shine + 5 - cs.t) / 2, 0, 1) : 0;
      if (near > 0) C2.aura(ctx, g.x - cam, g.y - 14, t, 0.35 * near + 0.65 * Math.max(shine, flags.taken ? 1 : 0));
      this.gateFront(ctx);
      W.fore(ctx, cam, pal, GROUND, t);
      for (const h of hearts) { ctx.globalAlpha = clamp(h.life, 0, 1); G.drawSpr(ctx, G.spr.heart, h.x - cam, h.y, 1); }
      ctx.globalAlpha = 1;

      if (pp > 0) { ctx.fillStyle = `rgba(14,10,40,${pp * 0.2})`; ctx.fillRect(0, 0, G.W, G.H); }
      const dark = this.drawNight(ctx);
      if (flags.taken) { // the fire is the only light: past it, night
        const fx = FIRE_X - cam, gr = ctx.createRadialGradient(fx, GROUND - 30, 50, fx, GROUND - 30, 250 + Math.sin(t * 9) * 4);
        gr.addColorStop(0, 'rgba(255,110,30,0.10)'); gr.addColorStop(0.3, 'rgba(20,6,20,0.35)'); gr.addColorStop(1, 'rgba(4,3,10,0.88)');
        ctx.fillStyle = gr; ctx.fillRect(-6, -6, G.W + 12, G.H + 12);
      }
      this.drawConstellation(ctx, Math.max(clamp((pp - 0.55) * 2.2, 0, 1) * 0.55, dark * 0.9));
      if (flags.taken) {
        const wake = 1 - clamp((t - flags.takenAt) / 1.8, 0, 1);
        if (wake > 0) { ctx.fillStyle = `rgba(4,3,10,${wake})`; ctx.fillRect(-6, -6, G.W + 12, G.H + 12); }
      }
      if (calm.stage >= 2) G.nudge.mark(ctx, g.x - cam, g.y - 50, G.trust.wayOf(g.x - kid.x, Math.abs(g.x - kid.x)), t);
      if (wall.stage >= 2) G.nudge.mark(ctx, g.x - cam, g.y - 50, '^', t);
      if (pullHint.stage >= 2) G.nudge.mark(ctx, g.x - cam, g.y - 50, '>', t);
      if (flash > 0) { ctx.fillStyle = `rgba(255,246,220,${flash * 0.7})`; ctx.fillRect(-6, -6, G.W + 12, G.H + 12); }
    },

    // What the fire has of the others: the last of their colour, going the same way as his light.
    drawDrain(ctx) {
      const a = 1 - 0.75 * clamp((t - flags.takenAt - 3) / 4, 0, 1);
      [kid, ...folks.slice(1)].forEach((f, i) => C2.stream(ctx, f.x - cam, f.y - (G.spr2.KINDS[f.kind || 'kid'].s > 1 ? 26 : 19), FIRE_X - cam, GROUND - 30, t + i * 0.31, a, 9, (j) => C2.hue(j * 40 + i * 50 + t * 60, 0.62)));
    },

    // The cord from his belt to the post, slack or taut, and the light running down it into the fire.
    drawTied(ctx) {
      this.drawDrain(ctx);
      const x0 = g.x - cam, y0 = g.y - 13, x1 = POST_X - cam, y1 = GROUND - 17;
      if (flags.snapped) { C2.cord(ctx, x0, g.y, 1, t, true); return; }
      const sag = (flags.loose ? 11 : 7) * (1 - strain), n = Math.round(x0 - x1);
      for (let i = 0; i <= n; i++) {
        const u = i / n, y = y1 + (y0 - y1) * u + Math.sin(u * Math.PI) * sag + (strain > 0.4 ? Math.sin(t * 40 + i) * strain * 0.7 : 0);
        ctx.fillStyle = strain > 0.7 && i % 4 === 0 ? '#f2d9a0' : '#2f9aa0'; ctx.fillRect(Math.round(x1 + i), Math.round(y), 1, 2);
      }
      if (!flags.loose) { // the knot: while it holds, it bites tighter the harder he pulls
        const px = Math.round(x1), k = strain > 0.5 ? 1 : 0; ctx.fillStyle = k && Math.floor(t * 8) % 2 ? '#fff6dc' : '#2f9aa0'; ctx.fillRect(px - 2, y1 - 2 + k, 5, 6 - k); ctx.fillStyle = '#1c5e64'; ctx.fillRect(px - 2, y1 + 1, 5, 1);
      }
      C2.stream(ctx, x0, y0 - 2, FIRE_X - cam, GROUND - 26, t);
    },
  };

  G.scenes.settlement = scene;
})();
