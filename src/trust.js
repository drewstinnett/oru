// How a shy creature decides whether to trust someone. Shared by Ember in the valley (chapter 1) and by the people Oru meets
// in chapter 2, where the roles are turned round: the same patience the player learned from Ember is now asked of them again.
//
// The model is deliberately small. Anything that reads as a threat (walking at them, jumping) sends them back and resets the calm;
// standing still at a distance builds it. Nothing on screen says so: only their posture changes.
(function () {
  const G = (window.G = window.G || {});
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // The numbers are Ember's, unchanged: spooked inside `near` while he moves, warming between `min` and `far`, cooling otherwise.
  const DEFAULTS = { near: 105, far: 120, min: 14, rate: 2.2, decay: 0.5 };

  // Advance `a.trust` (0..1) by one frame. d: distance to him, moving: is he moving or in the air.
  // Returns 'spooked' (calm reset, the caller should back away), 'warming' or 'cooling'.
  function step(a, dt, d, moving, o) {
    const K = o ? Object.assign({}, DEFAULTS, o) : DEFAULTS;
    if (d < K.near && moving) { a.trust = 0; return 'spooked'; }
    if (d > K.min && d < K.far) { a.trust = Math.min(1, a.trust + dt / K.rate); return 'warming'; }
    a.trust = Math.max(0, a.trust - dt * K.decay);
    return 'cooling';
  }

  // Standing still near someone shy, he lowers himself without being asked: it is the answer, and he acts it out every time.
  const lowers = (g, d) => g.onGround && Math.abs(g.vx) < 1 && d < DEFAULTS.far && (g.stillT || 0) > 0.35;
  // Getting nowhere with them: frightening them, or standing where it does no good. how: what step() said. null: on the move, which is
  // neither here nor there. wayOf() is the mark to show for it.
  const lost = (how, moving, d) => how === 'spooked' || (how === 'cooling' ? (!moving || d < 190 ? true : null) : moving ? null : false); // chasing them counts
  const wayOf = (dx, d) => (d < DEFAULTS.far ? '...' : dx < 0 ? '>' : '<'); // dx: from them to him

  // Out of the dark and into the light: a step or two, then a long look, then a few more. `cyc` is a clock that only runs
  // while they are creeping; they move for the first 0.7s of every 2.2s.
  const striding = (cyc) => cyc % 2.2 < 0.7;

  // A player who never turns round to look at them never finds the best part of the bond. After a while of walking together with no
  // look yet, they stop trailing and sit, staring at his back (stage 1); after a while more, a small `<` shows over them (stage 2).
  // It is switched off for good by the first look that lands. Times are in seconds of walking, and are tunable for tests.
  const HINT = { stare: 40, glyph: 20 };
  function lookHint() {
    const h = { t: 0, done: false, stage: 0 };
    h.tick = (dt, active, moving) => {
      if (h.done || !active || !moving) return;
      h.t += dt;
      h.stage = h.t >= HINT.stare + HINT.glyph ? 2 : h.t >= HINT.stare ? 1 : 0;
    };
    h.landed = () => { h.done = true; h.stage = 0; };
    return h;
  }

  G.trust = { step, lowers, lost, wayOf, striding, clamp, DEFAULTS, lookHint, HINT };
})();
