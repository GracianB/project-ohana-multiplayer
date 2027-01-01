// Capa 2: cabeceras de seguridad Netlify (portadas del principal) e
// inventario innerHTML. Los 10 usos runtime interpolan solo constantes
// internas (roster, defs, layout); datos de sala/jugador van por
// textContent en multiplayer.js. Si aparece un sink nuevo, este test
// obliga a revisarlo antes de aceptarlo.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

test('netlify.toml lleva las cabeceras de seguridad del principal', () => {
  const toml = fs.readFileSync(path.join(root, 'netlify.toml'), 'utf8');
  assert.match(toml, /\[\[headers\]\]\s*\n\s*for = "\/\*"/);
  assert.match(toml, /Referrer-Policy = "strict-origin-when-cross-origin"/);
  assert.match(toml, /X-Content-Type-Options = "nosniff"/);
  assert.match(toml, /Permissions-Policy = "camera=\(\), microphone=\(\), geolocation=\(\), payment=\(\), usb=\(\)"/);
});

test('inventario innerHTML runtime fijado (revisar sinks nuevos)', () => {
  const skip = new Set(['node_modules', 'tests', '.git']);
  const sinks = [];
  const walk = (dir) => {
    for (const e of fs.readdirSync(dir, {withFileTypes: true})) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) { if (!skip.has(e.name)) walk(full); }
      else if (e.name.endsWith('.js') || e.name.endsWith('.mjs')) {
        const n = (fs.readFileSync(full, 'utf8').match(/\.innerHTML\s*=/g) || []).length;
        if (n) sinks.push(`${path.relative(root, full)}:${n}`);
      }
    }
  };
  walk(root);
  assert.deepEqual(sinks.sort(), [
    'game.js:3', 'systems/ending.js:1', 'systems/evo-cinema.js:1',
    'systems/experience.js:1', 'systems/intro.js:2', 'systems/magic.js:1',
    'systems/title.js:1',
  ]);
});
