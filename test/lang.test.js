import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chooseLanguage, framedMapUrl } from '../src/lib/lang.js';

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
