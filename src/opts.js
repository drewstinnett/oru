// Build-time options, read once from the URL so every later script sees the same constants. Nothing here has a
// UI: with no parameters the game is exactly the default one. A wizard can generate these URLs later.
//   ?style=pixel|cel   art style used when sprites are baked (default pixel)
(function () {
  const G = (window.G = window.G || {});
  const q = new URLSearchParams(location.search);
  const pick = (name, allowed, dflt) => (allowed.includes(q.get(name)) ? q.get(name) : dflt);
  G.opts = Object.freeze({
    style: pick('style', ['pixel', 'cel'], 'pixel'),
  });
})();
