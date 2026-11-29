// Build-time options, read once from the URL so every later script sees the same constants. The game itself has no UI
// for them: with no parameters it is the default game (cel style, Ember, meat). setup.html is a wizard that builds these URLs.
//   ?style=cel|pixel               art style used when sprites are baked (default cel: flat two-tone, inky lines; pixel is the shaded, dithered original)
//   ?name=Biscuit                  what Ember is called where their name is shown (default EMBER; max 10 of A-Z 0-9 .'!?-)
//   ?meat=meat|fish|berries|egg    the food in the feeding scene (default meat)
//   ?pronouns=they|she|he          which pronouns the game uses for Ember (default they: Ember is non-gendered unless you say otherwise)
//   ?look=ember|tabby|black|white|dapple|grey|calico|siamese   a premade coat for Ember (default ember, the saber-tooth)
//   ?pet=<image url or data url>   use this picture, pixelated into the active style, as Ember's look
//   &petflip=1                     the picture faces left, so mirror it
(function () {
  const G = (window.G = window.G || {});
  // Allowed values, shared with setup.html so the wizard can never offer something the game would reject.
  G.optsSpec = Object.freeze({
    styles: Object.freeze(['cel', 'pixel']),
    styleDefault: 'cel',
    meats: Object.freeze(['meat', 'fish', 'berries', 'egg']),
    looks: Object.freeze(['ember', 'tabby', 'black', 'white', 'dapple', 'grey', 'calico', 'siamese']),
    pronouns: Object.freeze(['they', 'she', 'he']),
    pronounDefault: 'they',
    nameMax: 10,
    nameDefault: 'EMBER',
  });
  const S = G.optsSpec;
  // The bitmap font has capitals, digits and a little punctuation, so anything else is dropped.
  const cleanName = (s) => (s || '').toUpperCase().replace(/[^A-Z0-9 .'!?-]/g, '').replace(/\s+/g, ' ').trim().slice(0, S.nameMax);
  G.optsCleanName = cleanName;
  G.optsParse = (search) => {
    const q = new URLSearchParams(search);
    const pick = (name, allowed, dflt) => (allowed.includes(q.get(name)) ? q.get(name) : dflt);
    return Object.freeze({
      style: pick('style', S.styles, S.styleDefault),
      name: cleanName(q.get('name')) || S.nameDefault,
      meat: pick('meat', S.meats, 'meat'),
      look: pick('look', S.looks, 'ember'),
      pronouns: pick('pronouns', S.pronouns, S.pronounDefault),
      pet: q.get('pet') || '',
      petflip: q.get('petflip') === '1',
    });
  };
  G.opts = G.optsParse(location.search);
  // In-game text is written with THEIR / THEY / THEM wherever it refers to Ember; G.pn turns those into the chosen pronouns.
  const PN = { they: { THEIR: 'THEIR', THEY: 'THEY', THEM: 'THEM' }, she: { THEIR: 'HER', THEY: 'SHE', THEM: 'HER' }, he: { THEIR: 'HIS', THEY: 'HE', THEM: 'HIM' } };
  G.pn = (text) => text.replace(/\b(THEIR|THEY|THEM)\b/g, (w) => PN[G.opts.pronouns][w]);
})();
