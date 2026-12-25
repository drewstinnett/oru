// Nobody is ever stuck without being shown the way out. Anything that can stop the story has one of these: first the world acts the answer
// out (stage 1), and then, if that was not enough, a small mark of the key itself appears near the thing (stage 2). Never a word.
// The clock runs only while the player is getting nowhere. See the table in docs/NARRATIVE.md; capture/hint-check.js holds it to be true.
(function () {
  const G = (window.G = window.G || {});

  // show, mark: seconds of getting nowhere before each stage. Call tick every frame; `stuck` is whether this frame got them nowhere.
  // Getting somewhere (false) puts the mark away at once and lets the clock run back down; neither one nor the other (null) leaves the
  // clock where it is; landed() is for good.
  function make(show = 5, mark = 10) {
    const n = { t: 0, stage: 0, done: false };
    n.tick = (dt, stuck) => {
      if (n.done) return 0;
      n.t = stuck ? n.t + dt : stuck === null ? n.t : Math.max(0, n.t - dt * 2);
      return (n.stage = !stuck ? 0 : n.t >= mark ? 2 : n.t >= show ? 1 : 0);
    };
    n.landed = () => { n.done = true; n.stage = 0; };
    return n;
  }

  // Something in the road: walking into its side and not getting past it. The first sign is his looking up over it.
  function wall(show = 1.2, mark = 3) {
    const n = make(show, mark), tick = n.tick;
    n.tick = (dt, g, solids, move) => tick(dt, move === null ? null : !!move && g.onGround && solids.some((s) => g.y > s.y + 7 && Math.abs((move > 0 ? s.x - 4 : s.x + s.w + 4) - g.x) < 0.8));
    return n;
  }

  // The mark: a key, drawn small and flashing, x its middle and y its top. '...' is the one that is not a key: do nothing, wait.
  // Where there are buttons on the screen instead of keys, it shows what is written on the button.
  const DOWN = ['.....', '..#..', '..#..', '#.#.#', '.###.', '..#..'];
  let pad = null;
  const touch = () => { if (pad === null) { const p = document.getElementById('pad'); pad = !!p && getComputedStyle(p).display !== 'none'; } return pad; };
  function mark(ctx, x, y, ch, t, asIs) {
    if (t !== undefined && Math.floor(t * 2.5) % 3 === 0) return;
    if (!asIs && touch()) ch = { S: 'B', '^': 'A' }[ch] || ch;
    x = Math.round(x); y = Math.round(y);
    ctx.fillStyle = '#0e0818'; ctx.fillRect(x - 6, y - 2, 13, 13); ctx.fillStyle = '#fff6dc'; ctx.fillRect(x - 5, y - 1, 11, 11);
    ctx.fillStyle = '#0e0818';
    if (ch === '...') for (let i = -1; i <= 1; i++) ctx.fillRect(x + i * 3, y + 4, 2, 2);
    else if (ch === 'v' || ch === '^') DOWN.forEach((r, i) => [...r].forEach((c, k) => { if (c === '#') ctx.fillRect(x - 2 + k, y + (ch === 'v' ? 1 + i : 7 - i), 1, 1); }));
    else G.fx.text(ctx, ch, x - 2, y + 1, '#0e0818', 1, null);
  }

  G.nudge = { make, wall, mark };
})();
