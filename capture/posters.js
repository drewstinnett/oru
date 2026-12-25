// Renders dev/posters/<name>.svg to assets/posters/<name>.webp (1200x1800) and <name>-thumb.webp (480x720).
// Usage: node posters.js [name ...]   (no names: every poster)
// Two things a source may use that plain SVG has not:
//   <t f="Font-File" x y size [ls] [anchor="middle|end"] [fit="maxWidth"] ...>TEXT</t>  lettering from fonts/, turned into a path
//   <!--parts-->                                                                        replaced by parts.svg (paper grain and so on)
const { chromium } = require('playwright');
const opentype = require('opentype.js');
const path = require('path');
const fs = require('fs');

const src = path.resolve(__dirname, '../dev/posters');
const out = path.resolve(__dirname, '../assets/posters');
const SIZES = [['', 1200, 1800, 0.9], ['-thumb', 480, 720, 0.86]];

const fonts = {};
const font = (name) => (fonts[name] ||= opentype.loadSync(path.join(src, 'fonts', name + '.ttf')));

function lettering(_, attrs, text) {
  const a = Object.fromEntries([...attrs.matchAll(/([\w:-]+)="([^"]*)"/g)].map((m) => [m[1], m[2]]));
  const { f, x = 0, y = 0, size, ls = 0, anchor = 'start', fit, ...rest } = a;
  const str = text.replace(/&amp;/g, '&');
  const opts = { letterSpacing: ls / size };
  // opentype adds the spacing after the last letter too, which would pull centred type off centre
  const width = font(f).getAdvanceWidth(str, +size, opts) - ls;
  const squeeze = fit && width > fit ? fit / width : 1;
  const shift = { start: 0, middle: width / 2, end: width }[anchor] * squeeze;
  const d = font(f).getPath(str, 0, 0, +size, opts).toPathData(2);
  const extra = Object.entries(rest).map(([k, v]) => `${k}="${v}"`).join(' ');
  return `<g transform="translate(${x - shift} ${y}) scale(${squeeze} 1)"><path d="${d}" ${extra}/></g>`;
}

const build = (name) => fs.readFileSync(path.join(src, name + '.svg'), 'utf8')
  .replace('<!--parts-->', () => fs.readFileSync(path.join(src, 'parts.svg'), 'utf8'))
  .replace(/<t\s([^>]*)>([^<]*)<\/t>/g, lettering);

(async () => {
  const names = process.argv.slice(2).length ? process.argv.slice(2)
    : fs.readdirSync(src).filter((n) => n.endsWith('.svg') && n !== 'parts.svg').map((n) => n.slice(0, -4));
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
  const page = await browser.newPage();
  for (const name of names) {
    const url = 'data:image/svg+xml;base64,' + Buffer.from(build(name)).toString('base64');
    for (const [suffix, w, h, q] of SIZES) {
      const data = await page.evaluate(async ({ url, w, h, q }) => {
        const img = new Image();
        img.src = url;
        await img.decode(); // rejects on malformed SVG, so a broken source fails the run
        const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
        c.getContext('2d').drawImage(img, 0, 0, w, h);
        return c.toDataURL('image/webp', q);
      }, { url, w, h, q });
      fs.writeFileSync(path.join(out, name + suffix + '.webp'), Buffer.from(data.split(',')[1], 'base64'));
    }
    console.log(name);
  }
  await browser.close();
})().catch((e) => { console.error(e.message); process.exit(1); });
