// Setup wizard (setup.html). It never touches the game: it builds a launch URL from the same options src/opts.js reads,
// validated by the very same parser (G.optsParse), and previews it in an iframe of the real game. Picture tools run
// here: the picture is cropped, background-cleared and mirrored, then shrunk to a small transparent PNG for ?pet=, so
// src/pet.js (which skips its own background pass when the corners are transparent) needs no changes.
(function () {
  const G = window.G, SPEC = G.optsSpec;
  const $ = (id) => document.getElementById(id);
  const PET_MAX = 96;          // longest side of the picture we hand to the game
  const URL_WARN = 100000;     // characters; browsers cope with far more, but links this long are awkward to share
  const SUBJ = { they: 'They', she: 'She', he: 'He' };
  const LABEL = { they: ['They / them', ''], she: ['She / her', ''], he: ['He / him', ''], ember: ['Ember', ''], tabby: ['Tabby', ''], black: ['Black', ''], white: ['White', ''], dapple: ['Dapple', ''], grey: ['Grey', ''], calico: ['Calico', ''], siamese: ['Siamese', ''],
    cel: ['Cel', 'Flat two-tone with inky lines. The default.'], pixel: ['Pixel', 'The shaded, dithered original look.'],
    meat: ['Meat', ''], fish: ['Fish', ''], berries: ['Berries', ''], egg: ['Egg', ''] };

  const fresh = () => ({ name: '', oru: '', orupn: SPEC.oruPronounDefault, skin: 'light', hair: 'dark', tunic: 'rust', random: false, pronouns: SPEC.pronounDefault, style: SPEC.styleDefault, look: 'ember', meat: 'meat', img: null, crop: null, bg: 'auto', pick: null, tol: 60, flip: false, pet: '', scene: 'title' });
  let st = fresh();

  // ---- radio groups ---------------------------------------------------------
  function choices(host, group, values, draw) {
    host.innerHTML = '';
    values.forEach((v) => {
      const lab = document.createElement('label'); lab.className = 'choice';
      const inp = document.createElement('input'); inp.type = 'radio'; inp.name = group; inp.value = v;
      inp.addEventListener('change', () => {
        st[group] = v;
        if (group === 'style') setScene('valley'); // the valley is where a style shows most, so show it there
        if (group === 'look') clearPic();           // a coat and a picture are alternatives: choosing one drops the other
        refresh();
      });
      lab.append(inp);
      if (draw) lab.append(draw(v));
      const [label, sub] = LABEL[v] || [v[0].toUpperCase() + v.slice(1), ''];
      const t = document.createElement('span'); t.textContent = label; lab.append(t);
      if (sub) { const d = document.createElement('small'); d.style.color = 'var(--dim)'; d.textContent = sub; lab.append(d); }
      host.append(lab);
    });
  }
  const checkRadio = (group, v) => { const el = document.querySelector(`input[name=${group}][value=${v}]`); if (el) el.checked = true; };
  choices($('pronouns'), 'pronouns', SPEC.pronouns, null);
  // Oru: pronouns, and colour swatches drawn from the same palettes the sprites are painted with
  choices($('orupn'), 'orupn', SPEC.oruPronouns, null);
  const swatch = ([a, b]) => { const sp = document.createElement('span'); sp.className = 'sw'; sp.style.background = `linear-gradient(135deg, ${a} 50%, ${b} 50%)`; return sp; };
  ['skin', 'hair', 'tunic'].forEach((g) => choices($(g), g, SPEC[g + 's'], (k) => swatch(SPEC.palettes[g][k])));
  // each style card shows a real still of the valley in that style (assets/style-*.png, from capture/style-stills.js)
  choices($('styles'), 'style', SPEC.styles, (k) => {
    const im = document.createElement('img'); im.src = 'assets/style-' + k + '.png'; im.alt = ''; im.className = 'still'; im.loading = 'lazy';
    return im;
  });
  // the coats are drawn by the game's own sprites (every look's idle pose is baked at load)
  choices($('looks'), 'look', SPEC.looks, (k) => {
    const s = G.spr.looks[k], c = document.createElement('canvas');
    c.width = s.w; c.height = s.h; c.getContext('2d').drawImage(s.r, 0, 0);
    return c;
  });
  choices($('foods'), 'meat', SPEC.meats, (k) => {
    const s = G.spr.foods[k], c = document.createElement('canvas');
    c.width = s.w; c.height = s.h; c.getContext('2d').drawImage(s.r, 0, 0);
    return c;
  });

  // ---- URL ------------------------------------------------------------------
  function params() {
    const p = new URLSearchParams();
    const name = G.optsCleanName(st.name);
    if (name && name !== SPEC.nameDefault) p.set('name', name);
    const oru = G.optsCleanName(st.oru);
    if (oru && oru !== SPEC.oruDefault) p.set('oru', oru);
    if (st.orupn !== SPEC.oruPronounDefault) p.set('orupn', st.orupn);
    if (st.pronouns !== SPEC.pronounDefault) p.set('pronouns', st.pronouns);
    if (st.random) p.set('random', '1'); // chance picks the looks, so none of them are written into the link
    if (st.style !== SPEC.styleDefault) p.set('style', st.style);
    if (!st.random) {
      if (st.look !== 'ember' && !st.pet) p.set('look', st.look);
      if (st.skin !== 'light') p.set('skin', st.skin);
      if (st.hair !== 'dark') p.set('hair', st.hair);
      if (st.tunic !== 'rust') p.set('tunic', st.tunic);
      if (st.meat !== 'meat') p.set('meat', st.meat);
    }
    if (st.pet) p.set('pet', st.pet);
    return p;
  }
  function urlFor(extra) {
    const u = new URL('play.html', location.href);
    const p = params();
    if (extra) for (const k in extra) p.set(k, extra[k]);
    u.search = p.toString();
    return u.toString();
  }
  G.setupUrl = () => urlFor();   // used by capture/wizard-check.js

  // ---- picture tools --------------------------------------------------------
  const cropCv = $('crop'), cropX = cropCv.getContext('2d');
  let view = 1; // canvas px per image px
  let plain = null; // the picture at view scale with no crop overlay on it, for picking colours from

  function showImage(img) {
    st.img = img; st.crop = { x: 0, y: 0, w: img.naturalWidth, h: img.naturalHeight }; st.pick = null;
    view = Math.min(1, 420 / img.naturalWidth, 320 / img.naturalHeight);
    cropCv.width = Math.round(img.naturalWidth * view); cropCv.height = Math.round(img.naturalHeight * view);
    plain = document.createElement('canvas'); plain.width = cropCv.width; plain.height = cropCv.height;
    plain.getContext('2d', { willReadFrequently: true }).drawImage(img, 0, 0, plain.width, plain.height);
    $('editor').hidden = false;
    refresh();
  }
  function drawCrop() {
    if (!st.img) return;
    cropX.clearRect(0, 0, cropCv.width, cropCv.height);
    cropX.drawImage(st.img, 0, 0, cropCv.width, cropCv.height);
    const c = st.crop, x = c.x * view, y = c.y * view, w = c.w * view, h = c.h * view;
    cropX.fillStyle = 'rgba(8,6,16,0.62)';
    cropX.fillRect(0, 0, cropCv.width, y); cropX.fillRect(0, y + h, cropCv.width, cropCv.height - y - h);
    cropX.fillRect(0, y, x, h); cropX.fillRect(x + w, y, cropCv.width - x - w, h);
    cropX.strokeStyle = '#ffb43a'; cropX.lineWidth = 2; cropX.strokeRect(x + 1, y + 1, w - 2, h - 2);
  }

  // Shrink the crop, clear the background by flooding in from the edges, mirror, and return a PNG data URL.
  function makePet() {
    const c = st.crop, s = Math.min(1, PET_MAX / Math.max(c.w, c.h));
    const w = Math.max(1, Math.round(c.w * s)), h = Math.max(1, Math.round(c.h * s));
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const x = cv.getContext('2d', { willReadFrequently: true });
    x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
    x.drawImage(st.img, c.x, c.y, c.w, c.h, 0, 0, w, h);
    if (st.bg !== 'none') {
      const im = x.getImageData(0, 0, w, h), d = im.data;
      const at = (i, j) => { const k = (j * w + i) * 4; return [d[k], d[k + 1], d[k + 2], d[k + 3]]; };
      let refs = [at(0, 0), at(w - 1, 0), at(0, h - 1), at(w - 1, h - 1)].filter((p) => p[3] > 128);
      if (st.bg === 'pick') refs = st.pick ? [st.pick] : [];
      const near = (i, j) => {
        const p = at(i, j);
        return p[3] > 0 && refs.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < st.tol);
      };
      if (refs.length) {
        const seen = new Uint8Array(w * h), stack = [];
        for (let i = 0; i < w; i++) stack.push([i, 0], [i, h - 1]);
        for (let j = 0; j < h; j++) stack.push([0, j], [w - 1, j]);
        while (stack.length) {
          const [i, j] = stack.pop();
          if (i < 0 || j < 0 || i >= w || j >= h || seen[j * w + i]) continue;
          seen[j * w + i] = 1;
          if (!near(i, j)) continue;
          d[(j * w + i) * 4 + 3] = 0;
          stack.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]);
        }
        x.putImageData(im, 0, 0);
      }
    }
    if (!st.flip) return cv;
    const out = document.createElement('canvas'); out.width = w; out.height = h;
    const o = out.getContext('2d'); o.translate(w, 0); o.scale(-1, 1); o.drawImage(cv, 0, 0);
    return out;
  }

  // ---- crop interaction -----------------------------------------------------
  let drag = null;
  const imgPoint = (e) => {
    const r = cropCv.getBoundingClientRect(), sx = cropCv.width / r.width, sy = cropCv.height / r.height;
    const clamp = (v, hi) => Math.max(0, Math.min(hi, v));
    return { x: clamp((e.clientX - r.left) * sx / view, st.img.naturalWidth), y: clamp((e.clientY - r.top) * sy / view, st.img.naturalHeight) };
  };
  cropCv.addEventListener('pointerdown', (e) => { if (!st.img) return; cropCv.setPointerCapture(e.pointerId); drag = { a: imgPoint(e), moved: false }; });
  cropCv.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const b = imgPoint(e);
    if (Math.hypot(b.x - drag.a.x, b.y - drag.a.y) * view > 4) drag.moved = true;
    if (drag.moved) {
      st.crop = { x: Math.min(drag.a.x, b.x), y: Math.min(drag.a.y, b.y), w: Math.max(8, Math.abs(b.x - drag.a.x)), h: Math.max(8, Math.abs(b.y - drag.a.y)) };
      drawCrop();
    }
  });
  cropCv.addEventListener('pointerup', (e) => {
    if (!drag) return;
    if (!drag.moved && st.bg === 'pick') { // a plain click picks the background colour
      const p = imgPoint(e), px = plain.getContext('2d').getImageData(Math.min(plain.width - 1, Math.round(p.x * view)), Math.min(plain.height - 1, Math.round(p.y * view)), 1, 1).data;
      st.pick = [px[0], px[1], px[2], 255];
    }
    drag = null;
    refresh();
  });

  function loadFile(file) {
    if (!file || !file.type.startsWith('image/')) return say('That is not a picture I can read.', true);
    const fr = new FileReader();
    fr.onload = () => { const img = new Image(); img.onload = () => showImage(img); img.onerror = () => say('That picture would not open.', true); img.src = fr.result; };
    fr.readAsDataURL(file);
  }
  $('file').addEventListener('change', (e) => loadFile(e.target.files[0]));
  const drop = $('drop');
  ['dragenter', 'dragover'].forEach((n) => drop.addEventListener(n, (e) => { e.preventDefault(); drop.classList.add('over'); }));
  ['dragleave', 'drop'].forEach((n) => drop.addEventListener(n, (e) => { e.preventDefault(); drop.classList.remove('over'); }));
  drop.addEventListener('drop', (e) => loadFile(e.dataTransfer.files[0]));

  $('bg').addEventListener('change', (e) => { st.bg = e.target.value; refresh(); });
  $('tol').addEventListener('input', (e) => { st.tol = +e.target.value; $('tol-v').textContent = e.target.value; refresh(); });
  $('flip').addEventListener('change', (e) => { st.flip = e.target.checked; refresh(); });
  $('reset-crop').addEventListener('click', () => { if (st.img) { st.crop = { x: 0, y: 0, w: st.img.naturalWidth, h: st.img.naturalHeight }; refresh(); } });
  function clearPic() { st.img = null; st.crop = null; st.pet = ''; $('file').value = ''; $('editor').hidden = true; }
  $('clear-pic').addEventListener('click', () => { clearPic(); refresh(); });
  $('name').addEventListener('input', (e) => { st.name = e.target.value; refresh(); });
  $('oru-name').addEventListener('input', (e) => { st.oru = e.target.value; refresh(); });
  $('rand-every').addEventListener('change', (e) => { st.random = e.target.checked; refresh(); });
  // Surprise me: choose every looks-only option at random and show the result (so it is a link you can keep, not a different game each time)
  const randOf = (list) => list[Math.floor(Math.random() * list.length)];
  $('surprise').addEventListener('click', () => {
    st.random = false; $('rand-every').checked = false;
    st.look = randOf(SPEC.looks); st.skin = randOf(SPEC.skins); st.hair = randOf(SPEC.hairs); st.tunic = randOf(SPEC.tunics); st.meat = randOf(SPEC.meats);
    clearPic();
    ['look', 'skin', 'hair', 'tunic', 'meat'].forEach((g) => checkRadio(g, st[g]));
    setScene('valley');
    refresh();
  });

  // ---- preview and share ----------------------------------------------------
  let timer = 0, shown = '';
  function say(msg, warn) { const s = $('status'); s.textContent = msg; s.className = warn ? 'warn' : ''; }
  function refresh() {
    drawCrop();
    $('bg-pick').hidden = st.bg !== 'pick';
    if (st.pick) $('swatch').style.background = `rgb(${st.pick[0]},${st.pick[1]},${st.pick[2]})`;
    if (st.img) {
      const cv = makePet(), r = $('result');
      r.width = cv.width; r.height = cv.height; r.style.width = cv.width * 3 + 'px'; r.style.height = cv.height * 3 + 'px';
      r.getContext('2d').drawImage(cv, 0, 0);
      st.pet = cv.toDataURL('image/png');
    }
    const lookGroups = ['looks', 'skin', 'hair', 'tunic', 'foods'];
    lookGroups.forEach((id) => $(id).classList.toggle('dim', st.random || (id === 'looks' && !!st.pet))); // chance decides, or a picture overrides the coat
    const oruLabel = G.optsCleanName(st.oru) ? st.oru.trim() : 'Oru';
    document.querySelectorAll('.oru-name').forEach((el) => { el.textContent = oruLabel; });
    const cleaned = G.optsCleanName(st.name);
    $('name-echo').innerHTML = cleaned ? `${SUBJ[st.pronouns]} will be called <b></b>.` : `${SUBJ[st.pronouns]} will be called EMBER, as in the original.`;
    if (cleaned) $('name-echo').querySelector('b').textContent = cleaned;
    const url = urlFor();
    $('link').value = url; $('play').href = url;
    say(url.length > URL_WARN ? 'That link is very long (the picture is large). It works, but it will be awkward to send.' : '', url.length > URL_WARN);
    clearTimeout(timer);
    timer = setTimeout(() => {
      const src = st.scene === 'valley' ? urlFor({ scene: 'valley', x: 500 }) : urlFor();
      if (src !== shown) { shown = src; $('frame').src = src; }
    }, 300);
  }

  function setScene(s) {
    st.scene = s;
    ['title', 'valley'].forEach((o) => $('tab-' + o).setAttribute('aria-pressed', String(o === s)));
  }
  ['title', 'valley'].forEach((s) => $('tab-' + s).addEventListener('click', () => { setScene(s); refresh(); }));

  $('copy').addEventListener('click', async () => {
    const url = $('link').value;
    try { await navigator.clipboard.writeText(url); say('Link copied.'); }
    catch (e) { $('link').select(); say(document.execCommand && document.execCommand('copy') ? 'Link copied.' : 'Press Ctrl+C to copy the link.', false); }
  });
  $('reset').addEventListener('click', () => {
    st = fresh();
    $('name').value = ''; $('oru-name').value = ''; $('rand-every').checked = false; $('file').value = ''; $('editor').hidden = true; $('bg').value = 'auto'; $('tol').value = 60; $('tol-v').textContent = '60'; $('flip').checked = false;
    checkRadio('pronouns', SPEC.pronounDefault); checkRadio('orupn', SPEC.oruPronounDefault); checkRadio('skin', 'light'); checkRadio('hair', 'dark'); checkRadio('tunic', 'rust');
    checkRadio('style', SPEC.styleDefault); checkRadio('look', 'ember'); checkRadio('meat', 'meat');
    ['title', 'valley'].forEach((o) => $('tab-' + o).setAttribute('aria-pressed', String(o === 'title')));
    refresh();
  });

  checkRadio('pronouns', SPEC.pronounDefault); checkRadio('orupn', SPEC.oruPronounDefault); checkRadio('skin', 'light'); checkRadio('hair', 'dark'); checkRadio('tunic', 'rust');
  checkRadio('style', SPEC.styleDefault); checkRadio('look', 'ember'); checkRadio('meat', 'meat');
  refresh();
})();
