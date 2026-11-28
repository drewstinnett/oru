// Plays the whole demo with a simple bot, records video + the game's audio bus, and muxes them to an mp4.
// Env: CHROME_PATH (cached chrome-headless-shell if Playwright's browser isn't installed),
//      FFMPEG (a full ffmpeg with libx264+aac; defaults to `ffmpeg` on PATH).
const { chromium } = require('playwright');
const { spawnSync } = require('child_process');
const path = require('path');
const fs = require('fs');

const root = path.resolve(__dirname, '..');
const out = path.join(__dirname, 'out');
fs.mkdirSync(out, { recursive: true });
const ffmpeg = process.env.FFMPEG || 'ffmpeg';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || undefined,
    args: ['--autoplay-policy=no-user-gesture-required'],
  });
  const ctx = await browser.newContext({
    viewport: { width: 960, height: 540 },
    recordVideo: { dir: out, size: { width: 960, height: 540 } },
  });
  const tVideo0 = Date.now();
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.error('pageerror:', e.message));
  await page.goto('file://' + root + '/index.html');

  // Audio: start the context, then record the master bus from the page.
  await page.keyboard.press('Shift'); // any key gestures the AudioContext awake
  await page.waitForFunction(() => G.audio && G.audio.ready);
  await page.evaluate(() => G.audio.startRecording());
  const audioOffset = (Date.now() - tVideo0) / 1000;

  const down = new Set();
  const key = async (k, on) => {
    if (on && !down.has(k)) { down.add(k); await page.keyboard.down(k); }
    if (!on && down.has(k)) { down.delete(k); await page.keyboard.up(k); }
  };
  const tapAt = {};
  const tap = async (k, every) => {
    const now = Date.now();
    if (now - (tapAt[k] || 0) < every) return;
    tapAt[k] = now;
    await page.keyboard.down(k); await sleep(45); await page.keyboard.up(k);
  };

  const start = Date.now();
  while (Date.now() - start < 540000) {
    const s = await page.evaluate(() => ({ scene: G.curName, end: !!G.endReached }));
    if (s.end) break;
    const walker = ['valley', 'loss'].includes(s.scene);
    await key('ArrowRight', walker);

    if (s.scene === 'title') await tap(' ', 2500);
    else if (s.scene === 'valley') { await tap(' ', 850); await tap('ArrowDown', 1300); }
    else if (s.scene === 'travelers') await tap(' ', 3300);
    else if (s.scene === 'lightrun') {
      await tap(' ', 700);
      const steer = Math.floor((Date.now() - start) / 1100) % 2 ? 'ArrowLeft' : 'ArrowRight';
      await key('ArrowLeft', steer === 'ArrowLeft'); await key('ArrowRight', steer === 'ArrowRight');
    }
    await sleep(60);
  }
  await sleep(6500); // linger on the ending card
  const b64 = await page.evaluate(() => G.audio.stopRecording());
  const video = page.video();
  await ctx.close();
  const vpath = await video.path();
  await browser.close();

  const apath = path.join(out, 'gronk-demo-audio.webm');
  fs.writeFileSync(apath, Buffer.from(b64, 'base64'));
  const mp4 = path.join(out, 'oru-and-ember-demo.mp4');
  const r = spawnSync(ffmpeg, ['-y', '-hide_banner', '-loglevel', 'error', '-i', vpath, '-itsoffset', String(audioOffset), '-i', apath,
    '-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-c:a', 'aac', '-b:a', '160k',
    '-shortest', mp4], { encoding: 'utf8' });
  if (r.status !== 0) { console.error('mux failed:', r.stderr); process.exit(1); }
  console.log('video:', mp4, ' (audio offset', audioOffset.toFixed(2) + 's)');
})();
