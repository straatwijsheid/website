import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { TRANSLATED_PAGES, chooseLanguage, framedMapUrl, inSitemap, pageId, pagePath } from '../src/lib/lang.js';

test('address, then saved choice, then browser, then English', () => {
  assert.equal(chooseLanguage('fy', 'nl', ['en']), 'fy');
  assert.equal(chooseLanguage(null, 'nl', ['en']), 'nl');
  assert.equal(chooseLanguage(null, null, ['de-DE', 'nl-NL', 'en']), 'nl');
  assert.equal(chooseLanguage('de', 'xx', ['fr']), 'en');
  assert.equal(chooseLanguage('NL', null, []), 'nl');
});

test('the framed map is told the language', () => {
  assert.equal(framedMapUrl('nl'), 'https://maps.straatwijsheid.nl/?embed=1&lang=nl');
});

test('every Dutch page is listed, and the other way round', () => {
  const dir = new URL('../src/content/docs/nl/', import.meta.url);
  const pages = readdirSync(dir).map((f) => pageId(f.replace(/\.mdx?$/, ''))).sort();
  assert.deepEqual(pages, [...TRANSLATED_PAGES].sort());
});

test('each language has its address; English copies under /nl/ stay out of the sitemap', () => {
  assert.equal(pagePath('', 'nl'), '/nl/');
  assert.equal(pagePath('map', 'fy'), '/map/');
  assert.equal(pageId('nl'), '');
  assert.equal(pageId('nl/meedoen'), 'meedoen');
  assert.ok(inSitemap('https://straatwijsheid.nl/nl/map/'));
  assert.ok(inSitemap('https://straatwijsheid.nl/docs/method/'));
  assert.ok(!inSitemap('https://straatwijsheid.nl/nl/docs/method/'));
});
