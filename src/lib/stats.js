// The statistics pages (/stats/): reads the counts file the map's build writes and adds it up per province and for the country.
// The file's shape is described in the core repository, docs/map.md ("Counts for the statistics pages"). Tested in test/stats.test.js.
import fs from 'node:fs/promises';

export const STATS_URL = 'https://maps.straatwijsheid.nl/data/stats/v1/gemeenten.json';

export const WAY_CLASSES = [['street', 'Streets and roads'], ['path', 'Paths'], ['planned', 'Under construction']];
// Evidence tiers 1 to 5, as in the core repository's src/tiers.py.
export const TIERS = ['Identified, sourced', 'Identified, unverified', 'Kind known from the name', 'Kind inferred from the neighbourhood', 'Not identified'];
export const GROUPS = [['Identified', [0, 1]], ['Kind known', [2, 3]], ['Not identified', [4]]];

export const LANGUAGES = [['en', 'English'], ['nl', 'Dutch'], ['fy', 'Frisian']];
export const TEXTS = [['street_descriptions', 'Street descriptions'], ['buurt_themes', 'Buurt themes']];
export const FRYSLAN = 'Fryslân';   // Frisian is shown for this province and nowhere else

/** The counts file, or null when the published map has none yet (404). Any other failure throws, so that a build never
 *  replaces good pages with empty ones. `source` is an http(s) address or a file path (STATS_URL in the environment). */
export async function load(source = process.env.STATS_URL || STATS_URL, fetcher = fetch) {
  let data;
  if (/^https?:/.test(source)) {
    const r = await fetcher(source);
    if (r.status === 404) return null;
    if (!r.ok) throw new Error(`${source}: HTTP ${r.status}`);
    data = await r.json();
  } else {
    data = JSON.parse(await fs.readFile(source, 'utf8'));
  }
  if (data.schema !== 1) throw new Error(`${source}: schema ${data.schema}, this site reads 1`);
  return data;
}

export const slug = (name) => name.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const empty = () => Object.fromEntries(WAY_CLASSES.map(([w]) => [w, [0, 0, 0, 0, 0]]));
export function add(list) {
  const out = empty();
  for (const tiers of list) for (const [w] of WAY_CLASSES) tiers[w].forEach((n, i) => (out[w][i] += n));
  return out;
}

/** Text counts added up, or undefined when the file has none (a map built before it counted texts). */
export function addTexts(list) {
  if (!list.length || list.some((t) => !t)) return undefined;
  return Object.fromEntries(TEXTS.map(([k]) => [k, Object.fromEntries(LANGUAGES.map(([l]) => [l, list.reduce((sum, t) => sum + t[k][l], 0)]))]));
}

/** For one kind of text at one place: each language's count and share. English is measured against what should have a text (the identified
 *  streets; for buurt themes nothing, as the themes are what there is), a translation against the English. No base gives no share. */
export function coverage(node, key, lang) {
  const t = node.texts[key];
  const tiers = overall(node.tiers);
  const base = lang === 'en' ? (key === 'street_descriptions' ? tiers[0] + tiers[1] : 0) : t.en;
  return { n: t[lang], base, share: base ? t[lang] / base : null };
}

/** Counts per tier over all way classes. */
export const overall = (tiers) => [0, 1, 2, 3, 4].map((i) => WAY_CLASSES.reduce((sum, [w]) => sum + tiers[w][i], 0));

export function summary(counts) {
  const n = counts.reduce((a, b) => a + b, 0);
  const share = (x) => (n ? x / n : 0);
  return { n, counts, shares: counts.map(share), identified: share(counts[0] + counts[1]), sourced: share(counts[0]), kind: share(counts[2] + counts[3]) };
}

export const pct = (x) => `${(100 * x).toFixed(1)}%`;
export const num = (x) => x.toLocaleString('en-GB');

function unique(children) {
  const seen = new Set();
  for (const c of children) {
    if (seen.has(c.slug)) throw new Error(`two places share the address ${c.path}`);
    seen.add(c.slug);
  }
  return children;
}

/** Every page as a node: the Netherlands, its provinces and their gemeenten. */
export function tree(data) {
  const byProvince = Map.groupBy(data.gemeenten, (g) => g.province);
  const provinces = unique([...byProvince].sort(([a], [b]) => a.localeCompare(b, 'nl')).map(([name, list]) => {
    const s = slug(name);
    const children = unique(list.map((g) => ({
      level: 'gemeente', name: g.name, id: g.id, province: name, slug: slug(g.name), path: `${s}/${slug(g.name)}`, tiers: g.tiers, texts: g.texts,
    })));
    return { level: 'province', name, slug: s, path: s, tiers: add(children.map((c) => c.tiers)), texts: addTexts(children.map((c) => c.texts)), children };
  }));
  return {
    level: 'country', name: 'the Netherlands', path: '', tiers: add(provinces.map((p) => p.tiers)), children: provinces,
    texts: addTexts(provinces.map((p) => p.texts)), distinct: data.distinct_descriptions,
  };
}
