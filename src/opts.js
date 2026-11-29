// Build-time options, read once from the URL so every later script sees the same constants. Nothing here has a
// UI: with no parameters the game is exactly the default one. A wizard can generate these URLs later.
//   ?style=pixel|cel               art style used when sprites are baked (default pixel)
//   ?name=Biscuit                  what Ember is called where her name is shown (default EMBER; max 10 of A-Z 0-9 .'!?-)
//   ?meat=meat|fish|berries|egg    the food in the feeding scene (default meat)
//   ?pet=<image url or data url>   use this picture, pixelated into the active style, as Ember's look
//   &petflip=1                     the picture faces left, so mirror it
(function () {
  const G = (window.G = window.G || {});
  const q = new URLSearchParams(location.search);
  const pick = (name, allowed, dflt) => (allowed.includes(q.get(name)) ? q.get(name) : dflt);
  // The bitmap font has capitals, digits and a little punctuation, so anything else is dropped.
  const cleanName = (s) => (s || '').toUpperCase().replace(/[^A-Z0-9 .'!?-]/g, '').replace(/\s+/g, ' ').trim().slice(0, 10);
  G.opts = Object.freeze({
    style: pick('style', ['pixel', 'cel'], 'pixel'),
    name: cleanName(q.get('name')) || 'EMBER',
    meat: pick('meat', ['meat', 'fish', 'berries', 'egg'], 'meat'),
    pet: q.get('pet') || '',
    petflip: q.get('petflip') === '1',
  });
})();
