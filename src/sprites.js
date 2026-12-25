// Character sprites, painted from shaded primitives (see art.js) and baked once per pose.
(function () {
  const G = (window.G = window.G || {});
  const { Painter, ramp, OUTLINE } = G.art;

  // ---- palettes -----------------------------------------------------------
  const C = {
    skin: ramp('#f6bc90'), skinFar: ramp('#cc8a62'),
    hair: ramp('#2a170e', { hi: 0.4 }), beard: ramp('#c2652a', { hi: 0.3 }),
    fur: ramp('#9a3f22', { hi: 0.3 }), spot: '#4a170f', pale: ramp('#f2dfae'),
    boot: ramp('#5a3a22'), club: ramp('#b07c40'), rope: '#2a170e',
    bone: '#fffbe8', boneSh: '#d8caa0',
    cat: ramp('#ff9422', { hi: 0.45, hiTo: '#fff2a8', sh: 0.42, shTo: '#a82a0c' }),
    catFar: ramp('#dc6c1c', { hiTo: '#ffc860', sh: 0.42, shTo: '#8a2008' }),
    cream: ramp('#fff4d2', { hi: 0.2 }), rim: '#ffe48a',
    stripe: '#3a0e04', pink: '#ee5a86', eye: '#1c0c28',
  };

  // Oru's colours (?skin ?hair ?tunic). Only overridden when chosen, so the defaults stay the original pixels.
  {
    const PL = G.optsSpec.palettes, O = G.opts;
    if (O.skin !== 'light') { C.skin = ramp(PL.skin[O.skin][0]); C.skinFar = ramp(PL.skin[O.skin][1]); }
    if (O.hair !== 'dark') { C.hair = ramp(PL.hair[O.hair][0], { hi: 0.4 }); C.beard = ramp(PL.hair[O.hair][1], { hi: 0.3 }); }
    if (O.tunic !== 'rust') { C.fur = ramp(PL.tunic[O.tunic][0], { hi: 0.3 }); C.spot = PL.tunic[O.tunic][1]; }
  }

  const WRAP = ramp('#c8b080'), ROLL = ramp('#7a6a4a'), STUBBLE = '#6a4a30'; // wear (see paintOru)

  // ---- Oru ----------------------------------------------------------------
  // Pose: dy (upper body offset), hd (extra head drop), crouch (pelvis drop), sit,
  // legs [far, near] = {dx, lift, kf}, arms [far, near] = {x, y} hand offset from shoulder.
  // wear: 0 = as drawn (the default, pixel for pixel); 1..3 = how far he has walked (see G.wearOru). Never age: only the road.
  function paintOru(P, wear = 0) {
    const p = new Painter(28, 36);
    const dy = P.dy || 0, hd = P.hd || 0, cr = P.crouch || 0;
    const hipY = 26 + cr, footY = 34;
    const hy = dy + hd;
    const bd = 1.5; // the shoulder line sits this far below the chin, so he has a neck and the shoulders stay off his face

    // club slung on the back
    p.part((t) => { t.cap(6, 27 + dy, 9.5, 12 + dy, 1.7, C.club); t.ell(9.5, 10.5 + dy, 2.8, 3.1, C.club); });

    const leg = (hx, L, rp) => {
      if (P.sit) {
        p.part((t) => { t.cap(hx, hipY + 2, hx + 7, hipY + 1, 2.4, rp); t.cap(hx + 7, hipY + 1, hx + 9.5, 33, 2.1, rp); });
        p.part((t) => t.ell(hx + 11, 34, 3.4, 1.7, C.boot));
        return;
      }
      const fx = hx + L.dx, fy = footY - L.lift;
      const kx = (hx + fx) / 2 + (L.kf ?? 1.5), ky = (hipY + fy) / 2;
      p.part((t) => { t.cap(hx, hipY, kx, ky, 2.5, rp); t.cap(kx, ky, fx, fy - 2.5, 2.1, rp); });
      p.part((t) => { t.cap(fx - 0.5, fy - 3.2, fx, fy - 2, 2.3, C.pale); });
      p.part((t) => t.ell(fx + 1.6, fy - 0.2, 3.4, 1.7, C.boot));
      if (wear >= 3) p.part((t) => t.cap(fx - 0.6, fy - 1.6, fx + 0.8, fy - 1.1, 2.6, WRAP)); // boots bound up in hide
    };
    const arm = (sx, A, rp) => {
      const hx = sx + A.x, hyy = 18 + bd + dy + A.y;
      const ex = sx + A.x * 0.45, ey = 18 + bd + dy + A.y * 0.5 + 1.5;
      p.part((t) => { t.cap(sx, 18 + bd + dy, ex, ey, 2.3, rp); t.cap(ex, ey, hx, hyy, 2, rp); });
      p.part((t) => t.cap(hx - 0.3, hyy - 1.2, hx, hyy - 0.6, 2.3, C.pale));
      p.part((t) => t.ell(hx + 0.4, hyy + 0.8, 2.1, 2, rp));
    };

    if (wear >= 3) p.part((t) => { t.cap(5.5, 19.5 + dy, 12.5, 14.2 + dy, 2.5, ROLL); }); // a bedroll slung across his back
    leg(11.5, P.legs[0], C.skinFar);
    arm(11.5, P.arms[0], C.skinFar);
    leg(16.5, P.legs[1], C.skin);

    // tunic: spotted fur, cream hem and collar, dark belt with a bone buckle
    const tb = 25 + dy + cr * 0.6;
    p.part((t) => t.cap(14, 18.5 + bd + dy, 14, tb, 5.7, C.fur));
    [[11, 21], [16, 20], [13, 24], [17, 24], [10, 25]].forEach(([x, y]) => {
      p.over(x, y + dy, C.spot); p.over(x + 1, y + dy, C.spot); p.over(x, y + dy + 1, C.spot);
    });
    p.part((t) => { t.cap(9.2, tb + 1, 19, tb + 1, 1.2, C.pale); for (let x = 8; x <= 20; x += 2) t.px(x, tb + 3, C.pale.sh); });
    p.part((t) => t.cap(8.8, 23 + dy + cr * 0.3, 19.2, 23 + dy + cr * 0.3, 1, C.rope), C.rope);
    p.rect(13, 22 + dy + Math.floor(cr * 0.3), 3, 2, C.bone);
    if (wear >= 1) { // dust and a torn hem
      for (let x = 9; x <= 19; x += 2) p.over(x, tb + 2, '#8a7050');
      [[10, 29], [11, 31], [10, 33], [13, 32], [12, 30], [16, 29], [17, 31], [19, 32], [18, 33], [15, 31]].forEach(([x, y]) => p.over(x, y, '#b0a084')); // road dust to the knee
      for (let x = 9; x <= 19; x += 3) p.over(x, tb + 1, '#6a5030');
      [[12, tb + 3], [16, tb + 3]].forEach(([x, y]) => p.over(x, y, '#2a1a10'));
    }
    if (wear >= 2) { // a hide patch, stitched, and a scuffed shoulder
      p.rect(10, 23 + dy, 3, 3, '#7a6240'); p.over(11, 24 + dy, '#d8c8a0'); p.over(10, 23 + dy, '#d8c8a0'); p.over(12, 25 + dy, '#d8c8a0');
    }
    p.part((t) => t.ell(14, 16.6 + bd + dy, 6.6, 1.8, C.pale));
    [[11, 19.2], [12.4, 20.2], [14, 20.6], [15.6, 20.2], [17, 19.2]].forEach(([x, y]) => { p.px(x, y + bd + dy, C.bone); });

    // head: near-black hair, bright face, ginger beard, big readable eye
    p.part((t) => {
      t.ell(12.6, 7.6 + hy, 6.6, 6.3, C.hair);
      t.cap(8.6, 9 + hy, 7.6, 14.5 + hy, 1.7, C.hair);
      t.cap(10.6, 12 + hy, 10, 16 + hy, 1.4, C.hair);
    });
    if (wear >= 3) p.part((t) => { t.cap(9.6, 13 + hy, 8.8, 21.5 + dy, 2.3, C.hair); t.cap(11.5, 14 + hy, 11, 20.5 + dy, 1.9, C.hair); }); // hair grown past his shoulders
    p.part((t) => t.ell(16.2, 10.8 + hy, 5.9, 6.1, C.skin));
    p.part((t) => t.ell(11.8, 11 + hy, 1.5, 1.9, C.skinFar));
    p.part((t) => t.ell(14.8, 3.9 + hy, 6.7, 2.7, C.hair)); // fringe stops above the brow so the eye reads clean
    p.part((t) => t.ell(17.6, 15.4 + hy, 3.9, 2.4, C.beard));
    p.part((t) => t.ell(22.4, 10.8 + hy, 1.7, 1.6, C.skin));
    p.cap(18.2, 7.6 + hy, 23.2, 7 + hy, 0.9, C.hair.base); // brow, set apart from the hair by a row of forehead
    p.rect(19, 8.6 + hy, 3, 3, '#ffffff'); // eye: white, dark iris toward the front, one catchlight
    p.rect(20, 8.6 + hy, 2, 3, OUTLINE);
    p.px(20, 8.6 + hy, '#ffffff');
    p.px(18, 12 + hy, '#e8806a'); // cheek
    p.line(19.5, 13.2 + hy, 22, 13.2 + hy, P.mouth ? '#5a1010' : '#a04a3a');
    if (wear >= 2) [[15, 14], [16, 15], [18, 14], [19, 15], [20, 14], [21, 15], [17, 13]].forEach(([x, y]) => p.over(x, y + hy, STUBBLE)); // days of stubble
    if (wear >= 3) p.line(20.5, 9.6 + hy, 21.5, 12.6 + hy, '#d86a5a'); // a scar

    arm(16.5, P.arms[1], C.skin);
    return p.outlined(OUTLINE).bake();
  }

  // ---- Oru lying down (the night at the fire) ----------------------------------------------------------------------
  // Head to the right, toward the fire. `up`: propped on an elbow with his head raised and eyes open, as when he wakes.
  function paintOruLie(P, wear = 0) {
    const p = new Painter(44, 18);
    const GYL = 15, up = !!P.up;
    p.part((t) => t.cap(7, GYL - 1.5, 30, GYL - 1.5, 1.6, C.club));                                    // the club on the ground behind him
    p.part((t) => t.cap(4, GYL - 4, 14, GYL - 4.4, 2.3, C.skinFar));                                    // legs
    p.part((t) => t.ell(2.6, GYL - 4.2, 2, 3, C.boot));
    p.part((t) => t.cap(4.6, GYL - 7, 15, GYL - 7.4, 2.2, C.skin));
    p.part((t) => t.ell(3.2, GYL - 7.2, 2, 2.7, C.boot));
    p.part((t) => t.cap(14, GYL - 6.5, 26, GYL - 6.5, 5.2, C.fur));                                      // tunic
    [[17, GYL - 8], [21, GYL - 7], [24, GYL - 9], [19, GYL - 5]].forEach(([x, y]) => { p.over(x, y, C.spot); p.over(x + 1, y, C.spot); });
    p.part((t) => t.cap(21.5, GYL - 11, 21.5, GYL - 2, 1.1, C.rope), C.rope);                          // belt
    if (wear >= 1) for (let x = 15; x <= 25; x += 2) p.over(x, GYL - 1, '#8a7050');
    const hx = up ? 32 : 31.5, hy = up ? GYL - 14 : GYL - 7.5;
    if (up) { p.part((t) => t.cap(28, GYL - 7, 31, GYL - 3.5, 2.1, C.skin)); p.part((t) => t.ell(31.4, GYL - 2.2, 2.2, 1.6, C.skin)); } // the elbow he is up on
    p.part((t) => t.cap(26, GYL - 8, hx - 1, hy + 1, 2.8, C.skin));                                      // neck and shoulder
    p.part((t) => t.ell(hx, hy, 5.8, 5.6, C.hair));
    p.part((t) => t.ell(hx + 2.4, hy + 1, 4.4, 4.5, C.skin));
    p.part((t) => t.ell(hx + 2.8, hy + 4.2, 3.3, 2.1, C.beard));
    p.part((t) => t.ell(hx + 0.4, hy - 2.2, 5.6, 2.3, C.hair));
    if (wear >= 2) [[hx + 1, hy + 4], [hx + 3, hy + 5], [hx + 5, hy + 4]].forEach(([x, y]) => p.over(x, y, STUBBLE));
    if (up) { p.rect(hx + 3, hy - 0.4, 2, 2, '#ffffff'); p.px(hx + 4, hy, OUTLINE); } else p.line(hx + 2.4, hy + 0.2, hx + 5.4, hy + 0.2, OUTLINE); // eyes: open, or closed
    p.line(hx + 3.6, hy + 2.8, hx + 5.4, hy + 2.8, '#a04a3a');
    return p.outlined(OUTLINE).bake();
  }

  // ---- Oru from behind --------------------------------------------------------
  // For the tunnel, where the camera is behind him and he runs away from it: the back of his head, the club slung
  // across his back, shoulders and swinging arms. P: dy (bob), legs [leftLift, rightLift], arms [{dx,dy},{dx,dy}] hand offsets.
  function paintOruBack(P, wear = 0) {
    const p = new Painter(28, 36);
    const dy = P.dy || 0, lg = P.legs || [0, 0], ar = P.arms || [{ dx: 0, dy: 0 }, { dx: 0, dy: 0 }];
    const hipY = 26, footY = 34, tb = 25.5 + dy;
    const leg = (x, lift, rp) => {
      const fy = footY - lift;
      p.part((t) => t.cap(x, hipY, x, fy - 2, 2.4, rp));
      p.part((t) => t.cap(x - 0.2, fy - 3.2, x, fy - 2, 2.3, C.pale));
      p.part((t) => t.ell(x, fy - 0.2, 2.9, 1.8, C.boot));
    };
    leg(10.8, lg[0], C.skinFar); leg(17.2, lg[1], C.skin);
    // tunic: spotted fur, belt, cream hem, collar
    p.part((t) => t.cap(14, 19.5 + dy, 14, tb, 6, C.fur));
    [[10, 22], [15, 21], [12, 24], [17, 24], [18, 22], [9, 25]].forEach(([x, y]) => {
      p.over(x, y + dy, C.spot); p.over(x + 1, y + dy, C.spot); p.over(x, y + dy + 1, C.spot);
    });
    p.part((t) => { t.cap(8.6, tb + 1, 19.4, tb + 1, 1.2, C.pale); for (let x = 8; x <= 20; x += 2) t.px(x, tb + 3, C.pale.sh); });
    p.part((t) => t.cap(8.2, 23.6 + dy, 19.8, 23.6 + dy, 1, C.rope), C.rope);
    p.part((t) => t.ell(14, 19 + dy, 6.8, 1.9, C.pale));
    // arms swing at the sides
    const arm = (sx, A, rp) => {
      const hx = sx + A.dx, hy = 26.5 + dy + A.dy;
      p.part((t) => t.cap(sx, 20.4 + dy, hx, hy, 2.2, rp));
      p.part((t) => t.ell(hx, hy + 1, 2.1, 2, rp));
    };
    arm(7.6, ar[0], C.skinFar); arm(20.4, ar[1], C.skin);
    if (wear >= 3) p.part((t) => t.cap(6.5, 21 + dy, 20.5, 15.5 + dy, 2.6, ROLL)); // the bedroll across his shoulders
    if (wear >= 2) { p.rect(16, 24 + Math.round(dy), 3, 3, '#7a6240'); p.over(17, 25 + Math.round(dy), '#d8c8a0'); }
    // the club across his back, knob over the right shoulder
    p.part((t) => { t.cap(9.4, 27 + dy, 18.4, 13.6 + dy, 1.7, C.club); t.ell(19.4, 12.6 + dy, 2.8, 3.1, C.club); });
    p.rect(13, 23 + Math.round(dy), 3, 2, C.bone); // bone buckle seen through the strap
    // head from behind: hair down to the shoulders, a flash of ear each side
    p.part((t) => { t.ell(14, 8.4 + dy, 6.6, 6.6, C.hair); t.ell(14, 13.2 + dy, 5.7, 3.4, C.hair); });
    p.part((t) => t.ell(7.4, 9.8 + dy, 1.4, 1.9, C.skinFar));
    p.part((t) => t.ell(20.6, 9.8 + dy, 1.4, 1.9, C.skin));
    [[11, 5, 11, 12], [14, 4, 14, 14], [17, 5, 17, 12]].forEach(([x0, y0, x1, y1]) => p.overLine(x0, y0 + dy, x1, y1 + dy, C.hair.sh));
    return p.outlined(OUTLINE).bake();
  }
  const BACK = {
    walk0: { legs: [3, 0], arms: [{ dx: -0.5, dy: -1.5 }, { dx: 0.5, dy: 1.5 }] },
    walk1: { dy: -1 },
    walk2: { legs: [0, 3], arms: [{ dx: -0.5, dy: 1.5 }, { dx: 0.5, dy: -1.5 }] },
    walk3: { dy: -1 },
    jump: { dy: -1, legs: [3, 4], arms: [{ dx: -3.5, dy: -6 }, { dx: 3.5, dy: -6 }] },
  };
  const oruBack = {};
  for (const k in BACK) oruBack[k] = paintOruBack(BACK[k]);
  oruBack.walk = [oruBack.walk0, oruBack.walk1, oruBack.walk2, oruBack.walk3];

  const W0 = { dx: -3, lift: 0 }, W1 = { dx: 4, lift: 0 };
  const POSES = {
    idle: { legs: [{ dx: -1.5, lift: 0 }, { dx: 1.5, lift: 0 }], arms: [{ x: -1, y: 8 }, { x: 1, y: 8 }] },
    idle2: { dy: 1, legs: [{ dx: -1.5, lift: 0 }, { dx: 1.5, lift: 0 }], arms: [{ x: -1, y: 8 }, { x: 1, y: 8 }] },
    walk0: { legs: [W0, W1], arms: [{ x: 3, y: 7 }, { x: -3, y: 7 }] },
    walk1: { dy: -1, legs: [{ dx: 0, lift: 0 }, { dx: 1, lift: 4, kf: 3 }], arms: [{ x: 0, y: 8 }, { x: 0, y: 8 }] },
    walk2: { legs: [W1, W0], arms: [{ x: -3, y: 7 }, { x: 3, y: 7 }] },
    walk3: { dy: -1, legs: [{ dx: 1, lift: 4, kf: 3 }, { dx: 0, lift: 0 }], arms: [{ x: 0, y: 8 }, { x: 0, y: 8 }] },
    jump: { dy: -1, mouth: 1, legs: [{ dx: -2, lift: 3, kf: 3 }, { dx: 3, lift: 5, kf: 3 }], arms: [{ x: -5, y: 1 }, { x: 5, y: -1 }] },
    crouch: { dy: 6, hd: -1, crouch: 6, legs: [{ dx: -3, lift: 0, kf: 6 }, { dx: 4, lift: 0, kf: 6 }], arms: [{ x: 3, y: 5 }, { x: 8, y: 6 }] },
    sit: { dy: 5, crouch: 4, sit: true, legs: [{}, {}], arms: [{ x: 4, y: 6 }, { x: 6, y: 6 }] },
    slump: { dy: 2, hd: 3, legs: [{ dx: -1.5, lift: 0 }, { dx: 1.5, lift: 0 }], arms: [{ x: -1, y: 9 }, { x: 0, y: 9 }] },
    carry: { legs: [{ dx: -1.5, lift: 0 }, { dx: 1.5, lift: 0 }], arms: [{ x: 3, y: -5 }, { x: 5, y: -5 }] },
    carryWalk0: { legs: [W0, W1], arms: [{ x: 3, y: -5 }, { x: 5, y: -5 }] },
    carryWalk1: { dy: -1, legs: [{ dx: 1, lift: 4, kf: 3 }, { dx: 0, lift: 0 }], arms: [{ x: 3, y: -5 }, { x: 5, y: -5 }] },
    carryWalk2: { legs: [W1, W0], arms: [{ x: 3, y: -5 }, { x: 5, y: -5 }] },
    carryWalk3: { dy: -1, legs: [{ dx: 0, lift: 0 }, { dx: 1, lift: 4, kf: 3 }], arms: [{ x: 3, y: -5 }, { x: 5, y: -5 }] },
    point: { hd: -1, legs: [{ dx: -1.5, lift: 0 }, { dx: 1.5, lift: 0 }], arms: [{ x: -1, y: 8 }, { x: 5, y: -8 }] },
    sitPoint: { dy: 5, crouch: 4, sit: true, legs: [{}, {}], arms: [{ x: 4, y: 6 }, { x: 5, y: -8 }] },
    wave: { legs: [{ dx: -1.5, lift: 0 }, { dx: 1.5, lift: 0 }], arms: [{ x: -1, y: 8 }, { x: 6, y: -6 }], mouth: 1 },
    sitSleep: { dy: 5, hd: 3, crouch: 4, sit: true, legs: [{}, {}], arms: [{ x: 4, y: 6 }, { x: 5, y: 7 }] }, // dozing at the fire, chin down
  };
  const oru = {};
  for (const k in POSES) oru[k] = paintOru(POSES[k]);
  oru.walk = [oru.walk0, oru.walk1, oru.walk2, oru.walk3];
  oru.carryWalk = [oru.carryWalk0, oru.carryWalk1, oru.carryWalk2, oru.carryWalk3];
  const LIE = { lie: {}, liePropped: { up: true } };
  for (const k in LIE) oru[k] = paintOruLie(LIE[k]);

  // How far he has walked: 0 is as drawn; 1..3 are the road (see paintOru). Baked lazily, a pose the first time it is drawn, so four
  // looks do not cost four times the load. `G.wearOru(n)` swaps which one the scenes read.
  const lazySet = (paint, table, n, walks) => {
    const o = {};
    const def = (k, fn) => Object.defineProperty(o, k, { configurable: true, enumerable: true, get() { const v = fn(); Object.defineProperty(o, k, { value: v, enumerable: true }); return v; } });
    for (const k in table) def(k, () => paint(table[k], n));
    for (const [name, keys] of walks) def(name, () => keys.map((k) => o[k]));
    return o;
  };
  const wornOru = { 0: oru }, wornBack = { 0: oruBack };

  // ---- Ember ---------------------------------------------------------------
  const GY = 26; // ground row; paws centred at GY - 1.5
  const STAND = {
    rear: [9, GY - 10], front: [20, GY - 10], head: [26, GY - 13],
    legs: {
      fh: [9, GY - 8, 8, GY - 1.5], ff: [19, GY - 8, 20, GY - 1.5],
      nh: [11, GY - 8, 11, GY - 1.5], nf: [17, GY - 8, 17, GY - 1.5],
    },
    tail: [[4, GY - 13], [1.5, GY - 17], [1.5, GY - 21]], eyes: 'open', ears: 0, mouth: 0, bodyR: 5,
  };

  // ---- Ember's look ----------------------------------------------------------
  // The original is a saber-tooth cub. The premade looks are ordinary cats (?look=): same body and poses, a different coat,
  // no saber fangs. A look is a palette: coat ramps, stripe colour (or none), the eye's iris, optional patches, dark
  // points (Siamese) and a rim colour that lifts them off the background.
  const overEll = (p, cx, cy, rx, ry, c) => {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const nx = (x + 0.5 - cx) / rx, ny = (y + 0.5 - cy) / ry;
        if (nx * nx + ny * ny <= 1 && p.at(x, y)) p.px(x, y, c);
      }
    }
  };
  const look = (o) => {
    const K = Object.assign({ pink: C.pink, eye: C.eye, iris: '#8a4a18', stripe: null, fangs: false, patches: [], mask: null, rimAll: true }, o);
    K.legFar = K.legFar || K.catFar; K.legNear = K.legNear || K.cat; K.pawFar = K.pawFar || K.cream; K.pawNear = K.pawNear || K.cream;
    K.tailCol = K.tailCol || K.cat; K.earFar = K.earFar || K.catFar; K.earNear = K.earNear || K.cat;
    // the colours the scenes that draw Ember as a few pixels (the tuft of fur, the overhead shot) use: o base, O light, h glint, d shade, s stripe, e inner ear, g glow
    K.tuft = K.tuft || { o: K.cat.base, O: K.cat.hi, h: K.rim, d: K.cat.sh, s: K.stripe || K.cat.dk, e: K.cat.sh, g: K.rim };
    return K;
  };
  const coat = (base, o = {}) => ramp(base, Object.assign({ hi: 0.38, hiTo: '#fff4d8', sh: 0.36, shTo: '#2a1840' }, o));
  const dark = coat('#4a3228', { hi: 0.4, hiTo: '#a08070', sh: 0.4, shTo: '#140a0a' }), darkFar = coat('#3a2620', { hiTo: '#907060', shTo: '#100808' });
  const LOOKS = {
    ember: look({ cat: C.cat, catFar: C.catFar, cream: C.cream, stripe: C.stripe, rim: C.rim, fangs: true, rimAll: false, tuft: { o: '#ff9422', O: '#ffb85a', h: '#ffe48a', d: '#c8561a', s: '#3a0e04', e: '#a82a0c', g: '#ff9422' }, label: 'Ember' }),
    tabby: look({ cat: coat('#b08a56'), catFar: coat('#8c6c40'), cream: coat('#f0e4cc', { hi: 0.2 }), stripe: '#3a2818', rim: '#ffe9b0', iris: '#7aa840', label: 'Tabby' }),
    // completely black: one dark coat from nose to tail (belly and legs the same), no stripes, a cool rim so it still reads at night
    black: look({ cat: coat('#1c1a26', { hi: 0.55, hiTo: '#7a76a0', sh: 0.35, shTo: '#06050c' }), catFar: coat('#16141f', { hi: 0.55, hiTo: '#6a6690', shTo: '#04040a' }), cream: coat('#1c1a26', { hi: 0.4, hiTo: '#6a6690', sh: 0.35, shTo: '#06050c' }),
      rim: '#9aa8ff', iris: '#e8d048', pink: '#7a4458', label: 'Black' }),
    white: look({ cat: coat('#f6f2ec', { hi: 0.15, hiTo: '#ffffff', sh: 0.3, shTo: '#7a78a8' }), catFar: coat('#dcd6d0', { sh: 0.3, shTo: '#7a78a8' }), cream: coat('#ffffff', { hi: 0, sh: 0.15, shTo: '#a8a4c0' }),
      rim: '#ffffff', iris: '#5aa0e0', label: 'White' }),
    // mostly white with grey splotches
    dapple: look({ cat: coat('#f6f2ec', { hi: 0.15, hiTo: '#ffffff', sh: 0.3, shTo: '#7a78a8' }), catFar: coat('#dcd6d0', { sh: 0.3, shTo: '#7a78a8' }), cream: coat('#ffffff', { hi: 0, sh: 0.15, shTo: '#a8a4c0' }),
      patches: [{ at: 'rear', dx: 2, dy: -1.5, rx: 4.6, ry: 3.6, c: '#9a9fb0' }, { at: 'front', dx: -3.5, dy: -2, rx: 3, ry: 2.6, c: '#7e8496' },
        { at: 'head', dx: -2.5, dy: -3, rx: 3.2, ry: 2.4, c: '#9a9fb0' }, { at: 'head', dx: 3.5, dy: -3.6, rx: 1.6, ry: 1.5, c: '#7e8496' }], rim: '#ffffff', iris: '#7ab870', label: 'Dapple' }),
    grey: look({ cat: coat('#8f96a8', { hiTo: '#e8ecff' }), catFar: coat('#707688', { hiTo: '#c8d0e8' }), cream: coat('#d8dce8', { hi: 0.2 }), stripe: '#464a5c', rim: '#e4ecff', iris: '#d8c040', label: 'Grey' }),
    calico: look({ cat: coat('#f4efe6', { hi: 0.15, hiTo: '#ffffff', sh: 0.3, shTo: '#8a78a0' }), catFar: coat('#e0d8cc', { sh: 0.3, shTo: '#8a78a0' }), cream: coat('#ffffff', { hi: 0, sh: 0.15 }),
      patches: [{ at: 'rear', dx: 2, dy: -1, rx: 4.8, ry: 3.8, c: '#e8892a' }, { at: 'front', dx: -4, dy: -2, rx: 3.4, ry: 3, c: '#2a2630' },
        { at: 'head', dx: -2, dy: -3, rx: 3.4, ry: 2.6, c: '#e8892a' }, { at: 'head', dx: 3, dy: -3, rx: 1.8, ry: 1.6, c: '#2a2630' }], rim: '#fff6e0', iris: '#c8a038', label: 'Calico' }),
    siamese: look({ cat: coat('#efe0c0', { hi: 0.25, sh: 0.34, shTo: '#6a4a58' }), catFar: coat('#d8c6a2', { shTo: '#6a4a58' }), cream: coat('#f8ecd4', { hi: 0.1 }),
      legFar: darkFar, legNear: dark, pawFar: darkFar, pawNear: dark, tailCol: dark, earFar: darkFar, earNear: dark, mask: dark, rim: '#fff0d8', iris: '#5aa0e0', pink: '#8a5a5a', label: 'Siamese' }),
  };
  const LOOK = LOOKS[G.opts.look];

  function paintEmber(o, K = LOOK) {
    const P = Object.assign({}, STAND, o);
    P.legs = Object.assign({}, STAND.legs, o.legs || {});
    const p = new Painter(34, 28);
    const [rx, ry] = P.rear, [fx, fy] = P.front, [hx, hy] = P.head;

    // tail: ringed, dark tip
    const t = P.tail;
    const tip = t[t.length - 1];
    p.part((q) => {
      for (let i = 0; i < t.length - 1; i++) q.cap(t[i][0], t[i][1], t[i + 1][0], t[i + 1][1], 1.7, K.tailCol);
      q.ell(tip[0], tip[1], 1.8, 1.8, K.stripe || K.tailCol.sh);
    });
    for (let i = 0; K.stripe && i < t.length - 1; i++) {
      const mx = (t[i][0] + t[i + 1][0]) / 2, my = (t[i][1] + t[i + 1][1]) / 2;
      p.px(mx, my, K.stripe); p.px(mx + 1, my, K.stripe);
    }

    const leg = (L, rp, pawRp, claws) => {
      const [x0, y0, x1, y1] = L;
      p.part((q) => {
        q.cap(x0, y0, (x0 + x1) / 2 + 0.5, (y0 + y1) / 2, 2.1, rp);
        q.cap((x0 + x1) / 2 + 0.5, (y0 + y1) / 2, x1, y1 - 1, 1.8, rp);
      });
      p.part((q) => q.ell(x1 + 1, y1, 2.7, 1.5, pawRp));
      if (claws === 'out') { // a swipe: three claws fanned out past the paw
        [[3.6, -1.4, 6.4, -2.6], [4, 0, 7.4, 0], [3.6, 1.4, 6.4, 2.6]].forEach(([a, b, c, d]) => p.line(x1 + a, y1 + b, x1 + c, y1 + d, '#ffffff'));
      } else if (claws) { // at rest: two small white ticks just past the paw, so they are known to have them
        p.px(x1 + 4.2, y1 - 0.6, '#ffffff'); p.px(x1 + 4.2, y1 + 0.4, '#ffffff');
      }
    };
    leg(P.legs.fh, K.legFar, K.pawFar);
    leg(P.legs.ff, K.legFar, K.pawFar, P.claws || true);

    // far ear then body
    p.part((q) => q.tri(hx + 1.5, hy - 5, hx + 4, hy - 11, hx + 5, hy - 4.5, K.earFar));
    p.part((q) => {
      q.cap(rx, ry, fx, fy, P.bodyR, K.cat);
      q.ell(rx + 0.8, ry - 0.3, P.bodyR + 0.3, P.bodyR + 0.3, K.cat);
    });
    // cream belly (only where fur exists)
    const bx = (rx + fx) / 2, by = Math.max(ry, fy) + P.bodyR - 2.5;
    for (let y = Math.floor(by - 3); y <= by + 3; y++) {
      for (let x = Math.floor(bx - 7); x <= bx + 7; x++) {
        const nx = (x - bx) / 7, ny = (y - by) / 3;
        if (nx * nx + ny * ny < 1 && p.at(x, y)) p.px(x, y, (x + y) & 1 && ny < -0.4 ? K.cat.base : K.cream.base);
      }
    }
    // tiger stripes
    const n = 4, sx0 = Math.min(rx, fx) + 1;
    for (let i = 0; K.stripe && i < n; i++) {
      const x = sx0 + i * ((Math.abs(fx - rx) + 1) / n) + 1;
      const ytop = Math.min(ry, fy) - P.bodyR + 0.5, h = 5.5 - (i % 2);
      p.overLine(x, ytop, x + 1, ytop + h, K.stripe);
      p.overLine(x + 1, ytop, x + 1.6, ytop + h - 1, K.stripe);
    }

    leg(P.legs.nh, K.legNear, K.pawNear);
    leg(P.legs.nf, K.legNear, K.pawNear, P.claws || true);

    // head
    p.part((q) => {
      q.ell(hx, hy, 5.9, 5.3, K.cat);
      q.tri(hx - 5, hy - 2, hx - 3.5, hy + 3.5, hx - 0.5, hy + 4.5, K.cat); // cheek fluff
    });
    // near ear, inner pink
    const ed = P.ears ? 3 : 0;
    p.part((q) => q.tri(hx - 4, hy - 4, hx - 3 + ed, hy - 11 + ed * 2, hx + 0.5, hy - 5, K.earNear));
    p.tri(hx - 3, hy - 5, hx - 2.5 + ed, hy - 8.8 + ed * 2, hx - 0.8, hy - 5.3, K.pink);
    p.px(hx - 3 + ed, hy - 10 + ed * 2, null); p.px(hx - 2 + ed, hy - 10 + ed * 2, null); // torn ear: a notch out of the tip
    // coat patches (calico), laid over the fur that is already there
    const anchor = { rear: [rx, ry], front: [fx, fy], head: [hx, hy] };
    K.patches.forEach((q) => overEll(p, anchor[q.at][0] + q.dx, anchor[q.at][1] + q.dy, q.rx, q.ry, q.c));
    // forehead stripes
    if (K.stripe) {
      p.overLine(hx - 1, hy - 5, hx - 1, hy - 2.5, K.stripe);
      p.overLine(hx + 1.5, hy - 5, hx + 1.5, hy - 3, K.stripe);
      p.overLine(hx - 3, hy - 4, hx - 3, hy - 2, K.stripe);
      p.overLine(hx - 5, hy - 0.5, hx - 3.2, hy + 0.5, K.stripe);
    }
    // muzzle, nose, mouth, saber fangs
    p.part((q) => q.ell(hx + 3.6, hy + 1.7, 3.1, 2.4, K.cream));
    if (K.mask) overEll(p, hx + 3.4, hy + 1.2, 4.6, 3.8, K.mask.base); // darker face (Siamese)
    p.rect(hx + 5.5, hy + 0.2, 2, 1, K.pink);
    p.px(hx + 5.5, hy + 0.2, '#ff9ab4');
    p.line(hx + 4, hy + 2.7, hx + 6, hy + 2.7, '#7a3a30');
    if (P.mouth) p.rect(hx + 3.5, hy + 3, 3, 1, '#7a2030');
    if (K.fangs) { p.rect(hx + 5, hy + 3, 1, 3, '#ffffff'); p.px(hx + 5, hy + 5, '#d8cfc0'); p.rect(hx + 2.5, hy + 3, 1, 2, '#ffffff'); } // saber fangs: Ember only
    // eye
    const ex = hx + 1.5, ey = hy - 2;
    if (P.eyes === 'closed') p.line(ex, ey + 1, ex + 2, ey + 1, K.eye);
    else if (P.eyes === 'happy') { p.px(ex, ey + 1, K.eye); p.px(ex + 1, ey, K.eye); p.px(ex + 2, ey + 1, K.eye); }
    else if (P.eyes !== 'none') {
      p.rect(ex, ey, 3, 4, K.eye);
      p.rect(ex + 1, ey + 1, 1, 2, K.iris);
      p.px(ex, ey, '#ffffff'); p.px(ex + 1, ey + 3, '#ffd89a');
    }
    // whiskers
    p.px(hx + 8, hy + 1, '#fff1cf'); p.px(hx + 8, hy + 3, '#fff1cf');

    p.rimLight(K.rim, K.rimAll ? [K.cat.base, K.cat.hi, K.cat.sh, K.legNear.base, K.cream.base] : [K.cat.base, K.cat.hi, K.cat.sh]);
    return p.outlined(OUTLINE).bake(2);
  }

  const lg = (fh, ff, nh, nf) => ({ fh, ff, nh, nf });
  const EP = {
    idle: {},
    idle2: { head: [26, GY - 12.3], tail: [[4, GY - 13], [1, GY - 16], [2.5, GY - 20]] },
    walk0: { legs: lg([9, GY - 8, 6, GY - 1.5], [19, GY - 8, 22, GY - 1.5], [11, GY - 8, 12, GY - 4], [17, GY - 8, 15, GY - 4]) },
    walk1: { legs: lg([9, GY - 8, 9, GY - 1.5], [19, GY - 8, 19, GY - 1.5], [11, GY - 8, 11, GY - 1.5], [17, GY - 8, 17, GY - 1.5]) },
    walk2: { legs: lg([9, GY - 8, 12, GY - 4], [19, GY - 8, 15, GY - 4], [11, GY - 8, 8, GY - 1.5], [17, GY - 8, 21, GY - 1.5]) },
    walk3: { legs: lg([9, GY - 8, 10, GY - 1.5], [19, GY - 8, 18, GY - 1.5], [11, GY - 8, 10, GY - 1.5], [17, GY - 8, 18, GY - 1.5]) },
    // a crouched gait (shy, stalking, creeping): the body stays low and the legs step, so a crouch can travel without sliding
    sneak0: { rear: [9, GY - 7], front: [18, GY - 8], head: [24, GY - 9.5], bodyR: 4.4, ears: 1, tail: [[4, GY - 7], [2, GY - 4], [5, GY - 1.5]],
      legs: lg([10, GY - 6, 7, GY - 1.5], [18, GY - 7, 21, GY - 1.5], [12, GY - 6, 13, GY - 3.5], [16, GY - 7, 15, GY - 3.5]) },
    sneak1: { rear: [9, GY - 7.4], front: [18, GY - 8.4], head: [24, GY - 9.9], bodyR: 4.4, ears: 1, tail: [[4, GY - 7], [1.5, GY - 4.5], [4, GY - 1.5]],
      legs: lg([10, GY - 6, 10, GY - 1.5], [18, GY - 7, 18, GY - 1.5], [12, GY - 6, 12, GY - 1.5], [16, GY - 7, 16, GY - 1.5]) },
    sneak2: { rear: [9, GY - 7], front: [18, GY - 8], head: [24, GY - 9.5], bodyR: 4.4, ears: 1, tail: [[4, GY - 7], [2, GY - 4], [6, GY - 2]],
      legs: lg([10, GY - 6, 13, GY - 3.5], [18, GY - 7, 15, GY - 3.5], [12, GY - 6, 9, GY - 1.5], [16, GY - 7, 20, GY - 1.5]) },
    sneak3: { rear: [9, GY - 7.4], front: [18, GY - 8.4], head: [24, GY - 9.9], bodyR: 4.4, ears: 1, tail: [[4, GY - 7], [2.5, GY - 4], [5, GY - 1.5]],
      legs: lg([10, GY - 6, 11, GY - 1.5], [18, GY - 7, 17, GY - 1.5], [12, GY - 6, 11, GY - 1.5], [16, GY - 7, 17, GY - 1.5]) },
    sleep: {
      rear: [8, GY - 6], front: [19, GY - 6], head: [25, GY - 5.5], bodyR: 5.3, eyes: 'closed', ears: 1,
      legs: lg([9, GY - 5, 10, GY - 1.5], [19, GY - 5, 21, GY - 1.5], [11, GY - 5, 12, GY - 1.5], [17, GY - 5, 18, GY - 1.5]),
      tail: [[4, GY - 4], [6, GY - 1.2], [14, GY - 1.2]],
    },
    sleep2: {
      rear: [8, GY - 6.6], front: [19, GY - 6.6], head: [25, GY - 5.5], bodyR: 5.6, eyes: 'closed', ears: 1,
      legs: lg([9, GY - 5, 10, GY - 1.5], [19, GY - 5, 21, GY - 1.5], [11, GY - 5, 12, GY - 1.5], [17, GY - 5, 18, GY - 1.5]),
      tail: [[4, GY - 4], [6, GY - 1.2], [14, GY - 1.2]],
    },
    sit: {
      rear: [9, GY - 6], front: [16, GY - 12], head: [21, GY - 16], bodyR: 5, mouth: 0,
      legs: lg([10, GY - 5, 8, GY - 1.5], [16, GY - 9, 18, GY - 1.5], [12, GY - 5, 12, GY - 1.5], [15, GY - 9, 15, GY - 1.5]),
      tail: [[5, GY - 5], [2.5, GY - 3], [6, GY - 1.2]],
    },
    // keeping watch: upright and rigid on the dark side of the fire, ears back, claws out, not curled up and not looking at him
    guard: {
      rear: [9, GY - 6], front: [16, GY - 12], head: [21, GY - 16.5], bodyR: 5, ears: 1, mouth: 0, claws: 'out',
      legs: lg([10, GY - 5, 8, GY - 1.5], [16, GY - 9, 18, GY - 1.5], [12, GY - 5, 12, GY - 1.5], [15, GY - 9, 15, GY - 1.5]),
      tail: [[5, GY - 5], [3, GY - 3], [7, GY - 1.2]],
    },
    sadSit: {
      rear: [9, GY - 6], front: [16, GY - 11], head: [21, GY - 13.5], bodyR: 4.2, eyes: 'closed', ears: 1,
      legs: lg([10, GY - 5, 8, GY - 1.5], [16, GY - 9, 18, GY - 1.5], [12, GY - 5, 12, GY - 1.5], [15, GY - 9, 15, GY - 1.5]),
      tail: [[5, GY - 5], [2.5, GY - 3], [6, GY - 1.2]],
    },
    // lying across Oru's shoulders: body level, legs and tail hanging, head resting forward
    drape: {
      rear: [8, GY - 12], front: [20, GY - 12], head: [27, GY - 9], bodyR: 4.6, eyes: 'closed', ears: 1,
      legs: lg([9, GY - 10, 8, GY - 4], [19, GY - 10, 21, GY - 4], [11, GY - 10, 11, GY - 3.5], [17, GY - 10, 18, GY - 3.5]),
      tail: [[4, GY - 12], [1.5, GY - 8], [2.5, GY - 4]],
    },
    // before they trust him: low and tight against the ground, ears flat, thin, eyes on him
    wary: {
      rear: [9, GY - 6], front: [17, GY - 7.5], head: [23, GY - 8.5], bodyR: 4.2, ears: 1, mouth: 0,
      legs: lg([10, GY - 5, 9, GY - 1.5], [17, GY - 6, 19, GY - 1.5], [12, GY - 5, 12, GY - 1.5], [15, GY - 6, 16, GY - 1.5]),
      tail: [[4, GY - 6], [2, GY - 3], [6, GY - 1.2]],
    },
    // a swat at him: the near front paw thrown forward with the claws out, ears back, mouth open
    swipe: {
      rear: [9, GY - 8], front: [18, GY - 9], head: [25, GY - 11], bodyR: 4.4, ears: 1, mouth: 1, claws: 'out',
      legs: lg([10, GY - 7, 9, GY - 1.5], [19, GY - 8, 21, GY - 1.5], [12, GY - 7, 12, GY - 1.5], [17, GY - 9, 26, GY - 13]),
      tail: [[4, GY - 8], [1, GY - 12], [3, GY - 16]],
    },
    // bolting away: stretched low
    flinch: {
      rear: [6, GY - 7], front: [18, GY - 5.5], head: [25, GY - 5], bodyR: 4.2, ears: 1, mouth: 1,
      legs: lg([7, GY - 6, 3, GY - 1.5], [18, GY - 5, 24, GY - 1.5], [9, GY - 6, 6, GY - 3], [16, GY - 5, 22, GY - 3]),
      tail: [[3, GY - 7], [0.5, GY - 6], [0.5, GY - 3]],
    },
    happy: { eyes: 'happy', mouth: 1, head: [26, GY - 13.5], tail: [[4, GY - 13], [1, GY - 18], [3, GY - 22]] },
    pounce: {
      rear: [7, GY - 14], front: [19, GY - 7], head: [26, GY - 7], bodyR: 4.6, mouth: 1,
      legs: lg([8, GY - 12, 5, GY - 2], [20, GY - 6, 28, GY - 1.5], [10, GY - 12, 8, GY - 1.5], [18, GY - 6, 26, GY - 3]),
      tail: [[3, GY - 15], [0.5, GY - 19], [2.5, GY - 23]],
    },
    hop: {
      rear: [9, GY - 12], front: [20, GY - 13], head: [26, GY - 16], mouth: 1,
      legs: lg([9, GY - 10, 5, GY - 6], [19, GY - 10, 24, GY - 6], [11, GY - 10, 8, GY - 5], [17, GY - 10, 22, GY - 5]),
      tail: [[4, GY - 15], [1, GY - 18], [1.5, GY - 22]],
    },
  };
  const ember = {};
  for (const k in EP) ember[k] = paintEmber(EP[k]);
  ember.walk = [ember.walk0, ember.walk1, ember.walk2, ember.walk3];
  ember.sneak = [ember.sneak0, ember.sneak1, ember.sneak2, ember.sneak3];
  const lookThumbs = {}; // every look's idle pose, for the setup wizard
  for (const k in LOOKS) lookThumbs[k] = paintEmber(EP.idle, LOOKS[k]);
  const emberBare = { idle: paintEmber(Object.assign({}, EP.idle, { eyes: 'none' })), idle2: paintEmber(Object.assign({}, EP.idle2, { eyes: 'none' })) };

  // ---- from above (the campfire shot) ----------------------------------------
  // Painted like every other sprite (shaded parts, rimmed, outlined) and drawn at 1x, so the overhead shot is as crisp as the side view.
  function paintTopOru() {
    const p = new Painter(40, 30);
    p.part((t) => { t.cap(6, 25, 12, 5, 1.7, C.club); t.ell(12.6, 4.2, 2.7, 3, C.club); }); // the club across his back
    p.part((t) => t.ell(14, 15, 7.6, 10.2, C.fur));                                            // shoulders and tunic
    [[9, 9], [14, 8], [11, 13], [10, 18], [14, 21], [12, 23]].forEach(([x, y]) => { p.over(x, y, C.spot); p.over(x + 1, y, C.spot); p.over(x, y + 1, C.spot); });
    p.part((t) => t.cap(18.4, 6.4, 18.4, 23.6, 1, C.rope), C.rope);                           // belt cord
    // crossed legs: knees out to the sides, shins coming in to cross in front of him
    p.part((t) => t.cap(17, 5.2, 28.4, 13.2, 2.5, C.skinFar)); p.part((t) => t.cap(25.4, 11.5, 28.4, 13.2, 2.7, C.pale)); p.part((t) => t.ell(30.6, 13.8, 3, 2.3, C.boot));
    p.part((t) => t.cap(17, 24.8, 28.4, 16.8, 2.5, C.skin)); p.part((t) => t.cap(25.4, 18.5, 28.4, 16.8, 2.7, C.pale)); p.part((t) => t.ell(30.6, 16.2, 3, 2.3, C.boot));
    p.part((t) => t.cap(12.5, 6.2, 19.6, 5.6, 2.2, C.skin)); p.part((t) => t.ell(21.4, 5.6, 1.9, 1.7, C.skin));      // arms resting on his knees
    p.part((t) => t.cap(12.5, 23.8, 19.6, 24.4, 2.2, C.skinFar)); p.part((t) => t.ell(21.4, 24.4, 1.9, 1.7, C.skinFar));
    p.part((t) => t.ell(16.6, 15, 2.8, 6.4, C.pale));                                          // fur collar
    p.part((t) => t.ell(15.4, 15, 5, 5.5, C.hair));                                           // the top of his head
    [[10.6, 11], [10.6, 15], [10.8, 19.4], [13.5, 10.4], [13.5, 19.6]].forEach(([x, y]) => p.overLine(14, 15, x, y, C.hair.sh));
    p.part((t) => t.ell(14.6, 9.9, 1.2, 1.4, C.skinFar)); p.part((t) => t.ell(14.6, 20.1, 1.2, 1.4, C.skin)); // his ears
    p.part((t) => t.ell(19.4, 15, 2.2, 3.1, C.skin)); p.part((t) => t.ell(19.6, 18, 2.1, 1.9, C.beard)); p.px(21.2, 15, C.skin.sh); // face, beard
    p.line(18.2, 12.8, 20.2, 12.8, C.hair.base);                                              // brow
    return p.outlined(OUTLINE).bake();
  }

  // From above and on his feet, facing right. step: which foot is forward, -1..1. Painted on first use, by chapter 2's ending only.
  function paintTopWalk(step) {
    const p = new Painter(28, 28), c = 14;
    p.part((t) => t.ell(c + step * 5, c - 4, 3, 1.9, C.boot)); p.part((t) => t.ell(c - step * 5, c + 4, 3, 1.9, C.boot));
    p.part((t) => { t.cap(c - 7, c + 7, c - 2, c - 8, 1.5, C.club); t.ell(c - 1.6, c - 8.6, 2.4, 2.4, C.club); });
    p.part((t) => t.cap(c, c - 7, c - step * 4 + 2, c - 8, 2, C.skin)); p.part((t) => t.cap(c, c + 7, c + step * 4 + 2, c + 8, 2, C.skinFar));
    p.part((t) => t.ell(c - 1, c, 4.8, 8, C.fur));
    [[c - 3, c - 5], [c - 1, c + 5], [c - 4, c + 2]].forEach(([x, y]) => { p.over(x, y, C.spot); p.over(x + 1, y, C.spot); });
    p.part((t) => t.ell(c + 5, c, 2.4, 3, C.beard)); p.part((t) => t.ell(c + 3.6, c, 2.8, 3.2, C.skin));
    p.part((t) => t.ell(c + 0.6, c, 4.9, 5.3, C.hair));
    [[c - 3, c - 3], [c - 3.4, c], [c - 3, c + 3]].forEach(([x, y]) => p.overLine(c + 1, c, x, y, C.hair.sh));
    return p.outlined(OUTLINE).bake();
  }
  let topWalk;
  const getTopWalk = () => topWalk || (topWalk = [1, 0, -1, 0].map(paintTopWalk));

  function paintTopEmber(K) {
    const p = new Painter(30, 20);
    p.part((t) => { t.cap(5, 14.5, 3.6, 8.4, 1.7, K.tailCol); t.cap(3.6, 8.4, 9, 4, 1.7, K.tailCol); t.ell(10.6, 3.6, 1.8, 1.8, K.stripe || K.tailCol.sh); }); // tail curled round the back
    p.part((t) => { t.ell(12, 11.6, 8.4, 5.8, K.cat); t.ell(8, 12.2, 5, 4.9, K.cat); });     // the curled body
    p.part((t) => t.ell(8.6, 14, 3.2, 2.2, K.legNear));                                      // haunch
    if (K.stripe) [8, 11, 14, 17].forEach((x, i) => p.overLine(x, 7 + (i % 2), x + 0.8, 12.6 - (i % 2), K.stripe));
    K.patches.forEach((q, i) => i < 2 && overEll(p, i ? 15 : 10, i ? 12.5 : 10, i ? 2.8 : 3.8, i ? 2.4 : 3, q.c));
    p.part((t) => t.ell(20.2, 15.9, 3, 1.8, K.pawNear)); p.px(23.1, 15.2, '#ffffff'); p.px(23.1, 16.2, '#ffffff'); // paws tucked under the chin, claws just showing
    p.part((t) => t.ell(21, 9.4, 4.3, 4, K.cat));                                            // head, resting on them
    p.part((t) => t.tri(18, 6.6, 18.6, 2.4, 21.2, 6, K.earNear)); p.part((t) => t.tri(21, 5.8, 23.6, 2.4, 24.2, 7, K.earFar));
    p.tri(18.9, 6, 19, 3.6, 20.6, 5.7, K.pink);
    p.part((t) => t.ell(24.4, 10.3, 2.5, 2.1, K.cream));
    if (K.mask) overEll(p, 23.2, 10, 3.2, 2.7, K.mask.base);
    if (K.stripe) { p.overLine(20, 6, 20, 8, K.stripe); p.overLine(22, 6.4, 22, 8, K.stripe); }
    p.px(26.3, 10, K.pink); p.line(21.8, 8.2, 23.4, 8.2, K.eye);                             // nose, closed eye
    p.px(27, 9.2, '#fff1cf'); p.px(27, 11.2, '#fff1cf');                                     // whiskers
    return p.outlined(OUTLINE).bake();
  }

  const topStone = (c) => { const p = new Painter(9, 7); p.ell(4.5, 3.5, 3.8, 2.8, ramp(c)); p.px(3, 2, '#e4e0ee'); p.px(4, 2, '#e4e0ee'); return p.outlined(OUTLINE).bake(); };
  const topLog = (horizontal) => {
    const p = horizontal ? new Painter(26, 8) : new Painter(8, 26), b = ramp('#6e4224', { hi: 0.4, hiTo: '#c89860' });
    if (horizontal) { p.cap(2.5, 4, 23.5, 4, 3, b); p.ell(2.5, 4, 2.6, 2.9, ramp('#c89860')); [[8, 2], [14, 5], [19, 2.4]].forEach(([x, y]) => p.over(x, y, '#2a160c')); }
    else { p.cap(4, 2.5, 4, 23.5, 3, b); p.ell(4, 2.5, 2.9, 2.6, ramp('#c89860')); [[2, 8], [5, 14], [2.4, 19]].forEach(([x, y]) => p.over(x, y, '#2a160c')); }
    return p.outlined(OUTLINE).bake();
  };
  const topTuft = (n) => {
    const p = new Painter(7, 6);
    [['#2c5a34', 1, 5, 0, 1], ['#3d7a42', 3, 5, 3, 0], ['#2c5a34', 5, 5, 6, 1], ['#4f9650', 2, 5, 2, 2]].slice(0, 3 + (n % 2)).forEach(([c, x0, y0, x1, y1]) => p.line(x0, y0, x1, y1, c));
    return p.bake();
  };
  const top = { oru: paintTopOru(), ember: paintTopEmber(LOOK), stones: [topStone('#8c889a'), topStone('#6e6a7c')], logH: topLog(true), logV: topLog(false), tufts: [0, 1, 2].map(topTuft) };

  // ---- small props ----------------------------------------------------------
  const heart = (() => {
    const p = new Painter(9, 8);
    const rows = ['.rr...rr.', 'rRRr.rRRr', 'rRRRrRRRr', 'rRRRRRRRr', '.rRRRRRr.', '..rRRRr..', '...rRr...', '....r....'];
    const m = { r: '#c8284e', R: '#ff6a8c' };
    rows.forEach((row, y) => [...row].forEach((ch, x) => m[ch] && p.px(x, y, m[ch])));
    return p.outlined(OUTLINE).bake();
  })();

  // The food in the feeding scene; ?meat= picks one. All 12x8 so the scene lays them out the same way.
  const FOODS = {
    meat() {
      const p = new Painter(12, 8);
      p.ell(5, 4, 4.5, 3, ramp('#c83c3c'));
      p.px(3, 3, '#ffb0a0'); p.px(4, 3, '#ffb0a0');
      p.cap(8, 4, 11, 4, 1, C.bone); p.px(11, 3, C.bone); p.px(11, 5, C.bone);
      return p;
    },
    fish() {
      const p = new Painter(12, 8), body = ramp('#7ea6c8');
      p.ell(5, 4, 4.8, 2.6, body);
      p.tri(8, 4, 12, 0.5, 12, 7.5, ramp('#5a86b0'));
      p.px(2, 3, '#ffffff'); p.px(2, 4, OUTLINE); // eye
      p.line(4, 5, 7, 5, '#dce8f0'); // pale belly
      return p;
    },
    berries() {
      const p = new Painter(12, 8);
      [[3.5, 5, '#b02a58'], [7.5, 5, '#c8386a'], [5.5, 2.8, '#d84a7c']].forEach(([x, y, c]) => {
        p.ell(x, y, 2.4, 2.4, ramp(c));
        p.px(x - 1, y - 1, '#ffc0d4');
      });
      p.tri(5, 0, 8, 1, 6, 2, ramp('#3f8a3a')); // leaf
      return p;
    },
    egg() {
      const p = new Painter(12, 8);
      p.ell(5.5, 4, 4.6, 3.2, ramp('#f2e8d0'));
      [[3, 3], [7, 2], [8, 5], [4, 5]].forEach(([x, y]) => p.over(x, y, '#b89a6a'));
      return p;
    },
  };
  const foods = {};
  for (const k in FOODS) foods[k] = FOODS[k]().outlined(OUTLINE).bake(); // all four, so setup.html can show them
  const food = foods[G.opts.meat];

  G.spr = { top, getTopWalk, oru, oruBack, looks: lookThumbs, look: LOOK, ember, emberBare, heart, food, foods, meat: food };
  G.spr.cub = ember; // legacy alias
  const POSES_ALL = Object.assign({}, POSES, LIE), paintAny = (P, n) => (P.up !== undefined || P === LIE.lie ? paintOruLie(P, n) : paintOru(P, n));
  G.spr.oruAt = (n) => wornOru[n] || (wornOru[n] = lazySet(paintAny, POSES_ALL, n, [['walk', ['walk0', 'walk1', 'walk2', 'walk3']], ['carryWalk', ['carryWalk0', 'carryWalk1', 'carryWalk2', 'carryWalk3']]]));
  G.spr.oruBackAt = (n) => wornBack[n] || (wornBack[n] = lazySet(paintOruBack, BACK, n, [['walk', ['walk0', 'walk1', 'walk2', 'walk3']]]));
  G.wearOru = (n) => { G.spr.oru = G.spr.oruAt(n); G.spr.oruBack = G.spr.oruBackAt(n); };

  // draw(ctx, sprite, x, y, dir, scale): x = centre, y = ground contact.
  G.drawSpr = (ctx, s, x, y, dir = 1, sc = 1) => {
    const img = dir >= 0 ? s.r : s.l;
    ctx.drawImage(img, Math.round(x - (s.w * sc) / 2), Math.round(y - (s.h - s.foot) * sc), s.w * sc, s.h * sc);
  };
})();
