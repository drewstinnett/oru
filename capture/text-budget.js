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
process.exit(total > BUDGET ? 1 : 0);
