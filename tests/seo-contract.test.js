import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const BASE = 'https://gracianb.github.io/project-ohana-multiplayer/';
const PAGES = [
  ['index.html', BASE],
  ['multiplayer.html', BASE + 'multiplayer.html'],
  ['gallery.html', BASE + 'gallery.html'],
];

test('seo: paginas indexables con canonical absoluto y OG/Twitter', () => {
  for (const [file, url] of PAGES) {
    const html = fs.readFileSync('./' + file, 'utf8');
    assert.ok(html.includes(`rel="canonical" href="${url}"`), file + ' canonical');
    assert.match(html, /property="og:title"/, file + ' og:title');
    assert.match(html, /property="og:image"/, file + ' og:image');
    assert.match(html, /name="twitter:card"/, file + ' twitter:card');
    assert.match(html, /name="description"/, file + ' description');
  }
});

test('seo: sitemap cubre las paginas indexables y robots lo anuncia', () => {
  const sitemap = fs.readFileSync('./sitemap.xml', 'utf8');
  for (const [, url] of PAGES) assert.ok(sitemap.includes(`<loc>${url}</loc>`), url);
  assert.ok(fs.readFileSync('./robots.txt', 'utf8').includes('Sitemap: ' + BASE + 'sitemap.xml'));
});

test('seo: 404 propia con noindex y sin enlaces a repos privados', () => {
  const notFound = fs.readFileSync('./404.html', 'utf8');
  assert.match(notFound, /name="robots" content="noindex"/);
  for (const [file] of [...PAGES, ['404.html']]) {
    const html = fs.readFileSync('./' + file, 'utf8');
    assert.doesNotMatch(html, /github\.com\/GracianB\/(aigoritmo|maria-romera|Agnieszka-Piazzese|cabin-crew)\b/i, file);
  }
});
