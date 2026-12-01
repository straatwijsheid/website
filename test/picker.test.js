import test from 'node:test';
import assert from 'node:assert/strict';
import { fold, parseGemeenten, parseStreets, classify, suggest, canonical, clearStreetOnChange } from '../src/lib/picker.js';

const good = { schema: 1, gemeenten: [
  { id: 'gm0772', name: 'Eindhoven', province: 'Noord-Brabant' },
  { id: 'gm0856', name: 'Uden', province: 'Noord-Brabant', historic: true },
  { id: 'gm0796', name: "'s-Hertogenbosch", province: 'Noord-Brabant' },
] };
const entries = parseGemeenten(good);
const twins = parseGemeenten({ schema: 1, gemeenten: [
  { id: 'gm0893', name: 'Bergen', province: 'Limburg' }, { id: 'gm0373', name: 'Bergen', province: 'Noord-Holland' }, { id: 'gm0772', name: 'Eindhoven', province: 'Noord-Brabant' }] });

test('fold ignores case and accents like the map search', () => {
  assert.equal(fold('Ámsterdam'), 'amsterdam');
  assert.equal(fold('Zoëtermeer'), 'zoetermeer');
  assert.equal(fold("'s-Gravenhage"), "'s-gravenhage");
});

test('parseGemeenten accepts the published shape and labels', () => {
  assert.equal(entries.length, 3);
  assert.deepEqual(entries[1], { id: 'gm0856', name: 'Uden', province: 'Noord-Brabant', historic: true, label: 'Uden' });
  assert.equal(entries[0].historic, false);
});

test('parseGemeenten refuses anything unexpected, so the form falls back to plain text', () => {
  for (const bad of [null, {}, [], { schema: 2, gemeenten: [] }, { schema: 1 }, { schema: 1, gemeenten: 'x' },
    { schema: 1, gemeenten: [{ id: '../etc', name: 'x', province: 'y' }] },
    { schema: 1, gemeenten: [{ id: 'GM0772', name: 'x', province: 'y' }] },
    { schema: 1, gemeenten: [{ id: 'gm0772', name: '  ', province: 'y' }] },
    { schema: 1, gemeenten: [{ id: 'gm0772', name: 5, province: 'y' }] }, { schema: 1, gemeenten: [null] }]) {
    assert.equal(parseGemeenten(bad), null, JSON.stringify(bad));
  }
});

test('a name shared by two gemeenten carries its province', () => {
  assert.deepEqual(twins.map((e) => e.label), ['Bergen (Limburg)', 'Bergen (Noord-Holland)', 'Eindhoven']);
});

test('parseStreets needs the gemeente we asked for', () => {
  const ok = { schema: 1, id: 'gm0772', streets: ['A', 'B', ' '] };
  assert.deepEqual(parseStreets(ok, 'gm0772'), ['A', 'B']);
  assert.equal(parseStreets(ok, 'gm0861'), null);                                    // a list for another gemeente
  assert.equal(parseStreets({ ...ok, schema: 2 }, 'gm0772'), null);
  assert.equal(parseStreets({ ...ok, streets: ['A', 7] }, 'gm0772'), null);
  assert.equal(parseStreets({ ...ok, streets: 'A' }, 'gm0772'), null);
  assert.equal(parseStreets(null, 'gm0772'), null);
});

test('classify: a typed gemeente is empty, a match, ambiguous or unknown', () => {
  assert.equal(classify('  ', entries).kind, 'empty');
  assert.equal(classify('eindhoven', entries).entry.id, 'gm0772');
  assert.equal(classify('EINDHOVEN ', entries).entry.id, 'gm0772');
  assert.equal(classify("'s-hertogenbosch", entries).entry.id, 'gm0796');
  assert.equal(classify('Eind', entries).kind, 'none');                                // a prefix is not a gemeente
  assert.equal(classify('Bergen', twins).kind, 'ambiguous');
  assert.equal(classify('bergen (limburg)', twins).entry.id, 'gm0893');
  assert.equal(classify('Rotterdam', entries).kind, 'none');
});

test('suggest ranks like the map search: starts with, then contains, shorter first', () => {
  const streets = ['Dorpsstraat', 'Eindhovenseweg', 'Nieuw Eind', 'Eind', 'Heindestraat', 'Eindstraat'];
  assert.deepEqual(suggest(streets, 'eind', 10), ['Eind', 'Eindstraat', 'Eindhovenseweg', 'Nieuw Eind', 'Heindestraat']);
  assert.deepEqual(suggest(streets, 'eind', 2), ['Eind', 'Eindstraat']);
  assert.deepEqual(suggest(streets, 'EIND', 1), ['Eind']);
  assert.deepEqual(suggest(streets, '', 5), []);
  assert.deepEqual(suggest(streets, '   ', 5), []);
  assert.deepEqual(suggest(streets, 'zzz', 5), []);
  assert.deepEqual(suggest(['Ámsterdamlaan'], 'amster', 5), ['Ámsterdamlaan']);
  assert.deepEqual(suggest(entries, 'ud', 5, (e) => e.label).map((e) => e.id), ['gm0856']);
});

test('canonical returns the list spelling only when one name fits', () => {
  const names = ['Kerkstraat', 'Kerkstraat', "'t Staal", 'Ruïne', 'Ruine'];
  assert.equal(canonical('kerkstraat', ['Kerkstraat']), 'Kerkstraat');
  assert.equal(canonical("'T STAAL", names), "'t Staal");
  assert.equal(canonical('Kerkstraat', names), null);                                  // listed twice: do not guess
  assert.equal(canonical('ruine', names), null);                                       // two names differ only by accent
  assert.equal(canonical('', names), null);
  assert.equal(canonical('Nope', names), null);
});

test('changing gemeente clears a street from the old list, never free text', () => {
  const old = ['Kerkstraat', 'Zeelaan'];
  assert.equal(clearStreetOnChange('gm0772', 'gm0861', 'Kerkstraat', old), true);
  assert.equal(clearStreetOnChange('gm0772', null, 'kerkstraat', old), true);
  assert.equal(clearStreetOnChange('gm0772', 'gm0861', 'Mijn eigen straat', old), false);   // free text stays
  assert.equal(clearStreetOnChange('gm0772', 'gm0772', 'Kerkstraat', old), false);          // same gemeente
  assert.equal(clearStreetOnChange(null, 'gm0772', 'Kerkstraat', null), false);            // nothing was chosen before
  assert.equal(clearStreetOnChange('gm0772', 'gm0861', 'Kerkstraat', null), false);        // old list never loaded
});
