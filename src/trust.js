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

  // Out of the dark and into the light: a step or two, then a long look, then a few more. `cyc` is a clock that only runs
  // while they are creeping; they move for the first 0.7s of every 2.2s.
  const striding = (cyc) => cyc % 2.2 < 0.7;

  G.trust = { step, striding, clamp, DEFAULTS };
})();
