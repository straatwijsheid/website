// The statistics pages (/stats/): reads the counts file the map's build writes and adds it up per province and for the country.
// The file's shape is described in the core repository, docs/map.md ("Counts for the statistics pages"). Tested in test/stats.test.js.
import fs from 'node:fs/promises';

export const STATS_URL = 'https://maps.straatwijsheid.nl/data/stats/v1/gemeenten.json';

export const WAY_CLASSES = [['street', 'Streets and roads'], ['path', 'Paths'], ['planned', 'Under construction']];
// Evidence tiers 1 to 5, as in the core repository's src/tiers.py.
export const TIERS = ['Identified, sourced', 'Identified, unverified', 'Kind known from the name', 'Kind inferred from the neighbourhood', 'Not identified'];
export const GROUPS = [['Identified', [0, 1]], ['Kind known', [2, 3]], ['Not identified', [4]]];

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
      level: 'gemeente', name: g.name, id: g.id, province: name, slug: slug(g.name), path: `${s}/${slug(g.name)}`, tiers: g.tiers,
    })));
    return { level: 'province', name, slug: s, path: s, tiers: add(children.map((c) => c.tiers)), children };
  }));
  return { level: 'country', name: 'the Netherlands', path: '', tiers: add(provinces.map((p) => p.tiers)), children: provinces };
}
