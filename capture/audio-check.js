// Renders each music track and SFX through the real WebAudio graph in headless Chromium, records the master
// bus, and reports loudness with ffmpeg's volumedetect. Catches silent/clipping tracks and runtime errors.
// Usage: FFMPEG=/path/to/ffmpeg node audio-check.js
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const path = require('path');
const fs = require('fs');

const root = path.resolve(__dirname, '..');
const out = path.join(__dirname, 'out', 'audio');
fs.mkdirSync(out, { recursive: true });
const ffmpeg = process.env.FFMPEG || 'ffmpeg';

const stats = (file) => {
  try {
    execFileSync(ffmpeg, ['-hide_banner', '-i', file, '-af', 'volumedetect', '-f', 'null', '-'], { stdio: 'pipe' });
    return '';
  } catch (e) {
    const s = String(e.stderr || '');
    const m = (k) => (s.match(new RegExp(k + ': (-?[\\d.]+) dB')) || [])[1];
    return `mean ${m('mean_volume')} dB, max ${m('max_volume')} dB`;
  }
};
const statsOf = (file) => {
  const r = require('child_process').spawnSync(ffmpeg, ['-hide_banner', '-i', file, '-af', 'volumedetect', '-f', 'null', '-'], { encoding: 'utf8' });
  const s = r.stderr || '';
  const m = (k) => (s.match(new RegExp(k + ': (-?[\\d.]+) dB')) || [])[1];
  const d = (s.match(/Duration: ([\d:.]+)/) || [])[1];
  return `dur ${d}  mean ${m('mean_volume')} dB  max ${m('max_volume')} dB`;
};

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || undefined,
    args: ['--autoplay-policy=no-user-gesture-required'],
  });
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push('console: ' + m.text()));
  await page.goto('file://' + root + '/index.html');
  await page.keyboard.press(' ');
  await page.waitForFunction(() => G.audio && G.audio.ready);

  const jobs = [
    ...['valley', 'camp', 'storm', 'loss', 'travelers', 'end'].map((n) => ({ n, scene: n, secs: 9 })),
    { n: 'lightrun-low', scene: 'lightrun', intensity: 0.1, secs: 8 },
    { n: 'lightrun-high', scene: 'lightrun', intensity: 0.95, secs: 8 },
    { n: 'sfx', sfx: ['jump', 'photon', 'hit', 'blip', 'blipLow', 'blipAlien', 'purr', 'chime', 'splash', 'boom', 'rift', 'fall', 'whoosh', 'arrive'], secs: 12 },
  ];
  for (const j of jobs) {
    await page.evaluate((j) => {
      if (j.scene) { G.audio.intensity = j.intensity ?? 0; G.audio.scene(j.scene); }
      else G.audio.scene('end');
      G.audio.startRecording();
      if (j.sfx) j.sfx.forEach((n, i) => setTimeout(() => G.audio.sfx(n), 400 + i * 800));
    }, j);
    await page.waitForTimeout(j.secs * 1000);
    const b64 = await page.evaluate(() => G.audio.stopRecording());
    const file = path.join(out, j.n + '.webm');
    fs.writeFileSync(file, Buffer.from(b64, 'base64'));
    console.log(j.n.padEnd(14), b64 ? statsOf(file) : 'NO DATA');
  }
  console.log(errors.length ? 'ERRORS:\n' + errors.join('\n') : 'no errors');
  await browser.close();
})();
