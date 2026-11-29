// Drives setup.html like a person would, then proves the launch link it builds really gives that game.
// Fails (exit 1) on any broken step. Usage: node wizard-check.js
const { chromium } = require('playwright');
const path = require('path');

const root = path.resolve(__dirname, '..');
const bad = [];
const check = (ok, msg) => { console.log((ok ? 'ok   ' : 'FAIL ') + msg); if (!ok) bad.push(msg); };

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
  const page = await browser.newPage({ viewport: { width: 1200, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push('console: ' + m.text()));

  // a picture with a coloured background, to be cleared
  await page.goto('about:blank');
  const png = await page.evaluate(() => {
    const c = document.createElement('canvas'); c.width = 240; c.height = 160;
    const x = c.getContext('2d');
    x.fillStyle = '#4a7ad0'; x.fillRect(0, 0, 240, 160);
    x.fillStyle = '#e07a2a'; x.beginPath(); x.ellipse(110, 95, 80, 40, 0, 0, 7); x.fill();
    x.beginPath(); x.ellipse(185, 60, 30, 26, 0, 0, 7); x.fill();
    return c.toDataURL('image/png').split(',')[1];
  });

  await page.goto('file://' + root + '/setup.html');
  check(await page.locator('#styles input').count() === 2 && await page.locator('#foods input').count() === 4, 'wizard offers 2 styles and 4 foods from the game spec');
  check((await page.inputValue('#link')).endsWith('play.html'), 'untouched wizard links to the plain default game');

  await page.fill('#name', 'biscuit the brave!!<>');
  check((await page.textContent('#name-echo')).includes('BISCUIT TH'), 'name is cleaned and capped (BISCUIT TH)');
  await page.locator('#styles label', { hasText: 'Pixel' }).click();
  check(await page.getAttribute('#tab-valley', 'aria-pressed') === 'true', 'choosing a style switches the preview to the valley');
  check(await page.evaluate(() => [...document.querySelectorAll('#styles img.still')].length === 2 && [...document.querySelectorAll('#styles img.still')].every((i) => i.complete && i.naturalWidth > 0)),
    'each style card shows a real still of that style');
  await page.locator('#foods label', { hasText: 'Fish' }).click();
  check((await page.textContent('#name-echo')).startsWith('They will'), 'pronouns default to they/them');
  await page.fill('#oru-name', 'kai');
  await page.locator('#orupn label', { hasText: 'She / her' }).click();
  await page.locator('#skin label', { hasText: 'Deep' }).click();
  await page.locator('#hair label', { hasText: 'White' }).click();
  await page.locator('#tunic label', { hasText: 'Indigo' }).click();
  { const l = await page.inputValue('#link'); check(['oru=KAI', 'orupn=she', 'skin=deep', 'hair=white', 'tunic=indigo'].every((x) => l.includes(x)), 'the hero\'s name, pronouns, skin, hair and tunic go in the link'); }
  check((await page.textContent('.oru-name')) === 'kai', 'the wizard calls the hero by the chosen name');
  await page.locator('#pronouns label', { hasText: 'She / her' }).click();
  check((await page.textContent('#name-echo')).startsWith('She will'), 'choosing pronouns changes the wizard\'s own wording');
  check((await page.inputValue('#link')).includes('pronouns=she'), 'chosen pronouns go in the link');
  await page.locator('#looks label', { hasText: 'Siamese' }).click();
  check((await page.inputValue('#link')).includes('look=siamese'), 'choosing a coat puts it in the link');
  await page.setInputFiles('#file', { name: 'pet.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') });
  await page.waitForSelector('#editor:not([hidden])');
  check(!(await page.inputValue('#link')).includes('look='), 'a picture overrides the coat in the link');
  check(await page.evaluate(() => document.getElementById('looks').classList.contains('dim')), 'coats are dimmed while a picture is used');

  // crop to the animal, then pick the background colour by clicking a corner
  const box = await page.locator('#crop').boundingBox();
  await page.mouse.move(box.x + box.width * 0.1, box.y + box.height * 0.2);
  await page.mouse.down(); await page.mouse.move(box.x + box.width * 0.95, box.y + box.height * 0.9, { steps: 5 }); await page.mouse.up();
  await page.selectOption('#bg', 'pick');
  await page.mouse.click(box.x + 3, box.y + 3);
  check(await page.locator('#bg-pick').isVisible(), 'colour-pick mode shows its swatch');

  const url = await page.inputValue('#link');
  const info = await page.evaluate(async (u) => {
    const o = G.optsParse(new URL(u).search);
    const img = new Image(); img.src = o.pet; await img.decode();
    const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
    const x = c.getContext('2d'); x.drawImage(img, 0, 0);
    const a = (px, py) => x.getImageData(px, py, 1, 1).data[3];
    return { o: { ...o, pet: o.pet.slice(0, 22) }, w: c.width, h: c.height, corners: [a(0, 0), a(c.width - 1, 0), a(0, c.height - 1), a(c.width - 1, c.height - 1)], len: u.length };
  }, url);
  check(info.o.name === 'BISCUIT TH' && info.o.style === 'pixel' && info.o.meat === 'fish', 'link parses (via the game\'s own parser) to the chosen name, style and food');
  check(info.o.pet.startsWith('data:image/png'), 'link carries the picture as a PNG data URL');
  check(Math.max(info.w, info.h) <= 96, `picture is shrunk for the sprite grid (${info.w}x${info.h})`);
  check(info.corners.every((v) => v === 0), 'background was cleared (all four corners transparent)');

  await page.waitForTimeout(900);
  check((await page.getAttribute('#frame', 'src')).includes('style=pixel'), 'live preview points at the real game with the chosen options');
  await page.click('#tab-valley'); await page.waitForTimeout(900);
  check((await page.getAttribute('#frame', 'src')).includes('scene=valley'), 'valley preview tab works');

  // the launch link gives that game: the picture is applied
  const game = await browser.newPage({ viewport: { width: 960, height: 540 } });
  game.on('pageerror', (e) => errors.push('game pageerror: ' + e.message));
  await game.goto(url); await game.waitForTimeout(1200);
  const def = await browser.newPage();
  await def.goto('file://' + root + '/play.html'); await def.waitForTimeout(600);
  const [a, b] = [await game.evaluate(() => G.spr.ember.idle.r.toDataURL()), await def.evaluate(() => G.spr.ember.idle.r.toDataURL())];
  check(a !== b, 'launch link plays the game with the custom Ember');
  check(await game.evaluate(() => G.opts.pronouns === 'she' && G.pn('THEIR LIGHT') === 'HER LIGHT'), 'game uses the chosen pronouns for its in-game text');
  check(await game.evaluate(() => G.opts.oru === 'KAI' && G.opts.skin === 'deep' && G.opts.hair === 'white' && G.opts.tunic === 'indigo'), 'game reads the hero options back');
  check(await game.evaluate(() => G.pn('ORU DOES NOT UNDERSTAND. BUT HE REMEMBERS.')) === 'KAI DOES NOT UNDERSTAND. BUT SHE REMEMBERS.', 'the hero\'s name and pronouns reach the in-game text');
  check(await game.evaluate(() => G.spr.oru.idle.r.toDataURL()) !== await def.evaluate(() => G.spr.oru.idle.r.toDataURL()), 'the hero is painted in the chosen colours');
  check(await game.evaluate(() => G.opts.style === 'pixel' && G.opts.name === 'BISCUIT TH' && G.opts.meat === 'fish'), 'game reads the same options back');

  // a coat on its own: the link plays the game with that coat
  const cat = await browser.newPage({ viewport: { width: 1200, height: 900 } });
  await cat.goto('file://' + root + '/setup.html');
  await cat.locator('#looks label', { hasText: 'Calico' }).click();
  const catUrl = await cat.inputValue('#link');
  const cg = await browser.newPage({ viewport: { width: 960, height: 540 } });
  cg.on('pageerror', (e) => errors.push('coat pageerror: ' + e.message));
  await cg.goto(catUrl); await cg.waitForTimeout(900);
  check(await cg.evaluate(() => G.opts.look === 'calico'), 'game reads the coat back');
  check(await cg.evaluate(() => G.spr.ember.idle.r.toDataURL()) !== b, 'launch link plays the game with that coat');
  await cat.close(); await cg.close();

  // Surprise me picks every looks-only option and shows it; "different every time" writes random=1 and no explicit looks
  const sur = await browser.newPage({ viewport: { width: 1200, height: 900 } });
  sur.on('pageerror', (e) => errors.push('surprise pageerror: ' + e.message));
  await sur.goto('file://' + root + '/setup.html');
  await sur.click('#surprise');
  check(await sur.evaluate(() => ['look', 'skin', 'hair', 'tunic', 'meat'].every((g) => document.querySelector(`input[name=${g}]:checked`))) && !(await sur.inputValue('#link')).includes('random'),
    'Surprise me picks every looks-only option and keeps them visible in the link');
  await sur.check('#rand-every');
  const rl = await sur.inputValue('#link');
  check(rl.includes('random=1') && !/[?&](look|skin|hair|tunic|meat)=/.test(rl), 'a different game every time writes random=1 instead of explicit looks');
  const rg = await browser.newPage({ viewport: { width: 960, height: 540 } });
  rg.on('pageerror', (e) => errors.push('random pageerror: ' + e.message));
  await rg.goto(rl); await rg.waitForTimeout(800);
  check(await rg.evaluate(() => G.opts.random === true && G.optsSpec.looks.includes(G.opts.look) && G.optsSpec.skins.includes(G.opts.skin)), 'the random link plays a valid random game');
  await sur.close(); await rg.close();

  await page.click('#reset');
  check((await page.inputValue('#link')).endsWith('play.html'), 'Start over returns to the default link');

  check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
  await browser.close();
  process.exit(bad.length ? 1 : 0);
})();
