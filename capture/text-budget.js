// Fails if the demo narrates too much. Counts every caption string and dialogue line in src/scenes.
// See docs/NARRATIVE.md: about 8 lines for the whole demo. Usage: node text-budget.js
const fs = require('fs');
const path = require('path');

const BUDGET = 9;
const dir = path.resolve(__dirname, '..', 'src', 'scenes');
let total = 0;
for (const f of fs.readdirSync(dir).filter((n) => n.endsWith('.js'))) {
  const src = fs.readFileSync(path.join(dir, f), 'utf8');
  const lines = [];
  for (const m of src.matchAll(/caption\(\s*'((?:[^'\\]|\\.)*)'/g)) lines.push(m[1]);
  for (const m of src.matchAll(/^\s*\['(?:TRAVELERS|ORU)',\s*'((?:[^'\\]|\\.)*)'\]/gm)) lines.push(m[1]);
  if (lines.length) console.log(`${f}: ${lines.length}`);
  lines.forEach((l) => console.log('   -', l));
  total += lines.length;
}
console.log(`total ${total} / budget ${BUDGET}`);

// Chapter 2 (src/ch2) has a budget of its own: one word, said once. Any caption() call counts, literal or not, because
// its one line is built from the player's choices (the word is close to Ember's name) and so cannot be a string literal.
const BUDGET2 = 1;
const dir2 = path.resolve(__dirname, '..', 'src', 'ch2');
let total2 = 0;
for (const f of fs.readdirSync(dir2).filter((n) => n.endsWith('.js'))) {
  const src = fs.readFileSync(path.join(dir2, f), 'utf8').split('\n').filter((l) => !/^\s*\/\//.test(l)).join('\n');
  const n = [...src.matchAll(/\bG\.caption\(/g)].length;
  if (n) console.log(`ch2/${f}: ${n}`);
  total2 += n;
}
console.log(`chapter 2 total ${total2} / budget ${BUDGET2}`);

// Chapter 3 says one new thing: the two lines from the first campfire again, and the last line of the game.
const BUDGET3 = 3;
const dir3 = path.resolve(__dirname, '..', 'src', 'ch3');
const total3 = fs.readdirSync(dir3).filter((n) => n.endsWith('.js')).reduce((n, f) => n + [...fs.readFileSync(path.join(dir3, f), 'utf8').matchAll(/\bG\.caption\(/g)].length, 0);
console.log(`chapter 3 total ${total3} / budget ${BUDGET3}`);
process.exit(total > BUDGET || total2 > BUDGET2 || total3 > BUDGET3 ? 1 : 0);
