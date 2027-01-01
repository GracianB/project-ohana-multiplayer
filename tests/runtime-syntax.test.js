// Portado del principal en capa 2 (ohana-820 lo estreno alli).
// Every runtime module must at least parse. A duplicate declaration in
// systems/hoku-atlas.js (Eclipse/Astral merge) passed the whole unit suite
// because no unit test imports that module, yet it broke game.js in the
// browser and turned the entire CI matrix red. Parse-only check in one
// child process (vm.SourceTextModule needs its flag): no code is executed,
// so DOM-dependent modules are safe here.
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const SCRIPT = `
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm';
const root = process.argv[1];
const skip = new Set(['node_modules', 'tests', 'test-results', '.git']);
let count = 0; const broken = [];
function walk(dir) {
  for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) { if (!skip.has(entry.name)) walk(full); }
    else if (entry.name.endsWith('.js') || entry.name.endsWith('.mjs')) {
      count++;
      try { new vm.SourceTextModule(fs.readFileSync(full, 'utf8')); }
      catch (error) { broken.push(path.relative(root, full) + ': ' + error.message); }
    }
  }
}
walk(root);
console.log(JSON.stringify({count, broken}));
`;

test('all runtime modules parse (no duplicate declarations)', () => {
  const r = spawnSync(process.execPath,
    ['--experimental-vm-modules', '--no-warnings', '--input-type=module', '-e', SCRIPT, root],
    {encoding: 'utf8'});
  assert.equal(r.status, 0, r.stderr);
  const {count, broken} = JSON.parse(r.stdout.trim().split('\n').at(-1));
  assert.ok(count > 50, `expected the full runtime graph (88 modules at capa 2), got ${count}`);
  assert.deepEqual(broken, []);
});
