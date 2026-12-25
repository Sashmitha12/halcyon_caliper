const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(root, 'styles.css'), 'utf8');
const js = fs.readFileSync(path.join(root, 'game.js'), 'utf8');

let failed = 0;
function assert(cond, msg) {
  if (!cond) {
    console.error('FAIL:', msg);
    failed++;
  } else {
    console.log('PASS:', msg);
  }
}

// 1. DOM ID integrity
const idRefs = [...new Set([...js.matchAll(/getElementById\(['"]([^'"]+)['"]\)/g)].map((m) => m[1]))];
const missingIds = idRefs.filter((id) => !html.includes(`id="${id}"`));
assert(missingIds.length === 0, `All ${idRefs.length} JS DOM IDs exist in index.html`);

// 2. Asset integrity
const assets = [...new Set([...html.matchAll(/assets\/[a-zA-Z0-9._-]+/g)].map((m) => m[0]))];
const missingAssets = assets.filter((a) => !fs.existsSync(path.join(root, a)));
assert(missingAssets.length === 0, `All ${assets.length} referenced assets exist`);

// 3. CSS brace balance
let depth = 0;
let minDepth = 0;
for (const ch of css) {
  if (ch === '{') depth++;
  if (ch === '}') depth--;
  if (depth < minDepth) minDepth = depth;
}
assert(depth === 0 && minDepth === 0, 'styles.css braces are balanced');

// 4. Function uniqueness
const fns = [...js.matchAll(/^\s{2}function\s+([a-zA-Z0-9_]+)\s*\(/gm)].map((m) => m[1]);
const dupFns = fns.filter((f, i) => fns.indexOf(f) !== i);
assert(dupFns.length === 0, `All ${fns.length} top-level functions are unique`);

// 5. Phase & category validation
const catStart = js.indexOf('const CAT_3 =');
const phaseEnd = js.indexOf('/* =========================================================\n     AUDIO ENGINE');
const snippet = js.slice(catStart, phaseEnd) + '\nmodule.exports = { CAT_3, CAT_4, getCategoryForWidth, PHASES };';
const mod = { exports: {} };
vm.runInNewContext(snippet, { module: mod, exports: mod.exports });
const { getCategoryForWidth, PHASES } = mod.exports;

assert(PHASES.length === 20, 'Campaign contains exactly 20 phases');
let phaseErrors = 0;
let boundaryErrors = 0;
PHASES.forEach((p, i) => {
  if (p.id !== i + 1 || p.widths.length < p.partsCount || p.tolerance <= 0) phaseErrors++;
  if (p.level === 1 && p.minAcc < 70) phaseErrors++;
  if (p.level >= 2 && p.minAcc < 80) phaseErrors++;
  if (p.level === 2 && p.eddyCount < 1) phaseErrors++;
  for (const w of p.widths) {
    if (w < 1 || w > 39) phaseErrors++;
    const cat = p.cats[getCategoryForWidth(w, p.cats)];
    if (!cat || w < cat.min || w > cat.max) phaseErrors++;
    if (getCategoryForWidth(w - p.tolerance, p.cats) !== getCategoryForWidth(w + p.tolerance, p.cats)) {
      boundaryErrors++;
    }
  }
});
assert(phaseErrors === 0, 'All 20 phases pass schema, tolerance, and accuracy gates');
assert(boundaryErrors === 0, 'Zero part widths straddle sorting boundaries within tolerance');

// 6. Victory copy check
assert(
  html.includes('MASTER OF THE TIDEPOOLS!') &&
  html.includes('You successfully mastered the Tidepool-Eddy Caliper, measured every part, and conquered the moon-tide currents!'),
  'Final victory copy matches specification'
);

if (failed > 0) process.exit(1);
console.log('All validation checks passed.');
