// The screenshot button: pressing P (or clicking the camera) must save a PNG of the moment, 1280 wide with the banner under the frame,
// carrying the chosen names. Also checks the button is outside the canvas and hidden when the game is inside a preview frame.
// Usage: node screenshot-check.js
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const root = path.resolve(__dirname, '..');
const bad = [];
const check = (ok, msg) => { console.log((ok ? 'ok   ' : 'FAIL ') + msg); if (!ok) bad.push(msg); };

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
  const ctx = await browser.newContext({ viewport: { width: 960, height: 540 }, acceptDownloads: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));

  await page.goto('file://' + root + '/play.html?scene=valley&x=500&oru=Kai&name=Biscuit&look=calico');
  await page.waitForTimeout(1200);
  check(await page.locator('#shot').isVisible(), 'the camera button is visible');
  check(await page.evaluate(() => !document.getElementById('game').contains(document.getElementById('shot'))), 'the button sits outside the game canvas');

  async function grab(how) {
    const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 8000 }), how()]);
    const file = path.join(root, 'capture', 'shots', 'screenshot-check.png');
    await dl.saveAs(file);
    return { name: dl.suggestedFilename(), file };
  }
  const viaKey = await grab(() => page.keyboard.press('p'));
  check(/^oru-and-ember-valley-\d{14}\.png$/.test(viaKey.name), 'P saves a PNG named for the scene and time (' + viaKey.name + ')');
  const viaBtn = await grab(() => page.click('#shot'));
  check(viaBtn.name.endsWith('.png'), 'the camera button saves a PNG too');

  const png = fs.readFileSync(viaKey.file);
  const dims = { w: png.readUInt32BE(16), h: png.readUInt32BE(20) };
  check(dims.w === 1280 && dims.h === 804, `the picture is 1280 wide with the banner under the frame (${dims.w}x${dims.h})`);

  // look at the pixels: the frame must have real colour, and the banner must have the gold rule and light text on dark
  const info = await page.evaluate(async (b64) => {
    const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    const x = c.getContext('2d'); x.drawImage(img, 0, 0);
    const colours = new Set(); const d = x.getImageData(0, 0, img.width, 720).data;
    for (let i = 0; i < d.length; i += 4 * 97) colours.add((d[i] >> 4) + ',' + (d[i + 1] >> 4) + ',' + (d[i + 2] >> 4));
    const rule = x.getImageData(640, 721, 1, 1).data;                     // the gold rule at the top of the banner
    let bright = 0; const bd = x.getImageData(0, 730, 640, 70).data;       // text on the left of the banner
    for (let i = 0; i < bd.length; i += 4) if (bd[i] > 200 && bd[i + 1] > 200) bright++;
    return { colours: colours.size, rule: [rule[0], rule[1], rule[2]], bright };
  }, png.toString('base64'));
  check(info.colours > 12, `the frame has real scene colour (${info.colours} tones sampled)`);
  check(info.rule[0] > 200 && info.rule[1] > 140 && info.rule[2] < 100, 'the banner has its gold rule');
  check(info.bright > 150, `the banner carries light text (${info.bright} bright pixels): the names`);

  // the landing page previews the game in an iframe: the button must not show there
  await page.goto('file://' + root + '/index.html');
  await page.waitForTimeout(1500);
  const frame = page.frames().find((f) => f.url().includes('play.html'));
  check(!!frame && await frame.evaluate(() => document.getElementById('shot').hidden), 'the button is hidden inside a preview frame');

  check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
  await browser.close();
  process.exit(bad.length ? 1 : 0);
})();
