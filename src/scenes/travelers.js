// Scene 3: the visitors. The offer, and its cost.
(function () {
  const G = (window.G = window.G || {});
  G.scenes = G.scenes || {};
  const { clamp, hash } = G.fx;
  const GROUND = 144;

  const LINES = [
    ['', 'A NEW STAR FALLS INTO THE VALLEY AND DOES NOT GO OUT.'],
    ['TRAVELER', 'SMALL FIRE-MAKER. WE COME FROM VERY FAR. WE ARE NOT GODS.'],
    ['TRAVELER', 'YOUR CUB IS GONE. BUT LIGHT REMEMBERS. THE LIGHT OF HER LAST MORNING IS STILL TRAVELLING OUTWARD.'],
    ['TRAVELER', 'OUTRUN THAT LIGHT, TURN AROUND, AND YOU WILL SEE HER AGAIN. AS SHE WAS.'],
    ['GRONK', '...CUB.'],
    ['TRAVELER', 'OUR CRAFT CAN DO IT. IT NEEDS A PILOT WHO WILL NOT TURN BACK. WE ARE TOO OLD TO WANT ANYTHING THAT MUCH.'],
    ['TRAVELER', 'THE COST: NEAR LIGHT SPEED YOUR TIME SLOWS. THE VALLEY\'S DOES NOT. EVERYONE YOU KNOW WILL BE DUST.'],
    ['GRONK', 'GRONK WILL GO. CUB IS WORTH THE WORLD.'],
    ['TRAVELER', 'THEN HOLD ON. THE WORLD WILL GO FLAT, AND THEN NOT FLAT. THE UNIVERSE HAS MORE SIDES THAN YOU WERE SHOWN.'],
  ];

  let t, line, chars, state, gx, shipY, stars;

  function drawShip(ctx, x, y, t) {
    // long thin truss hull, a spinning ring, a bright engine bell
    ctx.fillStyle = '#4a5468'; ctx.fillRect(x - 44, y - 2, 88, 4);
    ctx.fillStyle = '#8c98b0'; ctx.fillRect(x - 44, y - 2, 88, 1);
    ctx.fillStyle = '#2a3144'; ctx.fillRect(x - 6, y - 8, 12, 16);
    ctx.fillStyle = '#6a7690'; ctx.fillRect(x - 6, y - 8, 12, 2);
    ctx.fillStyle = '#7ee8ff'; ctx.fillRect(x - 3, y - 4, 6, 3);
    const ph = Math.sin(t * 1.5);
    ctx.fillStyle = '#c8d4ea';
    for (let i = -22; i <= 22; i++) {
      const yy = Math.round(y + Math.sqrt(Math.max(0, 1 - (i / 22) ** 2)) * 5 * ph);
      ctx.fillRect(x + i * 1.2 | 0, yy, 1, 1);
      ctx.fillRect(x + i * 1.2 | 0, y + (y - yy) , 1, 1);
    }
    ctx.fillStyle = Math.floor(t * 2) % 2 ? '#ff6a6a' : '#5a1a1a';
    ctx.fillRect(x - 44, y - 4, 2, 2);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(x + 44, y - 1, 3, 2);
  }

  G.scenes.travelers = {
    enter() {
      t = 0; line = 0; chars = 0; state = 'talk'; gx = 90; shipY = 20;
      stars = Array.from({ length: 80 }, (_, i) => ({ x: hash(i) * 320, y: hash(i + 99) * 130, p: hash(i + 7) * 6 }));
    },
    update(dt) {
      t += dt;
      shipY = Math.min(62, shipY + dt * 30);
      if (state === 'talk' && t > 2) {
        const full = LINES[line][1].length;
        chars = Math.min(full, chars + dt * 45);
        if (G.input.jumpPressed) {
          if (chars < full) chars = full;
          else if (line < LINES.length - 1) { line++; chars = 0; }
          else { state = 'board'; }
        }
      } else if (state === 'board') {
        gx += dt * 40;
        if (gx > 232 && !this.out) { this.out = true; G.go('lightrun'); }
      }
    },
    draw(ctx) {
      ctx.fillStyle = '#05060f'; ctx.fillRect(0, 0, G.W, G.H);
      G.fx.skyBands(ctx, ['#05060f', '#0a0f24', '#101a3a', '#18284e'], 0, GROUND);
      for (const s of stars) {
        ctx.fillStyle = Math.sin(t * 2 + s.p) > 0.2 ? '#fff' : '#7a86b0';
        ctx.fillRect(Math.floor(s.x), Math.floor(s.y), 1, 1);
      }
      ctx.fillStyle = '#10141e'; ctx.fillRect(0, GROUND, G.W, G.H - GROUND);
      ctx.fillStyle = '#1c2a2a'; ctx.fillRect(0, GROUND, G.W, 2);

      const bx = 232, beamA = clamp((shipY - 30) / 32, 0, 1);
      ctx.fillStyle = `rgba(160,225,255,${0.28 * beamA})`;
      ctx.beginPath();
      ctx.moveTo(bx - 6, shipY + 6); ctx.lineTo(bx + 6, shipY + 6);
      ctx.lineTo(bx + 26, GROUND); ctx.lineTo(bx - 26, GROUND);
      ctx.fill();
      drawShip(ctx, bx, Math.round(shipY), t);

      if (t > 2.5) G.drawSpr(ctx, G.spr.traveler, bx - 6, GROUND, -1, 1);
      G.drawSpr(ctx, state === 'board' ? G.spr.gronk.walkA : G.spr.gronk.idle, gx, GROUND, 1);

      if (state === 'talk' && t > 2) {
        const [who, txt] = LINES[line];
        ctx.fillStyle = 'rgba(0,0,0,0.78)'; ctx.fillRect(8, 6, 304, 46);
        ctx.strokeStyle = who === 'GRONK' ? '#e3a46f' : '#7ee8ff';
        ctx.strokeRect(8.5, 6.5, 303, 45);
        if (who) G.fx.text(ctx, who, 14, 10, who === 'GRONK' ? '#e3a46f' : '#7ee8ff');
        const shown = txt.slice(0, Math.floor(chars));
        G.fx.wrap(shown, 72).forEach((l, i) => G.fx.text(ctx, l, 14, 19 + i * 8, '#fff6dc'));
        if (chars >= txt.length && Math.floor(t * 2) % 2) G.fx.text(ctx, '+', 300, 44, '#fff');
      }
    },
  };
})();
