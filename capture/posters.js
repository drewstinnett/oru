// Renders dev/posters/<name>.svg to assets/posters/<name>.webp (1200x1800) and <name>-thumb.webp (480x720).
// Usage: node posters.js [name ...]   (no names: every poster)
// Things a source may use that plain SVG has not:
//   <t f="Font-File" x y size [ls] [anchor="middle|end"] [fit="maxWidth"] ...>TEXT</t>  lettering from fonts/, turned into a path
//   <credits x y width size [f] [narrow] [lead] fill>role|NAME; role|NAME; ...</credits>  a billing block: small roles, tall narrow names,
//                                                                                       wrapped to width and centred on x; "/" forces a new line
//   <image href="plates/x.webp" .../>                                                   a picture from dev/posters/plates, inlined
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

function credits(_, attrs, text) {
  const a = Object.fromEntries([...attrs.matchAll(/([\w:-]+)="([^"]*)"/g)].map((m) => [m[1], m[2]]));
  const { x, y, width, size, f = 'BebasNeue-Regular', narrow = 0.46, lead = 1.16, ...rest } = a;
  const fnt = font(f), gap = size * 0.3, small = size * 0.46;
  const run = (str, sz, squeeze, ls) => {
    const opts = { letterSpacing: ls };
    return { w: (fnt.getAdvanceWidth(str, sz, opts) - ls * sz) * squeeze, d: fnt.getPath(str, 0, 0, sz, opts).toPathData(2), squeeze };
  };
  const lines = [];
  for (const block of text.replace(/&amp;/g, '&').split('/')) {
    const items = block.split(';').map((s) => s.trim()).filter(Boolean).map((s) => {
      const [role, name] = s.includes('|') ? s.split('|') : ['', s];
      const parts = [];
      if (role) parts.push(run(role, small, 0.72, 0.04));
      parts.push(run(name, +size, +narrow, 0.05));
      return { parts, w: parts.reduce((n, p) => n + p.w, 0) + (parts.length - 1) * size * 0.1 };
    });
    const fill = (max) => items.reduce((out, it) => {
      const line = out[out.length - 1];
      if (line && line.w + gap + it.w <= max) { line.items.push(it); line.w += gap + it.w; }
      else out.push({ items: [it], w: it.w });
      return out;
    }, []);
    // as few lines as fit, then the narrowest measure that still needs no more: that evens them out
    const count = fill(+width).length;
    let max = +width;
    while (max > 40 && fill(max - 10).length === count) max -= 10;
    lines.push(...fill(max));
  }
  const extra = Object.entries(rest).map(([k, v]) => `${k}="${v}"`).join(' ');
  return `<g ${extra}>` + lines.map((line, i) => {
    let at = x - line.w / 2;
    const base = +y + i * size * lead;
    return line.items.map((it) => {
      const out = it.parts.map((p) => {
        const g = `<path transform="translate(${at.toFixed(2)} ${base.toFixed(2)}) scale(${p.squeeze} 1)" d="${p.d}"/>`;
        at += p.w + size * 0.1;
        return g;
      }).join('');
      at += gap - size * 0.1;
      return out;
    }).join('');
  }).join('') + '</g>';
}

const inline = (_, file) => `href="data:image/${path.extname(file).slice(1)};base64,${fs.readFileSync(path.join(src, 'plates', file)).toString('base64')}"`;

const build = (name) => fs.readFileSync(path.join(src, name + '.svg'), 'utf8')
  .replace('<!--parts-->', () => fs.readFileSync(path.join(src, 'parts.svg'), 'utf8'))
  .replace(/<t\s([^>]*)>([^<]*)<\/t>/g, lettering)
  .replace(/<credits\s([^>]*)>([^<]*)<\/credits>/g, credits)
  .replace(/href="plates\/([\w.-]+)"/g, inline);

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
