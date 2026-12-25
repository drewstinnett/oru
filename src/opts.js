// Build-time options, read once from the URL so every later script sees the same constants. The game itself has no UI
// for them: with no parameters it is the default game (cel style, Oru and Ember as they were drawn, meat). setup.html is a
// wizard that builds these URLs.
//   ?style=cel|pixel               art style used when sprites are baked (default cel: flat two-tone, inky lines; pixel is the shaded, dithered original)
//   Ember:
//   ?name=Biscuit                  what Ember is called where their name is shown (default EMBER; max 10 of A-Z 0-9 .'!?-)
//   ?pronouns=they|she|he          which pronouns the game uses for Ember (default they: Ember is non-gendered unless you say otherwise)
//   ?look=ember|tabby|black|white|dapple|grey|calico|siamese   a premade coat for Ember (default ember, the saber-tooth)
//   ?pet=<image url or data url>   use this picture, pixelated into the active style, as Ember's look
//   &petflip=1                     the picture faces left, so mirror it
//   Oru:
//   ?oru=Kai                       what Oru is called (default ORU; same rules as ?name=)
//   ?orupn=he|she|they             which pronouns the game uses for Oru (default he)
//   ?skin=light|tan|brown|deep     ?hair=dark|brown|red|blond|grey|white     ?tunic=rust|forest|indigo|ochre|plum
//   Anything else:
//   ?meat=meat|fish|berries|egg    the food in the feeding scene (default meat)
//   ?random=1                      anything you did not set yourself (Ember's coat, Oru's skin, hair and tunic, the food) is chosen at
//                                  random, differently each load; ?random=<anything else> is a seed, so the same seed is the same game
(function () {
  const G = (window.G = window.G || {});
  G.TITLE = 'A LITTLE OLD'; // the game's name, on the title card and on saved pictures
  // Colours for Oru, [main, second]: skin [lit, shadowed], hair [hair, beard], tunic [fur, spots]. The defaults are the original colours,
  // which is what keeps the default game pixel-for-pixel the same. Shared with setup.html (swatches) and sprites.js (painting).
  const palettes = {
    skin: { light: ['#f6bc90', '#cc8a62'], tan: ['#dca878', '#b0805a'], brown: ['#b07a52', '#8a5a3a'], deep: ['#7a4e34', '#5a3826'] },
    hair: { dark: ['#2a170e', '#c2652a'], brown: ['#5a3a22', '#7a5030'], red: ['#a8431c', '#c0502a'], blond: ['#d8b060', '#e0c070'], grey: ['#8a8a96', '#a0a0ac'], white: ['#e8e4ea', '#f0ecf0'] },
    tunic: { rust: ['#9a3f22', '#4a170f'], forest: ['#3a6a3a', '#173a1f'], indigo: ['#3a4a8a', '#1a2250'], ochre: ['#a8802a', '#5a3c10'], plum: ['#6a3a6a', '#3a1a3a'] },
  };
  // Allowed values, shared with setup.html so the wizard can never offer something the game would reject.
  G.optsSpec = Object.freeze({
    styles: Object.freeze(['cel', 'pixel']),
    styleDefault: 'cel',
    meats: Object.freeze(['meat', 'fish', 'berries', 'egg']),
    looks: Object.freeze(['ember', 'tabby', 'black', 'white', 'dapple', 'grey', 'calico', 'siamese']),
    pronouns: Object.freeze(['they', 'she', 'he']),
    pronounDefault: 'they',
    oruPronouns: Object.freeze(['he', 'she', 'they']),
    oruPronounDefault: 'he',
    skins: Object.freeze(Object.keys(palettes.skin)),
    hairs: Object.freeze(Object.keys(palettes.hair)),
    tunics: Object.freeze(Object.keys(palettes.tunic)),
    palettes: Object.freeze(palettes),
    nameMax: 10,
    nameDefault: 'EMBER',
    oruDefault: 'ORU',
  });
  const S = G.optsSpec;
  // The bitmap font has capitals, digits and a little punctuation, so anything else is dropped.
  const cleanName = (s) => (s || '').toUpperCase().replace(/[^A-Z0-9 .'!?-]/g, '').replace(/\s+/g, ' ').trim().slice(0, S.nameMax);
  G.optsCleanName = cleanName;

  // A small seeded generator, so ?random=<seed> is the same game every time.
  const mulberry = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const seedOf = (v) => { if (v === '' || v === '1') return Math.floor(Math.random() * 2147483647); let h = 2166136261; for (const ch of v) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; };

  G.optsParse = (search) => {
    const q = new URLSearchParams(search);
    const rnd = q.has('random') ? mulberry(seedOf(q.get('random'))) : null;
    const pick = (name, allowed, dflt) => (allowed.includes(q.get(name)) ? q.get(name) : dflt);
    // something you chose yourself always wins; otherwise a random one if ?random is on, otherwise the default
    const choose = (name, allowed, dflt) => (allowed.includes(q.get(name)) ? q.get(name) : rnd ? allowed[Math.floor(rnd() * allowed.length)] : dflt);
    return Object.freeze({
      style: pick('style', S.styles, S.styleDefault),
      name: cleanName(q.get('name')) || S.nameDefault,
      pronouns: pick('pronouns', S.pronouns, S.pronounDefault),
      look: choose('look', S.looks, 'ember'),
      pet: q.get('pet') || '',
      petflip: q.get('petflip') === '1',
      oru: cleanName(q.get('oru')) || S.oruDefault,
      orupn: pick('orupn', S.oruPronouns, S.oruPronounDefault),
      skin: choose('skin', S.skins, 'light'),
      hair: choose('hair', S.hairs, 'dark'),
      tunic: choose('tunic', S.tunics, 'rust'),
      meat: choose('meat', S.meats, 'meat'),
      random: !!rnd,
    });
  };
  G.opts = G.optsParse(location.search);

  // In-game text is written with tokens where it refers to a person: THEIR / THEY / THEM for Ember, ORU for Oru's name and
  // HE / HIS / HIM (and "HE <verb>") for Oru. G.pn turns them into the chosen names and pronouns, in one pass so one choice
  // can never be rewritten by another.
  const EMBER = { they: { THEIR: 'THEIR', THEY: 'THEY', THEM: 'THEM' }, she: { THEIR: 'HER', THEY: 'SHE', THEM: 'HER' }, he: { THEIR: 'HIS', THEY: 'HE', THEM: 'HIM' } };
  const ORU = { he: { HE: 'HE', HIS: 'HIS', HIM: 'HIM' }, she: { HE: 'SHE', HIS: 'HER', HIM: 'HER' }, they: { HE: 'THEY', HIS: 'THEIR', HIM: 'THEM' } };
  G.pn = (text) => text.replace(/\bHE (\w+)|\b(HIS|HIM|HE|ORU|THEIR|THEY|THEM)\b/g, (m, verb, w) => {
    const o = G.opts.orupn;
    if (verb) return ORU[o].HE + ' ' + (o === 'they' ? verb.replace(/S$/, '') : verb); // "HE REMEMBERS" -> "THEY REMEMBER"
    if (w === 'ORU') return G.opts.oru;
    if (w === 'HE' || w === 'HIS' || w === 'HIM') return ORU[o][w];
    return EMBER[G.opts.pronouns][w];
  });
})();
