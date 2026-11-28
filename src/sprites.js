// Palette-indexed pixel sprites, baked once to offscreen canvases (right-facing + mirrored).
(function () {
  const G = (window.G = window.G || {});

  const PAL = {
    h: '#3a2214', s: '#e3a46f', S: '#b9774a', e: '#140c08', f: '#a8642c', t: '#6e3b1b',
    b: '#4a3a2a', w: '#f4ead0', o: '#e8892b', O: '#9c4e12', k: '#2a1a10', r: '#e8456a',
    c: '#7ee8ff', d: '#1a2a4a', W: '#dfe9f2',
  };

  function bake(rows, pal = PAL) {
    const h = rows.length, w = Math.max(...rows.map((r) => r.length));
    const mk = () => {
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      return c;
    };
    const a = mk(), b = mk();
    const ca = a.getContext('2d'), cb = b.getContext('2d');
    rows.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        const ch = row[x];
        if (ch === '.' || !pal[ch]) continue;
        ca.fillStyle = cb.fillStyle = pal[ch];
        ca.fillRect(x, y, 1, 1);
        cb.fillRect(w - 1 - x, y, 1, 1);
      }
    });
    return { r: a, l: b, w, h };
  }

  const body = [
    '...hhhhhh...',
    '..hhhhhhhh..',
    '..hhsssshh..',
    '..hssseesh..',
    '..hsssssss..',
    '...hhhhhhs..',
    '..tffffffft.',
    '.sstffffttss',
    '.ss.ffff.ss.',
    '.s..tttt..s.',
    '...tttttttt.',
  ];
  const legs = {
    idle: ['...ss..ss...', '...ss..ss...', '...ss..ss...', '..bbb..bbb..'],
    walkA: ['...ss...ss..', '..ss.....ss.', '..ss.....ss.', '.bbb.....bbb'],
    walkB: ['....ss.ss...', '....ss.ss...', '...ss...ss..', '..bbb..bbb..'],
    jump: ['..ss....ss..', '.ss......ss.', '.ss......ss.', '.bb......bb.'],
  };
  const gronk = {};
  for (const k in legs) gronk[k] = bake(body.concat(legs[k]));

  const cubBody = [
    '..........o.o.',
    '.........ooooo',
    '..oooooooooeoo',
    '.oOoOooooooowo',
    '.oooooooooooo.',
    '.oOoOoooooooo.',
    '..oooooooooo..',
  ];
  const cub = {
    idle: bake(cubBody.concat(['..oo.oo.oo.oo.', '..kk.kk.kk.kk.'])),
    walk: bake(cubBody.concat(['...oo.oo.oo.oo', '...kk.kk.kk.kk'])),
  };

  const traveler = bake([
    '..cccc..', '.cWWWWc.', '.cWddWc.', '.cWWWWc.', '..cccc..', '...WW...',
    '..WWWW..', '.WWWWWW.', '.W.WW.W.', '.W.WW.W.', '...WW...', '...WW...',
    '...WW...', '..W..W..', '..W..W..', '..W..W..',
  ]);

  const heart = bake(['.r.r.', 'rrrrr', '.rrr.', '..r..']);

  G.spr = { gronk, cub, traveler, heart, bake, PAL };

  // draw(ctx, sprite, x, y, dir, scale): x = centre, y = feet.
  G.drawSpr = (ctx, s, x, y, dir = 1, sc = 1) => {
    const img = dir >= 0 ? s.r : s.l;
    ctx.drawImage(img, Math.round(x - (s.w * sc) / 2), Math.round(y - s.h * sc), s.w * sc, s.h * sc);
  };
})();
