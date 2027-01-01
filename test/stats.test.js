import { test } from 'node:test';
import assert from 'node:assert/strict';
import { coverage, load, overall, slug, summary, tree } from '../src/lib/stats.js';

const tiers = (street = [0, 0, 0, 0, 0], path = [0, 0, 0, 0, 0]) => ({ street, path, planned: [0, 0, 0, 0, 0] });
const data = {
  schema: 1,
  generated_at: '2026-01-02T03:04:05Z',
  gemeenten: [
    { id: 'gm0772', name: 'Eindhoven', province: 'Noord-Brabant', tiers: tiers([4, 2, 1, 1, 2], [0, 0, 0, 0, 10]) },
    { id: 'gm0796', name: "'s-Hertogenbosch", province: 'Noord-Brabant', tiers: tiers([0, 0, 0, 0, 10]) },
    { id: 'gm1900', name: 'Súdwest-Fryslân', province: 'Fryslân', tiers: tiers() },
  ],
};

test('adds gemeenten up to provinces and the country, per way class', () => {
  const nl = tree(data);
  assert.deepEqual(nl.children.map((p) => p.path), ['fryslan', 'noord-brabant']);
  const nb = nl.children[1];
  assert.deepEqual(nb.tiers.street, [4, 2, 1, 1, 12]);
  assert.deepEqual(nb.tiers.path, [0, 0, 0, 0, 10]);
  assert.deepEqual(overall(nl.tiers), [4, 2, 1, 1, 22]);
  assert.deepEqual(nb.children.map((g) => g.path), ['noord-brabant/eindhoven', 'noord-brabant/s-hertogenbosch']);
});

test('shares: identified is tier 1 and 2, kind known is 3 and 4; no streets is zero', () => {
  const s = summary([4, 2, 1, 1, 12]);
  assert.equal(s.n, 20);
  assert.equal(s.identified, 0.3);
  assert.equal(s.sourced, 0.2);
  assert.equal(s.kind, 0.1);
  assert.equal(summary([0, 0, 0, 0, 0]).identified, 0);
});

test('texts add up; English is measured against identified streets, a translation against the English', () => {
  const texts = (en, nl, fy = 0) => ({ street_descriptions: { en, nl, fy }, buurt_themes: { en: 2, nl: 1, fy: 0 } });
  const nl = tree({ ...data, distinct_descriptions: { all: { en: 3, nl: 1 } }, gemeenten: data.gemeenten.map((g, i) => ({ ...g, texts: texts([3, 0, 0][i], [1, 0, 0][i]) })) });
  assert.deepEqual(nl.texts.street_descriptions, { en: 3, nl: 1, fy: 0 });
  assert.deepEqual(coverage(nl, 'street_descriptions', 'en'), { n: 3, base: 6, share: 0.5 });
  assert.equal(coverage(nl, 'street_descriptions', 'nl').share, 1 / 3);
  assert.equal(coverage(nl, 'buurt_themes', 'nl').share, 0.5);
  assert.equal(coverage(nl, 'buurt_themes', 'en').share, null);
  assert.equal(coverage(nl.children[0], 'street_descriptions', 'fy').share, null);
  assert.equal(nl.distinct.all.en, 3);
});

test('a file without text counts gives none, not zeros', () => {
  const nl = tree(data);
  assert.equal(nl.texts, undefined);
  assert.equal(nl.children[0].texts, undefined);
});

test('names become addresses, and two that collide are refused', () => {
  assert.equal(slug('Súdwest-Fryslân'), 'sudwest-fryslan');
  assert.equal(slug("'s-Gravenhage"), 's-gravenhage');
  const twice = { gemeenten: [data.gemeenten[0], { ...data.gemeenten[0], id: 'gm9999' }] };
  assert.throws(() => tree(twice), /share the address/);
});

test('a map without the file gives no data; any other failure stops the build', async () => {
  const reply = (status, body) => async () => ({ status, ok: status < 300, json: async () => body });
  assert.equal(await load('https://x/s.json', reply(404)), null);
  await assert.rejects(load('https://x/s.json', reply(500)), /HTTP 500/);
  await assert.rejects(load('https://x/s.json', reply(200, { schema: 2 })), /schema 2/);
  assert.equal((await load('https://x/s.json', reply(200, data))).gemeenten.length, 3);
});
