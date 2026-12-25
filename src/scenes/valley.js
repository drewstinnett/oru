// Scene 1: the valley. Oru finds a starving cub, names them Ember, and they become a family:
// feeding, play, a river they won't cross, a campfire under the stars. Then the storm takes them.
(function () {
  const G = (window.G = window.G || {});
  G.scenes = G.scenes || {};
  const { clamp, hash } = G.fx;
  const GROUND = 144, WORLD = 2000;
  const RX0 = 780, RX1 = 880, BED = 7; // river span and how far its bed sits below the bank
  const FIRE_X = 1520;
  const BANK_REACH = 120; // how near Ember must be for one press at the river to pick them up; the S glyph shows only inside it
  const HOME_X = 30; // Oru's own fire, where he starts
  const ROCK0 = 240, ROCK1 = 266; // the rock they keep to at the start
  const sfx = (n) => G.audio && G.audio.sfx(n);

  const solids = [
    { x: 236, y: GROUND - 10, w: 34, h: 10 },
    { x: 390, y: GROUND - 6, w: 22, h: 6 },
    { x: 420, y: GROUND - 14, w: 20, h: 14 },
    { x: 600, y: GROUND - 20, w: 26, h: 20 },
    { x: 690, y: GROUND - 8, w: 18, h: 8 },
    { x: 1050, y: GROUND - 12, w: 24, h: 12 },
    { x: 1110, y: GROUND - 22, w: 28, h: 22 },
    { x: 1300, y: GROUND - 8, w: 20, h: 8 },
  ];
  const groundAt = (x) => (x > RX0 && x < RX1 ? GROUND + BED : GROUND);

  let erupt, shake, homeFlare, g, em, fly, hearts, splash, flags, cam, t, bond, cs, flash, leaving, nameShow, stars, guardT, hint, calm, wall;

  const heartsAt = (x, y, n = 5) => {
    for (let i = 0; i < n; i++) hearts.push({ x: x + (i - (n - 1) / 2) * 6, y, vy: -16 - (i % 3) * 5, life: 1.5 });
  };
  // Ember's pose follows from how far they actually moved, never from the state alone. A pose that stands still cannot
  // travel: if they are crouched and moving they get the crouched gait (sneak), if they are upright and moving, the walk.
  // And the legs advance with the ground covered (em.anim, in update), so the feet do not slide either. capture/slide-check.js
  // enforces all of it.
  const STILL_LOW = ['wary', 'flinch', 'sit', 'guard', 'sadSit', 'sleep', 'sleep2', 'swipe'], STILL_UP = ['idle', 'idle2', 'happy'];
  const emberPose = () => { // the pose the state asks for
    if (em.sprite) return em.sprite;
    if (em.state === 'sleep') return Math.floor(t * 0.9) % 2 ? 'sleep2' : 'sleep';
    if (em.state === 'startle') return em.st < 0.5 ? 'flinch' : 'wary';
    if (em.state === 'leave' || em.state === 'back') return 'wary'; // out in the dark and back: the crouched gait
    if (em.swipe > 0) return 'swipe';
    if (em.joy > 0) return em.onGround ? 'happy' : 'hop';
    if (em.backoff > 0) return 'wary';
    if (em.state === 'creep') return em.x > CAMP_GOAL - 22 ? 'sit' : 'wary';
    if (em.state === 'wary') return em.flinch > 0 ? 'flinch' : em.trust > 0.15 ? 'sit' : 'wary';
    if (em.staring && em.state === 'follow' && em.onGround && Math.abs(em.vx) < 1) return 'sit';
    if (em.carried) return 'drape';
    if (em.happy > 0) return 'happy';
    if (!em.onGround) return em.pounce ? 'pounce' : 'hop';
    return Math.floor(t * 1.6) % 2 ? 'idle2' : 'idle';
  };
  const emberFrame = () => {
    const S = G.spr.ember, pose = emberPose();
    if (!em.onGround && !em.carried && (STILL_LOW.includes(pose) || STILL_UP.includes(pose))) return S.hop; // in the air they are in the air, whatever mood they are in
    if (em.speed > 6 && em.onGround && !em.carried) {
      const i = Math.floor(em.anim) % 4;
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
    if (em.state === 'wary' && G.trust.lowers(g, Math.abs(g.x - em.x))) return S.crouch;
    if (Math.abs(g.vx) > 1) return S.walk[Math.floor(g.anim) % 4];
    return Math.floor(t * 1.6) % 2 ? S.idle2 : S.idle;
  };

  // A scripted beat: events fire once when the cutscene clock passes `at`.
  function runScript(c, dt, events) {
    c.t += dt;
    for (const e of events) if (!c.done[e.at] && c.t >= e.at) { c.done[e.at] = true; e.do(); }
  }
  const startCs = (name, events, len) => { cs = { name, t: 0, done: {}, events, len }; };

  // Ember has had it hard: nothing here is quick. He stops, crouches, leaves the meat, turns his back and walks off.
  // Only once he is not looking do they come down and eat, fast, with one eye on him.
  const leash = () => 25 + (5 - bond) * 8; // how far behind him they trail; closes as they trust him

  const FEED = () => [
    { at: 0.1, do: () => { g.dir = 1; em.state = 'wait'; em.sprite = 'wary'; } },
    { at: 1.3, do: () => { g.sprite = 'crouch'; } },
    { at: 2.4, do: () => { cs.meat = { x: g.x + 22 }; sfx('blip'); } },
    { at: 3.6, do: () => { g.sprite = null; g.dir = -1; cs.leave = true; } },
    { at: 5.6, do: () => { cs.leave = false; } },
    { at: 7, do: () => { em.state = 'eat'; em.dir = -1; em.sprite = null; em.target = cs.meat.x + 2; } },
    { at: 10, do: () => { em.sprite = 'sadSit'; em.state = 'eating'; em.vx = 0; } },
    { at: 13, do: () => { cs.meat = null; em.sprite = 'wary'; } },
    { at: 14, do: () => { g.dir = 1; nameShow = 3.2; sfx('chime'); } },
    { at: 16, do: () => { em.sprite = null; em.state = 'follow'; bond = 1; flags.friends = true; } },
    { at: 16.2, do: () => { cs = null; } },
  ];

  // Ember does not rush. Oru sits facing the fire and points at the stars, giving them room; they creep in out of the dark in
  // stops and starts, and only when they reach him do they curl up (settleCamp). Then the camera rises to look straight down.
  const CAMP = () => [
    { at: 3, do: () => { g.sprite = 'sit'; g.dir = 1; } },
    { at: 4, do: () => { em.state = 'creep'; em.sprite = null; em.cyc = 0; } },
    { at: 7.5, do: () => { g.sprite = 'sitPoint'; } },
    { at: 8.5, do: () => { G.caption('EVERY STAR IS A LITTLE OLD.', 4.2); } },
    { at: 13, do: () => { g.sprite = 'sit'; } },
  ];
  // Why they run: the volcano blows. A boom, the ground shaking, a lava fountain and an ash plume, embers and ash falling.
  // Ember freezes and stares at it, looks back at Oru, who reaches out, and then bolts. No words.
  const BOOM = () => [
    { at: 0.05, do: () => { flash = 1; shake = 1; erupt = 0.15; sfx('boom'); em.state = 'startle'; em.st = 0; em.dir = 1; } },
    { at: 1.5, do: () => { g.sprite = 'wave'; g.dir = 1; em.dir = -1; } },
    { at: 2.6, do: () => { em.state = 'run'; } },
    { at: 3.6, do: () => { g.sprite = null; cs = null; } },
  ];
  const CAMP_GOAL = FIRE_X - 90; // where they curl up: at his feet, on the side the dark is on
  function settleCamp() {
    const A = cs.t;
    em.state = 'camp'; em.sprite = 'sleep'; heartsAt(em.x, em.y - 14, 3); sfx('purr');
    cs.events.push(
      { at: A + 2.5, do: () => { cs.over = cs.t; } },
      { at: A + 5.5, do: () => { G.caption('ORU DOES NOT UNDERSTAND. BUT HE REMEMBERS.', 4.2); } },
      // He lies back by the fire (seen from above first), so a snake could reach him without his knowing.
      { at: A + 8, do: () => { cs.lay = cs.t; g.sprite = 'lie'; g.dir = 1; } },
      { at: A + 10, do: () => { cs.overEnd = cs.t; cs.night = cs.t; G.audio && G.audio.scene('hush'); } },
      // Ember, curled at his feet, lifts their head: ears toward the dark, held. The fire sinks. Then they rise and slip out of the
      // light to the left, where they cannot be seen. The player watches them go, which is what makes the rest make sense.
      { at: A + 11, do: () => { em.sprite = 'sit'; em.dir = -1; } },
      { at: A + 13.6, do: () => { em.sprite = null; em.state = 'leave'; } },
      // The night is sound only: a hiss out of the dark, a scuffle, a thud, a growl cut short. Then a long silence, held.
      { at: A + 16.5, do: () => { sfx('hiss'); } },
      { at: A + 17.7, do: () => { sfx('hiss'); sfx('growl'); } },
      { at: A + 18.3, do: () => { sfx('thud'); } },
      { at: A + 19.2, do: () => { sfx('thud'); } },
      // Dawn: they walk back into the light dragging what they killed, and leave it between Oru and the dark.
      { at: A + 23, do: () => { cs.dawn = cs.t; em.state = 'back'; flags.snake = em.x - 64; flags.snakeDrag = true; } },
      { at: A + 26.8, do: () => { g.sprite = 'liePropped'; } },
      { at: A + 28.6, do: () => { g.sprite = 'sit'; g.dir = -1; } },
      { at: A + 33, do: () => { g.sprite = null; flags.camped = true; flags.guard = true; guardT = 0; cs = null; } },
    );
  }

  const scene = {
    enter() {
      G.wearOru(0); // the road has not begun
      G.dbg = G.dbg || {}; G.dbg.ember = () => em; G.dbg.oru = () => g; G.dbg.hint = () => hint; // for capture/slide-check.js
      g = { x: 60, y: GROUND, vx: 0, vy: 0, dir: 1, anim: 0, onGround: true };
      em = { x: 253, y: GROUND - 10, vx: 0, vy: 0, dir: -1, state: 'wary', anim: 0, speed: 0, prevX: 253, onGround: true, happy: 0, carried: false, trust: 0, flinch: 0 };
      fly = { on: false };
      hearts = []; splash = []; flags = {}; cs = null; hint = G.trust.lookHint(); calm = G.nudge.make(3, 6); wall = G.nudge.wall();
      cam = 0; t = 0; bond = 0; erupt = 0; shake = 0; homeFlare = 0; flash = 0; leaving = 0; nameShow = 0;
      stars = Array.from({ length: 70 }, (_, i) => ({ x: hash(i) * 320, y: hash(i + 9) * 100, p: hash(i + 3) * 6 }));
      this.debugStart();
    },

    // ?x=1400 jumps ahead for testing: Ember already friends, river already crossed if past it.
    debugStart() {
      const x = +new URLSearchParams(location.search).get('x');
      if (!x) return;
      g.x = x; em.x = em.prevX = x - 24; em.y = GROUND; em.state = 'follow'; em.dir = 1; em.sprite = null;
      flags.meetStarted = flags.friends = true; bond = 3;
      if (x > RX1) flags.crossed = true;
      if (x > 520) flags.fly = true;
      if (x > FIRE_X) flags.camped = flags.campStarted = true; // started past the fire: the camp is behind us
    },

    update(dt) {
      t += dt;
      const I = G.input;
      nameShow = Math.max(0, nameShow - dt);
      flash = Math.max(0, flash - dt * 2);
      shake = Math.max(0, shake - dt * 0.7);
      if (erupt > 0) erupt = Math.min(1, erupt + dt * 0.55); // once it starts, the mountain keeps getting worse
      em.happy = Math.max(0, em.happy - dt);
      em.swipe = Math.max(0, (em.swipe || 0) - dt); em.swipeCd = Math.max(0, (em.swipeCd || 0) - dt);
      em.backoff = Math.max(0, (em.backoff || 0) - dt); em.joy = Math.max(0, (em.joy || 0) - dt); em.lookCd = Math.max(0, (em.lookCd || 0) - dt);
      homeFlare = Math.max(0, homeFlare - dt / 1.4);
      // tending his own fire: a press near it feeds it for a moment. No prompt; it is just there to be done.
      if (I.actPressed && !cs && !em.carried && g.onGround && Math.abs(g.x - HOME_X) < 40) { homeFlare = 1; sfx('blip'); }

      // Ember keeps their post until he moves; then they swat at his boot, claws out, and fall in behind him. No hearts, no purr.
      if (flags.guard && !cs) {
        guardT += dt; em.state = 'wait'; em.sprite = 'guard';
        if (Math.abs(g.vx) > 1 || guardT > 6) {
          flags.guard = false; em.sprite = null; em.state = 'follow'; em.swipe = 0.45; em.swipeCd = 9; em.dir = g.x >= em.x ? 1 : -1; sfx('hiss');
        }
      }
      if (cs) runScript(cs, dt, cs.events);
      if (cs && cs.name === 'camp' && em.state === 'creep' && em.x >= CAMP_GOAL - 1) settleCamp();
      this.updateOru(dt, I);
      if (cs) this.csMotion(dt);
      this.updateEmber(dt, I);
      // measure what actually happened (the state may move them directly, not through vx): speed, and the legs follow the ground covered
      { const moved = Math.abs(em.x - em.prevX); em.prevX = em.x; em.speed += (moved / Math.max(dt, 0.001) - em.speed) * 0.5; em.anim += moved * 0.12; }

      if (!cs && !flags.meetStarted && em.state === 'wary' && em.trust >= 1) {
        flags.meetStarted = true;
        startCs('feed', FEED(), 16.2);
      }
      if (!cs && flags.crossed && !flags.camped && !flags.campStarted && g.x > FIRE_X - 70) {
        flags.campStarted = true;
        G.audio && G.audio.scene('camp');
        startCs('camp', CAMP(), 19);
      }

      for (const h of hearts) { h.y += h.vy * dt; h.life -= dt; }
      hearts = hearts.filter((h) => h.life > 0);
      for (const s of splash) { s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 220 * dt; s.life -= dt; }
      splash = splash.filter((s) => s.life > 0);

      if (flags.camped && g.x > 1600 && !flags.stormMusic) { flags.stormMusic = true; G.audio && G.audio.scene('storm'); }
      if (em.state === 'run' && !leaving) leaving = 0.001;
      if (leaving) {
        leaving += dt;
        if (leaving > 5.5 && !flags.out) { flags.out = true; G.go('loss'); }
      }
      cam = clamp(g.x - 130, 0, WORLD - G.W);
    },

    updateOru(dt, I) {
      let move = cs || leaving > 1.5 ? 0 : (I.right ? 1 : 0) - (I.left ? 1 : 0);
      const inRiver = g.x > RX0 && g.x < RX1;
      // Ember won't cross: the bank is a wall until they are being carried.
      if (!em.carried && !flags.crossed && g.x >= RX0 - 8 && move > 0) {
        move = 0;
      }
      g.vx = move * 70 * (inRiver ? 0.55 : 1);
      if (move) { g.dir = move; g.anim += dt * (inRiver ? 5 : 8); }
      if (!cs && I.jumpPressed && g.onGround && leaving < 1.5) { g.vy = -190; sfx('jump'); }
      if (!cs) g.sprite = null;
      G.phys(g, dt, solids, groundAt(g.x));
      g.stillT = move || !g.onGround ? 0 : (g.stillT || 0) + dt; wall.tick(dt, g, solids, em.state === 'wary' && Math.abs(g.x - em.x) < 105 ? 0 : move); // never `jump` at someone he is frightening
      g.x = clamp(g.x, 8, WORLD - 8);
      if (inRiver && Math.abs(g.vx) > 1 && Math.floor(t * 8) !== Math.floor((t - dt) * 8)) this.splashAt(g.x, GROUND + 2, 3);
    },

    // movement driven by cutscenes
    csMotion(dt) {
      if (cs.name === 'feed') {
        if (cs.leave) { g.vx = -45; g.anim += dt * 7; G.phys(g, dt, solids, GROUND); }
      } else if (cs.name === 'camp') {
        const tx = FIRE_X - 54;
        if (g.x < tx && cs.t < 3) { g.vx = 50; g.dir = 1; g.anim += dt * 7; G.phys(g, dt, solids, GROUND); }
      }
    },

    splashAt(x, y, n) {
      for (let i = 0; i < n; i++) splash.push({ x: x + (Math.random() - 0.5) * 8, y, vx: (Math.random() - 0.5) * 40, vy: -40 - Math.random() * 30, life: 0.5 });
    },

    // Out of the dark and into the light: a step or two, then a long look, then a few more.
    updateCreep(dt) {
      em.cyc += dt;
      const moving = G.trust.striding(em.cyc) && em.x < CAMP_GOAL;
      em.vx = moving ? 12 : 0; em.dir = 1; em.y = GROUND; em.onGround = true;
      em.x = Math.min(CAMP_GOAL, em.x + em.vx * dt);
    },

    // Out into the dark and back with the kill. Slow and low; they are the only thing moving.
    updateNight(dt) {
      const leaving = em.state === 'leave', goal = leaving ? FIRE_X - 150 : FIRE_X - 94, v = leaving ? 30 : 18;
      em.dir = leaving ? -1 : 1; em.y = GROUND; em.onGround = true; em.vx = 0;
      em.x += clamp(goal - em.x, -v * dt, v * dt);
      if (flags.snakeDrag) flags.snake = em.x - 64; // the head is at their mouth, the rest trails behind on the ground
      if (Math.abs(goal - em.x) > 0.5) return;
      if (leaving) { em.state = 'wait'; em.sprite = 'wary'; } else { em.state = 'wait'; em.sprite = 'guard'; em.dir = -1; flags.snakeDrag = false; }
    },

    // Before they trust him. Anything that reads as a threat (walking at them, jumping) sends them back and resets the
    // calm; standing still at a distance builds it. Nothing on screen says so: only their posture changes.
    updateWary(dt, dx) {
      const d = Math.abs(dx), moving = Math.abs(g.vx) > 1 || !g.onGround;
      em.flinch = Math.max(0, em.flinch - dt);
      em.dir = dx >= 0 ? 1 : -1;
      if (d < 52 && moving && em.swipeCd <= 0) { em.swipe = 0.5; em.swipeCd = 3; sfx('hiss'); } // too close: claws out
      const how = G.trust.step(em, dt, d, moving);
      if (flags.meetStarted) calm.landed(); else calm.tick(dt, G.trust.lost(how, moving, d));
      if (how === 'spooked') { // the calm model is shared with chapter 2 (trust.js)
        em.flinch = 0.35;
        em.x = clamp(em.x + (dx < 0 ? 1 : -1) * 36 * dt, ROCK0, ROCK1); // they are on their rock, so there is little room to go
      }
    },

    updateEmber(dt, I) {
      const dx = g.x - em.x;
      if (em.state === 'wary') { this.updateWary(dt, dx); return; }
      if (em.state === 'creep') { this.updateCreep(dt); return; }
      if (em.state === 'leave' || em.state === 'back') { this.updateNight(dt); return; }
      if (em.state === 'sleep' || em.state === 'wait' || em.state === 'eating' || em.state === 'camp' || em.state === 'gone') {
        if (em.state === 'camp') { em.x += (CAMP_GOAL - em.x) * Math.min(1, dt * 2); }
        return;
      }
      if (em.state === 'eat') {
        em.vx = clamp((em.target - em.x) * 3, -70, 70);
        em.dir = em.vx >= 0 ? 1 : -1;
        if (Math.abs(em.target - em.x) < 3) { em.vx = 0; if (em.onGround && em.y >= GROUND - 1) em.sprite = 'sadSit'; }
        G.phys(em, dt, solids, GROUND);
        return;
      }

      if (em.carried) {
        em.x = g.x + 2 * g.dir; em.y = g.y - 19; em.vx = 0; em.vy = 0; em.dir = g.dir;
        if (g.x > RX1 + 14) {
          em.carried = false; flags.crossed = true; em.x = g.x + 10; em.y = g.y - 12; em.vy = -140;
          em.state = 'splash'; em.st = 0;
          heartsAt(em.x, em.y - 16, 3);
        }
        return;
      }
      if (I.actPressed && !cs && em.state !== 'splash' && em.state !== 'run') {
        const wall = !flags.crossed && g.x >= RX0 - 14 && Math.abs(dx) < BANK_REACH;
        if (wall) {
          em.carried = true; sfx('chime');
          return;
        }
        if (Math.abs(dx) < Math.max(46, leash() + 10)) {
          em.happy = 1.3; bond = Math.min(5, bond + 1); heartsAt(em.x, em.y - 22, 3); sfx('purr');
        }
      }

      if (em.state === 'follow') {
        // Being looked at. When Oru stops and looks straight at them, they are shy and usually back off a step or two; now and
        // then it is too much happiness at once and they explode out with joy: hopping circles round him, hearts, a purr.
        const looking = bond >= 1 && !cs && g.onGround && Math.abs(g.vx) < 1 && Math.abs(dx) < 46 && dx * g.dir < 0;
        em.lookT = looking ? (em.lookT || 0) + dt : 0;
        hint.tick(dt, bond >= 1 && !cs && !em.carried, Math.abs(g.vx) > 1);
        if (em.lookT > 1.1 && em.lookCd <= 0) {
          em.lookCd = 5; em.lookT = 0; hint.landed();
          if (Math.random() < 0.28) { em.joy = 1.8; em.joyHop = 0; heartsAt(em.x, em.y - 22, 4); sfx('purr'); } else em.backoff = 0.7;
        }
        // Once they are his friend, if he just stands there they bat at his boot with their claws out, then purr. Spicy, and loved.
        if (bond >= 2 && Math.abs(g.vx) < 1 && g.onGround && Math.abs(dx) < 60 && !cs) {
          em.idle = (em.idle || 0) + dt;
          if (em.idle > 4 && em.swipeCd <= 0) { em.swipe = 0.45; em.swipeCd = 9; em.idle = 0; em.batLove = 0.55; em.dir = dx >= 0 ? 1 : -1; }
        } else em.idle = 0;
        if (em.batLove > 0) { em.batLove -= dt; if (em.batLove <= 0) { heartsAt(em.x, em.y - 22, 3); sfx('purr'); } }
        let tx = g.x - g.dir * leash();
        if (bond < 3 && dx * g.dir < 0) tx = em.x; // ahead of him: they hold their ground and let him pass
        if (Math.abs(g.vx) < 1 && Math.abs(dx) < 60 && Math.abs(dx) > 14) tx = em.x; // he has stopped: they stay where they are, not shuffle round to his back
        if (!flags.crossed && tx > RX0 - 14) tx = RX0 - 14;
        // they run to catch up, faster the further behind they are; they never snap to him (only if long offscreen)
        const cap = 110 + clamp(Math.abs(dx) - 60, 0, 220) * 1.1;
        em.vx = clamp((tx - em.x) * 3, -cap, cap);
        if (Math.abs(em.vx) < 9) em.vx = 0; // either walk or stand: no drifting along in the idle pose
        // He has walked on and never looked back: they stop trailing and sit, staring at his back, until he comes to them.
        em.staring = hint.stage >= 1 && (flags.crossed || g.x < RX0 - 60) && /* at the river they come to him, whatever they feel */ Math.abs(dx) > 40 && Math.abs(dx) < 400 && em.onGround && !flags.fly;
        if (em.staring) { em.vx = 0; em.dir = dx >= 0 ? 1 : -1; }
        if (em.backoff > 0) em.vx = (dx < 0 ? 1 : -1) * 48; // shy: a few steps away from him
        if (em.joy > 0) { // joy: hop in circles round him
          em.joyHop -= dt;
          if (em.joyHop <= 0 && em.onGround) { em.vy = -175; em.joyHop = 0.36; }
          em.vx = clamp((g.x + Math.sin(em.joy * 6) * 46 - em.x) * 4, -130, 130);
          if (em.joy < 0.9 && em.joy + dt >= 0.9) heartsAt(em.x, em.y - 22, 3);
        }
        if (Math.abs(dx) > 700 && (flags.crossed || g.x < RX0)) { em.x = g.x - g.dir * 40; }
        if (g.x > 520 && !flags.fly) {
          flags.fly = true;
          fly = { on: true, x: g.x + 90, pt: 0 };
          em.state = 'play';
        }
        if (g.x > 1720 && !flags.run && !cs) { flags.run = true; startCs('boom', BOOM(), 3.6); } // the mountain blows
        if (g.vy < -100 && em.onGround) em.jumpIn = 0.12;
      } else if (em.state === 'play') {
        fly.pt += dt;
        fly.px = fly.x + 40 * Math.sin(fly.pt * 1.4);
        fly.py = GROUND - 28 + 10 * Math.sin(fly.pt * 3);
        em.vx = clamp((fly.px - em.x) * 2.5, -80, 80);
        const gap = Math.hypot(fly.px - em.x, fly.py - (em.y - 8));
        if (em.onGround && gap < 46 && Math.floor(fly.pt * 1.6) !== Math.floor((fly.pt - dt) * 1.6)) { em.vy = -170; em.pounce = true; }
        if (em.onGround) em.pounce = false;
        if (fly.pt > 5) { em.state = 'follow'; fly.on = false; em.pounce = false; }
      } else if (em.state === 'splash') {
        em.st += dt;
        const tx = RX0 + 30 + Math.sin(em.st * 1.6) * 22;
        em.vx = clamp((tx - em.x) * 2, -90, 90);
        if (em.onGround && Math.floor(em.st * 2.2) !== Math.floor((em.st - dt) * 2.2)) { em.vy = -150; this.splashAt(em.x, GROUND + 2, 6); sfx('splash'); }
        if (em.st > 4.2 || Math.abs(dx) > 110) { em.state = 'follow'; } // Oru walked on: they leave the water and follow
      } else if (em.state === 'startle') {
        em.st += dt; em.vx = 0; // frozen, staring at it
      } else if (em.state === 'run') {
        em.vx = 160;
        if (em.x > WORLD + 40) em.state = 'gone';
      }
      if (em.state === 'gone') return;
      if (Math.abs(em.vx) > 4) em.dir = em.vx > 0 ? 1 : -1;
      const before = em.x;
      if (em.jumpIn > 0) { em.jumpIn -= dt; if (em.jumpIn <= 0 && em.onGround) em.vy = -190; }
      G.phys(em, dt, solids, groundAt(em.x));
      if (Math.abs(em.vx) > 20 && em.onGround && Math.abs(em.x - before) < Math.abs(em.vx) * dt * 0.2) em.vy = -200;
    },

    // Oru's home: a stone-ringed fire and a worn hide where he starts, and its smoke far behind him for the whole
    // valley. It is the thing the light run costs him; nothing says so.
    drawHome(ctx, pal, d1, d2) {
      const W = G.world;
      const hx = HOME_X - cam;
      if (hx > -40 && hx < G.W + 40) {
        ctx.fillStyle = '#6a4a30'; ctx.fillRect(hx - 30, GROUND, 17, 2); // the hide he sleeps on
        ctx.fillStyle = '#8a6a48'; ctx.fillRect(hx - 30, GROUND, 17, 1);
        ctx.fillStyle = '#3a2a22'; ctx.fillRect(hx - 28, GROUND + 1, 2, 1); ctx.fillRect(hx - 22, GROUND, 2, 1);
        ctx.globalAlpha = 0.05 + 0.08 * homeFlare + d1 * 0.04;
        W.ellFill(ctx, hx, GROUND - 4, 26 + 16 * homeFlare, 11 + 6 * homeFlare, '#ff9a3a');
        ctx.globalAlpha = 1;
        W.fire(ctx, hx, GROUND + 2, t, 1);
        if (homeFlare > 0.05) { // fed: a burst of sparks
          for (let i = 0; i < 8; i++) {
            const age = (1 - homeFlare) * 0.9 + i * 0.012;
            ctx.globalAlpha = homeFlare;
            ctx.fillStyle = i % 2 ? '#ffe27a' : '#ff8a3a';
            ctx.fillRect(Math.round(hx + Math.sin(i * 3.1) * 12 * age), Math.round(GROUND - 20 - age * 40 * (0.6 + (i % 3) * 0.2)), 1, 1);
          }
          ctx.globalAlpha = 1;
        }
        ctx.fillStyle = '#7e7a86'; // the ring of stones
        [-10, -6, 6, 10].forEach((dx) => ctx.fillRect(hx + dx - 1, GROUND + 1, 3, 2));
        ctx.fillStyle = '#a8a4b0'; [-10, 6].forEach((dx) => ctx.fillRect(hx + dx - 1, GROUND + 1, 3, 1));
      }
      // far smoke, hanging at the edge of the world however far he walks
      if (!flags.out) W.smoke(ctx, 14 - cam * 0.012, GROUND - 32, t, { h: 64, k: 1.5, a: 0.7 * (1 - d2 * 0.7), col: d1 > 0.5 ? '#8a8294' : '#a49cac' });
    },

    // The camera rises and looks straight down: the fire in its ring of stones, Oru sitting with his back to the dark, and
    // Ember curled against his side. Everything is a baked sprite drawn at 1x (no smooth zoom, which is what made it mushy),
    // and the rise is the light slowly opening out. Dissolves in and out over the side view.
    drawOverhead(ctx) {
      if (!cs || cs.name !== 'camp' || cs.over === undefined) return;
      const a = Math.min(clamp((cs.t - cs.over) / 1.2, 0, 1), cs.overEnd === undefined ? 1 : clamp(1 - (cs.t - cs.overEnd) / 1.2, 0, 1));
      if (a <= 0) return;
      const W = G.world, T = G.spr.top, k = clamp((cs.t - cs.over) / 8, 0, 1), open = 0.9 + 0.1 * k * k * (3 - 2 * k);
      const CX = 160, CY = 92, ORU = [100, 77], EMB = [118, 104];
      const E = (x, y, rx, ry, c) => W.ellFill(ctx, CX + x, CY + y, rx, ry, c);
      const blocked = (x, y) => (x > ORU[0] - 4 && x < ORU[0] + 44 && y > ORU[1] - 3 && y < ORU[1] + 34) || (x > EMB[0] - 4 && x < EMB[0] + 34 && y > EMB[1] - 3 && y < EMB[1] + 24);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = '#080712'; ctx.fillRect(0, 0, G.W, G.H);
      ctx.fillStyle = '#10161a'; ctx.beginPath(); ctx.ellipse(CX, CY, 150 * open, 128 * open, 0, 0, 6.283); ctx.fill(); // the lit ground
      for (let i = 0; i < 150; i++) { // grass tufts and pebbles, thinning out toward the dark
        const r = 22 + Math.sqrt(hash(i * 1.7)) * 135, an = hash(i * 3.3 + 1) * 6.283;
        const x = Math.round(CX + Math.cos(an) * r), y = Math.round(CY + Math.sin(an) * r * 0.9);
        if (blocked(x, y) || r > 125 * open) continue;
        if (i % 3) ctx.drawImage(T.tufts[i % 3].r, x - 3, y - 2); else { ctx.fillStyle = '#2a2a36'; ctx.fillRect(x, y, 2, 1); }
      }
      E(0, 0, 19, 17, '#1b1a22'); for (let i = 0; i < 26; i++) { ctx.fillStyle = i % 2 ? '#34323e' : '#25232d'; ctx.fillRect(Math.round(CX + (hash(i * 5.1) - 0.5) * 36), Math.round(CY + (hash(i * 2.3) - 0.5) * 32), 1, 1); } // the ash
      [[120, 0.05], [92, 0.06], [66, 0.07], [44, 0.09], [28, 0.12]].forEach(([r, al]) => { ctx.globalAlpha = a * al; E(0, 0, r * open, r * open, '#ff9a3a'); });
      ctx.globalAlpha = a;
      for (let i = 0; i < 10; i++) ctx.drawImage(T.stones[i % 2].r, Math.round(CX + Math.cos(i * 0.628) * 16 - 4.5), Math.round(CY + Math.sin(i * 0.628) * 16 - 3.5));
      ctx.drawImage(T.logH.r, CX - 13, CY - 4); ctx.drawImage(T.logV.r, CX - 4, CY - 13);
      for (let i = 0; i < 9; i++) E(Math.cos(i * 0.7) * 7, Math.sin(i * 0.7) * 6, 1.6, 1.3, i % 2 ? '#ff8a3a' : '#ffb02a'); // coals under the flames
      [['#c02820', 8], ['#ff6a1a', 6.4], ['#ffb02a', 4.6], ['#fff0a0', 2.6]].forEach(([c, r], i) => E(Math.sin(t * 9 + i) * 0.7, Math.cos(t * 7 + i * 2) * 0.7, r * (1 + 0.09 * Math.sin(t * 11 + i)), r * (1 + 0.09 * Math.cos(t * 13 + i)), c));
      for (let i = 0; i < 12; i++) { // sparks drifting out of it
        const age = (t * 0.35 + i * 0.31) % 1, an = i * 0.7 + t * 0.2;
        ctx.globalAlpha = a * (1 - age); ctx.fillStyle = age < 0.4 ? '#ffe27a' : '#ff8a3a';
        ctx.fillRect(Math.round(CX + Math.cos(an) * (10 + age * 34)), Math.round(CY + Math.sin(an) * (10 + age * 34)), 1, 1);
      }
      ctx.globalAlpha = a;
      if (cs.lay !== undefined) { // he has lain back: the same sprite turned a quarter, clear of Ember
        ctx.save(); ctx.translate(108, 84); ctx.rotate(Math.PI / 2); ctx.drawImage(T.oru.r, -T.oru.w / 2, -T.oru.h / 2); ctx.restore();
      } else ctx.drawImage(T.oru.r, ORU[0], ORU[1]);
      ctx.drawImage(T.ember.r, EMB[0], EMB[1] + (Math.sin(t * 1.6) > 0.3 ? 1 : 0)); // Ember breathes
      const vg = ctx.createRadialGradient(CX, CY, 40, CX, CY, 210);
      vg.addColorStop(0, 'rgba(8,7,18,0)'); vg.addColorStop(1, 'rgba(8,7,18,0.92)'); // the dark closes in
      ctx.fillStyle = vg; ctx.fillRect(0, 0, G.W, G.H);
      ctx.restore();
    },

    draw(ctx) {
      const shaking = shake > 0;
      if (shaking) { ctx.save(); ctx.translate(Math.round((Math.random() - 0.5) * 5 * shake), Math.round((Math.random() - 0.5) * 5 * shake)); }
      this.drawScene(ctx);
      if (shaking) ctx.restore();
    },

    // Dead and limp: long, low, olive on the back with darker diamonds, a pale belly, a flat head to the right with a dull eye.
    // Dark-edged so it reads on the dark grass, and lit from the fire. It is never animated.
    drawSnake(ctx, x) {
      const L = 46, X = Math.round(x), Y = GROUND - 1;
      const yAt = (i) => Math.round(Math.sin(i * 0.3 + 0.6) * 1.4);
      for (let i = 0; i < L; i++) {
        const th = i < 8 ? 3 : 5, y = Y + yAt(i) - 3;
        ctx.fillStyle = '#0c100a'; ctx.fillRect(X + i, y - 1, 1, th + 2);
        ctx.fillStyle = i % 9 > 2 && i % 9 < 6 && i > 8 ? '#3a5a2a' : '#7aa24a'; ctx.fillRect(X + i, y, 1, th - 1);
        ctx.fillStyle = '#d8d2a0'; ctx.fillRect(X + i, y + th - 1, 1, 1);
      }
      const hy = Y + yAt(L - 1) - 4;
      ctx.fillStyle = '#0c100a'; ctx.fillRect(X + L, hy - 1, 7, 8);
      ctx.fillStyle = '#7aa24a'; ctx.fillRect(X + L, hy, 6, 5); ctx.fillStyle = '#d8d2a0'; ctx.fillRect(X + L, hy + 5, 6, 1);
      ctx.fillStyle = '#fff6a0'; ctx.fillRect(X + L + 2, hy + 1, 1, 1);
    },

    // The night: black but for what the fire reaches; it lifts as the dawn comes up.
    drawNight(ctx) {
      if (!cs || cs.night === undefined) return;
      const a = clamp((cs.t - cs.night) / 1.5, 0, 1) * (cs.dawn === undefined ? 1 : 1 - clamp((cs.t - cs.dawn) / 3, 0, 1)) * 0.985;
      if (a <= 0) return;
      const fx = FIRE_X - cam, fy = GROUND - 6, r = 64 + Math.sin(t * 9) * 3 + (cs.night + 8 > cs.t ? 0 : -18);
      const gr = ctx.createRadialGradient(fx, fy, 6, fx, fy, r);
      gr.addColorStop(0, 'rgba(4,3,10,0.15)'); gr.addColorStop(0.8, 'rgba(4,3,10,1)'); gr.addColorStop(1, 'rgba(4,3,10,1)');
      ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = gr; ctx.fillRect(0, 0, G.W, G.H); ctx.restore();
    },

    drawScene(ctx) {
      const d1 = clamp((g.x - 1250) / 220, 0, 1), d2 = clamp((g.x - 1560) / 220, 0, 1);
      const W = G.world;
      const pal = d2 > 0 ? W.mixPal(W.dusk, W.storm, d2) : W.mixPal(W.day, W.dusk, d1);
      W.draw(ctx, cam, pal, GROUND, { t, sun: d1 < 0.85, birds: d1 < 0.3, flowers: d1 < 0.9, erupt });
      if (d1 > 0.45) {
        for (const s of stars) {
          ctx.fillStyle = Math.sin(t * 2 + s.p) > 0 ? '#fff6dc' : '#8a80b0';
          ctx.globalAlpha = (d1 - 0.45) * 1.8 * (1 - d2);
          ctx.fillRect(Math.floor(s.x), Math.floor(s.y), 1, 1);
        }
        ctx.globalAlpha = 1;
      }
      this.drawHome(ctx, pal, d1, d2);
      W.river(ctx, RX0, RX1, cam, GROUND, t, pal);
      W.drawSolids(ctx, solids, cam, pal);
      if (FIRE_X - cam > -30 && FIRE_X - cam < G.W + 30) {
        const fx = FIRE_X - cam;
        [[74, 30], [58, 24], [42, 18], [26, 12]].forEach(([rx, ry]) => { ctx.globalAlpha = 0.03 + d1 * 0.05; W.ellFill(ctx, fx, GROUND - 6, rx, ry, '#ff9a3a'); });
        ctx.globalAlpha = 1;
        const sink = cs && cs.night !== undefined && cs.dawn === undefined ? Math.max(0.55, 1 - (cs.t - cs.night) * 0.07) : 1; // the fire burns low in the night
        W.fire(ctx, fx, GROUND + 2, t, sink);
      }

      if (flags.snake) this.drawSnake(ctx, flags.snake - cam, pal);
      if (fly.on && fly.px !== undefined) {
        ctx.fillStyle = Math.floor(t * 8) % 2 ? '#ffe36a' : '#ff9a3a';
        const x = Math.round(fly.px - cam), y = Math.round(fly.py);
        ctx.fillRect(x - 3, y - 1, 3, 3); ctx.fillRect(x + 1, y - 1, 3, 3);
        ctx.fillStyle = '#7a3a10'; ctx.fillRect(x, y, 1, 3);
      }
      if (cs && cs.meat) G.drawSpr(ctx, G.spr.food, cs.meat.x - cam, GROUND + 1, 1);

      const dark = clamp(d1 * 0.85 + d2, 0, 1);
      W.shadow(ctx, g.x - cam, g.y + 1, 11);
      if (em.state !== 'gone' && !em.carried) {
        W.shadow(ctx, em.x - cam, em.y + 1, 13);
        if (dark > 0.05) W.glow(ctx, em.x - cam, em.y - 10, 22, '#ffa030', 0.2 * dark);
        const y = em.state === 'sleep' ? em.y + 2 : em.y + 1;
        G.drawSpr(ctx, emberFrame(), em.x - cam, y, em.dir);
        if (em.state === 'sleep' && Math.floor(t * 1.5) % 2 === 0) G.fx.text(ctx, 'Z', em.x - cam + 6, em.y - 26, '#fff');
      }
      // carried: they lie across the back of his shoulders, so they are drawn first and his head and arms stay in front
      if (em.carried) G.drawSpr(ctx, emberFrame(), g.x - cam + g.dir, g.y - 9, g.dir);
      G.drawSpr(ctx, oruFrame(), g.x - cam, g.y + 1, g.dir);

      // river water in front of wading legs
      ctx.save();
      ctx.beginPath(); ctx.rect(RX0 - cam, GROUND + 4, RX1 - RX0, G.H); ctx.clip();
      ctx.globalAlpha = 0.5; ctx.fillStyle = pal.water; ctx.fillRect(0, GROUND + 4, G.W, 30);
      ctx.restore();
      ctx.fillStyle = '#e8f8ff';
      for (const s of splash) ctx.fillRect(Math.round(s.x - cam), Math.round(s.y), 2, 2);

      W.fore(ctx, cam, pal, GROUND, t);

      for (const h of hearts) {
        ctx.globalAlpha = clamp(h.life, 0, 1);
        G.drawSpr(ctx, G.spr.heart, h.x - cam, h.y, 1);
      }
      ctx.globalAlpha = 1;

      if (d2 > 0.2) W.rain(ctx, t, (d2 - 0.2) / 0.8);
      if (d1 > 0) { ctx.fillStyle = `rgba(14,10,40,${d1 * 0.22 + d2 * 0.15})`; ctx.fillRect(0, 0, G.W, G.H); }
      if (cs && cs.name === 'camp') { [[120, 56], [90, 42], [60, 30]].forEach(([rx, ry]) => { ctx.globalAlpha = 0.04; W.ellFill(ctx, FIRE_X - cam, GROUND - 8, rx, ry, '#ffb04a'); }); ctx.globalAlpha = 1; }
      if (erupt > 0) { // the sky goes red and burning ash and embers fall across everything
        ctx.fillStyle = `rgba(255,70,20,${0.1 * erupt})`; ctx.fillRect(0, 0, G.W, G.H);
        for (let i = 0; i < 46; i++) {
          const fx = (((hash(i * 3.1) * G.W - t * (8 + hash(i) * 10)) % G.W) + G.W) % G.W, fy = (hash(i + 7) * G.H + t * (26 + hash(i + 3) * 40)) % G.H;
          ctx.globalAlpha = erupt * 0.9; ctx.fillStyle = i % 3 === 0 ? '#ff9a3a' : '#9a949c';
          ctx.fillRect(Math.round(fx), Math.round(fy), i % 3 === 0 ? 1 : 2, 1);
        }
        ctx.globalAlpha = 1;
      }
      if (flash > 0) { ctx.fillStyle = `rgba(255,255,255,${flash * 0.8})`; ctx.fillRect(0, 0, G.W, G.H); }

      // diegetic hint: a small glyph over Ember when they need carrying
      if (!em.carried && !flags.crossed && g.x >= RX0 - 14 && Math.abs(g.x - em.x) < BANK_REACH && em.state === 'follow') G.nudge.mark(ctx, em.x - cam, em.y - 36, 'S', t);
      // diegetic hint, part two: a small < over Ember when he has been walking on without ever turning round to look at them
      if (hint.stage >= 2 && em.state === 'follow' && !em.carried && Math.abs(g.x - em.x) < 130) G.nudge.mark(ctx, em.x - cam, em.y - 36, '<', t);
      if (calm.stage >= 2) G.nudge.mark(ctx, g.x - cam, g.y - 50, G.trust.wayOf(g.x - em.x, Math.abs(g.x - em.x)), t);
      if (wall.stage >= 2) G.nudge.mark(ctx, g.x - cam, g.y - 50, '^', t);
      this.drawNight(ctx);
      this.drawOverhead(ctx);
      if (nameShow > 0) {
        ctx.globalAlpha = clamp(nameShow, 0, 1);
        G.fx.textC(ctx, G.opts.name, 36, '#ffb43a', G.fx.fitScale(G.opts.name, 5));
        ctx.globalAlpha = 1;
      }
      if (em.state === 'gone' && leaving > 1.5) {
        ctx.save();
        ctx.globalAlpha = clamp((leaving - 1.5) / 2, 0, 1);
        G.fx.textC(ctx, G.opts.name + '!', 64, '#fff', G.fx.fitScale(G.opts.name + '!', 4));
        ctx.restore();
      }
    },
  };

  G.scenes.valley = scene;
})();
